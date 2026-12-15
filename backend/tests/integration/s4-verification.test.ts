/**
 * S4 – mechanic onboarding and admin verification, RC-04 alignment (owner decision 2026-12-15: additive;
 * the earlier request shapes keep working). Uploads go through the real document service (compose profile
 * "docs"), like document-service.test.ts. Synthetic images only (SEC-67).
 */
import { business } from '../../src/config/business';
import { prisma } from '../../src/shared/prisma';
import { adminLogin, api, closeAll, register, resetDb, resetRedis } from '../helpers/app';
import { jpeg } from '../helpers/images';

beforeAll(resetDb);
beforeEach(resetRedis);
afterAll(closeAll);

const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });
type Session = Awaited<ReturnType<typeof adminLogin>>['session'];
let admin: Session;
let size = 900;

beforeAll(async () => {
  admin = (await adminLogin()).session;
});

async function mechanic(firstName = 'Mahmoud', lastName = 'Testmech') {
  const { res, body } = await register({ role: 'mechanic', firstName, lastName });
  expect(res.status).toBe(201);
  return { id: res.body.user.id as string, token: res.body.accessToken as string, phone: body.phone as string };
}

// IMP-25: the experience proof is a PDF; the other documents are camera JPEGs.
function pdf(text: string): Buffer {
  const stream = `<< /Length ${text.length} >>\nstream\n${text}\nendstream`;
  return Buffer.from(`%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>\nendobj\n4 0 obj\n${stream}\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`, 'latin1');
}

// A different image size per upload, so no two files are identical.
async function upload(token: string, docType: string) {
  size += 7;
  const isPdf = docType === 'EXPERIENCE_PROOF';
  const body = isPdf ? pdf(`Workshop letter ${size}`) : await jpeg(size + 400, size);
  return api().post(`/v1/mechanic/documents?docType=${docType}`).set(bearer(token)).set('Content-Type', isPdf ? 'application/pdf' : 'image/jpeg').send(body);
}
const consent = (token: string) =>
  api().post('/v1/mechanic/consents/selfie').set(bearer(token)).send({ noticeVersion: business.verification.selfieNoticeVersion });
const submit = (token: string) => api().post('/v1/mechanic/verification/submit').set(bearer(token)).send({});
const status = (token: string) => api().get('/v1/mechanic/status').set(bearer(token));
const adminGet = (path: string) => api().get(path).set('Cookie', admin.cookie);
const adminPost = (path: string, body: object) => api().post(path).set('Cookie', admin.cookie).set('X-CSRF-Token', admin.csrf).send(body);

const FULL_CHECKLIST = {
  idReadableNotExpired: true,
  nationalIdConsistent: true,
  nameMatchesProfile: true,
  selfieMatchesId: true,
  noDuplicateDocument: true,
  noUnresolvedTamperingWarning: true,
  experienceProof: 'not_provided',
};

async function submitted(types: string[] = ['ID_FRONT', 'ID_BACK', 'SELFIE']) {
  const m = await mechanic();
  expect((await consent(m.token)).status).toBe(201);
  for (const t of types) expect((await upload(m.token, t)).status).toBe(201);
  expect((await submit(m.token)).status).toBe(200);
  return m;
}

describe('RC-04 required documents: ID front and back, or a driving licence, plus the live selfie', () => {
  test('a driving licence with the selfie is enough; ID front alone is not', async () => {
    const a = await mechanic();
    await consent(a.token);
    await upload(a.token, 'ID_FRONT');
    await upload(a.token, 'SELFIE');
    let s = await status(a.token);
    expect(s.body.missing).toEqual(['ID_BACK']);
    expect(s.body.identityOption).toBeNull();
    const refused = await submit(a.token);
    expect(refused.status).toBe(409);
    expect(refused.body.error.code).toBe('DOCUMENTS_INCOMPLETE');

    const b = await mechanic();
    await consent(b.token);
    await upload(b.token, 'DRIVING_LICENCE');
    await upload(b.token, 'SELFIE');
    s = await status(b.token);
    expect(s.body).toMatchObject({ missing: [], identityOption: 'licence' });
    expect((await submit(b.token)).body.verificationStatus).toBe('pending');
  });

  test('without the selfie nothing can be submitted', async () => {
    const m = await mechanic();
    await upload(m.token, 'ID_FRONT');
    await upload(m.token, 'ID_BACK');
    expect((await status(m.token)).body.missing).toEqual(['SELFIE']);
    expect((await submit(m.token)).body.error.code).toBe('DOCUMENTS_INCOMPLETE');
  });
});

