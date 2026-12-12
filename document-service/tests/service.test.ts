/**
 * S3A document service end to end over real mTLS, with real PostgreSQL (runtime role fenak_docs),
 * real clamd, real OpenBao Transit and a real S3-API store (Garage).
 */
import { createHash, randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { logger } from '../src/logger';
import { HttpAiChecker } from '../src/ai';
import { OpenBaoTransit } from '../src/keys';
import { DevScanner } from '../src/scanner';
import { MemoryStorage } from '../src/storage';
import { actor, call, EICAR, idImage, pdf, start, type Running } from './helpers';

const admin = new Pool({ connectionString: process.env.DOCS_ADMIN_DATABASE_URL });
const runtime = new Pool({ connectionString: process.env.DOCS_DATABASE_URL });
let svc: Running;
const events: Record<string, unknown>[] = [];
const infos: Record<string, unknown>[] = [];
let warnSpy: jest.SpyInstance;
let infoSpy: jest.SpyInstance;

beforeAll(async () => {
  svc = await start({ now: () => new Date('2026-12-11T10:00:00Z') }); // 12:00 Cairo: no time alerts
  warnSpy = jest.spyOn(logger, 'warn').mockImplementation(((o: Record<string, unknown>) => { events.push(o); }) as never);
  infoSpy = jest.spyOn(logger, 'info').mockImplementation(((o: Record<string, unknown>) => { infos.push(o); }) as never);
});
afterAll(async () => {
  warnSpy.mockRestore();
  infoSpy.mockRestore();
  await svc.close();
  await admin.end();
  await runtime.end();
  await (svc.deps.repo.pool as Pool).end();
});

const ev = (name: string) => events.filter((e) => e.event === name);
const upload = (port: number, mechanicId: string, docType: string, body: Buffer, fileName = 'photo.jpg') =>
  call(port, 'POST', `/v1/documents?mechanicId=${mechanicId}&docType=${docType}&fileName=${encodeURIComponent(fileName)}`, {
    body, headers: actor(mechanicId, 'mechanic'),
  });
const openDoc = (port: number, id: string, adminId: string, action = 'open') =>
  call(port, 'GET', `/v1/documents/${id}?action=${action}`, { headers: actor(adminId, 'admin', '10.8.0.2') });
const docCount = async (mechanicId: string) =>
  Number((await admin.query('SELECT count(*) FROM documents WHERE mechanic_id = $1', [mechanicId])).rows[0].count);
const rowOf = async (id: string) => (await admin.query('SELECT * FROM documents WHERE id = $1', [id])).rows[0];

/** A valid JPEG of exactly `size` bytes (padding in comment segments). */
async function jpegOfSize(size: number): Promise<Buffer> {
  const base = await idImage(1024, 768);
  const segs: Buffer[] = [];
  let remaining = size - base.length;
  while (remaining > 0) {
    let seg = Math.min(remaining, 65537);
    if (remaining - seg > 0 && remaining - seg < 4) seg -= 4;
    const len = Buffer.alloc(2);
    len.writeUInt16BE(seg - 2);
    segs.push(Buffer.concat([Buffer.from([0xff, 0xfe]), len, Buffer.alloc(seg - 4, 0x20)]));
    remaining -= seg;
  }
  return Buffer.concat([base.subarray(0, 2), ...segs, base.subarray(2)]);
}

describe('mTLS: only the API may call the service (PRO-14, task 1)', () => {
  test('no client certificate, or one from a foreign CA: TLS handshake refused', async () => {
    await expect(call(svc.port, 'GET', '/health', { identity: 'none' })).rejects.toThrow();
    await expect(call(svc.port, 'GET', '/health', { identity: 'rogue' })).rejects.toThrow();
  });

  test('IMP-24: our CA and the name "fenak-api" but no matching SAN: refused', async () => {
    const r = await call(svc.port, 'GET', '/health', { identity: 'nosan' });
    expect(r.status).toBe(403);
    expect(r.json().error.code).toBe('CLIENT_NOT_ALLOWED');
  });

  test('a certificate of the same CA that is not the API: 403 and a high-priority event', async () => {
    const r = await call(svc.port, 'GET', '/health', { identity: 'other' });
    expect(r.status).toBe(403);
    expect(r.json().error.code).toBe('CLIENT_NOT_ALLOWED');
    expect(ev('document_service_client_refused').at(-1)).toMatchObject({ clientCn: 'fenak-other', priority: 'high' });
    expect((await call(svc.port, 'GET', '/health')).status).toBe(200);
  });
});

describe('intake pipeline (ITR-DOC-01 – 04, PRO-15)', () => {
  test('TC-DOC-007 / 008 / 011 valid document: approved order, independent hash matches, stored as ciphertext', async () => {
    const m = randomUUID();
    const file = await idImage();
    const r = await upload(svc.port, m, 'ID_FRONT', file, 'id-front.jpg');
    expect(r.status).toBe(201);
    const { id, sha256 } = r.json();
    expect(sha256).toBe(createHash('sha256').update(file).digest('hex')); // TC-DOC-008

    const stored = infos.find((i) => i.event === 'document_stored' && i.documentId === id)!;
    expect(stored.steps).toEqual(['size', 'type', 'dimensions', 'clamav', 'sha256', expect.stringMatching(/^ai:(ok|warning)$/), 'encrypt', 'store', 'hash_record']);
    expect(r.json().aiFindings).toMatchObject({ advisory: true, status: expect.stringMatching(/^(ok|warning)$/) }); // IMP-32

    const hashRow = (await admin.query('SELECT sha256, recorded_at FROM document_hashes WHERE document_id = $1', [id])).rows[0];
    expect(hashRow.sha256).toBe(sha256);
    expect(hashRow.recorded_at).toBeInstanceOf(Date);

    const row = await rowOf(id);
    expect(row.wrapped_key).toMatch(/^vault:v1:/); // wrapped by the OpenBao master key (TD-16)
    expect(row.object_key).toMatch(/^doc\/[0-9a-f-]{36}$/);
    const raw = (await svc.deps.storage.get(row.object_key))!;
    expect(raw.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))).toBe(false); // TC-DOC-011: ciphertext
    expect(raw.includes(file.subarray(200, 264))).toBe(false);
    expect(raw.length).toBe(file.length); // GCM: same length, no key material appended

    const o = await openDoc(svc.port, id, randomUUID());
    expect(o.status).toBe(200);
    expect(o.body.equals(file)).toBe(true);
    expect(o.headers['content-type']).toBe('image/jpeg');
    expect(o.headers['cache-control']).toBe('no-store');
  });

  test('TC-DOC-001 EICAR test file named id.pdf: rejected, nothing stored, event with who/when/file/reason/IP', async () => {
    const m = randomUUID();
    const r = await upload(svc.port, m, 'EXPERIENCE_PROOF', Buffer.from(EICAR), 'id.pdf');
    expect([415, 422]).toContain(r.status);
    expect(await docCount(m)).toBe(0);
    const e = ev('document_rejected').at(-1)!;
    expect(e).toMatchObject({ actorId: m, fileName: 'id.pdf', ip: '10.20.0.5' });
    expect(e.reason).toBeDefined();
  });

  test('TC-DOC-002 EICAR inside an allowed type (PDF page stream): rejected as infected by real ClamAV', async () => {
    const m = randomUUID();
    const r = await upload(svc.port, m, 'EXPERIENCE_PROOF', pdf(EICAR), 'certificate.pdf');
    expect(r.status).toBe(422);
    expect(r.json().error.reason).toBe('malware');
    expect(ev('document_rejected').at(-1)).toMatchObject({ reason: 'malware', priority: 'high', signature: expect.stringMatching(/eicar/i) });
    expect(await docCount(m)).toBe(0);
  });

  test('TC-DOC-003 executable renamed .jpg: refused by the magic-byte check before ClamAV runs', async () => {
    const m = randomUUID();
    const r = await upload(svc.port, m, 'ID_FRONT', Buffer.concat([Buffer.from('MZ\x90\x00\x03\x00\x00\x00'), Buffer.alloc(2000)]), 'licence.jpg');
    expect(r.status).toBe(415);
    const e = ev('document_rejected').at(-1)!;
    expect(e.reason).toBe('type_not_allowed');
    expect(e.steps).not.toContain('clamav');
  });

  test('TC-DOC-004 extension mismatch: decided by real type only', async () => {
    const m = randomUUID();
    const jpgAsPdf = await upload(svc.port, m, 'ID_FRONT', await idImage(), 'id.pdf');
    expect(jpgAsPdf.status).toBe(201);
    expect(jpgAsPdf.json().realType).toBe('jpeg');
    expect((await upload(svc.port, m, 'ID_FRONT', pdf(), 'id.png')).status).toBe(415); // PDF not allowed for an ID image
    expect((await upload(svc.port, m, 'EXPERIENCE_PROOF', pdf(), 'letter.png')).status).toBe(201);
  });

  test('TC-DOC-005 corrupted file: refused, no decoder involved', async () => {
    const m = randomUUID();
    const jpg = await idImage();
    const r = await upload(svc.port, m, 'SELFIE', jpg.subarray(0, jpg.length - 300));
    expect(r.status).toBe(422);
    expect(r.json().error.reason).toBe('corrupted');
  });

  test('TC-DOC-006 size boundary: 10 MB accepted, 10 MB + 1 byte refused (413)', async () => {
    const m = randomUUID();
    const max = 10 * 1024 * 1024;
    expect((await upload(svc.port, m, 'ID_BACK', await jpegOfSize(max))).status).toBe(201);
    const over = await upload(svc.port, m, 'ID_BACK', await jpegOfSize(max + 1));
    expect(over.status).toBe(413);
  });

  test('only the mechanic may upload their own documents', async () => {
    const m = randomUUID();
    const r = await call(svc.port, 'POST', `/v1/documents?mechanicId=${m}&docType=SELFIE`, { body: await idImage(), headers: actor(randomUUID(), 'mechanic') });
    expect(r.status).toBe(403);
    const byAdmin = await call(svc.port, 'POST', `/v1/documents?mechanicId=${m}&docType=SELFIE`, { body: await idImage(), headers: actor(m, 'admin') });
    expect(byAdmin.status).toBe(403);
    const noActor = await call(svc.port, 'POST', `/v1/documents?mechanicId=${m}&docType=SELFIE`, { body: await idImage() });
    expect(noActor.status).toBe(400);
  });
});

