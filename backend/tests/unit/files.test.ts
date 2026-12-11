/**
 * S3 file handling, unit level: photo pipeline (OQ-31, GAP-11), user-bound links (SEC-16), the real
 * clamd client (TD-14) and the real S3-API adapter against Garage (TD-02).
 */
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { business } from '../../src/config/business';
import { AppError } from '../../src/shared/errors';
import { ClamdScanner, DevScanner, ScannerUnavailableError } from '../../src/shared/scanner';
import { createStorage, MemoryStorage } from '../../src/shared/storage';
import { checkLink, fileLink } from '../../src/modules/files/access';
import { processPhoto, sniffImageType } from '../../src/modules/files/photo-pipeline';
import { canonicalVehicle } from '../../src/config/vehicle-catalogue';
import { comment, exifWithGps, jpeg, jpegOfSize, png, withSegments } from '../helpers/images';

const dev = new DevScanner();
const ctx = { userId: randomUUID() };
const code = async (p: Promise<unknown>) => {
  try {
    await p;
    return 'OK';
  } catch (e) {
    return e instanceof AppError ? e.code : (e as Error).message;
  }
};

describe('photo pipeline (OQ-31 order, SEC-15)', () => {
  test('real type from magic bytes only', async () => {
    expect(sniffImageType(await jpeg())).toBe('jpeg');
    expect(sniffImageType(await png())).toBe('png');
    expect(sniffImageType(Buffer.from('MZ\x90\x00 renamed.exe'))).toBeNull();
    expect(sniffImageType(Buffer.from('%PDF-1.4 /JS (app.alert(1))'))).toBeNull();
    expect(sniffImageType(Buffer.from('<svg onload=alert(1)>'))).toBeNull();
  });

  test('TC-SEC-018: renamed executable, script PDF and SVG are refused as types', async () => {
    for (const b of ['MZ\x90\x00\x03', '%PDF-1.7\n/OpenAction /JS', '<svg xmlns="http://www.w3.org/2000/svg"/>']) {
      expect(await code(processPhoto(Buffer.from(b), 'profile', dev, ctx))).toBe('UNSUPPORTED_FILE_TYPE');
    }
  });

  test('TC-SEC-018: JPEG magic bytes followed by junk (polyglot) is rejected', async () => {
    const fake = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('<?php system($_GET[1]); ?>'.repeat(20))]);
    expect(await code(processPhoto(fake, 'profile', dev, ctx))).toBe('UPLOAD_REJECTED');
  });

  test('TC-SEC-018: wrong extension is neutralised – a PNG is re-encoded and stored as JPEG', async () => {
    const out = await processPhoto(await png(), 'profile', dev, ctx);
    expect(sniffImageType(out.body)).toBe('jpeg');
    expect(out.contentType).toBe('image/jpeg');
  });

  test('TC-FILE-005 / TC-SEC-019: EXIF and GPS are removed', async () => {
    const input = withSegments(await jpeg(), exifWithGps());
    const before = await sharp(input).metadata();
    expect(before.exif).toBeDefined(); // the test image really carries EXIF + GPS
    expect(input.includes(Buffer.from('Exif\0\0', 'latin1'))).toBe(true);
    const out = await processPhoto(input, 'request', dev, ctx);
    const after = await sharp(out.body).metadata();
    expect(after.exif).toBeUndefined();
    expect(after.xmp).toBeUndefined();
    expect(out.body.includes(Buffer.from('Exif\0\0', 'latin1'))).toBe(false);
  });

  test('comments are not carried into the stored file', async () => {
    const out = await processPhoto(withSegments(await jpeg(), comment(Buffer.from('secret-note'))), 'profile', dev, ctx);
    expect(out.body.includes(Buffer.from('secret-note'))).toBe(false);
  });

  test('TC-FILE-006: size boundary – at the limit accepted, one byte over refused', async () => {
    const max = business.photos.maxBytes;
    expect(await code(processPhoto(await jpegOfSize(max), 'profile', dev, ctx))).toBe('OK');
    expect(await code(processPhoto(await jpegOfSize(max + 1), 'profile', dev, ctx))).toBe('FILE_TOO_LARGE');
  });

  test('dimension limits: too small refused; large photos are scaled down', async () => {
    expect(await code(processPhoto(await jpeg(150, 600), 'profile', dev, ctx))).toBe('UPLOAD_REJECTED');
    const big = await processPhoto(await jpeg(3000, 2000), 'profile', dev, ctx);
    expect(Math.max(big.width, big.height)).toBe(business.photos.maxOutputEdgePx.profile);
  });

  test('malware found -> rejected; scanner down -> refused (fail closed, PRO-19)', async () => {
    const infected = withSegments(await jpeg(), comment(Buffer.from(DevScanner.EICAR)));
    expect(await code(processPhoto(infected, 'profile', dev, ctx))).toBe('UPLOAD_REJECTED');
    const down = new DevScanner();
    down.down = true;
    expect(await code(processPhoto(await jpeg(), 'profile', down, ctx))).toBe('UPLOAD_UNAVAILABLE');
  });
});

