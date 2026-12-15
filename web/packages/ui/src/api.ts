import type { Lang } from './tokens';

/** The CSRF cookie the server sets with the admin session; the app echoes it in X-CSRF-Token (TD-13). */
export const CSRF_COOKIE = '__Host-fenak_csrf';

/** An error from the Fenak API (`{ error: { code, message, details } }`), or `NETWORK`. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number | null,
    message: string,
    readonly fields: string[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isNetwork(): boolean {
    return this.code === 'NETWORK';
  }
}

export function readCookie(name: string, cookieString: string = document.cookie): string | undefined {
  for (const part of cookieString.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return undefined;
}

export interface AdminApiOptions {
  /** Base URL; empty in the browser (same origin: Vite proxy in development, NGINX in the stack). */
  baseUrl?: string;
  language: () => Lang;
  fetchImpl?: typeof fetch;
  cookies?: () => string;
  /** Called once when the session cannot be renewed (idle 15 min, 8 h maximum, revoked). */
  onSessionEnded?: () => void;
}

/**
 * Client for the admin API. The session lives only in HttpOnly cookies set by the server (never in
 * JavaScript or localStorage, TD-13); every state-changing request carries the CSRF header. An expired
 * access cookie is renewed once through `POST /v1/admin/auth/refresh`; parallel calls share that renewal.
 */
export class AdminApi {
  private refreshing: Promise<boolean> | null = null;
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly opts: AdminApiOptions) {
    this.fetchImpl = opts.fetchImpl ?? ((...a) => fetch(...a));
  }

  get<T>(path: string): Promise<T> {
    return this.send<T>('GET', path);
  }

  post<T>(path: string, body?: unknown, { renew = true }: { renew?: boolean } = {}): Promise<T> {
    return this.send<T>('POST', path, body, renew);
  }

  /** Binary download (A-04 document viewer: the bytes come through the API from the document service). */
  getBlob(path: string): Promise<Blob> {
    return this.send<Blob>('GET', path, undefined, true, true);
  }

  private async send<T>(method: string, path: string, body?: unknown, renew = true, blob = false): Promise<T> {
    try {
      return await this.request<T>(method, path, body, blob);
    } catch (e) {
      if (!renew || !(e instanceof ApiError) || e.status !== 401 || e.code !== 'UNAUTHENTICATED') throw e;
      if (!(await this.refreshOnce())) {
        this.opts.onSessionEnded?.();
        throw new ApiError('SESSION_EXPIRED', 401, e.message);
      }
      return this.request<T>(method, path, body, blob);
    }
  }

  private refreshOnce(): Promise<boolean> {
    this.refreshing ??= this.request('POST', '/v1/admin/auth/refresh')
      .then(() => true)
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.isNetwork) throw e;
        return false;
      })
      .finally(() => {
        this.refreshing = null;
      });
    return this.refreshing;
  }

  private async request<T>(method: string, path: string, body?: unknown, blob = false): Promise<T> {
    const headers: Record<string, string> = { 'x-lang': this.opts.language() };
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (method !== 'GET') {
      const csrf = readCookie(CSRF_COOKIE, this.opts.cookies?.() ?? document.cookie);
      if (csrf) headers['x-csrf-token'] = csrf;
    }
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.opts.baseUrl ?? ''}${path}`, {
        method,
        headers,
        credentials: 'include',
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError('NETWORK', null, '');
    }
    if (res.status === 204) return undefined as T;
    if (blob && res.ok) return (await res.blob()) as T;
    const data: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const err = (data as { error?: { code?: string; message?: string; details?: { field?: string }[] } } | null)?.error;
      throw new ApiError(
        err?.code ?? 'INTERNAL',
        res.status,
        err?.message ?? '',
        (err?.details ?? []).map((d) => d.field ?? '').filter(Boolean),
      );
    }
    return data as T;
  }
}
