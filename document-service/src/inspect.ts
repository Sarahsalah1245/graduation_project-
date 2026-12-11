/**
 * Checks that run BEFORE ClamAV and before anything decodes the file (PRO-15; IT p.4 "before anything
 * opens or parses the file"): real type from magic bytes, structural completeness, and image dimensions
 * read from the JPEG frame header – the image itself is never decoded here, so an image with extreme
 * dimensions is refused without a memory spike (TC-DOC-006). Mechanic documents are never decoded,
 * re-encoded or stripped (PRO-15: that would change the file after hashing).
 */
export type RealType = 'jpeg' | 'pdf';

export type Inspection =
  | { ok: true; type: RealType; width?: number; height?: number }
  | { ok: false; reason: 'type_not_allowed' | 'corrupted' | 'dimensions' };

export function sniff(b: Buffer): RealType | 'png' | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length >= 5 && b.toString('latin1', 0, 5) === '%PDF-') return 'pdf';
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  return null;
}

const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

/** Walks JPEG marker segments up to the frame header; returns its dimensions, or null if malformed. */
export function jpegDimensions(b: Buffer): { width: number; height: number } | null {
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1]!;
    if (marker === 0xff) { i += 1; continue; } // fill byte
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) { i += 2; continue; }
    if (marker === 0xd9 || marker === 0xda) return null; // end or scan before any frame header
    const len = b.readUInt16BE(i + 2);
    if (len < 2 || i + 2 + len > b.length) return null;
    if (SOF.has(marker)) {
      if (len < 7) return null;
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

/** Trailing marker check: a truncated upload is refused (TC-DOC-005). */
function complete(b: Buffer, type: RealType): boolean {
  const tail = b.subarray(Math.max(0, b.length - 1024));
  if (type === 'jpeg') return tail.includes(Buffer.from([0xff, 0xd9]));
  return tail.includes(Buffer.from('%%EOF', 'latin1'));
}

export function inspect(
  b: Buffer,
  allowed: readonly RealType[],
  dims: { minEdgePx: number; maxEdgePx: number; maxPixels: number },
): Inspection {
  const type = sniff(b);
  if (type === null || type === 'png' || !allowed.includes(type)) return { ok: false, reason: 'type_not_allowed' };
  if (!complete(b, type)) return { ok: false, reason: 'corrupted' };
  if (type === 'pdf') return { ok: true, type };
  const d = jpegDimensions(b);
  if (!d || d.width === 0 || d.height === 0) return { ok: false, reason: 'corrupted' };
  if (Math.min(d.width, d.height) < dims.minEdgePx || Math.max(d.width, d.height) > dims.maxEdgePx || d.width * d.height > dims.maxPixels) {
    return { ok: false, reason: 'dimensions' };
  }
  return { ok: true, type, ...d };
}