describe('fail closed (PRO-19)', () => {
  test('scanner down, keys unavailable, storage failing: refused and nothing recorded', async () => {
    const down = new DevScanner();
    down.down = true;
    const failingStore = new MemoryStorage();
    failingStore.failNext = 'put';
    const cases: [Partial<Running['deps']>, string][] = [
      [{ scanner: down }, 'scanner'],
      [{ keys: new OpenBaoTransit('http://127.0.0.1:1', 'x', 'fenak-documents', 1000) }, 'keys'],
      [{ storage: failingStore }, 'storage'],
    ];
    for (const [over, reason] of cases) {
      const s = await start(over);
      try {
        const m = randomUUID();
        const r = await upload(s.port, m, 'SELFIE', await idImage());
        expect(r.status).toBe(503);
        expect(r.json().error.reason).toBe(reason);
        expect(await docCount(m)).toBe(0);
      } finally {
        await s.close();
        await (s.deps.repo.pool as Pool).end();
      }
    }
  });

  test('keys unavailable on open: 503, the document is not marked as failed', async () => {
    const m = randomUUID();
    const { id } = (await upload(svc.port, m, 'SELFIE', await idImage())).json();
    const s = await start({ keys: new OpenBaoTransit('http://127.0.0.1:1', 'x', 'fenak-documents', 1000) });
    try {
      expect((await openDoc(s.port, id, randomUUID())).status).toBe(503);
      expect((await rowOf(id)).status).toBe('active');
    } finally {
      await s.close();
      await (s.deps.repo.pool as Pool).end();
    }
  });
});

