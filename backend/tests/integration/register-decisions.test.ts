/**
 * S2 behaviour decided in the Conflicts & Team Decisions Register (docs/spec/Decisions_Register.pdf):
 * RC-01 / SD-02 social sign-in + one-time phone OTP, RC-02 / SEC-38 password reset, RC-02 / GAP-31 phone
 * change, TD-13 admin cookies + CSRF, SD-05 revoked-user list, SD-06 limits, GAP-29 minimum app version.
 */
import { prisma } from '../../src/shared/prisma';
import { business } from '../../src/config/business';
import { revokeUser } from '../../src/modules/auth/tokens';
import {
  api, adminLogin, adminSession, closeAll, createAdmin, NEW_PASSWORD, PASSWORD, register, registrationBody, resetDb, resetRedis, uniquePhone,
} from '../helpers/app';

beforeAll(resetDb);
beforeEach(resetRedis);
afterAll(closeAll);

let uidSeq = 0;
const uid = () => `uid${Date.now()}${++uidSeq}`;
const profile = (over: Record<string, unknown> = {}) => ({
  firstName: 'Mona',
  lastName: 'Social',
  language: 'ar',
  ageConfirmed: true,
  consent: { accepted: true, noticeVersion: business.auth.consentNoticeVersion },
  ...over,
});
const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });

