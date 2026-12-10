import type { NextFunction, Request, Response } from 'express';
import type { AccountStatus, AdminLevel, Role } from '@prisma/client';
import { prisma } from '../../shared/prisma';
import { redis } from '../../shared/redis';
import { AppError } from '../../shared/errors';
import { securityEvent } from '../../shared/logger';
import { authEvents } from '../../shared/metrics';
import { isSessionRevoked, verifyAccess, type Audience } from './tokens';

export interface AuthUser {
  id: string;
  role: Role;
  adminLevel: AdminLevel | null;
  sid: string;
  language: 'ar' | 'en';
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface CachedUser {
  role: Role;
  tokenVersion: number;
  accountStatus: AccountStatus;
  adminLevel: AdminLevel | null;
  language: 'ar' | 'en';
}

async function loadUser(id: string): Promise<CachedUser | null> {
  const key = `authuser:${id}`;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached) as CachedUser;
  const u = await prisma.user.findUnique({
    where: { id },
    select: { role: true, tokenVersion: true, accountStatus: true, adminLevel: true, language: true },
  });
  if (!u) return null;
  await redis.set(key, JSON.stringify(u), 'EX', 60);
  return u;
}

/** Drop the cached auth view of a user after role/status/version changes. */
export const invalidateAuthCache = (id: string) => redis.del(`authuser:${id}`);

const AUDIENCE_ROLES: Record<Audience, Role[]> = {
  'fenak-mobile': ['CUSTOMER', 'MECHANIC'],
  'fenak-admin': ['ADMIN'],
  'fenak-vendor': ['VENDOR'],
};

/**
 * Deny-by-default authentication (SEC-02, SEC-03, NFR-002). Role comes only from the verified token
 * and is re-checked against the database (role, token version, account status, revoked session).
 */
export function authenticate(aud: Audience) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const header = req.header('authorization') ?? '';
      const token = header.startsWith('Bearer ') ? header.slice(7) : '';
      if (!token) throw new AppError('UNAUTHENTICATED');
      let claims;
      try {
        claims = verifyAccess(token, aud);
      } catch (e) {
        authEvents.inc({ event: 'token_rejected' });
        securityEvent('token_rejected', { ip: req.ip, path: req.path });
        throw e;
      }
      if (claims === 'wrong-audience') {
        authEvents.inc({ event: 'forbidden' });
        securityEvent('audience_mismatch', { ip: req.ip, path: req.path, expected: aud });
        throw new AppError('FORBIDDEN');
      }
      const u = await loadUser(claims.sub);
      if (!u || u.tokenVersion !== claims.tv || u.role !== claims.role || (await isSessionRevoked(claims.sid))) {
        securityEvent('token_rejected', { ip: req.ip, path: req.path, reason: 'revoked' });
        throw new AppError('UNAUTHENTICATED');
      }
      if (u.accountStatus !== 'ACTIVE') throw new AppError('ACCOUNT_SUSPENDED');
      if (!AUDIENCE_ROLES[aud].includes(u.role)) throw new AppError('FORBIDDEN');
      req.user = { id: claims.sub, role: u.role, adminLevel: u.adminLevel, sid: claims.sid, language: u.language };
      next();
    } catch (e) {
      next(e);
    }
  };
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      authEvents.inc({ event: 'forbidden' });
      securityEvent('authorization_denied', { userId: req.user?.id, role: req.user?.role, path: req.path, ip: req.ip });
      next(new AppError('FORBIDDEN'));
      return;
    }
    next();
  };
}

export function requireAdminLevel(...levels: AdminLevel[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user?.adminLevel || !levels.includes(req.user.adminLevel)) {
      securityEvent('authorization_denied', { userId: req.user?.id, path: req.path, ip: req.ip });
      next(new AppError('FORBIDDEN'));
      return;
    }
    next();
  };
}
