/** Unit level: pre-scan inspection (no decoding), envelope encryption, alert time rule, configuration. */
import { randomBytes } from 'node:crypto';
import { hashMatches } from '../src/app';
import { isUnusualHour } from '../src/alerts';
import { limits, loadConfig } from '../src/config';
import { inspect, jpegDimensions, sniff } from '../src/inspect';
import { KeysUnavailableError, LocalKeyWrapper, open, seal } from '../src/keys';
import { idImage, pdf } from './helpers';

const jpegOnly = ['jpeg'] as const;

/** Rewrites the frame header of a real JPEG to claim other dimensions (the pixels are not touched). */
function withClaimedSize(jpg: Buffer, width: number, height: number): Buffer {
  const b = Buffer.from(jpg);
  let i = 2;
  while (i < b.length) {
    const m = b[i + 1]!;
    const len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xc2) {
      b.writeUInt16BE(height, i + 5);
      b.writeUInt16BE(width, i + 7);
      return b;
    }
    i += 2 + len;
  }
  throw new Error('no SOF');
}

describe('inspection before ClamAV (PRO-15)', () => {
  test('real type from magic bytes', async () => {
    expect(sniff(await idImage())).toBe('jpeg');
    expect(sniff(pdf())).toBe('pdf');
    expect(sniff(Buffer.from('MZ\x90\x00'))).toBeNull();
  });

  test('dimensions read from the header without decoding', async () => {
    expect(jpegDimensions(await idImage(1280, 800))).toEqual({ width: 1280, height: 800 });
  });

  test('TC-DOC-006 extreme dimensions in a small file are refused from the header alone', async () => {
    const bomb = withClaimedSize(await idImage(800, 800), 60000, 60000);
    expect(bomb.length).toBeLessThan(2_000_000);
    expect(inspect(bomb, jpegOnly, limits)).toEqual({ ok: false, reason: 'dimensions' });
    expect(inspect(await idImage(500, 900), jpegOnly, limits)).toEqual({ ok: false, reason: 'dimensions' }); // below minimum
  });

  test('TC-DOC-005 truncated or random headers are refused', async () => {
    const jpg = await idImage();
    expect(inspect(jpg.subarray(0, jpg.length - 200), jpegOnly, limits)).toEqual({ ok: false, reason: 'corrupted' });
    expect(inspect(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), randomBytes(4000), Buffer.from([0xff, 0xd9])]), jpegOnly, limits))
      .toEqual({ ok: false, reason: 'corrupted' });
    expect(inspect(randomBytes(5000), jpegOnly, limits)).toEqual({ ok: false, reason: 'type_not_allowed' });
    const p = pdf();
    expect(inspect(p.subarray(0, p.length - 10), ['pdf'], limits)).toEqual({ ok: false, reason: 'corrupted' });
  });

  test('TC-DOC-004 the real type must be allowed for the document type; the file name never counts', async () => {
    expect(inspect(pdf(), limits.allowedTypes.ID_FRONT!, limits)).toEqual({ ok: false, reason: 'type_not_allowed' });
    expect(inspect(await idImage(), limits.allowedTypes.EXPERIENCE_PROOF!, limits)).toEqual({ ok: false, reason: 'type_not_allowed' });
    expect(inspect(pdf(), limits.allowedTypes.EXPERIENCE_PROOF!, limits)).toMatchObject({ ok: true, type: 'pdf' });
  });
});

describe('envelope encryption (ITR-DOC-04, TD-16)', () => {
  const wrapper = new LocalKeyWrapper(randomBytes(32));

  test('round trip; ciphertext carries no readable header', async () => {
    const plain = await idImage();
    const s = seal(plain);
    expect(s.ciphertext.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))).toBe(false);
    expect(open(s.ciphertext, s.dek, s.iv, s.tag).equals(plain)).toBe(true);
  });

  test('one flipped byte, a different key or a different tag fails authentication', async () => {
    const s = seal(await idImage());
    const flipped = Buffer.from(s.ciphertext);
    flipped[100] = flipped[100]! ^ 0x01;
    expect(() => open(flipped, s.dek, s.iv, s.tag)).toThrow();
    expect(() => open(s.ciphertext, randomBytes(32), s.iv, s.tag)).toThrow();
    expect(() => open(s.ciphertext, s.dek, s.iv, seal(Buffer.from('x')).tag)).toThrow();
  });

  test('TC-DOC-012 (unit) a wrapped key is useless without the master key', async () => {
    const dek = randomBytes(32);
    const wrapped = await wrapper.wrap(dek);
    expect(wrapped).not.toContain(dek.toString('base64'));
    expect((await wrapper.unwrap(wrapped)).equals(dek)).toBe(true);
    await expect(new LocalKeyWrapper(randomBytes(32)).unwrap(wrapped)).rejects.toBeInstanceOf(KeysUnavailableError);
  });

  test('hash comparison', () => {
    const b = Buffer.from('abc');
    expect(hashMatches(b, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')).toBe(true);
    expect(hashMatches(b, '0'.repeat(64))).toBe(false);
    expect(hashMatches(b, 'zz')).toBe(false);
  });
});

describe('alert time rule (GAP-36)', () => {
  test('00:00 – 05:59 Cairo time is unusual', () => {
    // Cairo is UTC+2 in December
    expect(isUnusualHour(new Date('2026-12-11T22:00:00Z'))).toBe(true); // 00:00 Cairo
    expect(isUnusualHour(new Date('2026-12-12T03:59:00Z'))).toBe(true); // 05:59
    expect(isUnusualHour(new Date('2026-12-12T04:00:00Z'))).toBe(false); // 06:00
    expect(isUnusualHour(new Date('2026-12-11T12:00:00Z'))).toBe(false); // 14:00
  });
});

describe('configuration fails safe', () => {
  test('production refuses the local key wrapper and the dev scanner', () => {
    const base = { ...process.env, NODE_ENV: 'production' };
    expect(() => loadConfig({ ...base, KEY_PROVIDER: 'local', LOCAL_MASTER_KEY: randomBytes(32).toString('base64') })).toThrow(/not allowed in production/);
    expect(() => loadConfig({ ...base, MALWARE_SCANNER: 'dev' })).toThrow(/not allowed in production/);
  });
});
