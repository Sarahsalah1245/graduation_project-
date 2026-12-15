import { Router } from 'express';
import type { AccountStatus, Prisma, RejectionCode, Role, VerificationStatus } from '@prisma/client';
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
import { business } from '../../config/business';
import { identityOption, missingDocs } from '../mechanic/routes';

const id = z.string().uuid();
const reasonSchema = z.object({ reason: z.string().trim().min(5).max(300) }).strict();
// RC-04 checklist: the admin confirms each item before approving (A-04).
const legacyApproveSchema = z
  .object({
    checklist: z
      .object({ idMatchesSelfie: z.literal(true), idReadable: z.literal(true), licenceValid: z.literal(true), detailsMatchProfile: z.literal(true) })
      .strict(),
  })
  .strict();
// RC-04 checklist on A-04 (S4): every item confirmed; the experience proof is judged only if given.
export const RC04_CHECKLIST = [
  'idReadableNotExpired',
  'nationalIdConsistent',
  'nameMatchesProfile',
  'selfieMatchesId',
  'noDuplicateDocument',
  'noUnresolvedTamperingWarning',
] as const;
const rc04ApproveSchema = z
  .object({
    checklist: z
      .object({
        idReadableNotExpired: z.literal(true),
        nationalIdConsistent: z.literal(true),
        nameMatchesProfile: z.literal(true),
        selfieMatchesId: z.literal(true),
        noDuplicateDocument: z.literal(true),
        noUnresolvedTamperingWarning: z.literal(true),
        experienceProof: z.enum(['plausible', 'not_provided']),
      })
      .strict(),
  })
  .strict();
const approveSchema = z.union([legacyApproveSchema, rc04ApproveSchema]);

export const REJECTION_CODES = ['unreadable_blurry', 'expired', 'name_mismatch', 'face_mismatch', 'suspected_tampering', 'duplicate_document', 'missing_document', 'other'] as const;
const NEEDS_FAILED_DOCS = new Set(['unreadable_blurry', 'expired', 'name_mismatch', 'face_mismatch']);
const DOC_TYPES = ['ID_FRONT', 'ID_BACK', 'DRIVING_LICENCE', 'SELFIE', 'EXPERIENCE_PROOF'] as const;
// RC-04 rejection: a fixed reason; "other" needs a note; document problems name the documents to re-upload.
const rc04RejectSchema = z
  .object({
    reasonCode: z.enum(REJECTION_CODES),
    note: z.string().trim().min(5).max(300).optional(),
    failedDocTypes: z.array(z.enum(DOC_TYPES)).max(DOC_TYPES.length).optional(),
  })
  .strict()
  .superRefine((b, ctx) => {
    if (b.reasonCode === 'other' && !b.note) ctx.addIssue({ code: 'custom', path: ['note'], message: 'required' });
    if (NEEDS_FAILED_DOCS.has(b.reasonCode) && !b.failedDocTypes?.length) ctx.addIssue({ code: 'custom', path: ['failedDocTypes'], message: 'required' });
    if (b.failedDocTypes && new Set(b.failedDocTypes).size !== b.failedDocTypes.length) ctx.addIssue({ code: 'custom', path: ['failedDocTypes'], message: 'duplicate' });
  });
const rejectSchema = z.union([reasonSchema, rc04RejectSchema]);