describe('Separate selfie consent (INC-22, RC-15)', () => {
  test('a selfie without consent to the current notice is refused and nothing is stored; other documents are not affected', async () => {
    const m = await mechanic();
    const refused = await upload(m.token, 'SELFIE');
    expect(refused.status).toBe(409);
    expect(refused.body.error.code).toBe('SELFIE_CONSENT_REQUIRED');
    expect((await upload(m.token, 'ID_FRONT')).status).toBe(201);

    // Consent to an older notice does not count.
    await prisma.consent.create({ data: { userId: m.id, purpose: 'SELFIE_BIOMETRIC', noticeVersion: 'older-notice', language: 'ar' } });
    expect((await status(m.token)).body.selfieConsent).toBe(false);
    expect((await upload(m.token, 'SELFIE')).body.error.code).toBe('SELFIE_CONSENT_REQUIRED');
    expect(await prisma.mechanicDocument.count({ where: { mechanicId: m.id, docType: 'SELFIE' } })).toBe(0);

    await consent(m.token);
    expect((await upload(m.token, 'SELFIE')).status).toBe(201);
  });

  test('recorded once per notice version; only the current version is accepted', async () => {
    const m = await mechanic();
    expect((await status(m.token)).body.selfieConsent).toBe(false);
    const wrong = await api().post('/v1/mechanic/consents/selfie').set(bearer(m.token)).send({ noticeVersion: 'old' });
    expect(wrong.status).toBe(400);
    const body = { noticeVersion: business.verification.selfieNoticeVersion };
    expect((await api().post('/v1/mechanic/consents/selfie').set(bearer(m.token)).send(body)).status).toBe(201);
    expect((await api().post('/v1/mechanic/consents/selfie').set(bearer(m.token)).send(body)).status).toBe(200);
    expect(await prisma.consent.count({ where: { userId: m.id, purpose: 'SELFIE_BIOMETRIC' } })).toBe(1);
    expect((await status(m.token)).body.selfieConsent).toBe(true);
    expect(await prisma.auditLog.count({ where: { action: 'consent.selfie_accepted', targetId: m.id } })).toBe(1);
  });
});

describe('RC-04 rejection: fixed reasons, re-upload only what failed', () => {
  test('the rejection body is validated', async () => {
    const m = await submitted();
    const url = `/v1/admin/verifications/${m.id}/reject`;
    expect((await adminPost(url, { reasonCode: 'other' })).status).toBe(400); // "other" needs a note
    expect((await adminPost(url, { reasonCode: 'unreadable_blurry' })).status).toBe(400); // which document?
    expect((await adminPost(url, { reasonCode: 'expired', failedDocTypes: ['ID_FRONT', 'ID_FRONT'] })).status).toBe(400);
    expect((await adminPost(url, { reasonCode: 'not_a_reason' })).status).toBe(400);
    expect((await adminPost(url, { reasonCode: 'expired', failedDocTypes: ['ID_FRONT'], extra: 1 })).status).toBe(400);
    expect((await prisma.mechanicProfile.findUniqueOrThrow({ where: { userId: m.id } })).verificationStatus).toBe('PENDING');
  });

  test('reject → mechanic sees code and documents → must re-upload them → resubmission recorded with history', async () => {
    const m = await submitted();
    const rej = await adminPost(`/v1/admin/verifications/${m.id}/reject`, { reasonCode: 'unreadable_blurry', failedDocTypes: ['ID_BACK'], note: 'Back side is blurred' });
    expect(rej.status).toBe(200);
    expect(rej.body).toMatchObject({ verificationStatus: 'rejected', resubmissionLocked: false });

    let s = await status(m.token);
    expect(s.body).toMatchObject({
      verificationStatus: 'rejected', rejectionCode: 'unreadable_blurry', rejectionReason: 'Back side is blurred',
      failedDocTypes: ['ID_BACK'], reuploadNeeded: ['ID_BACK'], resubmissionLocked: false, resubmissionsLeft: 3,
    });

    const early = await submit(m.token);
    expect(early.status).toBe(409);
    expect(early.body.error.code).toBe('REUPLOAD_REQUIRED');

    await upload(m.token, 'ID_FRONT'); // not the failed one: still blocked
    expect((await submit(m.token)).body.error.code).toBe('REUPLOAD_REQUIRED');
    await upload(m.token, 'ID_BACK');
    s = await submit(m.token);
    expect(s.status).toBe(200);
    expect(s.body).toMatchObject({ verificationStatus: 'pending', rejectionCode: null, failedDocTypes: [], reuploadNeeded: [], resubmissionsLeft: 2 });

    const queue = await adminGet('/v1/admin/verifications');
    expect(queue.body.queue.find((q: { mechanicId: string }) => q.mechanicId === m.id)).toMatchObject({ resubmission: true });
    const detail = await adminGet(`/v1/admin/verifications/${m.id}`);
    expect(detail.body.history).toHaveLength(1);
    expect(detail.body.history[0]).toMatchObject({ decision: 'rejected', rejectionCode: 'unreadable_blurry', failedDocTypes: ['ID_BACK'], note: 'Back side is blurred', locked: false, admin: 'Admin Test' });
    expect(detail.body.rejectionCodes).toContain('suspected_tampering');
    expect(await prisma.auditLog.count({ where: { action: 'verification.resubmitted', targetId: m.id } })).toBe(1);
    const entry = await prisma.auditLog.findFirstOrThrow({ where: { action: 'verification.rejected', targetId: m.id } });
    expect(entry.details).toMatchObject({ reasonCode: 'unreadable_blurry', failedDocTypes: ['ID_BACK'], locked: false });
  });

  test('the earlier free-text rejection still works (no code, nothing to re-upload)', async () => {
    const m = await submitted();
    const rej = await adminPost(`/v1/admin/verifications/${m.id}/reject`, { reason: 'Document unreadable' });
    expect(rej.body).toEqual({ mechanicId: m.id, verificationStatus: 'rejected' });
    const s = await status(m.token);
    expect(s.body).toMatchObject({ rejectionReason: 'Document unreadable', rejectionCode: null, reuploadNeeded: [] });
    expect((await submit(m.token)).status).toBe(200);
  });
});

