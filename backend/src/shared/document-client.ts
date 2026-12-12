import https from 'node:https';
import { readFileSync } from 'node:fs';
import { env } from '../config/env';
import { AppError } from './errors';
import { securityEvent } from './logger';

/**
 * Client for the document service (S3A, conflict 3): mutual TLS with the API's client certificate
 * (PRO-14). The API never touches document files, storage or keys (INC-20); it only passes the bytes
 * through, says who is acting, and maps the service's answers to API error codes.
 * Used by S4 (M-02 uploads, A-04 viewing) and the retention jobs. Any failure to get an answer is
 * treated as "unavailable": uploads and views fail closed (PRO-19).
 */
export type DocType = 'ID_FRONT' | 'ID_BACK' | 'DRIVING_LICENCE' | 'SELFIE' | 'EXPERIENCE_PROOF';
export interface DocActor {
  id: string;
  role: 'mechanic' | 'admin' | 'system';
  level?: 'verifier' | 'super_admin';
  ip?: string;
}
export interface AiFindings {
  status: 'ok' | 'warning' | 'unavailable' | 'not_applicable';
  checks?: { name: string; status: string; value: number; threshold: number; reason_en: string; reason_ar: string }[];
  advisory: true;
}
export interface StoredDocument {
  id: string;
  sha256: string;
  realType: 'jpeg' | 'pdf';
  size: number;
  docType: DocType;
}

interface Reply {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: Buffer;
}

const MAP: Record<string, ConstructorParameters<typeof AppError>[0]> = {
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  UNSUPPORTED_FILE_TYPE: 'UNSUPPORTED_FILE_TYPE',
  UPLOAD_REJECTED: 'UPLOAD_REJECTED',
  UNAVAILABLE: 'UPLOAD_UNAVAILABLE',
  INTEGRITY_FAILED: 'DOCUMENT_INTEGRITY_FAILED',
  NOT_FOUND: 'NOT_FOUND',
  FORBIDDEN: 'FORBIDDEN',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
};

export class DocumentClient {
  private readonly agent: https.Agent;

  constructor(
    private readonly baseUrl: string,
    tls: { cert: Buffer; key: Buffer; ca: Buffer },
    private readonly timeoutMs = 30_000,
  ) {
    this.agent = new https.Agent({ ...tls, keepAlive: true, minVersion: 'TLSv1.2' });
  }

  async upload(p: { mechanicId: string; docType: DocType; fileName?: string; body: Buffer; actor: DocActor }): Promise<StoredDocument & { aiFindings: AiFindings; warnings: string[] }> {
    const q = new URLSearchParams({ mechanicId: p.mechanicId, docType: p.docType, ...(p.fileName ? { fileName: p.fileName.slice(0, 120) } : {}) });
    const r = await this.send('POST', `/v1/documents?${q}`, p.actor, p.body);
    return JSON.parse(r.body.toString('utf8')) as StoredDocument & { aiFindings: AiFindings; warnings: string[] };
  }

  /** IMP-27: Super-admin restore of a blocked document from its backup copy. */
  async restore(id: string, actor: DocActor): Promise<{ id: string; result: 'restored' | 'no_backup' }> {
    const r = await this.send('POST', `/v1/documents/${encodeURIComponent(id)}/restore`, actor);
    return JSON.parse(r.body.toString('utf8')) as { id: string; result: 'restored' | 'no_backup' };
  }

  async open(id: string, actor: DocActor, action: 'open' | 'download' = 'open'): Promise<{ body: Buffer; contentType: string; sha256: string }> {
    const r = await this.send('GET', `/v1/documents/${encodeURIComponent(id)}?action=${action}`, actor);
    return { body: r.body, contentType: String(r.headers['content-type']), sha256: String(r.headers['x-document-sha256']) };
  }

  async list(mechanicId: string, actor: DocActor): Promise<unknown[]> {
    const r = await this.send('GET', `/v1/documents?mechanicId=${encodeURIComponent(mechanicId)}`, actor);
    return (JSON.parse(r.body.toString('utf8')) as { documents: unknown[] }).documents;
  }

  async remove(id: string, actor: DocActor): Promise<void> {
    await this.send('DELETE', `/v1/documents/${encodeURIComponent(id)}`, actor);
  }

  private async send(method: string, path: string, actor: DocActor, body?: Buffer): Promise<Reply> {
    let r: Reply;
    try {
      r = await this.request(method, path, actor, body);
    } catch (e) {
      securityEvent('document_service_unreachable', { reason: (e as Error).message });
      throw new AppError('UPLOAD_UNAVAILABLE');
    }
    if (r.status < 400) return r;
    let code = '';
    let reason: string | undefined;
    try {
      ({ code, reason } = (JSON.parse(r.body.toString('utf8')) as { error: { code: string; reason?: string } }).error);
    } catch {
      /* non-JSON error */
    }
    const mapped = MAP[code];
    if (!mapped) {
      securityEvent('document_service_error', { status: r.status, code });
      throw new AppError('INTERNAL');
    }
    throw new AppError(mapped, reason ? { reason } : undefined);
  }

  private request(method: string, path: string, actor: DocActor, body?: Buffer): Promise<Reply> {
    const url = new URL(path, this.baseUrl);
    return new Promise((resolve, reject) => {
      const req = https.request(
        url,
        {
          method,
          agent: this.agent,
          timeout: this.timeoutMs,
          headers: {
            'x-actor-id': actor.id,
            'x-actor-role': actor.role,
            ...(actor.level ? { 'x-actor-level': actor.level } : {}),
            ...(actor.ip ? { 'x-client-ip': actor.ip } : {}),
            ...(body ? { 'content-type': 'application/octet-stream', 'content-length': String(body.length) } : {}),
          },
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on('data', (c: Buffer) => chunks.push(c));
          res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }));
          res.on('error', reject);
        },
      );
      req.on('timeout', () => req.destroy(new Error('timeout')));
      req.on('error', reject);
      req.end(body);
    });
  }
}

/** Built from configuration; null when the document service is not configured (before S4 routes use it). */
export function createDocumentClient(): DocumentClient | null {
  if (!env.DOCUMENT_SERVICE_URL) return null;
  return new DocumentClient(env.DOCUMENT_SERVICE_URL, {
    cert: readFileSync(env.DOCUMENT_SERVICE_CERT_FILE!),
    key: readFileSync(env.DOCUMENT_SERVICE_KEY_FILE!),
    ca: readFileSync(env.DOCUMENT_SERVICE_CA_FILE!),
  });
}
