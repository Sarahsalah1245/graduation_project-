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
import { limitByDevice, limitByIp, limitKey } from '../../shared/rate-limit';
import {
  ADMIN_REFRESH_COOKIE,
  clearAdminSessionCookies,
  csrfOk,
  readCookie,
  setAdminSessionCookies,
} from '../../shared/cookies';
import { authenticate, invalidateAuthCache } from './guards';
import { clearLockout, lockedFor, recordFailure, recordSuccess } from './lockout';
import { consumeRecoveryCode } from './mfa-recovery';
import { createOtpVerifier, type OtpVerifier } from './otp';
import { hashPassword, passwordAcceptable, verifyPassword } from './password';
import { normaliseEgyptianMobile } from './phone';
import { issueSession, revokeAllSessions, revokeSession, rotateRefresh } from './tokens';

const name = z.string().trim().min(1).max(50);
const phoneField = z.string().trim().min(8).max(20);
const consentSchema = z.object({ accepted: z.literal(true), noticeVersion: z.string().max(20) }).strict();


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
    consent: consentSchema,
  })
  .strict();

/** Google sign-in for customers (RC-01). `profile` is sent only to create the account. */
const socialSchema = z
  .object({
    idToken: z.string().min(1).max(4096),
    profile: z
      .object({ firstName: name, lastName: name, language: z.enum(['ar', 'en']), ageConfirmed: z.literal(true), consent: consentSchema })
      .strict()
      .optional(),
  })
  .strict();
const phoneVerifySchema = z.object({ otpToken: z.string().min(1).max(4096) }).strict();
const resetSchema = z
  .object({ phone: phoneField, otpToken: z.string().min(1).max(4096), newPassword: z.string().min(1).max(200) })
  .strict();

const loginSchema = z.object({ phone: phoneField, password: z.string().min(1).max(200) }).strict();
const refreshSchema = z.object({ refreshToken: z.string().min(20).max(200) }).strict();

/** SD-06: at most 5 phone-token uses per phone number per 10 minutes, on every OTP flow. */
const limitOtpUse = (phone: string) => limitKey('otp-use', phone, business.rateLimits.otpUsesPerPhonePer10Min, 600);
const logoutSchema = z.object({ deviceToken: z.string().max(4096).optional() }).strict();
const deviceSchema = z.object({ token: z.string().min(10).max(4096), platform: z.enum(['android', 'ios']) }).strict();
const adminLoginSchema = z
  .object({
    phone: phoneField,
    password: z.string().min(1).max(200),
    mfaCode: z.string().regex(/^\d{6}$/).optional(),
    // IMP-08: a one-time recovery code instead of the authenticator code (lost phone).
    recoveryCode: z.string().regex(/^[A-Za-z0-9]{4}-?[A-Za-z0-9]{4}-?[A-Za-z0-9]{4}$/).optional(),
  })
  .strict();

function publicUser(u: { id: string; role: string; firstName: string; language: string }, extra: Record<string, unknown> = {}) {
  return { id: u.id, role: u.role.toLowerCase(), firstName: u.firstName, language: u.language, ...extra };
}

