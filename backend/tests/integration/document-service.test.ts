/**
 * S3A from the API's side: the DocumentClient talks mTLS to the document service container
 * (compose profile "docs"), which stores into the isolated Storage zone, scans with clamd and wraps keys
 * with OpenBao. Start it with: docker compose -f infra/docker-compose.dev.yml --profile clamav --profile docs up -d
 */
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createDocumentClient, DocumentClient } from '../../src/shared/document-client';
import { AppError } from '../../src/shared/errors';
import { jpeg } from '../helpers/images';

const client = createDocumentClient()!;
const certs = `${__dirname}/../../../infra/dev-certs/out`;
const code = (p: Promise<unknown>) => p.then(() => 'OK', (e) => (e instanceof AppError ? e.code : (e as Error).message));

const EICAR = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';
function pdfWith(text: string): Buffer {
  const stream = `<< /Length ${text.length} >>\nstream\n${text}\nendstream`;
  return Buffer.from(`%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>\nendobj\n4 0 obj\n${stream}\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`, 'latin1');
}

beforeAll(async () => {
  if ((await code(client.list(randomUUID(), { id: randomUUID(), role: 'admin' }))) !== 'OK') {
    throw new Error('document service container is not running (compose profile "docs")');
  }
});

test('mechanic uploads through the API client; admin opens the identical file (hash verified by the service)', async () => {
  const mechanicId = randomUUID();
  const file = await jpeg(1280, 960);
  const stored = await client.upload({ mechanicId, docType: 'ID_FRONT', fileName: 'id-front.jpg', body: file, actor: { id: mechanicId, role: 'mechanic', ip: '10.20.0.7' } });
  expect(stored).toMatchObject({ realType: 'jpeg', size: file.length, sha256: createHash('sha256').update(file).digest('hex') });

  const opened = await client.open(stored.id, { id: randomUUID(), role: 'admin', ip: '10.8.0.2' });
  expect(opened.body.equals(file)).toBe(true);
  expect(opened.contentType).toBe('image/jpeg');
  expect(opened.sha256).toBe(stored.sha256);
  expect(await client.list(mechanicId, { id: mechanicId, role: 'mechanic' })).toHaveLength(1);
});

test('service answers become API error codes (malware, wrong type, not allowed, not found)', async () => {
  const m = randomUUID();
  const asMechanic = { id: m, role: 'mechanic' as const };
  expect(await code(client.upload({ mechanicId: m, docType: 'EXPERIENCE_PROOF', body: pdfWith(EICAR), actor: asMechanic }))).toBe('UPLOAD_REJECTED');
  expect(await code(client.upload({ mechanicId: m, docType: 'SELFIE', body: Buffer.from('MZ not an image'), actor: asMechanic }))).toBe('UNSUPPORTED_FILE_TYPE');
  expect(await code(client.open(randomUUID(), asMechanic))).toBe('FORBIDDEN');
  expect(await code(client.open(randomUUID(), { id: randomUUID(), role: 'admin' }))).toBe('NOT_FOUND');
});

test('fail closed: service unreachable -> UPLOAD_UNAVAILABLE', async () => {
  const tls = { cert: readFileSync(`${certs}/api-client.crt`), key: readFileSync(`${certs}/api-client.key`), ca: readFileSync(`${certs}/ca.crt`) };
  const down = new DocumentClient('https://localhost:1', tls, 2000);
  const m = randomUUID();
  expect(await code(down.upload({ mechanicId: m, docType: 'SELFIE', body: await jpeg(800, 800), actor: { id: m, role: 'mechanic' } }))).toBe('UPLOAD_UNAVAILABLE');
});

test('a client certificate that is not the API is refused by the service', async () => {
  const other = new DocumentClient(process.env.DOCUMENT_SERVICE_URL!, {
    cert: readFileSync(`${certs}/other-client.crt`), key: readFileSync(`${certs}/other-client.key`), ca: readFileSync(`${certs}/ca.crt`),
  });
  expect(await code(other.list(randomUUID(), { id: randomUUID(), role: 'admin' }))).toBe('INTERNAL'); // 403 CLIENT_NOT_ALLOWED
});
