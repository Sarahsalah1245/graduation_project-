import { securityEvent } from './logger';
import crypto from 'node:crypto';
import type { CookieOptions, Request, Response } from 'express';

/**
 * Admin panel session cookies (TD-13): HttpOnly, Secure, SameSite=Strict, never readable by scripts,
 * never in localStorage. `__Host-` prefix: browser enforces Secure, Path=/ and no Domain.
 * The CSRF cookie is readable by the admin web app, which echoes it in X-CSRF-Token (double submit).
 * Session cookies only (no Max-Age): admins never stay logged in (SD-04).
 */
export const ADMIN_ACCESS_COOKIE = '__Host-fenak_admin_at';
export const ADMIN_REFRESH_COOKIE = '__Host-fenak_admin_rt';
export const CSRF_COOKIE = '__Host-fenak_csrf';
export const CSRF_HEADER = 'x-csrf-token';

const base: CookieOptions = { secure: true, sameSite: 'strict', path: '/' };

/**
 * Minimal Cookie header parser (no extra dependency). IMP-15: a malformed value, or the same name sent
 * more than once (cookie tossing: a planted second cookie must never win), counts as no cookie at all.
 */
export function readCookie(req: Request, name: string): string | undefined {
  const values: string[] = [];
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) values.push(part.slice(i + 1).trim());
  }
  if (values.length !== 1) {
    if (values.length > 1) securityEvent('duplicate_cookie', { cookie: name, ip: req.ip });
    return undefined;
  }
  try {
    return decodeURIComponent(values[0]!);
  } catch {
    return undefined;
  }
}

export function setAdminSessionCookies(res: Response, accessToken: string, refreshToken: string): void {
  res.cookie(ADMIN_ACCESS_COOKIE, accessToken, { ...base, httpOnly: true });
  res.cookie(ADMIN_REFRESH_COOKIE, refreshToken, { ...base, httpOnly: true });
  res.cookie(CSRF_COOKIE, crypto.randomBytes(32).toString('base64url'), { ...base, httpOnly: false });
}

export function clearAdminSessionCookies(res: Response): void {
  for (const name of [ADMIN_ACCESS_COOKIE, ADMIN_REFRESH_COOKIE]) res.clearCookie(name, { ...base, httpOnly: true });
  res.clearCookie(CSRF_COOKIE, { ...base, httpOnly: false });
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Double-submit check: header must equal the CSRF cookie (constant-time compare). */
export function csrfOk(req: Request): boolean {
  if (SAFE_METHODS.has(req.method)) return true;
  const cookie = readCookie(req, CSRF_COOKIE);
  const header = req.header(CSRF_HEADER);
  if (!cookie || !header) return false;
  const a = Buffer.from(cookie);
  const b = Buffer.from(header);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