describe('Google sign-in for customers (RC-01, SD-02; Google only – IMP-34)', () => {
  test('first sign-in asks for registration; with profile + consent the customer is created and must verify a phone once', async () => {
    const id = uid();
    const first = await api().post('/v1/auth/social').send({ idToken: `dev-google:${id}:Mona@Example.com` });
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ registrationRequired: true, next: 'G-04' });
    expect(first.body.accessToken).toBeUndefined();

    const created = await api().post('/v1/auth/social').send({ idToken: `dev-google:${id}:Mona@Example.com`, profile: profile() });
    expect(created.status).toBe(201);
    expect(created.body.next).toBe('PHONE_OTP');
    const u = await prisma.user.findUniqueOrThrow({ where: { firebaseUid: id }, include: { consents: true } });
    expect(u).toMatchObject({ role: 'CUSTOMER', authProvider: 'GOOGLE', phone: null, passwordHash: null, email: 'mona@example.com' });
    expect(u.consents).toHaveLength(1);

    // Until the phone OTP the account can do nothing else (SD-02).
    const blocked = await api().get('/v1/me').set(bearer(created.body.accessToken));
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('PHONE_VERIFICATION_REQUIRED');

    const phone = uniquePhone();
    const verified = await api().post('/v1/auth/phone/verify').set(bearer(created.body.accessToken)).send({ otpToken: `dev-otp:${phone}` });
    expect(verified.status).toBe(200);
    expect(verified.body.next).toBe('C-16');
    const me = await api().get('/v1/me').set(bearer(created.body.accessToken));
    expect(me.status).toBe(200);
    expect(me.body.phone).toBe(phone);

    // Only once.
    const again = await api().post('/v1/auth/phone/verify').set(bearer(created.body.accessToken)).send({ otpToken: `dev-otp:${uniquePhone()}` });
    expect(again.body.error.code).toBe('CONFLICT');

    // Later sign-ins go straight in.
    const later = await api().post('/v1/auth/social').send({ idToken: `dev-google:${id}` });
    expect(later.status).toBe(200);
    expect(later.body.next).toBe('C-01');
  });

  test('Sign in with Apple is not offered (Android only, IMP-34)', async () => {
    const r = await api().post('/v1/auth/social').send({ idToken: `dev-apple:${uid()}`, profile: profile({ language: 'en' }) });
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('consent and 18+ are required for a social account too (RC-15, OQ-08)', async () => {
    const noConsent = await api().post('/v1/auth/social').send({ idToken: `dev-google:${uid()}`, profile: profile({ consent: { accepted: false, noticeVersion: 'x' } }) });
    expect(noConsent.body.error.code).toBe('CONSENT_REQUIRED');
    const notAdult = await api().post('/v1/auth/social').send({ idToken: `dev-google:${uid()}`, profile: profile({ ageConfirmed: false }) });
    expect(notAdult.body.error.code).toBe('AGE_REQUIREMENT');
  });

  test('a phone already used by another account cannot be linked (OQ-20, SD-03)', async () => {
    const { body } = await register();
    const s = await api().post('/v1/auth/social').send({ idToken: `dev-google:${uid()}`, profile: profile() });
    const r = await api().post('/v1/auth/phone/verify').set(bearer(s.body.accessToken)).send({ otpToken: `dev-otp:${body.phone}` });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe('ACCOUNT_EXISTS');
  });

  test('mechanics never use social sign-in (RC-01)', async () => {
    const { res } = await register({ role: 'mechanic' });
    const id = uid();
    await prisma.user.update({ where: { id: res.body.user.id }, data: { firebaseUid: id } });
    const r = await api().post('/v1/auth/social').send({ idToken: `dev-google:${id}` });
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('an email already used by another account is not copied (email optional, unique)', async () => {
    const a = await api().post('/v1/auth/social').send({ idToken: `dev-google:${uid()}:same@example.com`, profile: profile() });
    const b = await api().post('/v1/auth/social').send({ idToken: `dev-google:${uid()}:same@example.com`, profile: profile() });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: b.body.user.id } })).email).toBeNull();
  });

  test('an invalid social token is refused with the generic error', async () => {
    const r = await api().post('/v1/auth/social').send({ idToken: 'dev-otp:+201012345678' });
    expect(r.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});

describe('Password reset by phone OTP (RC-02, SEC-38, G-06)', () => {
  test('reset changes the password and signs the account out on every device; audit entry written', async () => {
    const { res, body } = await register();
    const oldAccess = res.body.accessToken as string;
    const oldRefresh = res.body.refreshToken as string;
    const r = await api().post('/v1/auth/password/reset').send({ phone: body.phone, otpToken: `dev-otp:${body.phone}`, newPassword: NEW_PASSWORD });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ status: 'ok', next: 'G-05' });
    expect((await api().get('/v1/me').set(bearer(oldAccess))).status).toBe(401);
    expect((await api().post('/v1/auth/refresh').send({ refreshToken: oldRefresh })).status).toBe(401);
    expect((await api().post('/v1/auth/login').send({ phone: body.phone, password: PASSWORD })).status).toBe(401);
    expect((await api().post('/v1/auth/login').send({ phone: body.phone, password: NEW_PASSWORD })).status).toBe(200);
    expect(await prisma.auditLog.count({ where: { actorId: res.body.user.id, action: 'auth.password_reset' } })).toBe(1);
  });

  test('same response whether or not the number has an account', async () => {
    const phone = uniquePhone();
    const r = await api().post('/v1/auth/password/reset').send({ phone, otpToken: `dev-otp:${phone}`, newPassword: NEW_PASSWORD });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ status: 'ok', next: 'G-05' });
  });

  test('OTP for another number, weak password, and admin accounts are refused or ignored', async () => {
    const { body } = await register();
    const wrong = await api().post('/v1/auth/password/reset').send({ phone: body.phone, otpToken: `dev-otp:${uniquePhone()}`, newPassword: NEW_PASSWORD });
    expect(wrong.body.error.code).toBe('PHONE_NOT_VERIFIED');
    const weak = await api().post('/v1/auth/password/reset').send({ phone: body.phone, otpToken: `dev-otp:${body.phone}`, newPassword: 'password1' });
    expect(weak.body.error.code).toBe('WEAK_PASSWORD');

    const a = await createAdmin();
    const before = (await prisma.user.findUniqueOrThrow({ where: { id: a.user.id } })).passwordHash;
    const adm = await api().post('/v1/auth/password/reset').send({ phone: a.phone, otpToken: `dev-otp:${a.phone}`, newPassword: NEW_PASSWORD });
    expect(adm.body).toEqual({ status: 'ok', next: 'G-05' }); // same response, nothing changed
    expect((await prisma.user.findUniqueOrThrow({ where: { id: a.user.id } })).passwordHash).toBe(before);
  });

  test('a reset lifts an active lockout (the owner proved the phone)', async () => {
    const { body } = await register();
    for (let i = 0; i < 5; i++) await api().post('/v1/auth/login').send({ phone: body.phone, password: 'Wrong-pass-1' });
    expect((await api().post('/v1/auth/login').send({ phone: body.phone, password: PASSWORD })).body.error.code).toBe('ACCOUNT_LOCKED');
    await api().post('/v1/auth/password/reset').send({ phone: body.phone, otpToken: `dev-otp:${body.phone}`, newPassword: NEW_PASSWORD });
    expect((await api().post('/v1/auth/login').send({ phone: body.phone, password: NEW_PASSWORD })).status).toBe(200);
  });

  test('Google accounts are pointed to Google sign-in', async () => {
    const s = await api().post('/v1/auth/social').send({ idToken: `dev-google:${uid()}`, profile: profile() });
    const phone = uniquePhone();
    await api().post('/v1/auth/phone/verify').set(bearer(s.body.accessToken)).send({ otpToken: `dev-otp:${phone}` });
    const r = await api().post('/v1/auth/password/reset').send({ phone, otpToken: `dev-otp:${phone}`, newPassword: NEW_PASSWORD });
    expect(r.body.error.code).toBe('USE_PROVIDER_SIGN_IN');
  });
});

