import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { AppProviders } from './context';
import type { Lang } from './i18n';
import type { Review } from './types';

type Reply = { status: number; body?: unknown; raw?: BodyInit; type?: string };
type Handler = (body: Record<string, unknown> | undefined, url: URL) => Reply;

/** Fake admin API with the server's shapes. Routes are keyed by method and path (the query is passed to the handler). */
function fakeApi(routes: Record<string, Handler>) {
  const calls: { key: string; query: string; body?: Record<string, unknown> }[] = [];
  const impl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://admin.test');
    const key = `${init?.method ?? 'GET'} ${url.pathname}`;
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined;
    calls.push({ key, query: url.search, body });
    const r = routes[key]?.(body, url) ?? { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Not found.' } } };
    if (r.raw !== undefined) return new Response(r.raw, { status: r.status, headers: { 'content-type': r.type ?? 'image/jpeg' } });
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status });
  }) as typeof fetch;
  return { impl, calls };
}

const me = { id: 'a1', firstName: 'Nour', lastName: 'Admin', adminLevel: 'verifier', recoveryCodesLeft: 8 };
const M = '11111111-1111-4111-8111-111111111111';

function review(over: Partial<Review> = {}): Review {
  return {
    mechanicId: M,
    profile: { firstName: 'Mahmoud', lastName: 'Synthetic', phone: '+201000000102', registeredAt: '2026-12-14T09:00:00Z', carMakes: ['Toyota'] },
    verificationStatus: 'pending',
    submittedAt: '2026-12-15T09:00:00Z',
    resubmissionCount: 0,
    documents: [
      { id: 'd1', docType: 'ID_FRONT', uploadedAt: '2026-12-15T08:50:00Z', sha256: 'a', aiFindings: { status: 'ok', advisory: true, checks: [] } },
      { id: 'd2', docType: 'ID_BACK', uploadedAt: '2026-12-15T08:51:00Z', sha256: 'b', aiFindings: {
        status: 'warning', advisory: true,
        checks: [{ name: 'sharpness', status: 'warning', reason_en: 'Photo looks blurred: ask for a sharper photo.', reason_ar: 'الصورة تبدو غير واضحة: اطلب صورة أوضح.' }],
      } },
      { id: 'd3', docType: 'SELFIE', uploadedAt: '2026-12-15T08:52:00Z', sha256: 'c', aiFindings: { status: 'unavailable', advisory: true } },
    ],
    missing: [],
    identityOption: 'id_card',
    rc04Checklist: ['idReadableNotExpired', 'nationalIdConsistent', 'nameMatchesProfile', 'selfieMatchesId', 'noDuplicateDocument', 'noUnresolvedTamperingWarning', 'experienceProof'],
    rejectionCodes: ['unreadable_blurry', 'expired', 'name_mismatch', 'face_mismatch', 'suspected_tampering', 'duplicate_document', 'missing_document', 'other'],
    maxResubmissions: 3,
    rejectionCode: null,
    rejectionReason: null,
    failedDocTypes: [],
    resubmissionLocked: false,
    history: [],
    ...over,
  };
}

function renderApp(impl: typeof fetch, path: string, lang: Lang = 'en') {
  return render(
    <AppProviders fetchImpl={impl} startLang={lang}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </AppProviders>,
  );
}

const base = { 'GET /v1/admin/me': () => ({ status: 200, body: me }) };

