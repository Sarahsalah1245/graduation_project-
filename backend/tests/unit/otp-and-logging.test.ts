/** FirebaseOtpVerifier with a locally generated key (no network), and log redaction (TC-SEC-024). */
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { FirebaseOtpVerifier } from '../../src/modules/auth/otp';
import { createLogger } from '../../src/shared/logger';
import { redis } from '../../src/shared/redis';

// otp.ts imports the shared Redis client, which connects on import; close it so Jest can exit.
afterAll(() => redis.quit());

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const pub = publicKey.export({ type: 'spki', format: 'pem' }).toString();
const used = new Set<string>();
const memOnce = async (k: string) => (used.has(k) ? false : (used.add(k), true));
const verifier = new FirebaseOtpVerifier('fenak-test', async () => ({ k1: pub }), 600, memOnce);

function firebaseToken(over: Record<string, unknown> = {}, opts: jwt.SignOptions = {}) {
  return jwt.sign(
    { phone_number: '+201012345678', auth_time: Math.floor(Date.now() / 1000), ...over },
    privateKey,
    { algorithm: 'RS256', keyid: 'k1', audience: 'fenak-test', issuer: 'https://securetoken.google.com/fenak-test', subject: 'uid-1', expiresIn: 3600, ...opts },
  );
}

describe('Firebase phone token verification (RC-01, decision 6)', () => {
  test('valid token returns the E.164 Egyptian phone', async () => {
    await expect(verifier.verify(firebaseToken())).resolves.toBe('+201012345678');
  });
  test('wrong audience, wrong issuer, stale auth, foreign number, unknown key are refused', async () => {
    const bad = [
      firebaseToken({}, { audience: 'other-project' }),
      firebaseToken({}, { issuer: 'https://evil.example' }),
      firebaseToken({ auth_time: Math.floor(Date.now() / 1000) - 3600 }),
      firebaseToken({ phone_number: '+447700900123' }),
      firebaseToken({}, { keyid: 'unknown' }),
      jwt.sign({ phone_number: '+201012345678' }, 'hs-secret-xxxxxxxxxxxxxxxxxxxxxxxxxxxxx', { algorithm: 'HS256' }),
    ];
    for (const t of bad) await expect(verifier.verify(t)).rejects.toMatchObject({ code: 'PHONE_NOT_VERIFIED' });
  });
  test('RC-02: a token is accepted once; a replay is refused', async () => {
    const t = firebaseToken({ nonce: 'replay-test' });
    await expect(verifier.verify(t)).resolves.toBe('+201012345678');
    await expect(verifier.verify(t)).rejects.toMatchObject({ code: 'PHONE_NOT_VERIFIED' });
  });
});

describe('Firebase Google sign-in verification (RC-01, TD-12; Google only – IMP-34)', () => {
  const social = (provider: string, over: Record<string, unknown> = {}) =>
    firebaseToken({ phone_number: undefined, firebase: { sign_in_provider: provider }, ...over });
  test('Google tokens return uid, provider and a verified email only', async () => {
    await expect(verifier.verifySocial(social('google.com', { email: 'Omar@Example.com', email_verified: true }))).resolves.toEqual({
      uid: 'uid-1', provider: 'google.com', email: 'omar@example.com',
    });
    await expect(verifier.verifySocial(social('google.com', { email: 'x@example.com', email_verified: false, nonce: 'n2' }))).resolves.toEqual({
      uid: 'uid-1', provider: 'google.com', email: null,
    });
  });
  test('an Apple token is refused (Android only, IMP-34)', async () => {
    await expect(verifier.verifySocial(social('apple.com', { nonce: 'n3' }))).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });
  test('a phone sign-in token, a password sign-in token or a stale token is not a social sign-in', async () => {
    for (const t of [social('phone'), social('password'), social('google.com', { auth_time: Math.floor(Date.now() / 1000) - 3600 })]) {
      await expect(verifier.verifySocial(t)).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    }
  });
});

describe('Log redaction (SEC-19, TC-SEC-024)', () => {
  test('application logger redacts passwords, tokens, coordinates, addresses, phones, message bodies', () => {
    const lines: string[] = [];
    const log = createLogger('info', { write: (s: string) => void lines.push(s) });
    log.info({
      password: 'Secret123',
      refreshToken: 'opaque-refresh-value',
      req: { lat: 30.123456, lng: 31.654321, phone: '+201012345678', address: '5 Tahrir St', body: 'call me' },
      nested: { deep: { otpToken: 'dev-otp:+201012345678' } },
    });
    const out = lines.join('');
    for (const s of ['Secret123', 'opaque-refresh-value', '30.123456', '31.654321', '+201012345678', 'Tahrir', 'call me', 'dev-otp']) {
      expect(out).not.toContain(s);
    }
    expect(out).toContain('[REDACTED]');
  });
});
