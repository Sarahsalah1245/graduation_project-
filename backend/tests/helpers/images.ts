import sharp from 'sharp';

/** Synthetic test images (no real photos in the repository). */
export async function jpeg(width = 800, height = 600): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: { r: 200, g: 60, b: 40 } } }).jpeg({ quality: 90 }).toBuffer();
}

export async function png(width = 400, height = 400): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: { r: 20, g: 120, b: 200 } } }).png().toBuffer();
}

/**
 * EXIF APP1 segment with a GPS IFD (GPSLatitudeRef "N", GPSLatitude 30° 2' 0") and a camera Make,
 * built byte by byte so the test does not depend on an EXIF writer.
 */
export function exifWithGps(): Buffer {
  const t = Buffer.alloc(100);
  t.write('II', 0, 'latin1');
  t.writeUInt16LE(42, 2);
  t.writeUInt32LE(8, 4);
  // IFD0 at 8: 2 entries – Make (ASCII) and GPSInfo pointer
  t.writeUInt16LE(2, 8);
  t.writeUInt16LE(0x010f, 10); t.writeUInt16LE(2, 12); t.writeUInt32LE(4, 14); t.write('Cam\0', 18, 'latin1');
  t.writeUInt16LE(0x8825, 22); t.writeUInt16LE(4, 24); t.writeUInt32LE(1, 26); t.writeUInt32LE(38, 30);
  t.writeUInt32LE(0, 34);
  // GPS IFD at 38: 2 entries
  t.writeUInt16LE(2, 38);
  t.writeUInt16LE(0x0001, 40); t.writeUInt16LE(2, 42); t.writeUInt32LE(2, 44); t.write('N\0\0\0', 48, 'latin1');
  t.writeUInt16LE(0x0002, 52); t.writeUInt16LE(5, 54); t.writeUInt32LE(3, 56); t.writeUInt32LE(68, 60);
  t.writeUInt32LE(0, 64);
  // 3 rationals at 68
  [30, 1, 2, 1, 0, 1].forEach((v, i) => t.writeUInt32LE(v, 68 + i * 4));
  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), t.subarray(0, 92)]);
  const len = Buffer.alloc(2);
  len.writeUInt16BE(payload.length + 2);
  return Buffer.concat([Buffer.from([0xff, 0xe1]), len, payload]);
}

/** Inserts segments right after the JPEG SOI marker. */
export function withSegments(jpg: Buffer, ...segments: Buffer[]): Buffer {
  return Buffer.concat([jpg.subarray(0, 2), ...segments, jpg.subarray(2)]);
}

/** COM (comment) segment; the text is kept as-is (used for padding and for embedding test strings). */
export function comment(body: Buffer): Buffer {
  const len = Buffer.alloc(2);
  len.writeUInt16BE(body.length + 2);
  return Buffer.concat([Buffer.from([0xff, 0xfe]), len, body]);
}

/** A valid JPEG of exactly `size` bytes, padded with comment segments. */
export async function jpegOfSize(size: number): Promise<Buffer> {
  const base = await jpeg(400, 400);
  const segs: Buffer[] = [];
  let remaining = size - base.length;
  while (remaining > 0) {
    let seg = Math.min(remaining, 65537); // whole segment incl. 4 header bytes
    if (remaining - seg > 0 && remaining - seg < 4) seg -= 4; // never leave a remainder too small for a segment
    if (seg < 4) throw new Error('cannot pad by fewer than 4 bytes');
    segs.push(comment(Buffer.alloc(seg - 4, 0x20)));
    remaining -= seg;
  }
  const out = withSegments(base, ...segs);
  if (out.length !== size) throw new Error(`padding error: ${out.length} != ${size}`);
  return out;
}
