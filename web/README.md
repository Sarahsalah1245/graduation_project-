# Fenak web apps (Admin Dashboard; Vendor Portal from S11)

React + TypeScript (register TD-03), libraries per IMP-39 (accepted 2026-12-13): Vite, React Router,
TanStack Query, react-i18next, MUI with RTL, Vitest + Testing Library, Playwright.
Arabic is the default language and the layout is right-to-left; English is left-to-right.

| Path | What |
|---|---|
| `admin/` | Admin Dashboard: A-01 login (password + authenticator code or recovery code), A-02 dashboard shell |
| `packages/ui/` | Shared code: Emerald tokens (same values as the mobile app and Figma), MUI theme with RTL, fonts (Cairo, Inter; OFL), API client |
| `vendor/` | Vendor Portal (S11, not started) |

## Run against the local stack

```bash
npm run up              # from the repository root (NGINX on 127.0.0.1:8080)
cd web && npm install
npm run dev:admin       # http://127.0.0.1:5173 ; /v1 is proxied to the stack
```

Sign in with the Verifier admin `01000000901` and `DEMO_PASSWORD` from your `.env`; the 6-digit code
comes from `npm run demo:totp` (see `docs/DEMO.md`).

**Session (TD-13):** the server sets HttpOnly cookies (`__Host-` prefix); the page never sees a token and
nothing about the session is stored in `localStorage` (only the language choice). Every state-changing
request echoes the readable CSRF cookie in `X-CSRF-Token`. An expired access cookie (15-minute idle
limit) is renewed once through `POST /v1/admin/auth/refresh`; after the 8-hour limit the admin signs in
again. The dev server proxies `/v1`, so the cookies are same-origin, as they are behind NGINX.

## Checks

```bash
npm run typecheck
npm test                # Vitest: API client (CSRF, renewal, errors), login + MFA, dashboard, RTL
npm run build
npx playwright install chromium   # once
npm run e2e             # Playwright: Arabic RTL and English LTR in Chromium, API mocked per test
```
