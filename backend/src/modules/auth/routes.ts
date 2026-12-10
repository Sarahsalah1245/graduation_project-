import { Router } from 'express';
import { z } from 'zod';
import { authenticator } from 'otplib';
import { Prisma } from '@prisma/client';
import { business } from '../../config/business';
import { audit } from '../../shared/audit';
import { AppError } from '../../shared/errors';
import { asyncHandler, parse } from '../../shared/http';
import { securityEvent } from '../../shared/logger';
import { authEvents } from '../../shared/metrics';
import { prisma } from '../../shared/prisma';
import { limitByIp } from '../../shared/rate-limit';
import { authenticate } from './guards';
import { lockedFor, recordFailure, recordSuccess } from './lockout';
import { createOtpVerifier, type OtpVerifier } from './otp';
import { hashPassword, passwordAcceptable, verifyPassword } from './password';
import { normaliseEgyptianMobile } from './phone';
import { issueSession, revokeSession, rotateRefresh } from './tokens';

const name = z.string().trim().min(1).max(50);
const phoneField = z.string().trim().min(8).max(20);

/** G-04 registration (FR-AUTH-01/02, US-001, US-002, US-006). Strict: unknown fields rejected (SEC-13). */
const registerSchema = z
  .object({
    role: z.enum(['customer', 'mechanic']), // vendors register through the vendor portal (S11); never admin
    firstName: name,
    lastName: name,
    phone: phoneField,
    password: z.string().min(1).max(200),
    otpToken: z.string().min(1).max(4096),
    language: z.enum(['ar', 'en']),
    ageConfirmed: z.literal(true), // explicit 18+ attestation (RC-01, IMP-06)
    consent: z.object({ accepted: z.literal(true), noticeVersion: z.string().max(20) }).strict(),
  })
  .strict();

const loginSchema = z.object({ phone: phoneField, password: z.string().min(1).max(200) }).strict();
const refreshSchema = z.object({ refreshToken: z.string().min(20).max(200) }).strict();
const logoutSchema = z.object({ deviceToken: z.string().max(4096).optional() }).strict();
const deviceSchema = z.object({ token: z.string().min(10).max(4096), platform: z.enum(['android', 'ios']) }).strict();
const adminLoginSchema = z
  .object({ phone: phoneField, password: z.string().min(1).max(200), mfaCode: z.string().regex(/^\d{6}$/).optional() })
  .strict();

function publicUser(u: { id: string; role: string; firstName: string; language: string }, extra: Record<string, unknown> = {}) {
  return { id: u.id, role: u.role.toLowerCase(), firstName: u.firstName, language: u.language, ...extra };
}

