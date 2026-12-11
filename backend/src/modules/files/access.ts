import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Role } from '@prisma/client';
import { business } from '../../config/business';
import { env } from '../../config/env';
import { prisma } from '../../shared/prisma';

/**
 * Object keys and read access for photos (S3 task 1: per-category access control, SEC-16).
 *   profile/<userId>/<uuid>.jpg     – the owner; a mechanic's photo also to customers the mechanic
 *                                     is offered to or assigned to (OQ-05 / INC-16). Customers'
 *                                     photos are never shown to mechanics (they see the first name only).
 *   request/<requestId>/<uuid>.jpg  – the request's customer and the offered or assigned mechanic
 *                                     (TC-FILE-003); the key must belong to a RequestPhoto row.
 * Mechanic documents have no key here: they live only in the document service (S3A, INC-20).
 * Admin access to request photos comes only from a report, with a reason (SD-10, S12).
 */
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const PROFILE_KEY = new RegExp(`^profile/(${UUID})/${UUID}\\.jpg$`);
const REQUEST_KEY = new RegExp(`^request/(${UUID})/${UUID}\\.jpg$`);

export const profilePhotoKey = (userId: string) => `profile/${userId}/${randomUUID()}.jpg`;
export const requestPhotoKey = (requestId: string) => `request/${requestId}/${randomUUID()}.jpg`;

const OPEN_OFFER = ['PENDING', 'ACCEPTED'] as const;

export async function canRead(user: { id: string; role: Role }, key: string): Promise<boolean> {
  const profile = PROFILE_KEY.exec(key);
  if (profile) {
    const ownerId = profile[1]!;
    const owner = await prisma.user.findUnique({ where: { id: ownerId }, select: { photoRef: true, role: true } });
    if (!owner || owner.photoRef !== key) return false; // only the current photo, never an old key
    if (ownerId === user.id) return true;
    if (owner.role !== 'MECHANIC' || user.role !== 'CUSTOMER') return false;
    const link = await prisma.serviceRequest.findFirst({
      where: {
        customerId: user.id,
        OR: [{ assignedMechanicId: ownerId }, { offers: { some: { mechanicId: ownerId, status: { in: [...OPEN_OFFER] } } } }],
      },
      select: { id: true },
    });
    return !!link;
  }
  const req = REQUEST_KEY.exec(key);
  if (req) {
    const requestId = req[1]!;
    const photo = await prisma.requestPhoto.findFirst({
      where: { requestId, objectRef: key },
      select: { request: { select: { customerId: true, assignedMechanicId: true } } },
    });
    if (!photo) return false;
    const r = photo.request;
    if (r.customerId === user.id || r.assignedMechanicId === user.id) return true;
    if (user.role !== 'MECHANIC') return false;
    const offer = await prisma.requestOffer.findFirst({
      where: { requestId, mechanicId: user.id, status: { in: [...OPEN_OFFER] } },
      select: { id: true },
    });
    return !!offer;
  }
  return false;
}

/**
 * Short-lived link bound to one user (TC-SEC-036): `<payload>.<hmac>`; payload = base64url JSON
 * { k: key, u: userId, e: expiry }. The link only works with that user's own access token, and access
 * is checked again when it is used.
 */
export function fileLink(key: string, userId: string, nowMs = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ k: key, u: userId, e: Math.floor(nowMs / 1000) + business.photos.linkTtlSec })).toString('base64url');
  return `/v1/files/${payload}.${sign(payload)}`;
}

export type LinkCheck = { ok: true; key: string } | { ok: false; reason: 'malformed' | 'bad_signature' | 'expired' | 'other_user' };

export function checkLink(token: string, userId: string, nowMs = Date.now()): LinkCheck {
  const [payload, mac, extra] = token.split('.');
  if (!payload || !mac || extra !== undefined) return { ok: false, reason: 'malformed' };
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { ok: false, reason: 'bad_signature' };
  let p: { k?: unknown; u?: unknown; e?: unknown };
  try {
    p = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, reason: 'malformed' };
  }
  if (typeof p.k !== 'string' || typeof p.u !== 'string' || typeof p.e !== 'number') return { ok: false, reason: 'malformed' };
  if (p.e <= Math.floor(nowMs / 1000)) return { ok: false, reason: 'expired' };
  if (p.u !== userId) return { ok: false, reason: 'other_user' };
  return { ok: true, key: p.k };
}

function sign(payload: string): string {
  return createHmac('sha256', env.FILE_LINK_SECRET).update(`fenak-file-link:${payload}`).digest('base64url');
}
