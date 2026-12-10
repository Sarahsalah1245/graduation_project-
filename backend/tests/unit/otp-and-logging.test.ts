/** FirebaseOtpVerifier with a locally generated key (no network), and log redaction (TC-SEC-024). */
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { FirebaseOtpVerifier } from '../../src/modules/auth/otp';
import { createLogger } from '../../src/shared/logger';

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const pub = publicKey.export({ type: 'spki', format: 'pem' }).toString();
const verifier = new FirebaseOtpVerifier('fenak-test', async () => ({ k1: pub }));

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
