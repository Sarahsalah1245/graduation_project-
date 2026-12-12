import { Pool, type PoolClient } from 'pg';

export interface DocumentRow {
  id: string;
  mechanic_id: string;
  doc_type: string;
  real_type: 'jpeg' | 'pdf';
  size_bytes: number;
  file_name: string | null;
  object_key: string;
  wrapped_key: string;
  iv: string;
  auth_tag: string;
  status: 'active' | 'integrity_failed' | 'deleted';
  created_at: Date;
  sha256: string;
}

export type Action = 'upload' | 'open' | 'download' | 'delete' | 'rejected' | 'integrity_failed' | 'restore';

export interface Access {
  documentId?: string | null;
  action: Action;
  outcome: 'ok' | 'refused';
  actorId?: string | null;
  actorRole?: string | null;
  clientIp?: string | null;
}

/** Document database access. The runtime role may only read and append (schema.sql grants). */
export class Repo {
  constructor(readonly pool: Pool) {}

  async insertDocument(d: Omit<DocumentRow, 'status' | 'created_at'>, access: Access): Promise<void> {
    await this.tx(async (c) => {
      await c.query(
        `INSERT INTO documents (id, mechanic_id, doc_type, real_type, size_bytes, file_name, object_key, wrapped_key, iv, auth_tag)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [d.id, d.mechanic_id, d.doc_type, d.real_type, d.size_bytes, d.file_name, d.object_key, d.wrapped_key, d.iv, d.auth_tag],
      );
      await c.query('INSERT INTO document_hashes (document_id, sha256) VALUES ($1, $2)', [d.id, d.sha256]);
      await this.log(access, c);
    });
  }

  async find(id: string): Promise<DocumentRow | null> {
    const r = await this.pool.query<DocumentRow>(
      `SELECT d.*, h.sha256 FROM documents d JOIN document_hashes h ON h.document_id = d.id WHERE d.id = $1`,
      [id],
    );
    return r.rows[0] ?? null;
  }

  async listForMechanic(mechanicId: string) {
    const r = await this.pool.query(
      `SELECT d.id, d.doc_type, d.real_type, d.size_bytes, d.status, d.created_at, h.sha256
         FROM documents d JOIN document_hashes h ON h.document_id = d.id
        WHERE d.mechanic_id = $1 AND d.status <> 'deleted' ORDER BY d.created_at`,
      [mechanicId],
    );
    return r.rows;
  }

  async setStatus(id: string, status: 'active' | 'integrity_failed' | 'deleted'): Promise<void> {
    await this.pool.query(
      `UPDATE documents SET status = $2::varchar, deleted_at = CASE WHEN $2::varchar = 'deleted' THEN now() ELSE deleted_at END WHERE id = $1`,
      [id, status],
    );
  }

  async log(a: Access, c: Pick<PoolClient, 'query'> = this.pool): Promise<void> {
    await c.query(
      'INSERT INTO access_log (document_id, action, outcome, actor_id, actor_role, client_ip) VALUES ($1,$2,$3,$4,$5,$6)',
      [a.documentId ?? null, a.action, a.outcome, a.actorId ?? null, a.actorRole ?? null, a.clientIp ?? null],
    );
  }

  /** Successful opens and downloads by one actor within the window (TC-SIEM-001). */
  async recentViews(actorId: string, windowSec: number): Promise<number> {
    const r = await this.pool.query<{ n: string }>(
      `SELECT count(*) AS n FROM access_log
        WHERE actor_id = $1 AND action IN ('open','download') AND outcome = 'ok' AND at > now() - make_interval(secs => $2)`,
      [actorId, windowSec],
    );
    return Number(r.rows[0]!.n);
  }

  private async tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
    const c = await this.pool.connect();
    try {
      await c.query('BEGIN');
      const out = await fn(c);
      await c.query('COMMIT');
      return out;
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  }
}
