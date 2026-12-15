import express, { Router } from 'express';
import { z } from 'zod';
import type { DocumentType } from '@prisma/client';
import { business } from '../../config/business';
import { canonicalMake } from '../../config/vehicle-catalogue';
import { audit } from '../../shared/audit';
import type { DocumentClient } from '../../shared/document-client';
import { AppError } from '../../shared/errors';
import { asyncHandler, parse } from '../../shared/http';
import { prisma } from '../../shared/prisma';
import { authenticate, requireRole } from '../auth/guards';

/**
 * Mechanic onboarding and working state (S4 M-01 / M-02, S5 M-08 / M-09 subset for the demo, IMP-35).
 * Documents go API → document service (S3A pipeline: size, type, ClamAV, SHA-256, AI checks, encryption);
 * the API keeps only the reference, hash and advisory findings (INC-20). Required set (RC-04): ID front,
 * ID back, driving licence and live selfie; experience proof is optional.
 */
export const REQUIRED_DOCS: DocumentType[] = ['ID_FRONT', 'ID_BACK', 'DRIVING_LICENCE', 'SELFIE'];
const DOC_TYPES = ['ID_FRONT', 'ID_BACK', 'DRIVING_LICENCE', 'SELFIE', 'EXPERIENCE_PROOF'] as const;

/**
 * RC-04 required set: national-ID front and back, or a driving licence, plus the live selfie. Returns the
 * document types still needed (when neither identity option is complete, the missing ID sides are listed).
 */
export function missingDocs(have: Set<DocumentType>): DocumentType[] {
  const out: DocumentType[] = [];
  const idCard = have.has('ID_FRONT') && have.has('ID_BACK');
  if (!idCard && !have.has('DRIVING_LICENCE')) out.push(...(['ID_FRONT', 'ID_BACK'] as DocumentType[]).filter((t) => !have.has(t)));
  if (!have.has('SELFIE')) out.push('SELFIE');
  return out;
}

export function identityOption(have: Set<DocumentType>): 'id_card' | 'licence' | null {
  if (have.has('ID_FRONT') && have.has('ID_BACK')) return 'id_card';
  return have.has('DRIVING_LICENCE') ? 'licence' : null;
}

/** RC-04 "re-upload only what failed": failed types with no new upload since the rejection. */
export function reuploadNeeded(p: { failedDocTypes: DocumentType[]; decidedAt: Date | null; verificationStatus: string; documents: { docType: DocumentType; uploadedAt: Date }[] }): DocumentType[] {
  if (p.verificationStatus !== 'REJECTED' || !p.decidedAt) return [];
  return p.failedDocTypes.filter((t) => !p.documents.some((d) => d.docType === t && d.uploadedAt > p.decidedAt!));
}

const selfieConsentSchema = z.object({ noticeVersion: z.literal(business.verification.selfieNoticeVersion) }).strict();

const uploadQuery = z.object({ docType: z.enum(DOC_TYPES), fileName: z.string().trim().max(120).optional() }).strict();
const workSchema = z
  .object({
    isAvailable: z.boolean().optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    serviceTypeCodes: z.array(z.string().max(40)).max(20).optional(),
    carMakes: z.array(z.string().max(40)).max(40).optional(),
    roadsideOptIn: z.boolean().optional(),
  })
  .strict()
  .refine((b) => (b.lat === undefined) === (b.lng === undefined), { message: 'lat and lng together' });

async function profileOf(userId: string) {
  const p = await prisma.mechanicProfile.findUnique({
    where: { userId },
    include: {
      expertise: { include: { serviceType: true } },
      documents: { orderBy: { uploadedAt: 'asc' } },
      user: { select: { consents: { where: { purpose: 'SELFIE_BIOMETRIC', noticeVersion: business.verification.selfieNoticeVersion }, select: { id: true }, take: 1 } } },
    },
  });
  if (!p) throw new AppError('NOT_FOUND');
  return p;
}

