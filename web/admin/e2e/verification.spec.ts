import { expect, test } from '@playwright/test';

/** A-04 in a real browser (S4): Arabic RTL, a document rendered from the API bytes, approval after the checklist. */
const me = { id: 'a1', firstName: 'Nour', lastName: 'Admin', adminLevel: 'verifier', recoveryCodesLeft: 8 };
const M = '11111111-1111-4111-8111-111111111111';
// 1×1 synthetic PNG (no real document).
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkaPhfDwAEhgHRzTjJtQAAAABJRU5ErkJggg==', 'base64');

const review = {
  mechanicId: M,
  profile: { firstName: 'محمود', lastName: 'تجريبي', phone: '+201000000102', registeredAt: '2026-12-14T09:00:00Z', carMakes: ['Toyota'] },
  verificationStatus: 'pending',
  submittedAt: '2026-12-15T09:00:00Z',
  resubmissionCount: 0,
  documents: [
    { id: 'd1', docType: 'DRIVING_LICENCE', uploadedAt: '2026-12-15T08:50:00Z', sha256: 'a', aiFindings: { status: 'ok', advisory: true, checks: [] } },
    { id: 'd2', docType: 'SELFIE', uploadedAt: '2026-12-15T08:52:00Z', sha256: 'b', aiFindings: { status: 'unavailable', advisory: true } },
  ],
  missing: [],
  identityOption: 'licence',
  rc04Checklist: [],
  rejectionCodes: ['unreadable_blurry', 'expired', 'name_mismatch', 'face_mismatch', 'suspected_tampering', 'duplicate_document', 'missing_document', 'other'],
  maxResubmissions: 3,
  rejectionCode: null,
  rejectionReason: null,
  failedDocTypes: [],
  resubmissionLocked: false,
  history: [],
};

test('A-04 in Arabic: open a document, complete the checklist, approve after confirming', async ({ page }) => {
  let approved: unknown = null;
  await page.route('**/v1/admin/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const json = (status: number, body: unknown) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/v1/admin/me') return json(200, me);
    if (path === `/v1/admin/verifications/${M}`) return json(200, approved ? { ...review, verificationStatus: 'verified' } : review);
    if (path === '/v1/admin/documents/d1') return route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
    if (path === `/v1/admin/verifications/${M}/approve`) {
      approved = req.postDataJSON();
      return json(200, { mechanicId: M, verificationStatus: 'verified' });
    }
    return json(404, { error: { code: 'NOT_FOUND', message: 'Not found.' } });
  });

  await page.goto(`/verifications/${M}`);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: 'محمود تجريبي' })).toBeVisible();
  await expect(page.getByText('الهوية: رخصة القيادة')).toBeVisible();

  await page.getByTestId('doc-DRIVING_LICENCE').getByRole('button', { name: 'فتح' }).click();
  const img = page.getByRole('dialog').getByRole('img', { name: 'رخصة القيادة' });
  await expect(img).toBeVisible();
  expect(await img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(1);
  await page.getByRole('button', { name: 'إغلاق' }).click();

  const approve = page.getByRole('button', { name: 'موافقة' });
  await expect(approve).toBeDisabled();
  for (const box of await page.getByRole('group', { name: /قائمة المراجعة/ }).getByRole('checkbox').all()) await box.check();
  await page.getByLabel('لم يُرفق').check();
  await approve.click();
  await page.getByRole('dialog').getByRole('button', { name: 'تأكيد' }).click();
  await expect(page.getByText('تم حفظ القرار.')).toBeVisible();
  await expect(page.getByText('تم التحقق')).toBeVisible();
  expect(approved).toMatchObject({ checklist: { selfieMatchesId: true, experienceProof: 'not_provided' } });
});
