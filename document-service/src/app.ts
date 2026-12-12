import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import type { TLSSocket } from 'node:tls';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { limits } from './config';
import { afterView } from './alerts';
import { noAi, type AiChecker, type AiFindings } from './ai';
import { inspect } from './inspect';
import { KeysUnavailableError, open, seal, type KeyWrapper } from './keys';
import { logger, securityEvent } from './logger';
import type { Repo } from './repo';
import { ScannerUnavailableError, type MalwareScanner } from './scanner';
import { StorageUnavailableError, type StorageAdapter } from './storage';

export interface Deps {
  repo: Repo;
  storage: StorageAdapter;
  scanner: MalwareScanner;
  keys: KeyWrapper;
  allowedClients: string[];
  ai?: AiChecker;
  now?: () => Date;
}

type Code =
  | 'CLIENT_NOT_ALLOWED' | 'FORBIDDEN' | 'VALIDATION_FAILED' | 'NOT_FOUND' | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_FILE_TYPE' | 'UPLOAD_REJECTED' | 'UNAVAILABLE' | 'INTEGRITY_FAILED' | 'INTERNAL';
const STATUS: Record<Code, number> = {
  CLIENT_NOT_ALLOWED: 403, FORBIDDEN: 403, VALIDATION_FAILED: 400, NOT_FOUND: 404, FILE_TOO_LARGE: 413,
  UNSUPPORTED_FILE_TYPE: 415, UPLOAD_REJECTED: 422, UNAVAILABLE: 503, INTEGRITY_FAILED: 409, INTERNAL: 500,
};
export class ServiceError extends Error {
  constructor(readonly code: Code, readonly reason?: string) {
    super(code);
  }
}

/**
 * Who is acting, as asserted by the API (the only allowed mTLS client). The API has already
 * authenticated the user; this service re-checks the role rules for each action.
 */
const actorSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(['mechanic', 'admin', 'system']),
  // Admin level as checked by the API (IMP-27: the integrity restore is Super-admin only).
  level: z.enum(['verifier', 'super_admin']).optional(),
  ip: z.string().max(45).optional(),
});
type Actor = z.infer<typeof actorSchema>;

const uploadQuery = z
  .object({
    mechanicId: z.string().uuid(),
    docType: z.enum(['ID_FRONT', 'ID_BACK', 'DRIVING_LICENCE', 'SELFIE', 'EXPERIENCE_PROOF']),
    fileName: z.string().max(120).optional(),
  })
  .strict();