function statusView(p: Awaited<ReturnType<typeof profileOf>>) {
  const latest = new Map(p.documents.map((d) => [d.docType, d]));
  return {
    verificationStatus: p.verificationStatus.toLowerCase(),
    rejectionReason: p.rejectionReason,
    submittedAt: p.submittedAt,
    resubmissionsLeft: Math.max(0, business.verification.maxResubmissions - p.resubmissionCount),
    documents: [...latest.values()].map((d) => ({ id: d.id, docType: d.docType, uploadedAt: d.uploadedAt, aiFindings: d.aiFindings })),
    missing: missingDocs(new Set(latest.keys())),
    // RC-04 additions (S4)
    identityOption: identityOption(new Set(latest.keys())),
    rejectionCode: p.rejectionCode?.toLowerCase() ?? null,
    failedDocTypes: p.failedDocTypes,
    reuploadNeeded: reuploadNeeded(p),
    resubmissionLocked: p.resubmissionLocked,
    selfieConsent: p.user.consents.length > 0,
    work: {
      isAvailable: p.isAvailable,
      roadsideOptIn: p.roadsideOptIn,
      carMakes: p.carMakes,
      serviceTypes: p.expertise.map((e) => e.serviceType.code),
      hasLocation: p.currentLat !== null,
    },
  };
}