describe('user-bound file links (SEC-16, TC-SEC-036)', () => {
  const key = `profile/${randomUUID()}/${randomUUID()}.jpg`;
  const token = (link: string) => link.split('/').pop()!;

  test('valid for its user until it expires', () => {
    const now = Date.now();
    const t = token(fileLink(key, 'u1', now));
    expect(checkLink(t, 'u1', now)).toEqual({ ok: true, key });
    expect(checkLink(t, 'u1', now + business.photos.linkTtlSec * 1000)).toEqual({ ok: false, reason: 'expired' });
  });

  test('another user cannot use it', () => {
    expect(checkLink(token(fileLink(key, 'u1')), 'u2')).toEqual({ ok: false, reason: 'other_user' });
  });

  test('tampering with the key or expiry breaks the signature', () => {
    const [payload, mac] = token(fileLink(key, 'u1')).split('.');
    const p = JSON.parse(Buffer.from(payload!, 'base64url').toString());
    const forged = Buffer.from(JSON.stringify({ ...p, k: 'documents/someone/id.jpg', e: p.e + 3600 })).toString('base64url');
    expect(checkLink(`${forged}.${mac}`, 'u1')).toEqual({ ok: false, reason: 'bad_signature' });
    expect(checkLink('garbage', 'u1')).toEqual({ ok: false, reason: 'malformed' });
  });
});

describe('vehicle catalogue (OQ-17)', () => {
  test('canonical spelling, unknown pairs refused', () => {
    expect(canonicalVehicle(' toyota ', 'COROLLA')).toEqual({ make: 'Toyota', model: 'Corolla' });
    expect(canonicalVehicle('Toyota', 'Elantra')).toBeNull();
    expect(canonicalVehicle('Tesla', 'Model 3')).toBeNull();
  });
});

describe('real ClamAV (clamd from the compose "clamav" profile)', () => {
  const clamd = new ClamdScanner(process.env.CLAMD_HOST ?? '127.0.0.1', Number(process.env.CLAMD_PORT ?? 53310));
  let up = false;
  beforeAll(async () => {
    up = await clamd.scan(Buffer.from('ping')).then(() => true, () => false);
    if (!up) console.warn('clamd not reachable – start it: docker compose -f infra/docker-compose.dev.yml --profile clamav up -d');
  });

  test('clean image OK, EICAR found', async () => {
    if (!up) throw new Error('clamd is required for this suite (fail-closed scanning must be tested against the real scanner)');
    expect(await clamd.scan(await jpeg())).toEqual({ clean: true });
    const r = await clamd.scan(Buffer.from(DevScanner.EICAR));
    expect(r.clean).toBe(false);
    expect((r as { signature: string }).signature).toMatch(/eicar/i);
  });

  test('unreachable clamd -> ScannerUnavailableError (fail closed)', async () => {
    await expect(new ClamdScanner('127.0.0.1', 1, 2000).scan(Buffer.from('x'))).rejects.toBeInstanceOf(ScannerUnavailableError);
  });
});

describe('S3-API storage adapter against Garage (TD-02)', () => {
  test('put, get, delete; missing object -> null', async () => {
    const s = createStorage();
    expect(s).not.toBeInstanceOf(MemoryStorage);
    const key = `profile/${randomUUID()}/${randomUUID()}.jpg`;
    const body = await jpeg(300, 300);
    await s.put(key, body, 'image/jpeg');
    expect((await s.get(key))?.equals(body)).toBe(true);
    await s.delete(key);
    expect(await s.get(key)).toBeNull();
  });
});