describe('AI worker unreachable (SEC-55, IMP-32: advisory only)', () => {
  test('uploads continue with "unavailable" findings and admins still list and open documents', async () => {
    const m = randomUUID();
    const before = await idImage(1280, 800, 3);
    const { id: earlier } = (await upload(svc.port, m, 'ID_FRONT', before)).json(); // stored while the worker was up
    // Nothing listens on port 1: every AI call fails fast, as when the ai-worker container is stopped.
    const s = await start({ ai: new HttpAiChecker('http://127.0.0.1:1', 'x', 1000) });
    try {
      const during = await idImage(1280, 800, 4);
      const up = await upload(s.port, m, 'ID_BACK', during);
      expect(up.status).toBe(201);
      expect(up.json().aiFindings).toEqual({ status: 'unavailable', advisory: true });
      const a = randomUUID();
      const list = await call(s.port, 'GET', `/v1/documents?mechanicId=${m}`, { headers: actor(a, 'admin', '10.8.0.2') });
      expect(list.status).toBe(200);
      expect(list.json().documents).toHaveLength(2);
      for (const [id, file] of [[earlier, before], [up.json().id, during]] as const) {
        const o = await openDoc(s.port, id, a);
        expect(o.status).toBe(200);
        expect(o.body.equals(file)).toBe(true);
      }
    } finally {
      await s.close();
      await (s.deps.repo.pool as Pool).end();
    }
  });
});

