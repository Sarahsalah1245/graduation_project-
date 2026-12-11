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
import type { OtpVerifier } from '../auth/otp';
import { verifyPassword } from '../auth/password';
import { securityEvent, logger } from '../../shared/logger';
import { StorageUnavailableError, type StorageAdapter } from '../../shared/storage';
import type { MalwareScanner } from '../../shared/scanner';
import { fileLink, profilePhotoKey } from '../files/access';
import { processPhoto, readUpload } from '../files/photo-pipeline';

const phoneChangeSchema = z
  .object({ currentPassword: z.string().min(1).max(200), otpToken: z.string().min(1).max(4096) })
  .strict();

const name = z.string().trim().min(1).max(50);
/**
 * Editable profile fields (US-005, BR-05). The schema is strict: role, status, rating, phone, photo
 * reference or a user id in the body are rejected (TC-PRF-005, TC-PRF-006, TC-SEC-013). The phone
 * changes only through POST /v1/me/phone (GAP-31) and the photo only through PUT /v1/me/photo.
 */
const profileSchema = z
  .object({ firstName: name.optional(), lastName: name.optional(), language: z.enum(['ar', 'en']).optional() })
  .strict()
  .refine((b) => Object.keys(b).length > 0, { message: 'nothing to update' });

/** Own profile for the mobile app (C-17 / M-10): read, edit, photo, privacy section, phone change. */
export function meRouter(otp: OtpVerifier, storage: StorageAdapter, scanner: MalwareScanner): Router {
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

  r.get('/', asyncHandler(async (req, res) => res.json(await ownProfile(req.user!.id))));

  r.patch(
    '/',
    asyncHandler(async (req, res) => {
      const body = parse(profileSchema, req.body);
      await prisma.user.update({ where: { id: req.user!.id }, data: body });
      if (body.language) await invalidateAuthCache(req.user!.id); // the cached auth view carries the language
      res.json(await ownProfile(req.user!.id));
    }),
  );

  /**
   * Profile photo (US-005 AC2, TC-PRF-003/004, TC-FILE-001/002). Raw image body (JPG, PNG or WebP).
   * Order: pipeline -> store the new object -> switch the reference in the database -> delete the old
   * object. A storage failure leaves the previous photo in place; a database failure removes the new
   * object, so no record ever points to a missing file.
   */
  r.put(
    '/photo',
    asyncHandler(async (req, res) => {
      const userId = req.user!.id;
      await limitKey('photo-upload', userId, business.photos.uploadsPerUserPerHour, 3600);
      const raw = await readUpload(req, { userId, kind: 'profile' });
      const photo = await processPhoto(raw, 'profile', scanner, { userId });
      const key = profilePhotoKey(userId);
      try {
        await storage.put(key, photo.body, photo.contentType);
      } catch (e) {
        if (e instanceof StorageUnavailableError) {
          securityEvent('upload_storage_failed', { userId, kind: 'profile' });
          throw new AppError('UPLOAD_UNAVAILABLE');
        }
        throw e;
      }
      let oldKey: string | null;
      try {
        oldKey = await swapPhotoRef(userId, key);
      } catch (e) {
        await storage.delete(key).catch(() => logger.warn({ key }, 'orphan photo object left after a failed update'));
        throw e;
      }
      if (oldKey) await deleteQuietly(storage, oldKey);
      res.json({ photoUrl: fileLink(key, userId), width: photo.width, height: photo.height });
    }),
  );

  r.delete(
    '/photo',
    asyncHandler(async (req, res) => {
      const oldKey = await swapPhotoRef(req.user!.id, null);
      if (oldKey) await deleteQuietly(storage, oldKey);
      res.status(204).end();
    }),
  );

  /** Privacy section of C-17 / M-10 (S3 task 6): the accepted notice versions and whether re-consent is due. */
  r.get(
    '/privacy',
    asyncHandler(async (req, res) => {
      const consents = await prisma.consent.findMany({
        where: { userId: req.user!.id },
        orderBy: { acceptedAt: 'desc' },
        select: { purpose: true, noticeVersion: true, language: true, acceptedAt: true },
      });
      const current = business.auth.consentNoticeVersion;
      const latest = consents.find((c) => c.purpose === 'REGISTRATION');
      res.json({
        currentNoticeVersion: current,
        reconsentRequired: latest?.noticeVersion !== current,
        consents: consents.map((c) => ({ ...c, purpose: c.purpose.toLowerCase() })),
      });
    }),
  );
  return r;
}

async function ownProfile(id: string) {
  const u = await prisma.user.findUniqueOrThrow({
    where: { id },
    select: {
      id: true, role: true, firstName: true, lastName: true, phone: true, language: true, photoRef: true,
      mechanicProfile: { select: { verificationStatus: true, rejectionReason: true } },
      _count: { select: { vehicles: { where: { deletedAt: null } } } },
    },
  });
  return {
    id: u.id,
    role: u.role.toLowerCase(),
    firstName: u.firstName,
    lastName: u.lastName,
    phone: u.phone, // own phone only (C-17)
    language: u.language,
    hasPhoto: !!u.photoRef,
    photoUrl: u.photoRef ? fileLink(u.photoRef, u.id) : null, // short-lived, works only for this user
    ...(u.role === 'CUSTOMER' ? { vehicleCount: u._count.vehicles } : {}), // vehicle gate (BR-10)
    ...(u.mechanicProfile
      ? { verificationStatus: u.mechanicProfile.verificationStatus.toLowerCase(), rejectionReason: u.mechanicProfile.rejectionReason }
      : {}),
  };
}

/** Sets the photo reference under a row lock and returns the previous one (concurrent uploads stay consistent). */
async function swapPhotoRef(userId: string, key: string | null): Promise<string | null> {
  return prisma.$transaction(async (tx) => {
    const [row] = await tx.$queryRaw<{ photoRef: string | null }[]>`SELECT "photoRef" FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
    await tx.user.update({ where: { id: userId }, data: { photoRef: key } });
    return row?.photoRef ?? null;
  });
}

/** Removing a replaced object may fail; that leaves an unreferenced object, never a broken reference. */
async function deleteQuietly(storage: StorageAdapter, key: string) {
  await storage.delete(key).catch(() => logger.warn({ key }, 'old photo object not deleted'));
}
