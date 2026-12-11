import { createHash } from 'node:crypto';
import type { Request } from 'express';
import sharp from 'sharp';
import { business } from '../../config/business';
import { AppError } from '../../shared/errors';
import { securityEvent } from '../../shared/logger';
import { ScannerUnavailableError, type MalwareScanner } from '../../shared/scanner';

/**
 * Photo intake pipeline (OQ-31 / PRO-15 order, GAP-11, SEC-15):
 *   1. size limit            – while receiving, before anything is buffered past the limit
 *   2. real type from magic bytes (the declared Content-Type and file name are ignored)
 *   3. ClamAV                – before anything opens or parses the file; fail closed
 *   4. decode with limits    – dimensions, decompression-bomb guard, decoded format must match step 2
 *   5. re-encode to JPEG     – applies EXIF orientation, then drops all metadata (EXIF, GPS, XMP, ICC text)
 * Every rejection is a security event (S3 task 10: rejected uploads go to the SIEM).
 */
export type PhotoKind = 'profile' | 'request';
type ImageType = 'jpeg' | 'png' | 'webp';

export interface ProcessedPhoto {
  body: Buffer;
  contentType: 'image/jpeg';
  width: number;
  height: number;
  receivedSha256: string;
}

const P = business.photos;

/**
 * Reads the raw request body (step 1). Nothing past the limit is kept. A moderately oversized body is
 * drained so the client receives the 413 instead of a connection reset; past a hard cap (2 × limit) the
 * connection is closed. The NGINX edge (client_max_body_size) caps bodies before they reach the API.
 */
export async function readUpload(req: Request, ctx: { userId: string; kind: PhotoKind }): Promise<Buffer> {
  const hardCap = 2 * P.maxBytes;
  const declared = Number(req.header('content-length') ?? NaN);
  if (Number.isFinite(declared) && declared > hardCap) {
    req.res?.setHeader('Connection', 'close');
    reject(ctx, 'too_large', { bytes: declared });
    throw new AppError('FILE_TOO_LARGE');
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    total += chunk.length;
    if (total <= P.maxBytes) chunks.push(chunk);
    else if (total > hardCap) {
      req.res?.setHeader('Connection', 'close');
      break;
    }
  }
  if (total > P.maxBytes) {
    reject(ctx, 'too_large', { bytes: total });
    throw new AppError('FILE_TOO_LARGE');
  }
  if (total === 0) throw new AppError('VALIDATION_FAILED', [{ field: 'body', issue: 'empty' }]);
  return Buffer.concat(chunks, total);
}

export function sniffImageType(b: Buffer): ImageType | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.length >= 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export async function processPhoto(
  data: Buffer,
  kind: PhotoKind,
  scanner: MalwareScanner,
  ctx: { userId: string },
): Promise<ProcessedPhoto> {
  const rctx = { ...ctx, kind };
  const receivedSha256 = createHash('sha256').update(data).digest('hex');
  if (data.length > P.maxBytes) {
    reject(rctx, 'too_large', { bytes: data.length, sha256: receivedSha256 });
    throw new AppError('FILE_TOO_LARGE');
  }

  const type = sniffImageType(data);
  if (!type) {
    reject(rctx, 'type_not_allowed', { bytes: data.length, sha256: receivedSha256 });
    throw new AppError('UNSUPPORTED_FILE_TYPE');
  }

  let scan;
  try {
    scan = await scanner.scan(data);
  } catch (e) {
    if (e instanceof ScannerUnavailableError) {
      securityEvent('upload_refused_scanner_down', { ...rctx, reason: e.message });
      throw new AppError('UPLOAD_UNAVAILABLE');
    }
    throw e;
  }
  if (!scan.clean) {
    reject(rctx, 'malware', { signature: scan.signature, sha256: receivedSha256 });
    throw new AppError('UPLOAD_REJECTED');
  }

  const opts = { limitInputPixels: P.maxInputPixels, failOn: 'error' as const };
  let meta;
  try {
    meta = await sharp(data, opts).metadata();
  } catch {
    reject(rctx, 'undecodable', { type, sha256: receivedSha256 });
    throw new AppError('UPLOAD_REJECTED');
  }
  if (meta.format !== type) {
    // e.g. a polyglot whose first bytes say JPEG but the decoder sees something else
    reject(rctx, 'type_mismatch', { sniffed: type, decoded: meta.format, sha256: receivedSha256 });
    throw new AppError('UPLOAD_REJECTED');
  }
  if ((meta.pages ?? 1) > 1) {
    reject(rctx, 'animated', { type, sha256: receivedSha256 });
    throw new AppError('UPLOAD_REJECTED');
  }
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  if (Math.min(w, h) < P.minEdgePx) {
    reject(rctx, 'too_small', { width: w, height: h, sha256: receivedSha256 });
    throw new AppError('UPLOAD_REJECTED');
  }

  const edge = P.maxOutputEdgePx[kind];
  let out;
  try {
    // sharp writes no metadata unless asked (no withMetadata/keepExif): EXIF, GPS and XMP are dropped.
    out = await sharp(data, opts)
      .rotate()
      .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: P.jpegQuality, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
  } catch {
    reject(rctx, 'reencode_failed', { type, sha256: receivedSha256 });
    throw new AppError('UPLOAD_REJECTED');
  }
  return { body: out.data, contentType: 'image/jpeg', width: out.info.width, height: out.info.height, receivedSha256 };
}

function reject(ctx: Record<string, unknown>, reason: string, extra: Record<string, unknown>) {
  securityEvent('upload_rejected', { ...ctx, reason, ...extra });
}