describe('integrity on every open (ITR-DOC-03, SD-24)', () => {
  test('TC-DOC-009 one flipped byte: blocked, marked "integrity_failed", high alert, stays blocked', async () => {
    const m = randomUUID();
    const { id } = (await upload(svc.port, m, 'ID_FRONT', await idImage())).json();
    const row = await rowOf(id);
    const raw = (await svc.deps.storage.get(row.object_key))!;
    raw[500] = raw[500]! ^ 0x01;
    await svc.deps.storage.put(row.object_key, raw, 'application/octet-stream');

    const a = randomUUID();
    const r = await openDoc(svc.port, id, a);
    expect(r.status).toBe(409);
    expect(r.json().error.code).toBe('INTEGRITY_FAILED');
    expect(ev('document_integrity_failed').at(-1)).toMatchObject({ documentId: id, actorId: a, priority: 'high' });
    expect((await rowOf(id)).status).toBe('integrity_failed');
    expect((await openDoc(svc.port, id, a)).status).toBe(409);
    const log = (await admin.query("SELECT action, outcome FROM access_log WHERE document_id = $1 ORDER BY id", [id])).rows;
    expect(log.map((l) => l.action)).toEqual(['upload', 'integrity_failed', 'open']);
  });

  test('TC-DOC-009 replaced file (another document’s ciphertext) and missing file are detected', async () => {
    const m = randomUUID();
    const a = (await upload(svc.port, m, 'ID_FRONT', await idImage(1280, 800, 1))).json().id;
    const b = (await upload(svc.port, m, 'ID_BACK', await idImage(1280, 800, 2))).json().id;
    const ra = await rowOf(a);
    const rb = await rowOf(b);
    await svc.deps.storage.put(ra.object_key, (await svc.deps.storage.get(rb.object_key))!, 'application/octet-stream');
    expect((await openDoc(svc.port, a, randomUUID())).status).toBe(409);
    await svc.deps.storage.delete(rb.object_key);
    expect((await openDoc(svc.port, b, randomUUID())).status).toBe(409);
  });

  test('TC-DOC-010 hash store and access log are append-only for the service role and the owner', async () => {
    const m = randomUUID();
    const { id } = (await upload(svc.port, m, 'SELFIE', await idImage())).json();
    await expect(runtime.query("UPDATE document_hashes SET sha256 = repeat('0', 64) WHERE document_id = $1", [id])).rejects.toThrow(/permission denied/);
    await expect(runtime.query('DELETE FROM document_hashes WHERE document_id = $1', [id])).rejects.toThrow(/permission denied/);
    await expect(runtime.query('DELETE FROM access_log WHERE document_id = $1', [id])).rejects.toThrow(/permission denied/);
    await expect(runtime.query("UPDATE documents SET wrapped_key = 'x' WHERE id = $1", [id])).rejects.toThrow(/permission denied/);
    // even the owner is stopped by the trigger
    await expect(admin.query("UPDATE document_hashes SET sha256 = repeat('0', 64) WHERE document_id = $1", [id])).rejects.toThrow(/append-only/);
    await expect(admin.query('TRUNCATE access_log')).rejects.toThrow(/append-only/);
  });
});

