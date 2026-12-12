import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { AppProviders } from './context';
import type { Lang } from './i18n';

type Reply = { status: number; body?: unknown };
type Handler = (body: Record<string, unknown> | undefined) => Reply;

/** A fake admin API with the server's real shapes; it records every call. */
function fakeApi(routes: Record<string, Handler>) {
  const calls: { key: string; body?: Record<string, unknown> }[] = [];
  const impl = (async (url: RequestInfo | URL, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${String(url)}`;
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined;
    calls.push({ key, body });
    const r = routes[key]?.(body) ?? { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Not found.' } } };
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
  }) as typeof fetch;
  return { impl, calls };
}

const unauth: Reply = { status: 401, body: { error: { code: 'UNAUTHENTICATED', message: 'Please log in again.' } } };
const me = { id: 'a1', firstName: 'Nour', lastName: 'Admin', adminLevel: 'verifier', recoveryCodesLeft: 8 };

function renderApp(impl: typeof fetch, lang: Lang = 'en', path = '/') {
  return render(
    <AppProviders fetchImpl={impl} startLang={lang}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe('A-01 admin login with MFA and A-02 dashboard', () => {
  beforeEach(() => localStorage.clear());

  it('Arabic is the default: right-to-left, Arabic texts', async () => {
    const api = fakeApi({ 'GET /v1/admin/me': () => unauth, 'POST /v1/admin/auth/refresh': () => unauth });
    renderApp(api.impl, 'ar');
    expect(await screen.findByRole('heading', { name: 'دخول الإدارة' })).toBeInTheDocument();
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
  });

  it('password, then MFA code, then the dashboard with the server counts', async () => {
    let signedIn = false;
    const api = fakeApi({
      'GET /v1/admin/me': () => (signedIn ? { status: 200, body: me } : unauth),
      'POST /v1/admin/auth/refresh': () => unauth,
      'POST /v1/admin/auth/login': (b) => {
        if (!b?.mfaCode) return { status: 401, body: { error: { code: 'MFA_REQUIRED', message: 'Enter the code.' } } };
        signedIn = true;
        return { status: 200, body: { user: { id: 'a1', firstName: 'Nour', adminLevel: 'verifier' }, expiresIn: 900 } };
      },
      'GET /v1/admin/dashboard': () => ({ status: 200, body: { pendingVerifications: 3, newReports: 0 } }),
    });
    const user = userEvent.setup();
    renderApp(api.impl);
    await user.type(await screen.findByLabelText('Phone number'), '٠١٠٠٠٠٠٠٩٠١');
    await user.type(screen.getByLabelText('Password'), 'synthetic-pass');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('heading', { name: 'Authentication code' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByText('Enter 6 digits.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(await screen.findByTestId('count-pending')).toHaveTextContent('3');
    expect(screen.getByText('Welcome, Nour')).toBeInTheDocument();
    const logins = api.calls.filter((c) => c.key === 'POST /v1/admin/auth/login');
    expect(logins.map((c) => c.body)).toEqual([
      { phone: '01000000901', password: 'synthetic-pass' },
      { phone: '01000000901', password: 'synthetic-pass', mfaCode: '123456' },
    ]);
  });

  it('a recovery code can replace the authenticator code (IMP-08)', async () => {
    const api = fakeApi({
      'GET /v1/admin/me': () => unauth,
      'POST /v1/admin/auth/refresh': () => unauth,
      'POST /v1/admin/auth/login': (b) =>
        b?.recoveryCode
          ? { status: 401, body: { error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect login details.' } } }
          : { status: 401, body: { error: { code: 'MFA_REQUIRED', message: 'Enter the code.' } } },
    });
    const user = userEvent.setup();
    renderApp(api.impl);
    await user.type(await screen.findByLabelText('Phone number'), '01000000901');
    await user.type(screen.getByLabelText('Password'), 'synthetic-pass');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(await screen.findByRole('button', { name: 'Use a recovery code instead' }));
    await user.type(screen.getByLabelText('Recovery code'), 'abcd-efgh-jkmn');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect login details.');
    expect(api.calls.at(-1)!.body).toEqual({ phone: '01000000901', password: 'synthetic-pass', recoveryCode: 'ABCD-EFGH-JKMN' });
  });

  it('invalid phone is caught before any call; wrong password shows the server message', async () => {
    const api = fakeApi({
      'GET /v1/admin/me': () => unauth,
      'POST /v1/admin/auth/refresh': () => unauth,
      'POST /v1/admin/auth/login': () => ({
        status: 401,
        body: { error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect login details.' } },
      }),
    });
    const user = userEvent.setup();
    renderApp(api.impl);
    await user.type(await screen.findByLabelText('Phone number'), '12345');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Enter an Egyptian mobile number, e.g. 01012345678.')).toBeInTheDocument();
    expect(screen.getByText('This field is required.')).toBeInTheDocument();
    expect(api.calls.some((c) => c.key === 'POST /v1/admin/auth/login')).toBe(false);

    await user.clear(screen.getByLabelText('Phone number'));
    await user.type(screen.getByLabelText('Phone number'), '01000000901');
    await user.type(screen.getByLabelText('Password'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect login details.');
  });

  it('signed-in admin: IA-01 sidebar, language switch to Arabic, logout', async () => {
    let signedIn = true;
    const api = fakeApi({
      'GET /v1/admin/me': () => (signedIn ? { status: 200, body: { ...me, recoveryCodesLeft: 2 } } : unauth),
      'POST /v1/admin/auth/refresh': () => unauth,
      'GET /v1/admin/dashboard': () => ({ status: 200, body: { pendingVerifications: 0, newReports: 5 } }),
      'POST /v1/admin/auth/logout': () => {
        signedIn = false;
        return { status: 204 };
      },
    });
    const user = userEvent.setup();
    renderApp(api.impl, 'en', '/login');
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    for (const item of ['Verification', 'Users', 'Reports']) expect(screen.getByText(item)).toBeInTheDocument();
    expect(screen.getByText('You have 2 recovery codes left.')).toBeInTheDocument();
    expect(await screen.findByTestId('count-reports')).toHaveTextContent('5');

    await user.click(screen.getByRole('button', { name: 'العربية' }));
    expect(await screen.findByRole('heading', { name: 'لوحة التحكم' })).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement.dir).toBe('rtl'));

    await user.click(screen.getByRole('button', { name: 'تسجيل الخروج' }));
    expect(await screen.findByRole('heading', { name: 'دخول الإدارة' })).toBeInTheDocument();
    expect(api.calls.some((c) => c.key === 'POST /v1/admin/auth/logout')).toBe(true);
  });
});