export function authRouter(otp: OtpVerifier = createOtpVerifier()): Router {
  const r = Router();

  r.post(
    '/register',
    limitByIp('register', business.rateLimits.registerPerIpPerHour, 3600),
    limitByDevice('register', business.rateLimits.registerPerDevicePerDay, 24 * 3600),
    asyncHandler(async (req, res) => {
      const raw = req.body as Record<string, unknown>;
      if (raw && raw.consent && (raw.consent as { accepted?: unknown }).accepted !== true) throw new AppError('CONSENT_REQUIRED');
      if (raw && 'ageConfirmed' in raw && raw.ageConfirmed !== true) throw new AppError('AGE_REQUIREMENT');
      const body = parse(registerSchema, req.body);
      if (body.consent.noticeVersion !== business.auth.consentNoticeVersion) throw new AppError('CONSENT_REQUIRED');
      const phone = normaliseEgyptianMobile(body.phone);
      if (!phone) throw new AppError('VALIDATION_FAILED', [{ field: 'phone', issue: 'invalid_phone' }]);
      if (!passwordAcceptable(body.password)) throw new AppError('WEAK_PASSWORD');
      await limitOtpUse(phone);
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

  /**
   * Google sign-in, customers only (RC-01, TD-12). Mechanics use phone + password only.
   * First sign-in: without `profile` the app is told to show the registration form (G-04, consent and 18+);
   * with it, the customer account is created. Until the one-time phone OTP the account can do nothing else (SD-02).
   */
  r.post(
    '/social',
    limitByIp('login', business.rateLimits.loginPerIpPerMin, 60),
    asyncHandler(async (req, res) => {
      const raw = req.body as Record<string, unknown>;
      const rawProfile = raw?.profile as Record<string, unknown> | undefined;
      if (rawProfile?.consent && (rawProfile.consent as { accepted?: unknown }).accepted !== true) throw new AppError('CONSENT_REQUIRED');
      if (rawProfile && 'ageConfirmed' in rawProfile && rawProfile.ageConfirmed !== true) throw new AppError('AGE_REQUIREMENT');
      const body = parse(socialSchema, req.body);
      const id = await otp.verifySocial(body.idToken);

      let user = await prisma.user.findUnique({ where: { firebaseUid: id.uid } });
      let status = 200;
      if (!user) {
        if (!body.profile) {
          res.json({ registrationRequired: true, next: 'G-04', provider: id.provider });
          return;
        }
        const p = body.profile;
        if (p.consent.noticeVersion !== business.auth.consentNoticeVersion) throw new AppError('CONSENT_REQUIRED');
        // Same counters as phone registration (SD-06): per IP per hour, per device per day.
        await limitKey('register', `ip:${req.ip}`, business.rateLimits.registerPerIpPerHour, 3600);
        const device = req.header('x-device-id');
        if (device && /^[A-Za-z0-9_-]{8,128}$/.test(device)) {
          await limitKey('register', `dev:${device}`, business.rateLimits.registerPerDevicePerDay, 24 * 3600);
        }
        // Email is optional (RC-01): kept only when verified by the provider and not used by another account.
        const candidate = id.email?.trim().toLowerCase() ?? null; // one spelling per address, whatever the verifier
        const email = candidate && !(await prisma.user.findUnique({ where: { email: candidate } })) ? candidate : null;
        try {
          user = await prisma.$transaction(async (tx) => {
            const u = await tx.user.create({
              data: {
                role: 'CUSTOMER',
                authProvider: 'GOOGLE',
                firebaseUid: id.uid,
                email,
                firstName: p.firstName,
                lastName: p.lastName,
                language: p.language,
              },
            });
            await tx.consent.create({ data: { userId: u.id, noticeVersion: p.consent.noticeVersion, language: p.language } });
            return u;
          });
        } catch (e) {
          if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new AppError('ACCOUNT_EXISTS');
          throw e;
        }
        status = 201;
      }
      if (user.role !== 'CUSTOMER') throw new AppError('INVALID_CREDENTIALS');
      if (user.accountStatus !== 'ACTIVE') throw new AppError('ACCOUNT_SUSPENDED');
      await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
      authEvents.inc({ event: 'login_success' });
      const tokens = await issueSession(user, 'fenak-mobile');
      // Phone OTP once (SD-02), then the vehicle step of registration (OQ-01, C-16).
      const next = user.phoneVerifiedAt ? 'C-01' : 'PHONE_OTP';
      res.status(status).json({ user: publicUser(user, { phoneVerified: !!user.phoneVerifiedAt }), ...tokens, next });
    }),
  );

  /** One-time phone verification of a Google customer (SD-02). Phone unique across accounts (OQ-20). */
  r.post(
    '/phone/verify',
    authenticate('fenak-mobile', { allowUnverifiedPhone: true }),
    asyncHandler(async (req, res) => {
      const body = parse(phoneVerifySchema, req.body);
      const me = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
      if (me.phoneVerifiedAt) throw new AppError('CONFLICT');
      const phone = await otp.verify(body.otpToken);
      await limitOtpUse(phone);
      try {
        await prisma.user.update({ where: { id: me.id }, data: { phone, phoneVerifiedAt: new Date() } });
      } catch (e) {
        // SD-03: the owner of the number, already proven by OTP, learns that an account exists.
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new AppError('ACCOUNT_EXISTS');
        throw e;
      }
      await invalidateAuthCache(me.id);
      await audit({ actorId: me.id, actorRole: me.role, action: 'auth.phone_verified', ip: req.ip });
      res.json({ phoneVerified: true, next: 'C-16' });
    }),
  );

  /**
   * G-06 password reset by phone OTP (RC-02, SEC-38). The response is the same whether or not an account
   * exists. Success signs the account out on every device. Google accounts recover through
   * their provider; admins and vendors never reset here.
   */
  r.post(
    '/password/reset',
    limitByIp('password-reset', business.rateLimits.passwordResetPerIpPerHour, 3600),
    asyncHandler(async (req, res) => {
      const body = parse(resetSchema, req.body);
      const phone = normaliseEgyptianMobile(body.phone);
      if (!phone) throw new AppError('VALIDATION_FAILED', [{ field: 'phone', issue: 'invalid_phone' }]);
      if (!passwordAcceptable(body.newPassword)) throw new AppError('WEAK_PASSWORD');
      await limitOtpUse(phone);
      const verifiedPhone = await otp.verify(body.otpToken);
      if (verifiedPhone !== phone) throw new AppError('PHONE_NOT_VERIFIED');

      const user = await prisma.user.findUnique({ where: { phone } });
      if (user && (user.role === 'CUSTOMER' || user.role === 'MECHANIC')) {
        if (!user.passwordHash) throw new AppError('USE_PROVIDER_SIGN_IN');
        await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(body.newPassword) } });
        await revokeAllSessions(user.id);
        await clearLockout('mobile', phone);
        await audit({ actorId: user.id, actorRole: user.role, action: 'auth.password_reset', ip: req.ip });
      } else if (user) {
        securityEvent('password_reset_refused_role', { ip: req.ip, role: user.role });
      }
      res.json({ status: 'ok', next: 'G-05' });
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
    limitByIp('admin-login', business.rateLimits.adminLoginPerIpPerMin, 60),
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
      if (!body.mfaCode && !body.recoveryCode) throw new AppError('MFA_REQUIRED');
      const mfaOk = body.mfaCode
        ? authenticator.check(body.mfaCode, user.mfaSecret)
        : await consumeRecoveryCode(user.id, body.recoveryCode!);
      if (!mfaOk) {
        await recordFailure('admin', phone, req.ip);
        throw new AppError('INVALID_CREDENTIALS');
      }
      if (body.recoveryCode) {
        securityEvent('admin_recovery_code_used', { userId: user.id, ip: req.ip });
        await audit({ actorId: user.id, actorRole: 'ADMIN', action: 'admin.mfa_recovery_code_used', ip: req.ip });
      }
      if (user.accountStatus !== 'ACTIVE') throw new AppError('ACCOUNT_SUSPENDED');
      await recordSuccess('admin', phone);
      await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
      await audit({ actorId: user.id, actorRole: 'ADMIN', action: 'admin.login', ip: req.ip });
      const tokens = await issueSession(user, 'fenak-admin');
      // TD-13: tokens only in HttpOnly cookies, never in the response body.
      setAdminSessionCookies(res, tokens.accessToken, tokens.refreshToken);
      res.json({ user: { id: user.id, firstName: user.firstName, adminLevel: user.adminLevel?.toLowerCase() }, expiresIn: tokens.expiresIn });
    }),
  );

  /** Sliding 15-min idle session, 8-h maximum (SD-04). Refresh token from its cookie; CSRF checked. */
  r.post(
    '/refresh',
    asyncHandler(async (req, res) => {
      const presented = readCookie(req, ADMIN_REFRESH_COOKIE);
      if (!presented) throw new AppError('SESSION_EXPIRED');
      if (!csrfOk(req)) throw new AppError('CSRF_INVALID');
      const tokens = await rotateRefresh(presented, 'fenak-admin');
      setAdminSessionCookies(res, tokens.accessToken, tokens.refreshToken);
      res.json({ expiresIn: tokens.expiresIn });
    }),
  );

  r.post(
    '/logout',
    authenticate('fenak-admin'),
    asyncHandler(async (req, res) => {
      await revokeSession(req.user!.sid);
      await audit({ actorId: req.user!.id, actorRole: 'ADMIN', action: 'admin.logout', ip: req.ip });
      clearAdminSessionCookies(res);
      res.status(204).end();
    }),
  );

  return r;
}