describe('access rules and access log (ITR-DOC-05)', () => {
  test('TC-DOC-014 open, download and delete: one log row and one event each, identifiers only', async () => {
    const m = randomUUID();
    const file = await idImage();
    const { id } = (await upload(svc.port, m, 'ID_FRONT', file)).json();
    const a = randomUUID();
    expect((await openDoc(svc.port, id, a)).status).toBe(200);
    const dl = await openDoc(svc.port, id, a, 'download');
    expect(dl.headers['content-disposition']).toMatch(/^attachment/);
    expect((await call(svc.port, 'DELETE', `/v1/documents/${id}`, { headers: actor(a, 'admin', '10.8.0.2') })).status).toBe(204);

    const log = (await admin.query('SELECT action, outcome, actor_id, client_ip FROM access_log WHERE document_id = $1 ORDER BY id', [id])).rows;
    expect(log.map((l) => l.action)).toEqual(['upload', 'open', 'download', 'delete']);
    expect(log.slice(1).every((l) => l.actor_id === a && l.client_ip === '10.8.0.2')).toBe(true);
    for (const name of ['document_open', 'document_download', 'document_delete']) {
      expect(ev(name).filter((e) => e.documentId === id)).toEqual([expect.objectContaining({ actorId: a, ip: '10.8.0.2' })]);
    }
    // deleted: ciphertext gone, hash and history kept, further opens 404
    expect(await svc.deps.storage.get((await rowOf(id)).object_key)).toBeNull();
    expect((await admin.query('SELECT count(*) FROM document_hashes WHERE document_id = $1', [id])).rows[0].count).toBe('1');
    expect((await openDoc(svc.port, id, a)).status).toBe(404);
  });

  test('mechanics see names and dates only, never content (OQ-14)', async () => {
    const m = randomUUID();
    const { id } = (await upload(svc.port, m, 'ID_FRONT', await idImage())).json();
    expect((await call(svc.port, 'GET', `/v1/documents/${id}`, { headers: actor(m, 'mechanic') })).status).toBe(403);
    const list = await call(svc.port, 'GET', `/v1/documents?mechanicId=${m}`, { headers: actor(m, 'mechanic') });
    expect(list.json().documents).toEqual([expect.objectContaining({ id, doc_type: 'ID_FRONT' })]);
    expect((await call(svc.port, 'GET', `/v1/documents?mechanicId=${randomUUID()}`, { headers: actor(m, 'mechanic') })).status).toBe(403);
  });
});