const usersQuery = z
  .object({
    q: z.string().trim().max(60).optional(),
    role: z.enum(['customer', 'mechanic', 'vendor', 'admin']).optional(),
    status: z.enum(['active', 'suspended', 'deleted']).optional(),
    verification: z.enum(['pending', 'verified', 'rejected']).optional(),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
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
      const [pendingVerifications, newReports, lockedResubmissions] = await Promise.all([
        prisma.mechanicProfile.count({ where: { verificationStatus: 'PENDING', submittedAt: { not: null } } }),
        prisma.report.count({ where: { status: 'NEW' } }),
        prisma.mechanicProfile.count({ where: { verificationStatus: 'REJECTED', resubmissionLocked: true } }),
      ]);
      res.json({ pendingVerifications, newReports, lockedResubmissions });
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
        include: {
          user: { select: { firstName: true, lastName: true, phone: true, createdAt: true } },
          documents: { orderBy: { uploadedAt: 'asc' } },
          reviews: { orderBy: { decidedAt: 'desc' } },
        },
      });
      if (!p) throw new AppError('NOT_FOUND');
      const latest = new Map(p.documents.map((d) => [d.docType, d]));
      const admins = await prisma.user.findMany({ where: { id: { in: [...new Set(p.reviews.map((v) => v.adminId))] } }, select: { id: true, firstName: true, lastName: true } });
      const adminName = new Map(admins.map((a) => [a.id, `${a.firstName} ${a.lastName}`]));
      res.json({
        mechanicId: p.userId,
        profile: { firstName: p.user.firstName, lastName: p.user.lastName, phone: p.user.phone, registeredAt: p.user.createdAt, carMakes: p.carMakes },
        verificationStatus: p.verificationStatus.toLowerCase(),
        submittedAt: p.submittedAt,
        resubmissionCount: p.resubmissionCount,
        // Findings panel (S4A): advisory only – the admin decides (SEC-55, conflict 3).
        documents: [...latest.values()].map((d) => ({ id: d.id, docType: d.docType, uploadedAt: d.uploadedAt, sha256: d.sha256, aiFindings: d.aiFindings })),
        missing: missingDocs(new Set(latest.keys())),
        checklist: ['idMatchesSelfie', 'idReadable', 'licenceValid', 'detailsMatchProfile'],
        // RC-04 additions (S4): A-04 uses these.
        identityOption: identityOption(new Set(latest.keys())),
        rc04Checklist: [...RC04_CHECKLIST, 'experienceProof'],
        rejectionCodes: REJECTION_CODES,
        maxResubmissions: business.verification.maxResubmissions,
        rejectionCode: p.rejectionCode?.toLowerCase() ?? null,
        rejectionReason: p.rejectionReason,
        failedDocTypes: p.failedDocTypes,
        resubmissionLocked: p.resubmissionLocked,
        history: p.reviews.map((v) => ({
          decision: v.decision.toLowerCase(),
          rejectionCode: v.rejectionCode?.toLowerCase() ?? null,
          note: v.note,
          failedDocTypes: v.failedDocTypes,
          locked: v.locked,
          submittedAt: v.submittedAt,
          decidedAt: v.decidedAt,
          admin: adminName.get(v.adminId) ?? null,
        })),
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
      const approval = approve ? parse(approveSchema, req.body) : null;
      const rejection = approve ? null : parse(rejectSchema, req.body);
      // Free-text (legacy) or RC-04 shape; both are stored in the same columns.
      const rc04 = rejection && 'reasonCode' in rejection ? rejection : null;
      const reasonText = rejection ? (rc04 ? (rc04.note ?? null) : (rejection as { reason: string }).reason) : null;
      const code = rc04 ? (rc04.reasonCode.toUpperCase() as RejectionCode) : null;
      const failed = rc04?.failedDocTypes ?? [];
      const locked = code !== null && (business.verification.lockingReasons as readonly string[]).includes(code);
      if (approval && 'experienceProof' in approval.checklist && approval.checklist.experienceProof === 'not_provided') {
        const proof = await prisma.mechanicDocument.count({ where: { mechanicId, docType: 'EXPERIENCE_PROOF' } });
        if (proof > 0) throw new AppError('VALIDATION_FAILED', [{ field: 'checklist.experienceProof', issue: 'proof_was_given' }]);
      }
      const decidedAt = new Date();
      await prisma.$transaction(async (tx) => {
        const before = await tx.mechanicProfile.findUnique({ where: { userId: mechanicId }, select: { submittedAt: true, documents: { select: { id: true, docType: true }, orderBy: { uploadedAt: 'asc' } } } });
        const { count } = await tx.mechanicProfile.updateMany({
          where: { userId: mechanicId, verificationStatus: 'PENDING', submittedAt: { not: null } },
          data: approve
            ? { verificationStatus: 'VERIFIED', decidedAt, rejectionReason: null, rejectionCode: null, failedDocTypes: [] }
            : { verificationStatus: 'REJECTED', decidedAt, rejectionReason: reasonText, rejectionCode: code, failedDocTypes: failed, resubmissionLocked: locked },
        });
        if (count !== 1) throw new AppError('CONFLICT'); // already decided by another admin, or not submitted
        const shown = new Map((before?.documents ?? []).map((d) => [d.docType, d.id]));
        await tx.verificationReview.create({
          data: {
            mechanicId, adminId: req.user!.id, decision: approve ? 'VERIFIED' : 'REJECTED', rejectionCode: code, note: reasonText,
            failedDocTypes: failed, checklist: approval ? (approval.checklist as object) : undefined, documentIds: [...shown.values()],
            locked, submittedAt: before?.submittedAt ?? null, decidedAt,
          },
        });
        await audit(
          {
            actorId: req.user!.id,
            actorRole: 'ADMIN',
            action: approve ? 'verification.approved' : 'verification.rejected',
            targetType: 'mechanic',
            targetId: mechanicId,
            reason: reasonText ?? undefined,
            details: approval
              ? { checklist: approval.checklist as object }
              : rc04 ? { reasonCode: rc04.reasonCode, failedDocTypes: failed, locked } : undefined,
            ip: req.ip,
          },
          tx,
        );
      });
      securityEvent(approve ? 'verification_approved' : 'verification_rejected', { adminId: req.user!.id, mechanicId, reasonCode: rc04?.reasonCode, priority: locked ? 'medium' : 'low' });
      await invalidateAuthCache(mechanicId);
      await publishEvent(mechanicId, 'verification:decided', {
        status: approve ? 'verified' : 'rejected',
        reason: reasonText,
        ...(rc04 ? { reasonCode: rc04.reasonCode, failedDocTypes: failed, resubmissionLocked: locked } : {}),
      });
      res.json({ mechanicId, verificationStatus: approve ? 'verified' : 'rejected', ...(rc04 ? { resubmissionLocked: locked } : {}) });
    });
  r.post('/verifications/:mechanicId/approve', decide(true));
  r.post('/verifications/:mechanicId/reject', decide(false));

  /** RC-04: a rejection for suspected tampering or a duplicate document blocks resubmission until an admin unlocks it. */
  r.post(
    '/verifications/:mechanicId/unlock',
    asyncHandler(async (req, res) => {
      const mechanicId = parse(id, req.params.mechanicId);
      const { reason } = parse(reasonSchema, req.body);
      const { count } = await prisma.mechanicProfile.updateMany({
        where: { userId: mechanicId, verificationStatus: 'REJECTED', resubmissionLocked: true },
        data: { resubmissionLocked: false },
      });
      if (count !== 1) throw new AppError('CONFLICT');
      await audit({ actorId: req.user!.id, actorRole: 'ADMIN', action: 'verification.unlocked', targetType: 'mechanic', targetId: mechanicId, reason, ip: req.ip });
      securityEvent('verification_unlocked', { adminId: req.user!.id, mechanicId, priority: 'medium' });
      await publishEvent(mechanicId, 'verification:unlocked', {});
      res.json({ mechanicId, resubmissionLocked: false });
    }),
  );

  // ---------------------------------------------------------------- US-043: list and search users (A-05 subset)

  r.get(
    '/users',
    asyncHandler(async (req, res) => {
      const q = parse(usersQuery, req.query);
      const size = business.adminUsers.pageSize;
      const where: Prisma.UserWhereInput = {};
      if (q.role) where.role = q.role.toUpperCase() as Role;
      if (q.status) where.accountStatus = q.status.toUpperCase() as AccountStatus;
      if (q.verification) where.mechanicProfile = { verificationStatus: q.verification.toUpperCase() as VerificationStatus };
      if (q.q) {
        const digits = q.q.replace(/\D/g, '').replace(/^0/, '');
        const words = q.q.split(/\s+/).filter((w) => w && !/^\+?\d+$/.test(w));
        const or: Prisma.UserWhereInput[] = [];
        if (digits.length >= 3) or.push({ phone: { contains: digits } });
        if (words.length) or.push({ AND: words.map((w) => ({ OR: [{ firstName: { contains: w, mode: 'insensitive' as const } }, { lastName: { contains: w, mode: 'insensitive' as const } }] })) });
        where.OR = or.length ? or : [{ id: { equals: '00000000-0000-0000-0000-000000000000' } }];
      }
      const [total, rows] = await Promise.all([
        prisma.user.count({ where }),
        prisma.user.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
          skip: (q.page - 1) * size,
          take: size,
          select: {
            id: true, role: true, firstName: true, lastName: true, phone: true, accountStatus: true, createdAt: true, lastLoginAt: true,
            mechanicProfile: { select: { verificationStatus: true, resubmissionLocked: true } },
          },
        }),
      ]);
      res.json({
        page: q.page,
        pageSize: size,
        total,
        // Details only; never documents or passwords (A-06 actions are S9, RC-11).
        users: rows.map((u) => ({
          id: u.id,
          role: u.role.toLowerCase(),
          firstName: u.firstName,
          lastName: u.lastName,
          phone: u.phone,
          accountStatus: u.accountStatus.toLowerCase(),
          createdAt: u.createdAt,
          lastLoginAt: u.lastLoginAt,
          verificationStatus: u.mechanicProfile?.verificationStatus.toLowerCase() ?? null,
          resubmissionLocked: u.mechanicProfile?.resubmissionLocked ?? null,
        })),
      });
    }),
  );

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