describe('Phone number change (RC-02, GAP-31)', () => {
  test('needs the current password and an OTP to the new number; login then uses the new number', async () => {
    const { res } = await register();
    const auth = bearer(res.body.accessToken);
    const next = uniquePhone();
    const bad = await api().post('/v1/me/phone').set(auth).send({ currentPassword: 'Wrong-pass-1', otpToken: `dev-otp:${next}` });
    expect(bad.body.error.code).toBe('INVALID_CREDENTIALS');
    const ok = await api().post('/v1/me/phone').set(auth).send({ currentPassword: PASSWORD, otpToken: `dev-otp:${next}` });
    expect(ok.status).toBe(200);
    expect(ok.body.phone).toBe(next);
    expect((await api().post('/v1/auth/login').send({ phone: next, password: PASSWORD })).status).toBe(200);
    expect(await prisma.auditLog.count({ where: { actorId: res.body.user.id, action: 'user.phone_changed' } })).toBe(1);
  });

  test('a number that belongs to another account is refused', async () => {
    const other = await register();
    const { res } = await register();
    const r = await api().post('/v1/me/phone').set(bearer(res.body.accessToken)).send({ currentPassword: PASSWORD, otpToken: `dev-otp:${other.body.phone}` });
    expect(r.body.error.code).toBe('ACCOUNT_EXISTS');
  });
});

describe('Admin session cookies and CSRF (TD-13, SD-04)', () => {
  test('tokens are set only as HttpOnly, Secure, SameSite=Strict session cookies, never in the body', async () => {
    const { res, session } = await adminLogin();
    expect(res.body.accessToken).toBeUndefined();
    expect(res.body.refreshToken).toBeUndefined();
    const at = session.raw.find((c) => c.startsWith('__Host-fenak_admin_at='))!;
    const rt = session.raw.find((c) => c.startsWith('__Host-fenak_admin_rt='))!;
    const csrf = session.raw.find((c) => c.startsWith('__Host-fenak_csrf='))!;
    for (const c of [at, rt]) {
      expect(c).toMatch(/HttpOnly/);
      expect(c).toMatch(/Secure/);
      expect(c).toMatch(/SameSite=Strict/);
      expect(c).toMatch(/Path=\//);
      expect(c).not.toMatch(/Max-Age|Expires/); // no "stay logged in"
    }
    expect(csrf).not.toMatch(/HttpOnly/); // the admin web app reads it to send X-CSRF-Token
  });

  test('an admin token copied into an Authorization header is refused', async () => {
    const { token } = await adminLogin();
    expect((await api().get('/v1/admin/me').set(bearer(token))).status).toBe(401);
  });

  test('state-changing admin requests need the CSRF header; logout clears the session', async () => {
    const { session } = await adminLogin();
    const noCsrf = await api().post('/v1/admin/auth/logout').set('Cookie', session.cookie);
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.error.code).toBe('CSRF_INVALID');
    const wrong = await api().post('/v1/admin/auth/logout').set('Cookie', session.cookie).set('X-CSRF-Token', 'x'.repeat(43));
    expect(wrong.body.error.code).toBe('CSRF_INVALID');
    const out = await api().post('/v1/admin/auth/logout').set('Cookie', session.cookie).set('X-CSRF-Token', session.csrf);
    expect(out.status).toBe(204);
    expect((await api().get('/v1/admin/me').set('Cookie', session.cookie)).status).toBe(401);
  });

  test('refresh rotates the cookies and needs CSRF', async () => {
    const { session } = await adminLogin();
    expect((await api().post('/v1/admin/auth/refresh').set('Cookie', session.cookie)).body.error.code).toBe('CSRF_INVALID');
    const r = await api().post('/v1/admin/auth/refresh').set('Cookie', session.cookie).set('X-CSRF-Token', session.csrf);
    expect(r.status).toBe(200);
    const next = adminSession(r);
    expect(next.token).toBeTruthy();
    // The refresh token rotates (the access JWT can be byte-identical within the same second).
    expect(next.jar['__Host-fenak_admin_rt']).not.toBe(session.jar['__Host-fenak_admin_rt']);
    expect(next.csrf).not.toBe(session.csrf);
    expect((await api().get('/v1/admin/me').set('Cookie', next.cookie)).status).toBe(200);
    // Replaying the spent refresh cookie is treated as theft: the whole session is revoked (SEC-09).
    expect((await api().post('/v1/admin/auth/refresh').set('Cookie', session.cookie).set('X-CSRF-Token', session.csrf)).status).toBe(401);
    expect((await api().get('/v1/admin/me').set('Cookie', next.cookie)).status).toBe(401);
  });
});