describe('RC-04 lock: suspected tampering or a duplicate document blocks resubmission until an admin unlocks it', () => {
  test('locked → uploads and submit refused → admin unlocks with a reason (audited) → resubmission possible', async () => {
    const m = await submitted();
    const rej = await adminPost(`/v1/admin/verifications/${m.id}/reject`, { reasonCode: 'suspected_tampering', failedDocTypes: ['ID_FRONT'] });
    expect(rej.body.resubmissionLocked).toBe(true);
    expect((await status(m.token)).body.resubmissionLocked).toBe(true);
    expect((await adminGet('/v1/admin/dashboard')).body.lockedResubmissions).toBeGreaterThanOrEqual(1);

    const up = await upload(m.token, 'ID_FRONT');
    expect(up.status).toBe(409);
    expect(up.body.error.code).toBe('RESUBMISSION_LOCKED');
    expect((await submit(m.token)).body.error.code).toBe('RESUBMISSION_LOCKED');

    // only admins unlock, with a reason
    expect([401, 403]).toContain((await api().post(`/v1/admin/verifications/${m.id}/unlock`).set(bearer(m.token)).send({ reason: 'please unlock' })).status);
    expect((await adminPost(`/v1/admin/verifications/${m.id}/unlock`, {})).status).toBe(400);
    const ok = await adminPost(`/v1/admin/verifications/${m.id}/unlock`, { reason: 'Original ID seen at the office' });
    expect(ok.status).toBe(200);
    expect((await adminPost(`/v1/admin/verifications/${m.id}/unlock`, { reason: 'Original ID seen at the office' })).status).toBe(409);
    expect(await prisma.auditLog.count({ where: { action: 'verification.unlocked', targetId: m.id } })).toBe(1);

    expect((await upload(m.token, 'ID_FRONT')).status).toBe(201);
    expect((await submit(m.token)).status).toBe(200);
  });

  test('a duplicate-document rejection locks too; an unrelated reason does not', async () => {
    const a = await submitted();
    expect((await adminPost(`/v1/admin/verifications/${a.id}/reject`, { reasonCode: 'duplicate_document' })).body.resubmissionLocked).toBe(true);
    const b = await submitted();
    expect((await adminPost(`/v1/admin/verifications/${b.id}/reject`, { reasonCode: 'other', note: 'Profile name looks like a test' })).body.resubmissionLocked).toBe(false);
  });

  test('at most 3 resubmissions (RC-04): the fourth is refused', async () => {
    const m = await submitted();
    for (let i = 0; i < 3; i += 1) {
      expect((await adminPost(`/v1/admin/verifications/${m.id}/reject`, { reasonCode: 'missing_document' })).status).toBe(200);
      expect((await submit(m.token)).status).toBe(200);
    }
    expect((await adminPost(`/v1/admin/verifications/${m.id}/reject`, { reasonCode: 'missing_document' })).status).toBe(200);
    expect((await status(m.token)).body.resubmissionsLeft).toBe(0);
    expect((await submit(m.token)).status).toBe(409);
  });
});