describe('A-03 queue and A-04 review (S4, RC-04)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('A-03 lists the mechanics as the server orders them (oldest first) and opens A-04', async () => {
    const api = fakeApi({
      ...base,
      'GET /v1/admin/verifications': () => ({
        status: 200,
        body: { queue: [
          { mechanicId: M, name: 'Mahmoud Synthetic', submittedAt: '2026-12-15T09:00:00Z', resubmission: true, assistantWarnings: 1 },
          { mechanicId: 'm2', name: 'Karim Synthetic', submittedAt: '2026-12-15T10:00:00Z', resubmission: false, assistantWarnings: 0 },
        ] },
      }),
      [`GET /v1/admin/verifications/${M}`]: () => ({ status: 200, body: review() }),
    });
    const user = userEvent.setup();
    renderApp(api.impl, '/verifications');
    expect(await screen.findByRole('heading', { name: 'Verification queue' })).toBeInTheDocument();
    await screen.findByText('Mahmoud Synthetic');
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows.map((r) => within(r).getAllByRole('cell')[0]!.textContent)).toEqual(['Mahmoud SyntheticResubmission', 'Karim Synthetic']);
    await user.click(within(rows[0]!).getByRole('button', { name: 'Review' }));
    expect(await screen.findByRole('heading', { name: 'Mahmoud Synthetic' })).toBeInTheDocument();
    expect(screen.getByText('01000000102')).toBeInTheDocument();
  });

  it('findings are advisory: shown per document, nothing is pre-selected; approve needs the whole checklist and a confirmation', async () => {
    const api = fakeApi({
      ...base,
      [`GET /v1/admin/verifications/${M}`]: () => ({ status: 200, body: review() }),
      [`POST /v1/admin/verifications/${M}/approve`]: () => ({ status: 200, body: { mechanicId: M, verificationStatus: 'verified' } }),
    });
    const user = userEvent.setup();
    renderApp(api.impl, `/verifications/${M}`);
    expect(await screen.findByText('Assistant warning – the admin decides. Findings never choose a decision.')).toBeInTheDocument();
    expect(within(screen.getByTestId('doc-ID_BACK')).getByText('Photo looks blurred: ask for a sharper photo.')).toBeInTheDocument();
    expect(within(screen.getByTestId('doc-SELFIE')).getByText('Assistant unavailable – review manually')).toBeInTheDocument();
    for (const box of screen.getAllByRole('checkbox')) expect(box).not.toBeChecked();

    const approve = screen.getByRole('button', { name: 'Approve' });
    expect(approve).toBeDisabled();
    for (const label of [
      'ID or licence readable and not expired',
      'National-ID number consistent (birth date, governorate, gender)',
      'Name on the document matches the profile',
      'Selfie matches the document photo',
      'No duplicate document on another account',
      'No unresolved tampering warning',
    ]) await user.click(screen.getByLabelText(label));
    expect(approve).toBeDisabled(); // experience proof still open
    expect(screen.getByLabelText('Plausible')).toBeDisabled(); // no proof uploaded
    await user.click(screen.getByLabelText('Not provided'));
    await user.click(approve);
    const dialog = await screen.findByRole('dialog', { name: 'Approve this mechanic?' });
    expect(api.calls.some((c) => c.key.endsWith('/approve'))).toBe(false);
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    expect(await screen.findByText('Decision saved.')).toBeInTheDocument();
    expect(api.calls.find((c) => c.key.endsWith('/approve'))!.body).toEqual({
      checklist: {
        idReadableNotExpired: true, nationalIdConsistent: true, nameMatchesProfile: true, selfieMatchesId: true,
        noDuplicateDocument: true, noUnresolvedTamperingWarning: true, experienceProof: 'not_provided',
      },
    });
  });

  it('reject: a fixed reason, the documents to upload again and a confirmation; tampering warns about the lock', async () => {
    const api = fakeApi({
      ...base,
      [`GET /v1/admin/verifications/${M}`]: () => ({ status: 200, body: review() }),
      [`POST /v1/admin/verifications/${M}/reject`]: () => ({ status: 200, body: { mechanicId: M, verificationStatus: 'rejected', resubmissionLocked: false } }),
    });
    const user = userEvent.setup();
    renderApp(api.impl, `/verifications/${M}`);
    const reject = await screen.findByRole('button', { name: 'Reject' });
    await user.click(reject);
    expect(screen.getByText('This field is required.')).toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: 'Reason' }));
    await user.click(screen.getByRole('option', { name: 'Suspected tampering' }));
    expect(screen.getByText('This reason puts resubmission on hold until an admin unlocks it.')).toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: 'Reason' }));
    await user.click(screen.getByRole('option', { name: 'Unreadable or blurry' }));
    await user.click(reject);
    expect(screen.getByText('Choose the document to upload again.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const failedGroup = screen.getByRole('group', { name: 'Documents to upload again' });
    await user.click(within(failedGroup).getByLabelText('ID – back'));
    await user.type(screen.getByLabelText('Note to the mechanic'), 'Back side is blurred');
    await user.click(reject);
    await user.click(within(await screen.findByRole('dialog', { name: 'Reject the documents?' })).getByRole('button', { name: 'Confirm' }));
    await screen.findByText('Decision saved.');
    expect(api.calls.find((c) => c.key.endsWith('/reject'))!.body).toEqual({
      reasonCode: 'unreadable_blurry', note: 'Back side is blurred', failedDocTypes: ['ID_BACK'],
    });
  });

  it('"other" needs a note; a server conflict (decided by another admin) is shown', async () => {
    const api = fakeApi({
      ...base,
      [`GET /v1/admin/verifications/${M}`]: () => ({ status: 200, body: review() }),
      [`POST /v1/admin/verifications/${M}/reject`]: () => ({ status: 409, body: { error: { code: 'CONFLICT', message: 'This action conflicts with the current state. Refresh and try again.' } } }),
    });
    const user = userEvent.setup();
    renderApp(api.impl, `/verifications/${M}`);
    await user.click(await screen.findByRole('combobox', { name: 'Reason' }));
    await user.click(screen.getByRole('option', { name: 'Other' }));
    await user.click(screen.getByRole('button', { name: 'Reject' }));
    expect(screen.getByText('Write the reason (at least 5 characters).')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Note to the mechanic'), 'Profile photo is a cartoon');
    await user.click(screen.getByRole('button', { name: 'Reject' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Confirm' }));
    expect(await screen.findByText('This action conflicts with the current state. Refresh and try again.')).toBeInTheDocument();
  });

  it('a locked rejection shows the history and can be unlocked with a reason', async () => {
    let locked = true;
    const api = fakeApi({
      ...base,
      [`GET /v1/admin/verifications/${M}`]: () => ({
        status: 200,
        body: review({
          verificationStatus: 'rejected', resubmissionLocked: locked, rejectionCode: 'suspected_tampering', failedDocTypes: ['ID_FRONT'],
          history: [{ decision: 'rejected', rejectionCode: 'suspected_tampering', note: null, failedDocTypes: ['ID_FRONT'], locked: true, submittedAt: '2026-12-15T09:00:00Z', decidedAt: '2026-12-15T11:00:00Z', admin: 'Nour Admin' }],
        }),
      }),
      [`POST /v1/admin/verifications/${M}/unlock`]: () => {
        locked = false;
        return { status: 200, body: { mechanicId: M, resubmissionLocked: false } };
      },
    });
    const user = userEvent.setup();
    renderApp(api.impl, `/verifications/${M}`);
    const history = await screen.findByTestId('history');
    expect(within(history).getByText('Rejected · Suspected tampering · ID – front · On hold')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument(); // no decision on a rejected mechanic
    await user.click(screen.getByRole('button', { name: 'Unlock' }));
    expect(api.calls.some((c) => c.key.endsWith('/unlock'))).toBe(false);
    await user.type(screen.getByLabelText('Reason'), 'Original ID checked at the office');
    await user.click(screen.getByRole('button', { name: 'Unlock' }));
    expect(await screen.findByText('Resubmission allowed again.')).toBeInTheDocument();
    expect(api.calls.find((c) => c.key.endsWith('/unlock'))!.body).toEqual({ reason: 'Original ID checked at the office' });
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Unlock' })).not.toBeInTheDocument());
  });

  it('a document opens only through the API; an integrity failure is shown, not the file', async () => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:doc-1'), revokeObjectURL: vi.fn() }));
    const api = fakeApi({
      ...base,
      [`GET /v1/admin/verifications/${M}`]: () => ({ status: 200, body: review() }),
      'GET /v1/admin/documents/d1': () => ({ status: 200, raw: new Uint8Array([0xff, 0xd8, 0xff]), type: 'image/jpeg' }),
      'GET /v1/admin/documents/d2': () => ({
        status: 409,
        body: { error: { code: 'DOCUMENT_INTEGRITY_FAILED', message: 'Document integrity check failed. The document is blocked and the team has been alerted.' } },
      }),
    });
    const user = userEvent.setup();
    renderApp(api.impl, `/verifications/${M}`);
    const front = await screen.findByTestId('doc-ID_FRONT');
    await user.click(within(front).getByRole('button', { name: 'Open' }));
    const dialog = await screen.findByRole('dialog', { name: 'ID – front' });
    expect(within(dialog).getByRole('img', { name: 'ID – front' })).toHaveAttribute('src', 'blob:doc-1');
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await user.click(within(screen.getByTestId('doc-ID_BACK')).getByRole('button', { name: 'Open' }));
    expect(await within(screen.getByTestId('doc-ID_BACK')).findByText(/integrity check failed/)).toBeInTheDocument();
  });

  it('Arabic: findings in Arabic, reasons and documents translated', async () => {
    const api = fakeApi({ ...base, [`GET /v1/admin/verifications/${M}`]: () => ({ status: 200, body: review() }) });
    renderApp(api.impl, `/verifications/${M}`, 'ar');
    expect(await screen.findByText('الصورة تبدو غير واضحة: اطلب صورة أوضح.')).toBeInTheDocument();
    expect(within(screen.getByTestId('doc-ID_BACK')).getByRole('heading', { name: 'البطاقة – الظهر' })).toBeInTheDocument();
    expect(document.documentElement.dir).toBe('rtl');
  });
});

describe('US-043 users list and search', () => {
  beforeEach(() => localStorage.clear());

  it('searches by name or mobile and filters by role; a mechanic opens A-04', async () => {
    const api = fakeApi({
      ...base,
      'GET /v1/admin/users': (_b, url) => ({
        status: 200,
        body: {
          page: 1, pageSize: 20, total: url.searchParams.get('q') ? 1 : 2,
          users: [
            { id: M, role: 'mechanic', firstName: 'Mahmoud', lastName: 'Synthetic', phone: '+201000000102', accountStatus: 'active', createdAt: '2026-12-14T09:00:00Z', lastLoginAt: null, verificationStatus: 'rejected', resubmissionLocked: true },
            ...(url.searchParams.get('q') ? [] : [{ id: 'c1', role: 'customer', firstName: 'Hala', lastName: 'Synthetic', phone: '+201000000103', accountStatus: 'active', createdAt: '2026-12-13T09:00:00Z', lastLoginAt: null, verificationStatus: null, resubmissionLocked: null }]),
          ],
        },
      }),
      [`GET /v1/admin/verifications/${M}`]: () => ({ status: 200, body: review() }),
    });
    const user = userEvent.setup();
    renderApp(api.impl, '/users');
    expect(await screen.findByTestId('users-total')).toHaveTextContent('2 users');
    expect(within(screen.getByTestId(`user-${M}`)).getByText('On hold')).toBeInTheDocument();
    expect(within(screen.getByTestId('user-c1')).queryByRole('button', { name: 'Review' })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Name or mobile'), '01000000102');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(screen.getByTestId('users-total')).toHaveTextContent('1 users'));
    await user.click(screen.getByRole('combobox', { name: 'Role' }));
    await user.click(screen.getByRole('option', { name: 'Mechanic' }));
    await waitFor(() => expect(api.calls.at(-1)!.query).toBe('?q=01000000102&role=mechanic'));

    await user.click(within(screen.getByTestId(`user-${M}`)).getByRole('button', { name: 'Review' }));
    expect(await screen.findByRole('heading', { name: 'Mahmoud Synthetic' })).toBeInTheDocument();
  });

  it('the sidebar opens Verification and Users; Reports is still to come', async () => {
    const api = fakeApi({
      ...base,
      'GET /v1/admin/dashboard': () => ({ status: 200, body: { pendingVerifications: 2, newReports: 0, lockedResubmissions: 1 } }),
      'GET /v1/admin/verifications': () => ({ status: 200, body: { queue: [] } }),
      'GET /v1/admin/users': () => ({ status: 200, body: { page: 1, pageSize: 20, total: 0, users: [] } }),
    });
    const user = userEvent.setup();
    renderApp(api.impl, '/');
    expect(await screen.findByTestId('count-locked')).toHaveTextContent('1');
    await user.click(screen.getByRole('button', { name: 'Verification' }));
    expect(await screen.findByText('Nobody is waiting for verification.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Users' }));
    expect(await screen.findByText('No results.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reports/ })).toHaveAttribute('aria-disabled', 'true');
  });
});
