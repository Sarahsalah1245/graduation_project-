import { Router } from 'express';
import { z } from 'zod';
import { authenticator } from 'otplib';
import { asyncHandler, parse } from '../../shared/http';
import { prisma } from '../../shared/prisma';
import { audit } from '../../shared/audit';
import { AppError } from '../../shared/errors';
import { securityEvent } from '../../shared/logger';
import { publishEvent } from '../../shared/events';
import type { DocumentClient, DocActor } from '../../shared/document-client';
import { authenticate, invalidateAuthCache, requireAdminLevel, requireRole } from '../auth/guards';
import { revokeAllSessions } from '../auth/tokens';
import { generateRecoveryCodes } from '../auth/mfa-recovery';
import { REQUIRED_DOCS } from '../mechanic/routes';

const id = z.string().uuid();
const reasonSchema = z.object({ reason: z.string().trim().min(5).max(300) }).strict();
// RC-04 checklist: the admin confirms each item before approving (A-04).
const approveSchema = z
  .object({
    checklist: z
      .object({ idMatchesSelfie: z.literal(true), idReadable: z.literal(true), licenceValid: z.literal(true), detailsMatchProfile: z.literal(true) })
      .strict(),
  })
  .strict();

/** M10 admin API. Every route: admin audience + ADMIN role (BR-29, FR-ADM-01). */
export function adminRouter(docs: DocumentClient | null): Router {
  const r = Router();
  r.use(authenticate('fenak-admin'), requireRole('ADMIN'));
  const actorOf = (req: { user?: { id: string; adminLevel: string | null }; ip?: string }): DocActor => ({
    id: req.user!.id,
    role: 'admin',
    level: req.user!.adminLevel === 'SUPER_ADMIN' ? 'super_admin' : 'verifier',
    ip: req.ip,
  });

  r.get(
    '/me',
    asyncHandler(async (req, res) => {
      const u = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id }, select: { id: true, firstName: true, lastName: true, adminLevel: true, mfaRecoveryCodes: true } });
      res.json({ id: u.id, firstName: u.firstName, lastName: u.lastName, adminLevel: u.adminLevel?.toLowerCase(), recoveryCodesLeft: u.mfaRecoveryCodes.length });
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

  // ---------------------------------------------------------------- S4: A-03 queue, A-04 review

  r.get(
    '/verifications',
    asyncHandler(async (_req, res) => {
      const rows = await prisma.mechanicProfile.findMany({
        where: { verificationStatus: 'PENDING', submittedAt: { not: null } },
        orderBy: { submittedAt: 'asc' }, // oldest first (S4 task 3)
        include: { user: { select: { firstName: true, lastName: true } }, documents: { select: { aiFindings: true } } },
      });
      res.json({
        queue: rows.map((p) => ({
          mechanicId: p.userId,
          name: `${p.user.firstName} ${p.user.lastName}`,
          submittedAt: p.submittedAt,
          resubmission: p.resubmissionCount > 0,
          assistantWarnings: p.documents.filter((d) => (d.aiFindings as { status?: string } | null)?.status === 'warning').length,
        })),
      });
    }),
  );

  r.get(
    '/verifications/:mechanicId',
    asyncHandler(async (req, res) => {
      const p = await prisma.mechanicProfile.findUnique({
        where: { userId: parse(id, req.params.mechanicId) },
        include: { user: { select: { firstName: true, lastName: true, phone: true, createdAt: true } }, documents: { orderBy: { uploadedAt: 'asc' } } },
      });
      if (!p) throw new AppError('NOT_FOUND');
      const latest = new Map(p.documents.map((d) => [d.docType, d]));
      res.json({
        mechanicId: p.userId,
        profile: { firstName: p.user.firstName, lastName: p.user.lastName, phone: p.user.phone, registeredAt: p.user.createdAt, carMakes: p.carMakes },
        verificationStatus: p.verificationStatus.toLowerCase(),
        submittedAt: p.submittedAt,
        resubmissionCount: p.resubmissionCount,
        // Findings panel (S4A): advisory only – the admin decides (SEC-55, conflict 3).
        documents: [...latest.values()].map((d) => ({ id: d.id, docType: d.docType, uploadedAt: d.uploadedAt, sha256: d.sha256, aiFindings: d.aiFindings })),
        missing: REQUIRED_DOCS.filter((t) => !latest.has(t)),
        checklist: ['idMatchesSelfie', 'idReadable', 'licenceValid', 'detailsMatchProfile'],
      });
    }),
  );

  /** A-04 document viewer: only through the document service (hash-checked, access-logged). */
  r.get(
    '/documents/:docId',
    asyncHandler(async (req, res) => {
      if (!docs) throw new AppError('UPLOAD_UNAVAILABLE');
      const d = await prisma.mechanicDocument.findUnique({ where: { id: parse(id, req.params.docId) } });
      if (!d) throw new AppError('NOT_FOUND');
      const file = await docs.open(d.objectRef, actorOf(req), req.query.action === 'download' ? 'download' : 'open');
      await audit({ actorId: req.user!.id, actorRole: 'ADMIN', action: 'document.viewed', targetType: 'mechanic_document', targetId: d.id, ip: req.ip });
      res.set({ 'Content-Type': file.contentType, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "sandbox; default-src 'none'" });
      res.send(file.body);
    }),
  );

  const decide = (approve: boolean) =>
    asyncHandler(async (req, res) => {
      const mechanicId = parse(id, req.params.mechanicId);
      const body = approve ? parse(approveSchema, req.body) : parse(reasonSchema, req.body);
      const { count } = await prisma.mechanicProfile.updateMany({
        where: { userId: mechanicId, verificationStatus: 'PENDING', submittedAt: { not: null } },
        data: approve
          ? { verificationStatus: 'VERIFIED', decidedAt: new Date(), rejectionReason: null }
          : { verificationStatus: 'REJECTED', decidedAt: new Date(), rejectionReason: (body as { reason: string }).reason },
      });
      if (count !== 1) throw new AppError('CONFLICT'); // already decided by another admin, or not submitted
      await audit({
        actorId: req.user!.id,
        actorRole: 'ADMIN',
        action: approve ? 'verification.approved' : 'verification.rejected',
        targetType: 'mechanic',
        targetId: mechanicId,
        reason: approve ? undefined : (body as { reason: string }).reason,
        details: approve ? { checklist: (body as { checklist: object }).checklist } : undefined,
        ip: req.ip,
      });
      securityEvent(approve ? 'verification_approved' : 'verification_rejected', { adminId: req.user!.id, mechanicId , priority: 'low' });
      await invalidateAuthCache(mechanicId);
      await publishEvent(mechanicId, 'verification:decided', { status: approve ? 'verified' : 'rejected', reason: approve ? null : (body as { reason: string }).reason });
      res.json({ mechanicId, verificationStatus: approve ? 'verified' : 'rejected' });
    });
  r.post('/verifications/:mechanicId/approve', decide(true));
  r.post('/verifications/:mechanicId/reject', decide(false));

  /**
   * IMP-27: integrity-failure restore, Super-admin only. The restore and its result go to the AuditLog;
   * with no matching backup the mechanic is asked to upload that document again.
   */
  r.post(
    '/documents/:docId/restore',
    requireAdminLevel('SUPER_ADMIN'),
    asyncHandler(async (req, res) => {
      if (!docs) throw new AppError('UPLOAD_UNAVAILABLE');
      const d = await prisma.mechanicDocument.findUnique({ where: { id: parse(id, req.params.docId) } });
      if (!d) throw new AppError('NOT_FOUND');
      const out = await docs.restore(d.objectRef, actorOf(req));
      await audit({ actorId: req.user!.id, actorRole: 'ADMIN', action: 'document.restore', targetType: 'mechanic_document', targetId: d.id, details: { result: out.result }, ip: req.ip });
      if (out.result === 'no_backup') {
        await publishEvent(d.mechanicId, 'document:reupload_required', { docType: d.docType });
      }
      res.json({ documentId: d.id, result: out.result, mechanicAskedToReupload: out.result === 'no_backup' });
    }),
  );

  /**
   * IMP-08 "lost phone": another Super-admin resets an admin's MFA (never their own). New TOTP secret and
   * new recovery codes, every session of that admin ended; shown once, to be handed over in person.
   */
  r.post(
    '/admins/:adminId/mfa-reset',
    requireAdminLevel('SUPER_ADMIN'),
    asyncHandler(async (req, res) => {
      const adminId = parse(id, req.params.adminId);
      const { reason } = parse(reasonSchema, req.body);
      if (adminId === req.user!.id) throw new AppError('FORBIDDEN');
      const target = await prisma.user.findUnique({ where: { id: adminId } });
      if (!target || target.role !== 'ADMIN') throw new AppError('NOT_FOUND');
      const mfaSecret = authenticator.generateSecret();
      const recovery = generateRecoveryCodes();
      await prisma.user.update({ where: { id: adminId }, data: { mfaSecret, mfaRecoveryCodes: recovery.hashes, tokenVersion: { increment: 1 } } });
      await revokeAllSessions(adminId);
      await invalidateAuthCache(adminId);
      await audit({ actorId: req.user!.id, actorRole: 'ADMIN', action: 'admin.mfa_reset', targetType: 'user', targetId: adminId, reason, ip: req.ip });
      securityEvent('admin_mfa_reset', { by: req.user!.id, target: adminId, ip: req.ip, priority: 'high' });
      res.json({
        adminId,
        enrolmentUri: authenticator.keyuri(target.phone ?? adminId, 'Fenak Admin', mfaSecret),
        recoveryCodes: recovery.codes,
        note: 'Shown once. Hand over in person; the admin enrols the new authenticator at the next login.',
      });
    }),
  );

  return r;
}
