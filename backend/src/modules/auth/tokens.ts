import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Role } from '@prisma/client';
import { business } from '../../config/business';
import { env } from '../../config/env';
import { prisma } from '../../shared/prisma';
import { redis } from '../../shared/redis';
import { AppError } from '../../shared/errors';
import { securityEvent } from '../../shared/logger';

/**
 * Token model (SEC-02, SEC-09, SD-01):
 *  - access JWT, HS256 only, issuer + audience checked; 15 min; carries sub, role, tv (token version), sid (session)
 *  - separate secret and audience for the admin panel; a token of one audience is refused by the other (BR-29)
 *  - opaque refresh token, stored as SHA-256, rotated on every use; reuse of a rotated token revokes the session
 *  - logout revokes the session id in Redis (TC-SEC-026); password change / suspension bumps tokenVersion
 */
export type Audience = 'fenak-mobile' | 'fenak-admin' | 'fenak-vendor';
export const ISSUER = 'fenak-api';
const ALG = 'HS256' as const;

export interface AccessClaims {
  sub: string;
  role: Role;
  tv: number;
  sid: string;
  aud: Audience;
}

const secretFor = (aud: Audience): string => (aud === 'fenak-admin' ? env.ADMIN_JWT_SECRET : env.JWT_ACCESS_SECRET);
const accessTtl = (aud: Audience): number =>
  aud === 'fenak-admin' ? business.auth.adminAccessTokenTtlSec : business.auth.accessTokenTtlSec;

export function signAccess(c: Omit<AccessClaims, 'aud'>, aud: Audience): string {
  return jwt.sign({ role: c.role, tv: c.tv, sid: c.sid }, secretFor(aud), {
    algorithm: ALG,
    subject: c.sub,
    audience: aud,
    issuer: ISSUER,
    expiresIn: accessTtl(aud),
  });
}

/**
 * Verify an access token for the expected audience. A token that is valid for a different audience
 * is reported as `wrong-audience` so the caller can answer 403 (TC-SEC-006/007) instead of 401.
 */
export function verifyAccess(token: string, expected: Audience): AccessClaims | 'wrong-audience' {
  const auds: Audience[] = ['fenak-mobile', 'fenak-admin', 'fenak-vendor'];
  for (const aud of [expected, ...auds.filter((a) => a !== expected)]) {
    try {
      const p = jwt.verify(token, secretFor(aud), { algorithms: [ALG], audience: aud, issuer: ISSUER }) as jwt.JwtPayload;
      if (aud !== expected) return 'wrong-audience';
      if (typeof p.sub !== 'string' || typeof p.tv !== 'number' || typeof p.sid !== 'string') break;
      return { sub: p.sub, role: p.role as Role, tv: p.tv, sid: p.sid, aud };
    } catch {
      /* try next audience */
    }
  }
  throw new AppError('UNAUTHENTICATED');
}

const sha256 = (s: string): string => crypto.createHash('sha256').update(s).digest('hex');
const newOpaque = (): string => crypto.randomBytes(48).toString('base64url');

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

function refreshExpiry(aud: Audience, sessionStart: Date): Date {
  const now = Date.now();
  if (aud === 'fenak-admin') {
    // 15-min idle (sliding) capped at 8 h absolute from sign-in (SD-04)
    return new Date(Math.min(now + business.auth.adminAccessTokenTtlSec * 1000, sessionStart.getTime() + business.auth.adminMaxSessionSec * 1000));
  }
  return new Date(now + business.auth.refreshTokenTtlSec * 1000);
}

export async function issueSession(user: { id: string; role: Role; tokenVersion: number }, aud: Audience): Promise<TokenPair> {
  const sid = crypto.randomUUID();
  const refreshToken = newOpaque();
  await prisma.refreshToken.create({
    data: { userId: user.id, familyId: sid, tokenHash: sha256(refreshToken), audience: aud, expiresAt: refreshExpiry(aud, new Date()) },
  });
  return { accessToken: signAccess({ sub: user.id, role: user.role, tv: user.tokenVersion, sid }, aud), refreshToken, expiresIn: accessTtl(aud) };
}

export async function rotateRefresh(presented: string, aud: Audience): Promise<TokenPair> {
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(presented) }, include: { user: true } });
  if (!row || row.audience !== aud) throw new AppError('SESSION_EXPIRED');
  if (row.rotatedAt || row.revokedAt) {
    if (row.rotatedAt && !row.revokedAt) {
      // A rotated token was presented again: possible theft. Revoke the whole session (SEC-09).
      await revokeSession(row.familyId);
      securityEvent('refresh_token_reuse', { userId: row.userId, sid: row.familyId });
    }
    throw new AppError('SESSION_EXPIRED');
  }
  if (row.expiresAt <= new Date() || row.user.accountStatus !== 'ACTIVE') throw new AppError('SESSION_EXPIRED');

  const first = await prisma.refreshToken.findFirst({ where: { familyId: row.familyId }, orderBy: { createdAt: 'asc' } });
  const sessionStart = first?.createdAt ?? row.createdAt;
  const next = newOpaque();
  // Conditional update: only one concurrent rotation of the same token can win.
  const { count } = await prisma.refreshToken.updateMany({ where: { id: row.id, rotatedAt: null, revokedAt: null }, data: { rotatedAt: new Date() } });
  if (count !== 1) throw new AppError('SESSION_EXPIRED');
  const expiresAt = refreshExpiry(aud, sessionStart);
  if (expiresAt <= new Date()) throw new AppError('SESSION_EXPIRED');
  await prisma.refreshToken.create({
    data: { userId: row.userId, familyId: row.familyId, tokenHash: sha256(next), audience: aud, expiresAt },
  });
  const u = row.user;
  return {
    accessToken: signAccess({ sub: u.id, role: u.role, tv: u.tokenVersion, sid: row.familyId }, aud),
    refreshToken: next,
    expiresIn: accessTtl(aud),
  };
}

export async function revokeSession(sid: string): Promise<void> {
  await prisma.refreshToken.updateMany({ where: { familyId: sid, revokedAt: null }, data: { revokedAt: new Date() } });
  // Access tokens of this session are refused until they would have expired anyway.
  await redis.set(`revoked-sid:${sid}`, '1', 'EX', Math.max(business.auth.accessTokenTtlSec, business.auth.adminAccessTokenTtlSec));
}

export async function isSessionRevoked(sid: string): Promise<boolean> {
  return (await redis.get(`revoked-sid:${sid}`)) !== null;
}

/** Revoke every session of a user (password change, suspension – SEC-09, SEC-35, SEC-71). */
export async function revokeAllSessions(userId: string): Promise<void> {
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } }),
    prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  await redis.del(`authuser:${userId}`);
}

const REVOKED_USER_TTL = Math.max(business.auth.accessTokenTtlSec, business.auth.adminAccessTokenTtlSec);

/**
 * SD-05: suspension takes effect at once on every API copy. The user id goes on a revoked list in
 * Redis (checked by every request) for the remaining access-token lifetime, and every session is revoked.
 */
export async function revokeUser(userId: string): Promise<void> {
  await redis.set(`revoked-user:${userId}`, '1', 'EX', REVOKED_USER_TTL);
  await revokeAllSessions(userId);
}

/** Lift the revoked-list entry when an account is reactivated (RC-11). */
export const unrevokeUser = (userId: string) => redis.del(`revoked-user:${userId}`);

export async function isUserRevoked(userId: string): Promise<boolean> {
  return (await redis.get(`revoked-user:${userId}`)) !== null;
}
