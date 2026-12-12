/**
 * Team decisions of 2026-12-12 (docs/DECISIONS.md): IMP-08 admin MFA recovery codes and the "lost phone"
 * reset by another Super-admin; IMP-15 malformed and duplicate cookies; IMP-34 Google only.
 */
import { authenticator } from 'otplib';
import { prisma } from '../../src/shared/prisma';
import { generateRecoveryCodes } from '../../src/modules/auth/mfa-recovery';
import { api, adminLogin, adminSession, closeAll, createAdmin, PASSWORD, resetDb, resetRedis } from '../helpers/app';

beforeAll(resetDb);
beforeEach(resetRedis);
afterAll(closeAll);

describe('IMP-08 recovery codes and MFA reset', () => {
  test('a recovery code signs in once instead of the authenticator code, and is audited', async () => {
    const a = await createAdmin('VERIFIER');
    const { codes, hashes } = generateRecoveryCodes();
    await prisma.user.update({ where: { id: a.user.id }, data: { mfaRecoveryCodes: hashes } });
    const first = await api().post('/v1/admin/auth/login').send({ phone: a.phone, password: PASSWORD, recoveryCode: codes[0] });
    expect(first.status).toBe(200);
    const again = await api().post('/v1/admin/auth/login').send({ phone: a.phone, password: PASSWORD, recoveryCode: codes[0] });
    expect(again.status).toBe(401);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: a.user.id } })).mfaRecoveryCodes).toHaveLength(9);
    expect(await prisma.auditLog.count({ where: { actorId: a.user.id, action: 'admin.mfa_recovery_code_used' } })).toBe(1);
    // another admin's code is useless here
    const other = generateRecoveryCodes();
    expect((await api().post('/v1/admin/auth/login').send({ phone: a.phone, password: PASSWORD, recoveryCode: other.codes[0] })).status).toBe(401);
  });

  test('lost phone: another Super-admin resets the MFA; old code stops working; recorded in the audit log', async () => {
    const lost = await createAdmin('VERIFIER');
    const loggedIn = await api().post('/v1/admin/auth/login').send({ phone: lost.phone, password: PASSWORD, mfaCode: lost.code() });
    const lostSession = adminSession(loggedIn);
    const sup = await adminLogin();
    const r = await api()
      .post(`/v1/admin/admins/${lost.user.id}/mfa-reset`)
      .set('Cookie', sup.session.cookie)
      .set('X-CSRF-Token', sup.session.csrf)
      .send({ reason: 'Phone lost, identity checked in person' });
    expect(r.status).toBe(200);
    expect(r.body.recoveryCodes).toHaveLength(10);
    const secret = new URL(r.body.enrolmentUri).searchParams.get('secret')!;
    // the lost admin's existing session is ended
    expect((await api().get('/v1/admin/me').set('Cookie', lostSession.cookie)).status).toBe(401);
    // the old authenticator no longer works, the new one does
    expect((await api().post('/v1/admin/auth/login').send({ phone: lost.phone, password: PASSWORD, mfaCode: lost.code() })).status).toBe(401);
    await resetRedis();
    expect((await api().post('/v1/admin/auth/login').send({ phone: lost.phone, password: PASSWORD, mfaCode: authenticator.generate(secret) })).status).toBe(200);
    const entry = await prisma.auditLog.findFirst({ where: { action: 'admin.mfa_reset', targetId: lost.user.id } });
    expect(entry).toMatchObject({ actorId: sup.user.id, reason: 'Phone lost, identity checked in person' });
  });

  test('a Verifier cannot reset MFA, and a Super-admin cannot reset their own', async () => {
    const target = await createAdmin('VERIFIER');
    const v = await createAdmin('VERIFIER');
    const vs = adminSession(await api().post('/v1/admin/auth/login').send({ phone: v.phone, password: PASSWORD, mfaCode: v.code() }));
    const byVerifier = await api().post(`/v1/admin/admins/${target.user.id}/mfa-reset`).set('Cookie', vs.cookie).set('X-CSRF-Token', vs.csrf).send({ reason: 'not allowed here' });
    expect(byVerifier.status).toBe(403);
    const sup = await adminLogin();
    const self = await api().post(`/v1/admin/admins/${sup.user.id}/mfa-reset`).set('Cookie', sup.session.cookie).set('X-CSRF-Token', sup.session.csrf).send({ reason: 'resetting myself' });
    expect(self.status).toBe(403);
  });
});

describe('IMP-15 malformed and duplicate cookies', () => {
  test('malformed cookie headers are refused cleanly (401, never 500)', async () => {
    for (const cookie of ['__Host-fenak_admin_at=%E0%A4%A', '__Host-fenak_admin_at', ';;;=;', '__Host-fenak_admin_at=' + 'x'.repeat(5000), '=__Host-fenak_admin_at=abc']) {
      const r = await api().get('/v1/admin/me').set('Cookie', cookie);
      expect(r.status).toBe(401);
    }
  });

  test('a duplicate session cookie (cookie tossing) is refused even when one copy is valid', async () => {
    const { session } = await adminLogin();
    const ok = await api().get('/v1/admin/me').set('Cookie', session.cookie);
    expect(ok.status).toBe(200);
    const dup = await api().get('/v1/admin/me').set('Cookie', `${session.cookie}; __Host-fenak_admin_at=planted`);
    expect(dup.status).toBe(401);
    const dupFirst = await api().get('/v1/admin/me').set('Cookie', `__Host-fenak_admin_at=planted; ${session.cookie}`);
    expect(dupFirst.status).toBe(401);
  });

  test('a duplicate CSRF cookie fails the double-submit check', async () => {
    const { session } = await adminLogin();
    const r = await api()
      .post('/v1/admin/auth/logout')
      .set('Cookie', `${session.cookie}; __Host-fenak_csrf=${session.csrf}`)
      .set('X-CSRF-Token', session.csrf);
    expect(r.status).toBe(403);
  });
});
