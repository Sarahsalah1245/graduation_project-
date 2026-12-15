import request from 'supertest';
import { authenticator } from 'otplib';
import { createApp } from '../../src/app';
import { prisma } from '../../src/shared/prisma';
import { redis } from '../../src/shared/redis';
import { closeEvents } from '../../src/shared/events';
import { hashPassword } from '../../src/modules/auth/password';
import { business } from '../../src/config/business';

export const app = createApp();
export const api = () => request(app);

let seq = 0;
/** Unique Egyptian mobile per call: +2010 + 8 digits. */
export function uniquePhone(): string {
  seq += 1;
  const n = (Date.now() % 1e5) * 1000 + seq;
  return `+2010${String(n).padStart(8, '0').slice(-8)}`;
}

export const PASSWORD = 'Str0ngPass!';
export const NEW_PASSWORD = 'another long phrase 9';

export function registrationBody(over: Record<string, unknown> = {}) {
  const phone = (over.phone as string) ?? uniquePhone();
  return {
    role: 'customer',
    firstName: 'Omar',
    lastName: 'Test',
    phone,
    password: PASSWORD,
    otpToken: `dev-otp:${phone}`,
    language: 'en',
    ageConfirmed: true,
    consent: { accepted: true, noticeVersion: business.auth.consentNoticeVersion },
    ...over,
  };
}

export async function register(over: Record<string, unknown> = {}) {
  const body = registrationBody(over);
  const res = await api().post('/v1/auth/register').send(body);
  return { res, body };
}

export async function createAdmin(level: 'VERIFIER' | 'SUPER_ADMIN' = 'SUPER_ADMIN') {
  const phone = uniquePhone();
  const mfaSecret = authenticator.generateSecret();
  const user = await prisma.user.create({
    data: {
      role: 'ADMIN', adminLevel: level, phone, phoneVerifiedAt: new Date(), passwordHash: await hashPassword(PASSWORD),
      firstName: 'Admin', lastName: 'Test', mfaSecret,
    },
  });
  return { user, phone, mfaSecret, code: () => freshTotp(mfaSecret) };
}

/**
 * A TOTP code that is still valid when the server checks it. The server checks only after bcrypt
 * (~0.3 s in CI), so a code taken in the last seconds of its 30-s step can expire in transit and the
 * login fails at random. Near the end of a step, wait (synchronously, without spinning) for the next one.
 */
export function freshTotp(secret: string): string {
  const remaining = authenticator.timeRemaining();
  if (remaining < 3) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, remaining * 1000 + 50);
  return authenticator.generate(secret);
}

/** Reads the admin session cookies set by a response (TD-13). */
export function adminSession(res: { headers: Record<string, unknown> }) {
  const raw = (res.headers['set-cookie'] as string[] | undefined) ?? [];
  const jar: Record<string, string> = {};
  for (const c of raw) {
    const [pair] = c.split(';');
    const i = pair!.indexOf('=');
    jar[pair!.slice(0, i)] = decodeURIComponent(pair!.slice(i + 1));
  }
  const token = jar['__Host-fenak_admin_at'] ?? '';
  const csrf = jar['__Host-fenak_csrf'] ?? '';
  const cookie = Object.entries(jar)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('; ');
  return { raw, jar, token, csrf, cookie };
}

export async function adminLogin() {
  const a = await createAdmin();
  const res = await api().post('/v1/admin/auth/login').send({ phone: a.phone, password: PASSWORD, mfaCode: a.code() });
  const session = adminSession(res);
  return { ...a, res, token: session.token, session };
}

export async function resetRedis() {
  await redis.flushdb();
}

export async function closeAll() {
  await prisma.$disconnect();
  await redis.quit();
  await closeEvents(); // the real-time publisher opens its own Redis connection on first use
}

/** Empty every table except the append-only audit log and Prisma's migration table (test DB only). */
export async function resetDb() {
  if (!/fenak_test/.test(process.env.DATABASE_URL ?? '')) throw new Error('resetDb only runs against the test database');
  const rows = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT IN ('audit_logs', '_prisma_migrations')`;
  if (rows.length) await prisma.$executeRawUnsafe(`TRUNCATE ${rows.map((r) => `"${r.tablename}"`).join(', ')} CASCADE`);
}