describe('alert rules (ITR-DOC-06)', () => {
  let docId: string;
  beforeAll(async () => {
    docId = (await upload(svc.port, randomUUID(), 'SELFIE', await idImage())).json().id;
  });

  test('TC-SIEM-001 50 opens in 5 minutes by one admin: exactly one alert, at the 50th', async () => {
    const a = randomUUID();
    for (let i = 1; i <= 51; i++) {
      expect((await openDoc(svc.port, docId, a)).status).toBe(200);
      if (i === 49) expect(ev('bulk_document_access').filter((e) => e.actorId === a)).toHaveLength(0);
    }
    expect(ev('bulk_document_access').filter((e) => e.actorId === a)).toEqual([expect.objectContaining({ count: 50, windowSec: 300, priority: 'high' })]);
  });

  test('TC-SIEM-004 / 005 normal use (10 opens) does not alert; below the fixed threshold never alerts (known limitation)', async () => {
    const a = randomUUID();
    for (let i = 0; i < 10; i++) await openDoc(svc.port, docId, a);
    expect(ev('bulk_document_access').filter((e) => e.actorId === a)).toHaveLength(0);
    expect(ev('unusual_time_document_access').filter((e) => e.actorId === a)).toHaveLength(0);
  });

  test('TC-SIEM-003 an open at 02:00 Cairo time raises the unusual-time alert', async () => {
    const night = await start({ now: () => new Date('2026-12-12T00:00:00Z') }); // 02:00 Cairo
    try {
      const a = randomUUID();
      expect((await openDoc(night.port, docId, a)).status).toBe(200);
      expect(ev('unusual_time_document_access').filter((e) => e.actorId === a)).toEqual([expect.objectContaining({ documentId: docId, priority: 'high' })]);
    } finally {
      await night.close();
      await (night.deps.repo.pool as Pool).end();
    }
  });

  test('TC-SIEM-007 no document content, keys or wrapped keys in any logged event', () => {
    const all = JSON.stringify([...events, ...infos]);
    expect(all).not.toMatch(/vault:v1:/);
    expect(all).not.toMatch(/\/9j\//); // base64 of a JPEG start (FF D8 FF)
    expect(all).not.toMatch(/JVBERi0/); // base64 of "%PDF-"
    expect(all).not.toContain('EICAR-STANDARD');
  });
});

describe('2026-12-12 additions (IMP-25, IMP-27, IMP-29, IMP-32)', () => {
  test('IMP-25: an ID photo below 1,000 px is accepted with a retake warning; 1,000 px and above has none', async () => {
    const m = randomUUID();
    const low = await upload(svc.port, m, 'ID_FRONT', await idImage(1000, 640, 7));
    expect(low.status).toBe(201);
    expect(low.json().warnings).toEqual(['retake_clearer_photo']);
    const ok = await upload(svc.port, m, 'ID_BACK', await idImage(1600, 1000, 8));
    expect(ok.json().warnings).toEqual([]);
    const licence = await upload(svc.port, m, 'DRIVING_LICENCE', await idImage(1000, 640, 9));
    expect(licence.json().warnings).toEqual([]); // the warning is for ID front/back only
  });

  test('IMP-32: AI findings are advisory and the upload continues when the AI worker is down', async () => {
    const down = await start({ ai: { imageQuality: async () => ({ status: 'unavailable', advisory: true }) } });
    try {
      const r = await upload(down.port, randomUUID(), 'SELFIE', await idImage(1200, 1200, 3));
      expect(r.status).toBe(201);
      expect(r.json().aiFindings).toEqual({ status: 'unavailable', advisory: true });
    } finally {
      await down.close();
      await (down.deps.repo.pool as Pool).end();
    }
  });

  test('IMP-27: restore is Super-admin only; without a backup the result is "no_backup"; with one it unblocks', async () => {
    const m = randomUUID();
    const r = await upload(svc.port, m, 'ID_FRONT', await idImage(1280, 800, 11));
    const { id } = r.json();
    const row = await rowOf(id);
    const good = (await svc.deps.storage.get(row.object_key))!;
    const bad = Buffer.from(good);
    bad[100] = bad[100]! ^ 0xff;
    await svc.deps.storage.put(row.object_key, bad, 'application/octet-stream');
    expect((await openDoc(svc.port, id, randomUUID())).status).toBe(409);

    const superAdmin = { ...actor(randomUUID(), 'admin'), 'x-actor-level': 'super_admin' };
    const verifier = await call(svc.port, 'POST', `/v1/documents/${id}/restore`, { headers: { ...actor(randomUUID(), 'admin'), 'x-actor-level': 'verifier' } });
    expect(verifier.status).toBe(403);

    const none = await call(svc.port, 'POST', `/v1/documents/${id}/restore`, { headers: superAdmin });
    expect(none.json()).toEqual({ id, result: 'no_backup' });
    expect((await rowOf(id)).status).toBe('integrity_failed');

    await svc.deps.storage.put(`backup/${row.object_key}`, good, 'application/octet-stream');
    const done = await call(svc.port, 'POST', `/v1/documents/${id}/restore`, { headers: superAdmin });
    expect(done.json()).toEqual({ id, result: 'restored' });
    expect((await rowOf(id)).status).toBe('active');
    expect((await openDoc(svc.port, id, randomUUID())).status).toBe(200);
    const log = (await admin.query("SELECT outcome FROM access_log WHERE document_id = $1 AND action = 'restore' ORDER BY id", [id])).rows;
    expect(log.map((l) => l.outcome)).toEqual(['refused', 'ok']);
    await svc.deps.storage.delete(`backup/${row.object_key}`);
  });

  test('IMP-29: 150 documents opened by one admin within an hour raise exactly one alert', async () => {
    const adminId = randomUUID();
    // Seed 149 earlier opens in the access log, then open once more through the service.
    await admin.query(
      `INSERT INTO access_log (action, outcome, actor_id, actor_role, at) SELECT 'open', 'ok', $1, 'admin', now() - interval '30 minutes' FROM generate_series(1, 149)`,
      [adminId],
    );
    const { id } = (await upload(svc.port, randomUUID(), 'SELFIE', await idImage(900, 900, 12))).json();
    const before = ev('hourly_document_volume').length;
    expect((await openDoc(svc.port, id, adminId)).status).toBe(200);
    expect(ev('hourly_document_volume').length).toBe(before + 1);
    expect(ev('hourly_document_volume').at(-1)).toMatchObject({ actorId: adminId, count: 150, priority: 'high' });
    expect((await openDoc(svc.port, id, adminId)).status).toBe(200); // the 151st does not repeat it
    expect(ev('hourly_document_volume').length).toBe(before + 1);
  });
});