export function createApp(deps: Deps): express.Express {
  const now = deps.now ?? (() => new Date());
  const app = express();
  app.disable('x-powered-by');

  // mTLS (PRO-14): the TLS layer already refused unknown CAs. IMP-24: only the API's own identity passes –
  // its certificate name (CN) AND a matching DNS subject alternative name are pinned, so any other
  // certificate is refused even when our own CA (step-ca in the lab) issued it.
  app.use((req, _res, next) => {
    const sock = req.socket as TLSSocket;
    const cert = sock.authorized ? sock.getPeerCertificate() : undefined;
    const cn = cert?.subject?.CN as string | undefined;
    const sans = (cert?.subjectaltname ?? '').split(',').map((s) => s.trim());
    if (!cn || !deps.allowedClients.includes(cn) || !sans.includes(`DNS:${cn}`)) {
      securityEvent('document_service_client_refused', { clientCn: cn ?? null, san: cert?.subjectaltname ?? null, ip: req.socket.remoteAddress }, 'high');
      return next(new ServiceError('CLIENT_NOT_ALLOWED'));
    }
    next();
  });

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  /** Intake pipeline, in the PRO-15 order. Every rejection is logged (who, when, file name, reason, IP). */
  app.post('/v1/documents', wrap(async (req, res) => {
    const actor = actorOf(req);
    const q = parse(uploadQuery, req.query);
    if (actor.role !== 'mechanic' || actor.id !== q.mechanicId) throw new ServiceError('FORBIDDEN');
    const ctx = { actorId: actor.id, actorRole: actor.role, ip: actor.ip, fileName: q.fileName, docType: q.docType };
    const steps: string[] = [];
    const reject = async (code: Code, reason: string, extra: Record<string, unknown> = {}) => {
      securityEvent('document_rejected', { ...ctx, reason, steps, ...extra }, reason === 'malware' ? 'high' : 'medium');
      await deps.repo.log({ action: 'rejected', outcome: 'refused', actorId: actor.id, actorRole: actor.role, clientIp: actor.ip });
      return new ServiceError(code, reason);
    };

    // 1. size – counted while receiving; nothing past the limit is kept
    const body = await readBody(req, limits.maxBytes);
    steps.push('size');
    if (body === 'too_large') throw await reject('FILE_TOO_LARGE', 'too_large');
    if (body.length === 0) throw new ServiceError('VALIDATION_FAILED', 'empty');

    // 2-3. real type from magic bytes, completeness, dimensions from the header (no decoding)
    const insp = inspect(body, limits.allowedTypes[q.docType]!, limits);
    steps.push('type', 'dimensions');
    if (!insp.ok) throw await reject(insp.reason === 'type_not_allowed' ? 'UNSUPPORTED_FILE_TYPE' : 'UPLOAD_REJECTED', insp.reason);

    // 4. ClamAV – fail closed (PRO-19)
    let scan;
    try {
      scan = await deps.scanner.scan(body);
    } catch (e) {
      if (e instanceof ScannerUnavailableError) {
        securityEvent('document_refused_scanner_down', { ...ctx, reason: e.message }, 'high');
        throw new ServiceError('UNAVAILABLE', 'scanner');
      }
      throw e;
    }
    steps.push('clamav');
    if (!scan.clean) throw await reject('UPLOAD_REJECTED', 'malware', { signature: scan.signature });

    // 5. SHA-256 of the file exactly as received (PRO-15, INC-19)
    const sha256 = createHash('sha256').update(body).digest('hex');
    steps.push('sha256');
    // 6. AI quality checks (IMP-32): advisory only, the bytes go to the AI worker, never the storage.
    const aiFindings: AiFindings =
      insp.type === 'jpeg' ? await (deps.ai ?? noAi).imageQuality(body) : { status: 'not_applicable', advisory: true };
    steps.push(`ai:${aiFindings.status}`);
    // IMP-25: accepted, but the mechanic is asked to retake a low-resolution ID photo.
    const warnings: string[] = [];
    const rw = limits.retakeWarning;
    if (insp.type === 'jpeg' && (rw.docTypes as readonly string[]).includes(q.docType) && Math.min(insp.width ?? 0, insp.height ?? 0) < rw.belowPx) {
      warnings.push('retake_clearer_photo');
    }

    // 7. encrypt (AES-256-GCM, per-document key wrapped by OpenBao) and store the ciphertext
    const sealed = seal(body);
    let wrappedKey: string;
    try {
      wrappedKey = await deps.keys.wrap(sealed.dek);
    } catch (e) {
      if (e instanceof KeysUnavailableError) {
        securityEvent('document_refused_keys_unavailable', { ...ctx }, 'high');
        throw new ServiceError('UNAVAILABLE', 'keys');
      }
      throw e;
    } finally {
      sealed.dek.fill(0);
    }
    steps.push('encrypt');
    const id = randomUUID();
    const objectKey = `doc/${randomUUID()}`; // opaque: no names or ids of people in the Storage zone
    try {
      await deps.storage.put(objectKey, sealed.ciphertext, 'application/octet-stream');
    } catch (e) {
      if (e instanceof StorageUnavailableError) throw new ServiceError('UNAVAILABLE', 'storage');
      throw e;
    }
    steps.push('store');
    try {
      await deps.repo.insertDocument(
        { id, mechanic_id: q.mechanicId, doc_type: q.docType, real_type: insp.type, size_bytes: body.length,
          file_name: q.fileName ?? null, object_key: objectKey, wrapped_key: wrappedKey, iv: sealed.iv, auth_tag: sealed.tag, sha256 },
        { documentId: id, action: 'upload', outcome: 'ok', actorId: actor.id, actorRole: actor.role, clientIp: actor.ip },
      );
    } catch (e) {
      await deps.storage.delete(objectKey).catch(() => logger.error({ objectKey }, 'orphan ciphertext left after a failed insert'));
      throw e;
    }
    steps.push('hash_record');
    logger.info({ event: 'document_stored', documentId: id, docType: q.docType, realType: insp.type, size: body.length, steps }, 'document stored');
    res.status(201).json({ id, sha256, realType: insp.type, size: body.length, docType: q.docType, aiFindings, warnings });
  }));

  /** Metadata only (names and dates, OQ-14): never content. */
  app.get('/v1/documents', wrap(async (req, res) => {
    const actor = actorOf(req);
    const { mechanicId } = parse(z.object({ mechanicId: z.string().uuid() }).strict(), req.query);
    if (actor.role === 'mechanic' && actor.id !== mechanicId) throw new ServiceError('FORBIDDEN');
    res.json({ documents: await deps.repo.listForMechanic(mechanicId) });
  }));

  /**
   * Open or download (ITR-DOC-03/05): decrypt, recompute SHA-256, compare with the hash store, then stream.
   * Any mismatch or authentication failure blocks the document (SD-24): status "integrity_failed",
   * high-priority alert, and every later attempt is refused until the procedure in
   * docs/runbooks/document-integrity.md is followed.
   */
  app.get('/v1/documents/:id', wrap(async (req, res) => {
    const actor = actorOf(req);
    const action = req.query.action === 'download' ? 'download' : 'open';
    if (actor.role === 'mechanic') throw new ServiceError('FORBIDDEN'); // mechanics see names and dates only
    const id = uuidOrNotFound(req.params.id);
    const doc = await deps.repo.find(id);
    const base = { documentId: id, actorId: actor.id, actorRole: actor.role, clientIp: actor.ip };
    if (!doc || doc.status === 'deleted') throw new ServiceError('NOT_FOUND');
    if (doc.status === 'integrity_failed') {
      await deps.repo.log({ ...base, action, outcome: 'refused' });
      throw new ServiceError('INTEGRITY_FAILED');
    }
    const ciphertext = await deps.storage.get(doc.object_key).catch((e) => {
      if (e instanceof StorageUnavailableError) throw new ServiceError('UNAVAILABLE', 'storage');
      throw e;
    });
    let dek: Buffer;
    try {
      dek = await deps.keys.unwrap(doc.wrapped_key);
    } catch (e) {
      if (e instanceof KeysUnavailableError) throw new ServiceError('UNAVAILABLE', 'keys');
      throw e;
    }
    let plain: Buffer | null = null;
    try {
      if (ciphertext) plain = open(ciphertext, dek, doc.iv, doc.auth_tag);
    } catch {
      plain = null; // altered ciphertext, IV or tag
    } finally {
      dek.fill(0);
    }
    const ok = plain !== null && hashMatches(plain, doc.sha256);
    if (!ok) {
      await deps.repo.setStatus(id, 'integrity_failed');
      await deps.repo.log({ ...base, action: 'integrity_failed', outcome: 'refused' });
      securityEvent('document_integrity_failed', { documentId: id, actorId: actor.id, ip: actor.ip, missing: !ciphertext }, 'high');
      throw new ServiceError('INTEGRITY_FAILED');
    }
    await deps.repo.log({ ...base, action, outcome: 'ok' });
    securityEvent(`document_${action}`, { documentId: id, actorId: actor.id, actorRole: actor.role, ip: actor.ip }, 'low');
    await afterView(deps.repo, actor, id, now());
    res.set({
      'Content-Type': doc.real_type === 'pdf' ? 'application/pdf' : 'image/jpeg',
      'Content-Disposition': `${action === 'download' ? 'attachment' : 'inline'}; filename="${id}.${doc.real_type === 'pdf' ? 'pdf' : 'jpg'}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "sandbox; default-src 'none'", // a PDF viewer may not run scripts (TC-SEC-018)
      'X-Document-Sha256': doc.sha256,
    });
    res.send(plain);
  }));

  /**
   * Integrity-failure restore (IMP-27, runbook document-integrity.md): Super-admin only. Looks for a backup
   * copy of the ciphertext ("backup/<object key>" in the Storage zone), checks it decrypts and matches the
   * recorded SHA-256, then puts it back and unblocks the document. Without a matching backup the result
   * is "no_backup" and the API asks the mechanic to upload the document again. The API writes the
   * restore and its result to the AuditLog; this service logs it in its own access log.
   */
  app.post('/v1/documents/:id/restore', wrap(async (req, res) => {
    const actor = actorOf(req);
    if (actor.role !== 'admin' || actor.level !== 'super_admin') throw new ServiceError('FORBIDDEN');
    const id = uuidOrNotFound(req.params.id);
    const doc = await deps.repo.find(id);
    if (!doc || doc.status === 'deleted') throw new ServiceError('NOT_FOUND');
    if (doc.status !== 'integrity_failed') throw new ServiceError('VALIDATION_FAILED', 'not_blocked');
    const base = { documentId: id, actorId: actor.id, actorRole: actor.role, clientIp: actor.ip, action: 'restore' as const };
    const backup = await deps.storage.get(`backup/${doc.object_key}`).catch((e) => {
      if (e instanceof StorageUnavailableError) throw new ServiceError('UNAVAILABLE', 'storage');
      throw e;
    });
    let restored = false;
    if (backup) {
      const dek = await deps.keys.unwrap(doc.wrapped_key).catch(() => {
        throw new ServiceError('UNAVAILABLE', 'keys');
      });
      try {
        const plain = open(backup, dek, doc.iv, doc.auth_tag);
        restored = hashMatches(plain, doc.sha256);
      } catch {
        restored = false;
      } finally {
        dek.fill(0);
      }
      if (restored) {
        await deps.storage.put(doc.object_key, backup, 'application/octet-stream');
        await deps.repo.setStatus(id, 'active');
      }
    }
    const result = restored ? 'restored' : 'no_backup';
    await deps.repo.log({ ...base, outcome: restored ? 'ok' : 'refused' });
    securityEvent('document_restore', { documentId: id, actorId: actor.id, result, ip: actor.ip }, 'high');
    res.json({ id, result });
  }));

  /** Delete (retention jobs, admin actions): ciphertext removed; the hash record and history stay. */
  app.delete('/v1/documents/:id', wrap(async (req, res) => {
    const actor = actorOf(req);
    if (actor.role === 'mechanic') throw new ServiceError('FORBIDDEN');
    const id = uuidOrNotFound(req.params.id);
    const doc = await deps.repo.find(id);
    if (!doc || doc.status === 'deleted') throw new ServiceError('NOT_FOUND');
    await deps.storage.delete(doc.object_key).catch((e) => {
      if (e instanceof StorageUnavailableError) throw new ServiceError('UNAVAILABLE', 'storage');
      throw e;
    });
    await deps.repo.setStatus(id, 'deleted');
    await deps.repo.log({ documentId: id, action: 'delete', outcome: 'ok', actorId: actor.id, actorRole: actor.role, clientIp: actor.ip });
    securityEvent('document_delete', { documentId: id, actorId: actor.id, actorRole: actor.role, ip: actor.ip }, 'low');
    res.status(204).end();
  }));

  app.use((_req, _res, next) => next(new ServiceError('NOT_FOUND')));
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ServiceError) {
      res.status(STATUS[err.code]).json({ error: { code: err.code, reason: err.reason } });
      return;
    }
    logger.error({ err: err instanceof Error ? { name: err.name, message: err.message, stack: err.stack } : String(err) }, 'unhandled error');
    res.status(500).json({ error: { code: 'INTERNAL' } });
  });
  return app;
}

function wrap(fn: (req: Request, res: Response) => Promise<unknown>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
}

function actorOf(req: Request): Actor {
  return parse(actorSchema, { id: req.header('x-actor-id'), role: req.header('x-actor-role'), level: req.header('x-actor-level'), ip: req.header('x-client-ip') });
}

function parse<S extends z.ZodTypeAny>(schema: S, data: unknown): z.infer<S> {
  const r = schema.safeParse(data);
  if (!r.success) throw new ServiceError('VALIDATION_FAILED');
  return r.data;
}

function uuidOrNotFound(raw: unknown): string {
  const r = z.string().uuid().safeParse(raw);
  if (!r.success) throw new ServiceError('NOT_FOUND');
  return r.data;
}

export function hashMatches(plain: Buffer, expectedHex: string): boolean {
  const actual = createHash('sha256').update(plain).digest();
  const expected = Buffer.from(expectedHex, 'hex');
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}

/** Counts bytes while receiving; drains (without keeping) up to 2 × the limit so the caller gets the 413. */
async function readBody(req: Request, max: number): Promise<Buffer | 'too_large'> {
  const declared = Number(req.header('content-length') ?? NaN);
  if (Number.isFinite(declared) && declared > 2 * max) {
    req.res?.setHeader('Connection', 'close');
    return 'too_large';
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    total += chunk.length;
    if (total <= max) chunks.push(chunk);
    else if (total > 2 * max) {
      req.res?.setHeader('Connection', 'close');
      break;
    }
  }
  return total > max ? 'too_large' : Buffer.concat(chunks, total);
}
