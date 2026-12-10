import { Router } from 'express';
import { asyncHandler } from '../../shared/http';
import { prisma } from '../../shared/prisma';
import { authenticate, requireRole } from '../auth/guards';

/** M10 admin API. Every route: admin audience + ADMIN role (BR-29, FR-ADM-01). */
export function adminRouter(): Router {
  const r = Router();
  r.use(authenticate('fenak-admin'), requireRole('ADMIN'));

  r.get(
    '/me',
    asyncHandler(async (req, res) => {
      const u = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id }, select: { id: true, firstName: true, lastName: true, adminLevel: true } });
      res.json({ ...u, adminLevel: u.adminLevel?.toLowerCase() });
    }),
  );

  // A-02 dashboard counts (US-042 shell; reports count filled from S12)
  r.get(
    '/dashboard',
    asyncHandler(async (_req, res) => {
      const [pendingVerifications, newReports] = await Promise.all([
        prisma.mechanicProfile.count({ where: { verificationStatus: 'PENDING', submittedAt: { not: null } } }),
        prisma.report.count({ where: { status: 'NEW' } }),
      ]);
      res.json({ pendingVerifications, newReports });
    }),
  );

  return r;
}
