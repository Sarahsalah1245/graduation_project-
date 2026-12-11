/**
 * S2 – Authentication, roles and consent. Real PostgreSQL; Redis real in CI (memory stand-in locally).
 * Test IDs: TC-AUTH-001 – 016, 018 (API part), 019, 020; TC-SEC-001 – 007, 013, 026, 034, 039, 040;
 * TC-ROLE-001, 002; TC-PRIV-001 (consent record).
 */
import jwt from 'jsonwebtoken';
import { prisma } from '../../src/shared/prisma';
import { business } from '../../src/config/business';
import { api, adminLogin, adminSession, resetDb, closeAll, createAdmin, PASSWORD, register, registrationBody, resetRedis, uniquePhone } from '../helpers/app';

beforeAll(resetDb);
beforeEach(resetRedis);
afterAll(closeAll);

describe('Registration (F-01, US-001, US-002, US-006)', () => {
  test('TC-AUTH-001/002 customer registered with exactly one role; routed to C-16', async () => {
    const { res, body } = await register();
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('customer');
    expect(res.body.next).toBe('C-16');
    expect(res.body.accessToken).toBeTruthy();
    const u = await prisma.user.findUniqueOrThrow({ where: { phone: body.phone } });
    expect(u.role).toBe('CUSTOMER');
    expect(u.phoneVerifiedAt).not.toBeNull();
  });

  test('NFR-010 Arabic names are stored and returned unchanged (UTF-8 end to end)', async () => {
    const { res, body } = await register({ firstName: 'عمر', lastName: 'محمود', language: 'ar' });
    expect(res.status).toBe(201);
    expect(res.body.user.firstName).toBe('عمر');
    const u = await prisma.user.findUniqueOrThrow({ where: { phone: body.phone } });
    expect(`${u.firstName} ${u.lastName}`).toBe('عمر محمود');
  });

  test('TC-PRIV-001 consent stored with notice version at registration', async () => {
    const { body } = await register();
    const u = await prisma.user.findUniqueOrThrow({ where: { phone: body.phone }, include: { consents: true } });
    expect(u.consents).toHaveLength(1);
    expect(u.consents[0]?.noticeVersion).toBe(business.auth.consentNoticeVersion);
  });

  test('BR-03 registration refused without consent; nothing stored', async () => {
    const body = registrationBody({ consent: { accepted: false, noticeVersion: business.auth.consentNoticeVersion } });
    const res = await api().post('/v1/auth/register').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('CONSENT_REQUIRED');
    expect(await prisma.user.count({ where: { phone: body.phone } })).toBe(0);
  });

  test('RC-01 18+ attestation required', async () => {
    const body = registrationBody({ ageConfirmed: false });
    const res = await api().post('/v1/auth/register').send(body);
    expect(res.body.error.code).toBe('AGE_REQUIREMENT');
  });

  test('TC-AUTH-003 each missing required field is rejected; no user created', async () => {
    for (const field of ['firstName', 'phone', 'password', 'otpToken']) {
      const body = registrationBody();
      const phone = body.phone;
      delete (body as Record<string, unknown>)[field];
      const res = await api().post('/v1/auth/register').send(body);
      expect(res.status).toBe(400);
      expect(await prisma.user.count({ where: { phone } })).toBe(0);
    }
  });

  test('TC-AUTH-004 duplicate phone -> "account already exists", no second account', async () => {
    const { body } = await register();
    const again = await api().post('/v1/auth/register').send({ ...body, role: 'mechanic' });
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('ACCOUNT_EXISTS');
    expect(await prisma.user.count({ where: { phone: body.phone } })).toBe(1);
  });

  test('TC-AUTH-005 password stored only as bcrypt hash and never returned', async () => {
    const { res, body } = await register();
    const u = await prisma.user.findUniqueOrThrow({ where: { phone: body.phone } });
    expect(u.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(u.passwordHash).not.toContain(PASSWORD);
    expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  test('TC-AUTH-006 failure inside the transaction leaves no User, Consent or MechanicProfile', async () => {
    await prisma.$executeRawUnsafe(`CREATE OR REPLACE FUNCTION fenak_test_fail() RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'injected'; END; $$ LANGUAGE plpgsql`);
    await prisma.$executeRawUnsafe(`CREATE TRIGGER fenak_test_fail_trg BEFORE INSERT ON "mechanic_profiles" FOR EACH ROW EXECUTE FUNCTION fenak_test_fail()`);
    try {
      const { res, body } = await register({ role: 'mechanic' });
      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL');
      expect(JSON.stringify(res.body)).not.toMatch(/injected|stack|prisma/i); // TC-SEC-034: no internals
      expect(await prisma.user.count({ where: { phone: body.phone } })).toBe(0);
      expect(await prisma.consent.count({ where: { user: { phone: body.phone } } })).toBe(0);
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER fenak_test_fail_trg ON "mechanic_profiles"`);
    }
  });

  test('TC-AUTH-007 / TC-SEC-013 direct API abuse: long name, role admin, malformed phone, extra fields', async () => {
    const cases = [
      registrationBody({ firstName: 'x'.repeat(10_000) }),
      registrationBody({ role: 'admin' }),
      registrationBody({ phone: '12ab' }),
      registrationBody({ role: 'customer', verificationStatus: 'VERIFIED' }),
      registrationBody({ avgRating: 5 }),
      registrationBody({ adminLevel: 'SUPER_ADMIN' }),
    ];
    for (const body of cases) {
      const res = await api().post('/v1/auth/register').send(body);
      expect(res.status).toBe(400);
      expect(await prisma.user.count({ where: { phone: String(body.phone) } })).toBe(0);
    }
  });

  test('TC-AUTH-008/009 mechanic registered Pending with profile; routed to M-02', async () => {
    const { res, body } = await register({ role: 'mechanic' });
    expect(res.status).toBe(201);
    expect(res.body.next).toBe('M-02');
    const p = await prisma.mechanicProfile.findFirstOrThrow({ where: { user: { phone: body.phone } } });
    expect(p.verificationStatus).toBe('PENDING');
  });

  test('TC-AUTH-020 OTP: phone must match the verified OTP phone', async () => {
    const body = registrationBody();
    const res = await api().post('/v1/auth/register').send({ ...body, otpToken: `dev-otp:${uniquePhone()}` });
    expect(res.body.error.code).toBe('PHONE_NOT_VERIFIED');
    const bad = await api().post('/v1/auth/register').send({ ...body, otpToken: 'garbage' });
    expect(bad.body.error.code).toBe('PHONE_NOT_VERIFIED');
  });

  test('TC-SEC-040 GAP-01: shorter than 8 or one of the 10,000 most common passwords is refused', async () => {
    for (const pw of ['short1', '1234567', '12345678', 'password1', 'qwertyuiop', 'IloveYou', 'fenak123']) {
      const res = await api().post('/v1/auth/register').send(registrationBody({ password: pw }));
      expect(res.body.error.code).toBe('WEAK_PASSWORD');
    }
  });

  test('GAP-01: no forced complexity rules – a long letters-only passphrase is accepted', async () => {
    const { res } = await register({ password: 'correct horse battery staple' });
    expect(res.status).toBe(201);
  });

  test('localised error messages (F-21): Arabic by default, English on request', async () => {
    const body = registrationBody({ password: 'weak' });
    const ar = await api().post('/v1/auth/register').send(body);
    expect(ar.body.error.message).toMatch(/[؀-ۿ]/);
    const en = await api().post('/v1/auth/register').set('Accept-Language', 'en').send(body);
    expect(en.body.error.message).toMatch(/at least 8 characters/);
  });
});

describe('Login and tokens (US-003, SEC-02)', () => {
  test('TC-AUTH-011 login issues signed JWT with id, role, expiry (15 min)', async () => {
    const { body } = await register();
    const res = await api().post('/v1/auth/login').send({ phone: body.phone, password: PASSWORD });
    expect(res.status).toBe(200);
    const claims = jwt.decode(res.body.accessToken) as jwt.JwtPayload;
    expect(claims.sub).toBe(res.body.user.id);
    expect(claims.role).toBe('CUSTOMER');
    expect(claims.exp! - claims.iat!).toBe(15 * 60);
    expect(claims.aud).toBe('fenak-mobile');
    expect(res.body.next).toBe('C-01');
  });

  test('TC-AUTH-012 / TC-SEC-002 identical generic error for wrong password and unknown phone', async () => {
    const { body } = await register();
    const wrong = await api().post('/v1/auth/login').send({ phone: body.phone, password: 'Wrong-pass-1' });
    const unknown = await api().post('/v1/auth/login').send({ phone: uniquePhone(), password: 'Wrong-pass-1' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  test('TC-SEC-002 no meaningful timing difference (median ratio within 0.5–2.0, 15 samples each)', async () => {
    const { body } = await register();
    const time = async (phone: string) => {
      const t = process.hrtime.bigint();
      await api().post('/v1/auth/login').send({ phone, password: 'Wrong-pass-1' });
      return Number(process.hrtime.bigint() - t) / 1e6;
    };
    const known: number[] = [];
    const unknown: number[] = [];
    for (let i = 0; i < 15; i++) {
      await resetRedis(); // keep below the lockout threshold
      known.push(await time(body.phone));
      unknown.push(await time(uniquePhone()));
    }
    const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]!;
    const ratio = med(known) / med(unknown);
    expect(ratio).toBeGreaterThan(0.5);
    expect(ratio).toBeLessThan(2);
  });

  test('TC-AUTH-014 mechanic routing by verification status', async () => {
    const expectations = [
      ['VERIFIED', 'M-03'],
      ['PENDING', 'M-01'],
      ['REJECTED', 'M-01'],
    ] as const;
    for (const [status, next] of expectations) {
      const { body } = await register({ role: 'mechanic' });
      await prisma.mechanicProfile.updateMany({
        where: { user: { phone: body.phone } },
        data: { verificationStatus: status, rejectionReason: status === 'REJECTED' ? 'Document unreadable' : null },
      });
      const res = await api().post('/v1/auth/login').send({ phone: body.phone, password: PASSWORD });
      expect(res.body.next).toBe(next);
      if (status === 'REJECTED') expect(res.body.user.rejectionReason).toBe('Document unreadable');
    }
  });

  test('TC-AUTH-015 / TC-ROLE-002 protected endpoint with and without token', async () => {
    const { res } = await register();
    expect((await api().get('/v1/me')).status).toBe(401);
    const ok = await api().get('/v1/me').set('Authorization', `Bearer ${res.body.accessToken}`);
    expect(ok.status).toBe(200);
    expect(ok.body.role).toBe('customer');
  });

  test('TC-AUTH-016 / TC-SEC-005 expired token refused', async () => {
    const { res } = await register();
    const c = jwt.decode(res.body.accessToken) as jwt.JwtPayload;
    const expired = jwt.sign(
      { role: c.role, tv: c.tv, sid: c.sid, exp: Math.floor(Date.now() / 1000) - 10 },
      process.env.JWT_ACCESS_SECRET!,
      { algorithm: 'HS256', subject: c.sub, audience: 'fenak-mobile', issuer: 'fenak-api' },
    );
    expect((await api().get('/v1/me').set('Authorization', `Bearer ${expired}`)).status).toBe(401);
  });

  test('TC-SEC-003 tampered payload (role changed) refused', async () => {
    const { res } = await register();
    const [h, p, s] = res.body.accessToken.split('.');
    const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
    payload.role = 'ADMIN';
    const forged = `${h}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.${s}`;
    expect((await api().get('/v1/me').set('Authorization', `Bearer ${forged}`)).status).toBe(401);
  });

  test('TC-SEC-004 alg=none and other algorithms refused', async () => {
    const { res } = await register();
    const c = jwt.decode(res.body.accessToken) as jwt.JwtPayload;
    const none = jwt.sign({ ...c }, '', { algorithm: 'none' });
    const hs512 = jwt.sign({ role: c.role, tv: c.tv, sid: c.sid }, process.env.JWT_ACCESS_SECRET!, {
      algorithm: 'HS512', subject: c.sub, audience: 'fenak-mobile', issuer: 'fenak-api',
    });
    for (const t of [none, hs512]) expect((await api().get('/v1/me').set('Authorization', `Bearer ${t}`)).status).toBe(401);
  });

  test('TC-AUTH-018/019 / TC-SEC-026 logout revokes the session: copied token refused, device token removed', async () => {
    const { res } = await register();
    const token = res.body.accessToken as string;
    const auth = { Authorization: `Bearer ${token}` };
    const device = 'fcm-test-token-0123456789';
    expect((await api().post('/v1/auth/device-tokens').set(auth).send({ token: device, platform: 'android' })).status).toBe(204);
    expect(await prisma.deviceToken.count({ where: { token: device } })).toBe(1);
    expect((await api().post('/v1/auth/logout').set(auth).send({ deviceToken: device })).status).toBe(204);
    expect((await api().get('/v1/me').set(auth)).status).toBe(401);
    expect(await prisma.deviceToken.count({ where: { token: device } })).toBe(0);
    expect((await api().post('/v1/auth/refresh').send({ refreshToken: res.body.refreshToken })).status).toBe(401);
  });

  test('SEC-09 refresh rotation; reuse of a rotated refresh token revokes the session', async () => {
    const { res } = await register();
    const r1 = await api().post('/v1/auth/refresh').send({ refreshToken: res.body.refreshToken });
    expect(r1.status).toBe(200);
    expect(r1.body.refreshToken).not.toBe(res.body.refreshToken);
    const reuse = await api().post('/v1/auth/refresh').send({ refreshToken: res.body.refreshToken });
    expect(reuse.status).toBe(401);
    // the whole session (including the newest token) is now revoked
    expect((await api().post('/v1/auth/refresh').send({ refreshToken: r1.body.refreshToken })).status).toBe(401);
    expect((await api().get('/v1/me').set('Authorization', `Bearer ${r1.body.accessToken}`)).status).toBe(401);
  });

  test('suspended account cannot log in and its tokens stop working (SEC-35 base)', async () => {
    const { res, body } = await register();
    await prisma.user.update({ where: { phone: body.phone }, data: { accountStatus: 'SUSPENDED' } });
    const login = await api().post('/v1/auth/login').send({ phone: body.phone, password: PASSWORD });
    expect(login.status).toBe(403);
    await resetRedis(); // drop cached auth view (the S12 suspend action invalidates it)
    expect((await api().get('/v1/me').set('Authorization', `Bearer ${res.body.accessToken}`)).status).toBe(403);
  });
});

describe('Brute force (TC-SEC-001, SD-06)', () => {
  test('5 failures lock the account for 15 min; correct password refused while locked; generic message', async () => {
    const { body } = await register();
    for (let i = 0; i < 5; i++) {
      const r = await api().post('/v1/auth/login').send({ phone: body.phone, password: 'Wrong-pass-1' });
      expect(r.body.error.code).toBe('INVALID_CREDENTIALS');
    }
    const locked = await api().post('/v1/auth/login').send({ phone: body.phone, password: PASSWORD });
    expect(locked.status).toBe(429);
    expect(locked.body.error.code).toBe('ACCOUNT_LOCKED');
    // An unknown phone behaves identically (no enumeration through the lockout)
    const ghost = uniquePhone();
    for (let i = 0; i < 5; i++) await api().post('/v1/auth/login').send({ phone: ghost, password: 'Wrong-pass-1' });
    expect((await api().post('/v1/auth/login').send({ phone: ghost, password: PASSWORD })).body.error.code).toBe('ACCOUNT_LOCKED');
  });
});

describe('Audiences and roles (BR-29, TC-SEC-006/007, TC-ROLE-001)', () => {
  test('TC-SEC-006 customer and mechanic tokens refused on every admin endpoint with 403', async () => {
    const c = (await register()).res.body.accessToken;
    const m = (await register({ role: 'mechanic' })).res.body.accessToken;
    for (const t of [c, m]) {
      for (const path of ['/v1/admin/me', '/v1/admin/dashboard']) {
        expect((await api().get(path).set('Authorization', `Bearer ${t}`)).status).toBe(403);
      }
    }
  });

  test('TC-SEC-007 admin token refused on mobile endpoints with 403', async () => {
    const { token } = await adminLogin();
    expect((await api().get('/v1/me').set('Authorization', `Bearer ${token}`)).status).toBe(403);
    expect((await api().post('/v1/auth/device-tokens').set('Authorization', `Bearer ${token}`).send({ token: 'x'.repeat(20), platform: 'android' })).status).toBe(403);
  });

  test('TC-ROLE-001 admin credentials refused by the mobile login (generic error)', async () => {
    const a = await createAdmin();
    const r = await api().post('/v1/auth/login').send({ phone: a.phone, password: PASSWORD });
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('mobile users cannot use the admin login', async () => {
    const { body } = await register();
    const r = await api().post('/v1/admin/auth/login').send({ phone: body.phone, password: PASSWORD, mfaCode: '123456' });
    expect(r.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});

describe('Admin login (A-01, SEC-11, SD-04)', () => {
  test('TC-SEC-039 MFA is required; wrong code refused; correct code admits; audit entry written', async () => {
    const a = await createAdmin();
    const noCode = await api().post('/v1/admin/auth/login').send({ phone: a.phone, password: PASSWORD });
    expect(noCode.body.error.code).toBe('MFA_REQUIRED');
    const bad = await api().post('/v1/admin/auth/login').send({ phone: a.phone, password: PASSWORD, mfaCode: '000000' });
    expect(bad.status).toBe(401);
    const ok = await api().post('/v1/admin/auth/login').send({ phone: a.phone, password: PASSWORD, mfaCode: a.code() });
    expect(ok.status).toBe(200);
    const s = adminSession(ok);
    expect((jwt.decode(s.token) as jwt.JwtPayload).aud).toBe('fenak-admin');
    const dash = await api().get('/v1/admin/dashboard').set('Cookie', s.cookie);
    expect(dash.status).toBe(200);
    expect(dash.body).toHaveProperty('pendingVerifications');
    expect(await prisma.auditLog.count({ where: { actorId: a.user.id, action: 'admin.login' } })).toBe(1);
  });

  test('TC-SEC-039 admin idle timeout: refresh refused after 15 min without activity', async () => {
    const { session } = await adminLogin();
    await prisma.refreshToken.updateMany({ where: { audience: 'fenak-admin', revokedAt: null, rotatedAt: null, expiresAt: { gt: new Date() } }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const r = await api().post('/v1/admin/auth/refresh').set('Cookie', session.cookie).set('X-CSRF-Token', session.csrf);
    expect(r.status).toBe(401);
  });

  test('admin lockout after 5 failures is 30 min (SD-06)', async () => {
    const a = await createAdmin();
    for (let i = 0; i < 5; i++) await api().post('/v1/admin/auth/login').send({ phone: a.phone, password: 'Wrong-pass-1', mfaCode: '000000' });
    const r = await api().post('/v1/admin/auth/login').send({ phone: a.phone, password: PASSWORD, mfaCode: a.code() });
    expect(r.body.error.code).toBe('ACCOUNT_LOCKED');
    const { redis } = await import('../../src/shared/redis');
    const ttl = await redis.ttl(`lo:l:admin:${a.phone}`);
    expect(ttl).toBeGreaterThan(29 * 60);
    expect(ttl).toBeLessThanOrEqual(30 * 60);
  });

  test('audit log is append-only (TC-SEC-031)', async () => {
    const a = await createAdmin();
    await api().post('/v1/admin/auth/login').send({ phone: a.phone, password: PASSWORD, mfaCode: a.code() });
    await expect(prisma.auditLog.updateMany({ where: { actorId: a.user.id }, data: { action: 'tampered' } })).rejects.toThrow();
    await expect(prisma.auditLog.deleteMany({ where: { actorId: a.user.id } })).rejects.toThrow();
  });
});

describe('API hardening (TC-SEC-034, SEC-33)', () => {
  test('CORS refused for a foreign origin; security headers present; unknown route 404 JSON', async () => {
    const r = await api().options('/v1/auth/login').set('Origin', 'https://evil.example').set('Access-Control-Request-Method', 'POST');
    expect(r.headers['access-control-allow-origin']).toBeUndefined();
    const h = await api().get('/health');
    expect(h.headers['x-powered-by']).toBeUndefined();
    expect(h.headers['x-content-type-options']).toBe('nosniff');
    expect(h.headers['content-security-policy']).toContain("default-src 'none'");
    const nf = await api().get('/v1/nope');
    expect(nf.status).toBe(404);
    expect(nf.body.error.code).toBe('NOT_FOUND');
  });

  test('malformed JSON body -> 400 without internals', async () => {
    const r = await api().post('/v1/auth/login').set('Content-Type', 'application/json').send('{"phone":');
    expect(r.status).toBe(400);
    expect(JSON.stringify(r.body)).not.toMatch(/stack|SyntaxError/);
  });
});