export function authRouter(otp: OtpVerifier = createOtpVerifier()): Router {
  const r = Router();

  r.post(
    '/register',
    limitByIp('register', business.rateLimits.registerPerIpPerHour, 3600),
    asyncHandler(async (req, res) => {
      const raw = req.body as Record<string, unknown>;
      if (raw && raw.consent && (raw.consent as { accepted?: unknown }).accepted !== true) throw new AppError('CONSENT_REQUIRED');
      if (raw && 'ageConfirmed' in raw && raw.ageConfirmed !== true) throw new AppError('AGE_REQUIREMENT');
      const body = parse(registerSchema, req.body);
      if (body.consent.noticeVersion !== business.auth.consentNoticeVersion) throw new AppError('CONSENT_REQUIRED');
      const phone = normaliseEgyptianMobile(body.phone);
      if (!phone) throw new AppError('VALIDATION_FAILED', [{ field: 'phone', issue: 'invalid_phone' }]);
      if (!passwordAcceptable(body.password)) throw new AppError('WEAK_PASSWORD');
      const verifiedPhone = await otp.verify(body.otpToken);
      if (verifiedPhone !== phone) throw new AppError('PHONE_NOT_VERIFIED');

      const passwordHash = await hashPassword(body.password);
      const role = body.role === 'customer' ? 'CUSTOMER' : 'MECHANIC';
      let user;
      try {
        // One transaction: User + Consent (+ MechanicProfile Pending). No partial account (TC-AUTH-006).
        user = await prisma.$transaction(async (tx) => {
          const u = await tx.user.create({
            data: {
              role,
              phone,
              phoneVerifiedAt: new Date(),
              passwordHash,
              firstName: body.firstName,
              lastName: body.lastName,
              language: body.language,
            },
          });
          await tx.consent.create({ data: { userId: u.id, noticeVersion: body.consent.noticeVersion, language: body.language } });
          if (role === 'MECHANIC') await tx.mechanicProfile.create({ data: { userId: u.id } });
          return u;
        });
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new AppError('ACCOUNT_EXISTS');
        throw e;
      }
      const tokens = await issueSession(user, 'fenak-mobile');
      // Routing hint (TC-AUTH-002 / 009): customer -> C-16 add vehicle; mechanic -> M-02 documents.
      const next = role === 'CUSTOMER' ? 'C-16' : 'M-02';
      res.status(201).json({ user: publicUser(user, role === 'MECHANIC' ? { verificationStatus: 'pending' } : {}), ...tokens, next });
    }),
  );

  r.post(
    '/login',
    limitByIp('login', business.rateLimits.loginPerIpPerMin, 60),
    asyncHandler(async (req, res) => {
      const body = parse(loginSchema, req.body);
      const phone = normaliseEgyptianMobile(body.phone) ?? `invalid:${body.phone}`;
      if ((await lockedFor('mobile', phone)) > 0) {
        securityEvent('login_while_locked', { ip: req.ip });
        throw new AppError('ACCOUNT_LOCKED');
      }
      const user = await prisma.user.findUnique({ where: { phone }, include: { mechanicProfile: true } });
      const ok = await verifyPassword(body.password, user?.passwordHash);
      // Admins and vendors never log in through the mobile endpoint (BR-29, SEC-71). Same generic error.
      if (!ok || !user || (user.role !== 'CUSTOMER' && user.role !== 'MECHANIC')) {
        if (ok && user) securityEvent('role_mismatch_login', { ip: req.ip, role: user.role });
        await recordFailure('mobile', phone, req.ip);
        throw new AppError('INVALID_CREDENTIALS');
      }
      if (user.accountStatus !== 'ACTIVE') throw new AppError('ACCOUNT_SUSPENDED');
      await recordSuccess('mobile', phone);
      await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
      authEvents.inc({ event: 'login_success' });
      const tokens = await issueSession(user, 'fenak-mobile');
      const extra: Record<string, unknown> = {};
      let next = 'C-01';
      if (user.role === 'MECHANIC') {
        const p = user.mechanicProfile;
        extra.verificationStatus = p?.verificationStatus.toLowerCase();
        if (p?.verificationStatus === 'REJECTED') extra.rejectionReason = p.rejectionReason;
        // TC-AUTH-014: Verified -> M-03; Pending / Rejected -> M-01
        next = p?.verificationStatus === 'VERIFIED' ? 'M-03' : 'M-01';
      }
      res.json({ user: publicUser(user, extra), ...tokens, next });
    }),
  );

  r.post(
    '/refresh',
    asyncHandler(async (req, res) => {
      const { refreshToken } = parse(refreshSchema, req.body);
      res.json(await rotateRefresh(refreshToken, 'fenak-mobile'));
    }),
  );

  r.post(
    '/logout',
    authenticate('fenak-mobile'),
    asyncHandler(async (req, res) => {
      const body = parse(logoutSchema, req.body ?? {});
      await revokeSession(req.user!.sid);
      // GAP-03: the device stops receiving pushes for this account (TC-E2E-09).
      if (body.deviceToken) await prisma.deviceToken.deleteMany({ where: { token: body.deviceToken, userId: req.user!.id } });
      res.status(204).end();
    }),
  );

  r.post(
    '/device-tokens',
    authenticate('fenak-mobile'),
    asyncHandler(async (req, res) => {
      const body = parse(deviceSchema, req.body);
      // A token belongs to one account at a time: re-registering on another login moves it.
      await prisma.deviceToken.upsert({
        where: { token: body.token },
        create: { token: body.token, platform: body.platform, userId: req.user!.id },
        update: { userId: req.user!.id, platform: body.platform, lastSeenAt: new Date() },
      });
      res.status(204).end();
    }),
  );

  return r;
}

/** A-01 admin login: password + TOTP (SD-04), separate audience, 30-min lockout + alert (SD-06). */
export function adminAuthRouter(): Router {
  const r = Router();

  r.post(
    '/login',
    limitByIp('admin-login', 10, 60),
    asyncHandler(async (req, res) => {
      const body = parse(adminLoginSchema, req.body);
      const phone = normaliseEgyptianMobile(body.phone) ?? `invalid:${body.phone}`;
      if ((await lockedFor('admin', phone)) > 0) throw new AppError('ACCOUNT_LOCKED');
      const user = await prisma.user.findUnique({ where: { phone } });
      const ok = await verifyPassword(body.password, user?.passwordHash);
      if (!ok || !user || user.role !== 'ADMIN') {
        await recordFailure('admin', phone, req.ip);
        throw new AppError('INVALID_CREDENTIALS');
      }
      if (!user.mfaSecret) throw new AppError('INVALID_CREDENTIALS'); // admins without MFA cannot log in
      if (!body.mfaCode) throw new AppError('MFA_REQUIRED');
      if (!authenticator.check(body.mfaCode, user.mfaSecret)) {
        await recordFailure('admin', phone, req.ip);
        throw new AppError('INVALID_CREDENTIALS');
      }
      if (user.accountStatus !== 'ACTIVE') throw new AppError('ACCOUNT_SUSPENDED');
      await recordSuccess('admin', phone);
      await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
      await audit({ actorId: user.id, actorRole: 'ADMIN', action: 'admin.login', ip: req.ip });
      const tokens = await issueSession(user, 'fenak-admin');
      res.json({ user: { id: user.id, firstName: user.firstName, adminLevel: user.adminLevel?.toLowerCase() }, ...tokens });
    }),
  );

  r.post(
    '/refresh',
    asyncHandler(async (req, res) => {
      const { refreshToken } = parse(refreshSchema, req.body);
      res.json(await rotateRefresh(refreshToken, 'fenak-admin'));
    }),
  );

  r.post(
    '/logout',
    authenticate('fenak-admin'),
    asyncHandler(async (req, res) => {
      await revokeSession(req.user!.sid);
      await audit({ actorId: req.user!.id, actorRole: 'ADMIN', action: 'admin.logout', ip: req.ip });
      res.status(204).end();
    }),
  );

  return r;
}