describe('RC-04 approval checklist (7 items) and append-only history', () => {
  test('every item is required; "no experience proof" is refused when one was uploaded', async () => {
    const m = await submitted(['ID_FRONT', 'ID_BACK', 'SELFIE', 'EXPERIENCE_PROOF']);
    const url = `/v1/admin/verifications/${m.id}/approve`;
    const { selfieMatchesId: _omit, ...partial } = FULL_CHECKLIST;
    expect((await adminPost(url, { checklist: partial })).status).toBe(400);
    expect((await adminPost(url, { checklist: { ...FULL_CHECKLIST, nameMatchesProfile: false } })).status).toBe(400);
    const wrong = await adminPost(url, { checklist: FULL_CHECKLIST });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error.details).toEqual([{ field: 'checklist.experienceProof', issue: 'proof_was_given' }]);

    const ok = await adminPost(url, { checklist: { ...FULL_CHECKLIST, experienceProof: 'plausible' } });
    expect(ok.body).toEqual({ mechanicId: m.id, verificationStatus: 'verified' });
    const review = await prisma.verificationReview.findFirstOrThrow({ where: { mechanicId: m.id } });
    expect(review).toMatchObject({ decision: 'VERIFIED', rejectionCode: null, locked: false });
    expect(review.documentIds).toHaveLength(4);
    expect(review.checklist).toMatchObject({ experienceProof: 'plausible', selfieMatchesId: true });

    // GAP-10 history is evidence: the database refuses changes (trigger + grants).
    await expect(prisma.verificationReview.update({ where: { id: review.id }, data: { note: 'changed' } })).rejects.toThrow();
  });

  test('the earlier 4-item checklist is still accepted', async () => {
    const m = await submitted();
    const ok = await adminPost(`/v1/admin/verifications/${m.id}/approve`, {
      checklist: { idMatchesSelfie: true, idReadable: true, licenceValid: true, detailsMatchProfile: true },
    });
    expect(ok.body.verificationStatus).toBe('verified');
  });
});

describe('US-043: admin lists and searches users (A-05 subset)', () => {
  test('search by name or phone, filter by role and verification, paged; never secrets', async () => {
    const m = await mechanic('Zakariya', 'Unique-Searchname');
    const byName = await adminGet('/v1/admin/users?q=zakariya');
    expect(byName.status).toBe(200);
    expect(byName.body.users.map((u: { id: string }) => u.id)).toContain(m.id);
    expect(byName.body).toMatchObject({ page: 1, pageSize: business.adminUsers.pageSize });

    const local = `0${m.phone.slice(3)}`; // +2010… typed as 010…
    const byPhone = await adminGet(`/v1/admin/users?q=${local}`);
    expect(byPhone.body.users).toHaveLength(1);
    expect(byPhone.body.users[0]).toMatchObject({ id: m.id, role: 'mechanic', accountStatus: 'active', verificationStatus: 'pending', resubmissionLocked: false });
    expect(Object.keys(byPhone.body.users[0])).not.toEqual(expect.arrayContaining(['passwordHash', 'mfaSecret']));

    const customers = await adminGet('/v1/admin/users?role=customer&q=zakariya');
    expect(customers.body.users).toHaveLength(0);
    const pending = await adminGet('/v1/admin/users?verification=pending&role=mechanic');
    expect(pending.body.users.every((u: { verificationStatus: string }) => u.verificationStatus === 'pending')).toBe(true);
    expect(pending.body.total).toBeGreaterThanOrEqual(1);
    expect((await adminGet('/v1/admin/users?q=zz')).body.users).toHaveLength(0); // too short for a phone, no name
  });

  test('strict query; mobile tokens refused', async () => {
    expect((await adminGet('/v1/admin/users?sort=phone')).status).toBe(400);
    expect((await adminGet('/v1/admin/users?page=0')).status).toBe(400);
    const m = await mechanic();
    expect([401, 403]).toContain((await api().get('/v1/admin/users').set(bearer(m.token))).status);
  });
});