describe('Revoked-user list (SD-05)', () => {
  test('revoking a user blocks an already-issued access token at once', async () => {
    const { res } = await register();
    const auth = bearer(res.body.accessToken);
    expect((await api().get('/v1/me').set(auth)).status).toBe(200); // now cached for 60 s
    await revokeUser(res.body.user.id);
    expect((await api().get('/v1/me').set(auth)).status).toBe(401);
  });
});

describe('SD-06 limits and GAP-29 minimum app version', () => {
  test('login: the 21st attempt in a minute from one IP is refused', async () => {
    // Fixed one-minute windows: start early in a window so the 21 attempts (bcrypt, a few seconds) all fall in it.
    const intoWindow = (Date.now() / 1000) % 60;
    if (intoWindow > 30) await new Promise((r) => setTimeout(r, (60 - intoWindow) * 1000 + 200));
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) {
      statuses.push((await api().post('/v1/auth/login').send({ phone: uniquePhone(), password: 'Wrong-pass-1' })).status);
    }
    expect(statuses.slice(0, 20).every((s) => s === 401)).toBe(true);
    expect(statuses[20]).toBe(429);
  }, 60_000);

  test('registration: the 11th from one device in a day is refused', async () => {
    const device = 'install-abcdef123456';
    for (let i = 0; i < 10; i++) {
      expect((await api().post('/v1/auth/register').set('X-Device-Id', device).send(registrationBody())).status).toBe(201);
    }
    const r = await api().post('/v1/auth/register').set('X-Device-Id', device).send(registrationBody());
    expect(r.status).toBe(429);
    expect(r.body.error.code).toBe('RATE_LIMITED');
  });

  test('OTP flows: at most 5 phone-token uses per number per 10 minutes', async () => {
    const phone = uniquePhone();
    const codes: string[] = [];
    for (let i = 0; i < 6; i++) {
      const r = await api().post('/v1/auth/password/reset').send({ phone, otpToken: `dev-otp:${phone}`, newPassword: NEW_PASSWORD });
      codes.push(r.status === 200 ? 'ok' : r.body.error.code);
    }
    expect(codes).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', 'RATE_LIMITED']);
  });

  test('an app below the minimum version gets 426 UPDATE_REQUIRED (localised)', async () => {
    const old = await api().post('/v1/auth/login').set('X-App-Version', '0.9.3').send({ phone: uniquePhone(), password: 'x' });
    expect(old.status).toBe(426);
    expect(old.body.error.code).toBe('UPDATE_REQUIRED');
    expect(old.body.error.message).toMatch(/[؀-ۿ]/);
    expect((await api().post('/v1/auth/login').set('X-App-Version', 'garbage').send({})).status).toBe(426);
    const current = await api().post('/v1/auth/login').set('X-App-Version', '1.0.0').send({ phone: uniquePhone(), password: 'Wrong-pass-1' });
    expect(current.status).toBe(401);
  });
});
