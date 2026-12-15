// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { AdminApi, ApiError, readCookie } from './api';

type Reply = { status: number; body?: unknown };

function fakeFetch(handler: (url: string, init: RequestInit) => Reply | Promise<Reply>) {
  const calls: { url: string; init: RequestInit }[] = [];
  const impl = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const r = await handler(String(url), init ?? {});
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), {
      status: r.status,
      headers: { 'content-type': 'application/json' },
    });
  });
  return { impl: impl as unknown as typeof fetch, calls };
}

const err = (code: string, message = `msg ${code}`) => ({ error: { code, message } });
const headersOf = (init: RequestInit) => init.headers as Record<string, string>;

describe('AdminApi (TD-13: HttpOnly cookies + CSRF double submit)', () => {
  it('sends cookies, x-lang, and the CSRF header on state-changing calls only', async () => {
    const f = fakeFetch(() => ({ status: 200, body: {} }));
    const api = new AdminApi({ language: () => 'ar', fetchImpl: f.impl, cookies: () => 'a=1; __Host-fenak_csrf=tok%2Ben' });
    await api.get('/v1/admin/me');
    await api.post('/v1/admin/auth/logout');
    expect(f.calls[0]!.init.credentials).toBe('include');
    expect(headersOf(f.calls[0]!.init)['x-lang']).toBe('ar');
    expect(headersOf(f.calls[0]!.init)['x-csrf-token']).toBeUndefined();
    expect(headersOf(f.calls[1]!.init)['x-csrf-token']).toBe('tok+en');
  });

  it('keeps the server code, status and localised message', async () => {
    const f = fakeFetch(() => ({ status: 401, body: err('MFA_REQUIRED', 'أدخل الرمز من تطبيق المصادقة.') }));
    const api = new AdminApi({ language: () => 'ar', fetchImpl: f.impl, cookies: () => '' });
    await expect(api.post('/v1/admin/auth/login', {}, { renew: false })).rejects.toMatchObject({
      code: 'MFA_REQUIRED',
      status: 401,
      message: 'أدخل الرمز من تطبيق المصادقة.',
    });
  });

  it('a failed connection is a NETWORK error', async () => {
    const api = new AdminApi({
      language: () => 'en',
      fetchImpl: (() => Promise.reject(new TypeError('offline'))) as typeof fetch,
      cookies: () => '',
    });
    await expect(api.get('/v1/admin/me')).rejects.toSatisfy((e: unknown) => e instanceof ApiError && e.isNetwork);
  });

  it('renews an expired access cookie once and repeats the call; parallel calls share the renewal', async () => {
    let renewed = false;
    const f = fakeFetch((url) => {
      if (url.endsWith('/v1/admin/auth/refresh')) {
        renewed = true;
        return { status: 200, body: { expiresIn: 900 } };
      }
      return renewed ? { status: 200, body: { ok: true } } : { status: 401, body: err('UNAUTHENTICATED') };
    });
    const api = new AdminApi({ language: () => 'en', fetchImpl: f.impl, cookies: () => '__Host-fenak_csrf=c' });
    await Promise.all([api.get('/v1/admin/dashboard'), api.get('/v1/admin/me')]);
    expect(f.calls.filter((c) => c.url.endsWith('/refresh'))).toHaveLength(1);
    expect(headersOf(f.calls.find((c) => c.url.endsWith('/refresh'))!.init)['x-csrf-token']).toBe('c');
  });

  it('ends the session when renewal is refused', async () => {
    const ended = vi.fn();
    const f = fakeFetch((url) =>
      url.endsWith('/refresh') ? { status: 401, body: err('SESSION_EXPIRED') } : { status: 401, body: err('UNAUTHENTICATED') },
    );
    const api = new AdminApi({ language: () => 'en', fetchImpl: f.impl, cookies: () => '', onSessionEnded: ended });
    await expect(api.get('/v1/admin/dashboard')).rejects.toMatchObject({ code: 'SESSION_EXPIRED' });
    expect(ended).toHaveBeenCalledOnce();
  });

  it('wrong credentials (401 INVALID_CREDENTIALS) never trigger a renewal', async () => {
    const f = fakeFetch(() => ({ status: 401, body: err('INVALID_CREDENTIALS') }));
    const api = new AdminApi({ language: () => 'en', fetchImpl: f.impl, cookies: () => '' });
    await expect(api.post('/v1/admin/auth/login', {})).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    expect(f.calls).toHaveLength(1);
  });

  it('getBlob returns the bytes; an error keeps the server code (A-04 viewer)', async () => {
    const calls: string[] = [];
    const impl = (async (url: RequestInfo | URL) => {
      calls.push(String(url));
      return String(url).endsWith('/ok')
        ? new Response(new Uint8Array([0xff, 0xd8, 0xff]), { status: 200, headers: { 'content-type': 'image/jpeg' } })
        : new Response(JSON.stringify(err('DOCUMENT_INTEGRITY_FAILED')), { status: 409 });
    }) as typeof fetch;
    const api = new AdminApi({ language: () => 'en', fetchImpl: impl, cookies: () => '' });
    const blob = await api.getBlob('/v1/admin/documents/ok');
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(new Uint8Array([0xff, 0xd8, 0xff]));
    await expect(api.getBlob('/v1/admin/documents/bad')).rejects.toMatchObject({ code: 'DOCUMENT_INTEGRITY_FAILED', status: 409 });
  });

  it('reads a cookie only by its exact name', () => {
    expect(readCookie('__Host-fenak_csrf', 'x__Host-fenak_csrf=bad; __Host-fenak_csrf=good')).toBe('good');
    expect(readCookie('__Host-fenak_csrf', 'other=1')).toBeUndefined();
  });
});