export function mechanicRouter(docs: DocumentClient | null): Router {
  const r = Router();
  r.use(authenticate('fenak-mobile'), requireRole('MECHANIC'));

  r.get('/status', asyncHandler(async (req, res) => res.json(statusView(await profileOf(req.user!.id)))));

  /** M-02 upload of one document (raw body, as the app sends the camera file). */
  r.post(
    '/documents',
    express.raw({ type: () => true, limit: business.verification.maxFileBytes * 2 }),
    asyncHandler(async (req, res) => {
      if (!docs) throw new AppError('UPLOAD_UNAVAILABLE');
      const q = parse(uploadQuery, req.query);
      const p = await profileOf(req.user!.id);
      if (p.verificationStatus === 'VERIFIED' || (p.verificationStatus === 'PENDING' && p.submittedAt)) throw new AppError('CONFLICT');
      if (p.documents.length >= business.verification.maxFiles * (1 + business.verification.maxResubmissions)) throw new AppError('CONFLICT');
      if (p.verificationStatus === 'REJECTED' && p.resubmissionLocked) throw new AppError('RESUBMISSION_LOCKED');
      // Separate consent to the current notice before any selfie is stored (INC-22, RC-15; IMP-40, owner 2026-12-15).
      if (q.docType === 'SELFIE' && p.user.consents.length === 0) throw new AppError('SELFIE_CONSENT_REQUIRED');
      const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (body.length > business.verification.maxFileBytes) throw new AppError('FILE_TOO_LARGE');
      const stored = await docs.upload({ mechanicId: req.user!.id, docType: q.docType, fileName: q.fileName, body, actor: { id: req.user!.id, role: 'mechanic', ip: req.ip } });
      const row = await prisma.mechanicDocument.create({
        data: { mechanicId: req.user!.id, docType: q.docType, objectRef: stored.id, sha256: stored.sha256, aiFindings: stored.aiFindings as object },
      });
      res.status(201).json({ id: row.id, docType: row.docType, warnings: stored.warnings, aiFindings: stored.aiFindings });
    }),
  );

  /** M-02 submit for review: only with every required document (RC-04). */
  r.post(
    '/verification/submit',
    asyncHandler(async (req, res) => {
      const p = await profileOf(req.user!.id);
      if (p.verificationStatus === 'VERIFIED' || (p.verificationStatus === 'PENDING' && p.submittedAt)) throw new AppError('CONFLICT');
      const have = new Set(p.documents.map((d) => d.docType));
      if (missingDocs(have).length > 0) throw new AppError('DOCUMENTS_INCOMPLETE');
      const resubmission = p.verificationStatus === 'REJECTED';
      if (resubmission && p.resubmissionLocked) throw new AppError('RESUBMISSION_LOCKED');
      if (resubmission && p.resubmissionCount >= business.verification.maxResubmissions) throw new AppError('CONFLICT');
      const stillNeeded = reuploadNeeded(p);
      if (stillNeeded.length > 0) throw new AppError('REUPLOAD_REQUIRED', stillNeeded.map((t) => ({ field: t, issue: 'reupload' })));
      await prisma.mechanicProfile.update({
        where: { userId: p.userId },
        data: {
          verificationStatus: 'PENDING', submittedAt: new Date(), rejectionReason: null, rejectionCode: null, failedDocTypes: [],
          ...(resubmission ? { resubmissionCount: { increment: 1 } } : {}),
        },
      });
      await audit({ actorId: p.userId, actorRole: 'MECHANIC', action: resubmission ? 'verification.resubmitted' : 'verification.submitted', targetType: 'mechanic', targetId: p.userId, ip: req.ip });
      res.json(statusView(await profileOf(req.user!.id)));
    }),
  );

  /** M-02 separate consent before the live selfie (INC-22, RC-15; purpose SELFIE_BIOMETRIC). Idempotent. */
  r.post(
    '/consents/selfie',
    asyncHandler(async (req, res) => {
      const { noticeVersion } = parse(selfieConsentSchema, req.body);
      const u = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id }, select: { language: true } });
      const existing = await prisma.consent.findFirst({ where: { userId: req.user!.id, purpose: 'SELFIE_BIOMETRIC', noticeVersion } });
      if (!existing) {
        await prisma.consent.create({ data: { userId: req.user!.id, purpose: 'SELFIE_BIOMETRIC', noticeVersion, language: u.language } });
        await audit({ actorId: req.user!.id, actorRole: 'MECHANIC', action: 'consent.selfie_accepted', targetType: 'user', targetId: req.user!.id, details: { noticeVersion }, ip: req.ip });
      }
      res.status(existing ? 200 : 201).json({ purpose: 'selfie_biometric', noticeVersion });
    }),
  );

  /** M-08 / M-09 subset: availability, current location, expertise, car makes, roadside opt-in. */
  r.patch(
    '/work',
    asyncHandler(async (req, res) => {
      const b = parse(workSchema, req.body);
      const p = await profileOf(req.user!.id);
      if (p.verificationStatus !== 'VERIFIED' && (b.isAvailable || b.roadsideOptIn)) throw new AppError('NOT_VERIFIED');
      let serviceTypeIds: string[] | undefined;
      if (b.serviceTypeCodes) {
        const types = await prisma.serviceType.findMany({ where: { code: { in: b.serviceTypeCodes }, active: true } });
        if (types.length !== new Set(b.serviceTypeCodes).size) throw new AppError('VALIDATION_FAILED', [{ field: 'serviceTypeCodes', issue: 'invalid' }]);
        serviceTypeIds = types.map((t) => t.id);
      }
      const makes = b.carMakes?.map((m) => {
        const make = canonicalMake(m);
        if (!make) throw new AppError('VALIDATION_FAILED', [{ field: 'carMakes', issue: 'not_in_list' }]);
        return make;
      });
      await prisma.$transaction(async (tx) => {
        await tx.mechanicProfile.update({
          where: { userId: p.userId },
          data: {
            ...(b.isAvailable !== undefined ? { isAvailable: b.isAvailable } : {}),
            ...(b.roadsideOptIn !== undefined ? { roadsideOptIn: b.roadsideOptIn } : {}),
            ...(makes ? { carMakes: makes } : {}),
            ...(b.lat !== undefined ? { currentLat: b.lat, currentLng: b.lng, locationUpdatedAt: new Date() } : {}),
          },
        });
        if (serviceTypeIds) {
          await tx.mechanicExpertise.deleteMany({ where: { mechanicId: p.userId } });
          await tx.mechanicExpertise.createMany({ data: serviceTypeIds.map((serviceTypeId) => ({ mechanicId: p.userId, serviceTypeId })) });
        }
      });
      res.json(statusView(await profileOf(req.user!.id)));
    }),
  );

  return r;
}
