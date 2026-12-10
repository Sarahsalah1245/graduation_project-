import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { AppError } from '../../shared/errors';
import { securityEvent } from '../../shared/logger';
import { normaliseEgyptianMobile } from './phone';

/**
 * Phone ownership proof (RC-01: verified phone mandatory). The app completes Firebase phone
 * authentication (OTP sent and checked by Firebase; Firebase test numbers in development – decision 6)
 * and sends the resulting Firebase ID token. The API verifies that token and reads the phone number.
 * The adapter isolates the provider (SRS 2.5(6)).
 */
export interface OtpVerifier {
  /** Returns the verified E.164 phone number, or throws PHONE_NOT_VERIFIED. */
  verify(otpToken: string): Promise<string>;
}

/** Development/test only: accepts "dev-otp:<phone>". Refused in production by env validation. */
export class DevOtpVerifier implements OtpVerifier {
  async verify(otpToken: string): Promise<string> {
    const m = /^dev-otp:(.+)$/.exec(otpToken);
    const phone = m?.[1] ? normaliseEgyptianMobile(m[1]) : null;
    if (!phone) throw new AppError('PHONE_NOT_VERIFIED');
    return phone;
  }
}

type CertFetcher = () => Promise<Record<string, string>>;

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let certCache: { certs: Record<string, string>; until: number } | null = null;

const fetchGoogleCerts: CertFetcher = async () => {
  if (certCache && certCache.until > Date.now()) return certCache.certs;
  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) throw new Error(`cert fetch failed: ${res.status}`);
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') ?? '')?.[1] ?? 3600);
  const certs = (await res.json()) as Record<string, string>;
  certCache = { certs, until: Date.now() + maxAge * 1000 };
  return certs;
};

/** Verifies a Firebase Auth ID token (RS256, Google-published keys, aud = project, iss = securetoken). */
export class FirebaseOtpVerifier implements OtpVerifier {
  constructor(
    private readonly projectId: string,
    private readonly certs: CertFetcher = fetchGoogleCerts,
    private readonly maxAuthAgeSec = 10 * 60,
  ) {}

  async verify(otpToken: string): Promise<string> {
    try {
      const decoded = jwt.decode(otpToken, { complete: true });
      const kid = decoded?.header.kid;
      const certs = await this.certs();
      const pem = kid ? certs[kid] : undefined;
      if (!pem || decoded?.header.alg !== 'RS256') throw new Error('unknown key');
      const claims = jwt.verify(otpToken, crypto.createPublicKey(pem), {
        algorithms: ['RS256'],
        audience: this.projectId,
        issuer: `https://securetoken.google.com/${this.projectId}`,
      }) as jwt.JwtPayload & { phone_number?: string; auth_time?: number };
      if (!claims.sub || !claims.phone_number) throw new Error('no phone');
      if (!claims.auth_time || Date.now() / 1000 - claims.auth_time > this.maxAuthAgeSec) throw new Error('stale auth');
      const phone = normaliseEgyptianMobile(claims.phone_number);
      if (!phone) throw new Error('non-Egyptian number');
      return phone;
    } catch (e) {
      securityEvent('otp_token_rejected', { reason: e instanceof Error ? e.message : 'invalid' });
      throw new AppError('PHONE_NOT_VERIFIED');
    }
  }
}

export function createOtpVerifier(): OtpVerifier {
  if (env.OTP_PROVIDER === 'dev') return new DevOtpVerifier();
  if (!env.FIREBASE_PROJECT_ID) throw new Error('FIREBASE_PROJECT_ID is required when OTP_PROVIDER=firebase');
  return new FirebaseOtpVerifier(env.FIREBASE_PROJECT_ID);
}
