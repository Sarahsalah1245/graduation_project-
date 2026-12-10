import { Router } from 'express';
import { asyncHandler } from '../../shared/http';
import { prisma } from '../../shared/prisma';
import { authenticate } from '../auth/guards';

/** Own-profile read for the mobile app (C-17 / M-10). Editing arrives in S3 (F-02). */
export function meRouter(): Router {
  const r = Router();
  r.use(authenticate('fenak-mobile'));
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
