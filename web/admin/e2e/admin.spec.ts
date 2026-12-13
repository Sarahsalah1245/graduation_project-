import { expect, test, type Page } from '@playwright/test';

const me = { id: 'a1', firstName: 'Nour', lastName: 'Admin', adminLevel: 'super_admin', recoveryCodesLeft: 8 };
const err = (code: string, message: string) => ({ error: { code, message } });

/** Mocks the admin API in the page: password, then MFA_REQUIRED, then a session cookie. */
async function mockApi(page: Page) {
  let signedIn = false;
  await page.route('**/v1/admin/**', async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    const json = (status: number, body?: unknown) =>
      route.fulfill({ status, contentType: 'application/json', body: body === undefined ? '' : JSON.stringify(body) });
    if (path === '/v1/admin/me') return signedIn ? json(200, me) : json(401, err('UNAUTHENTICATED', 'Please log in again.'));
    if (path === '/v1/admin/auth/refresh') return json(401, err('SESSION_EXPIRED', 'Your session has ended.'));
    if (path === '/v1/admin/dashboard') return json(200, { pendingVerifications: 4, newReports: 1 });
    if (path === '/v1/admin/auth/login') {
      const body = req.postDataJSON() as { mfaCode?: string };
      if (!body.mfaCode) return json(401, err('MFA_REQUIRED', 'أدخل الرمز من تطبيق المصادقة.'));
      signedIn = true;
      return json(200, { user: { id: 'a1', firstName: 'Nour', adminLevel: 'super_admin' }, expiresIn: 900 });
    }
    if (path === '/v1/admin/auth/logout') {
      signedIn = false;
      return json(204);
    }
    return json(404, err('NOT_FOUND', 'Not found.'));
  });
}

test('Arabic RTL by default: login, MFA, dashboard with the sidebar on the right', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: 'دخول الإدارة' })).toBeVisible();

  await page.getByLabel('رقم الموبايل').fill('01000000901');
  await page.getByLabel('كلمة المرور').fill('synthetic-pass');
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.getByRole('heading', { name: 'رمز المصادقة' })).toBeVisible();
  await page.getByLabel('الرمز').fill('123456');
  await page.getByRole('button', { name: 'دخول' }).click();

  await expect(page.getByRole('heading', { name: 'لوحة التحكم' })).toBeVisible();
  await expect(page.getByTestId('count-pending')).toHaveText('4');
  const nav = await page.getByRole('navigation').boundingBox();
  const main = await page.getByRole('main').boundingBox();
  expect(nav!.x).toBeGreaterThan(main!.x); // RTL: sidebar on the right
});

test('English LTR: sidebar on the left; logout returns to the login page', async ({ page }) => {
  await mockApi(page);
  await page.goto('/login');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await page.getByLabel('Phone number').fill('01000000901');
  await page.getByLabel('Password').fill('synthetic-pass');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByLabel('Code').fill('123456');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  const nav = await page.getByRole('navigation').boundingBox();
  const main = await page.getByRole('main').boundingBox();
  expect(nav!.x).toBeLessThan(main!.x);
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('heading', { name: 'Admin sign-in' })).toBeVisible();
});
