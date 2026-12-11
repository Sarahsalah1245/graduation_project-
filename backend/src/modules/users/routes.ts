import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { business } from '../../config/business';
import { audit } from '../../shared/audit';
import { AppError } from '../../shared/errors';
import { asyncHandler, parse } from '../../shared/http';
import { prisma } from '../../shared/prisma';
import { limitKey } from '../../shared/rate-limit';
import { authenticate, invalidateAuthCache } from '../auth/guards';
import { lockedFor, recordFailure, recordSuccess } from '../auth/lockout';
import { createOtpVerifier, type OtpVerifier } from '../auth/otp';
import { verifyPassword } from '../auth/password';

const phoneChangeSchema = z
  .object({ currentPassword: z.string().min(1).max(200), otpToken: z.string().min(1).max(4096) })
  .strict();

/** Own-profile read for the mobile app (C-17 / M-10). Editing arrives in S3 (F-02). */
export function meRouter(otp: OtpVerifier = createOtpVerifier()): Router {
  const r = Router();
  r.use(authenticate('fenak-mobile'));

  /**
   * Phone number change (RC-02, GAP-31): current password + OTP sent to the new number.
   * Wrong passwords count towards the account lockout (SD-06). Phones stay unique across accounts.
   */
  r.post(
    '/phone',
    asyncHandler(async (req, res) => {
      const body = parse(phoneChangeSchema, req.body);
      const me = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
      if (!me.passwordHash || !me.phone) throw new AppError('USE_PROVIDER_SIGN_IN');
      if ((await lockedFor('mobile', me.phone)) > 0) throw new AppError('ACCOUNT_LOCKED');
      if (!(await verifyPassword(body.currentPassword, me.passwordHash))) {
        await recordFailure('mobile', me.phone, req.ip);
        throw new AppError('INVALID_CREDENTIALS');
      }
      await recordSuccess('mobile', me.phone);
      const newPhone = await otp.verify(body.otpToken);
      await limitKey('otp-use', newPhone, business.rateLimits.otpUsesPerPhonePer10Min, 600);
      if (newPhone === me.phone) throw new AppError('CONFLICT');
      try {
        await prisma.user.update({ where: { id: me.id }, data: { phone: newPhone, phoneVerifiedAt: new Date() } });
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new AppError('ACCOUNT_EXISTS');
        throw e;
      }
      await invalidateAuthCache(me.id);
      await audit({ actorId: me.id, actorRole: me.role, action: 'user.phone_changed', ip: req.ip });
      res.json({ phone: newPhone });
    }),
  );

  r.get(
    '/',
    asyncHandler(async (req, res) => {
      const u = await prisma.user.findUniqueOrThrow({
        where: { id: req.user!.id },
        select: {
          id: true, role: true, firstName: true, lastName: true, phone: true, language: true, photoRef: true,
          mechanicProfile: { select: { verificationStatus: true, rejectionReason: true } },
        },
      });
      res.json({
        id: u.id,
        role: u.role.toLowerCase(),
        firstName: u.firstName,
        lastName: u.lastName,
        phone: u.phone, // own phone only (C-17)
        language: u.language,
        hasPhoto: !!u.photoRef,
        ...(u.mechanicProfile
          ? { verificationStatus: u.mechanicProfile.verificationStatus.toLowerCase(), rejectionReason: u.mechanicProfile.rejectionReason }
          : {}),
      });
    }),
  );
  return r;
}
