import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { business } from '../../config/business';
import { AppError } from '../../shared/errors';
import { securityEvent } from '../../shared/logger';
import { redis } from '../../shared/redis';
import { normaliseEgyptianMobile } from './phone';

/**
 * Phone ownership proof (RC-01: verified phone mandatory). The app completes Firebase phone
 * authentication (OTP sent and checked by Firebase; Firebase test numbers in development – decision 6)
 * and sends the resulting Firebase ID token. The API verifies that token and reads the phone number.
 * The adapter isolates the provider (SRS 2.5(6)).
 */
export type SocialProvider = 'google.com';

/** A Google identity confirmed by Firebase (RC-01, TD-12; Android only, Google only – IMP-34). */
export interface SocialIdentity {
  uid: string;
  provider: SocialProvider;
  email: string | null; // only when the provider marked it verified
}

export interface OtpVerifier {
  /** Returns the verified E.164 phone number, or throws PHONE_NOT_VERIFIED. */
  verify(otpToken: string): Promise<string>;
  /** Verifies a Google sign-in token, or throws INVALID_CREDENTIALS. */
  verifySocial(idToken: string): Promise<SocialIdentity>;
}

/**
 * Development/test only (refused in production by env validation):
 * "dev-otp:<phone>", "dev-google:<uid>[:<email>]".
 */
export class DevOtpVerifier implements OtpVerifier {
  async verify(otpToken: string): Promise<string> {
    const m = /^dev-otp:(.+)$/.exec(otpToken);
    const phone = m?.[1] ? normaliseEgyptianMobile(m[1]) : null;
    if (!phone) throw new AppError('PHONE_NOT_VERIFIED');
    return phone;
  }

  async verifySocial(idToken: string): Promise<SocialIdentity> {
    const m = /^dev-google:([A-Za-z0-9_-]{6,64})(?::(.+@.+))?$/.exec(idToken);
    if (!m?.[1]) throw new AppError('INVALID_CREDENTIALS');
    return { uid: m[1], provider: 'google.com', email: m[2] ?? null };
  }
}

/** Marks a token as used; returns false if it had been used before (single use, RC-02). */
type OnceFn = (key: string, ttlSec: number) => Promise<boolean>;
const redisOnce: OnceFn = async (key, ttlSec) => (await redis.set(`used-idtoken:${key}`, '1', 'EX', ttlSec, 'NX')) === 'OK';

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

type FirebaseClaims = jwt.JwtPayload & {
  phone_number?: string;
  email?: string;
  email_verified?: boolean;
  auth_time?: number;
  firebase?: { sign_in_provider?: string };
};

/**
 * Verifies Firebase Auth ID tokens (RS256, Google-published keys, aud = project, iss = securetoken),
 * issued within the last 10 minutes, each accepted once (RC-02).
 */
export class FirebaseOtpVerifier implements OtpVerifier {
  constructor(
    private readonly projectId: string,
    private readonly certs: CertFetcher = fetchGoogleCerts,
    private readonly maxAuthAgeSec: number = business.auth.otpTokenMaxAgeSec,
    private readonly once: OnceFn = redisOnce,
  ) {}

  private async claims(token: string): Promise<FirebaseClaims> {
    const decoded = jwt.decode(token, { complete: true });
    const kid = decoded?.header.kid;
    const certs = await this.certs();
    const pem = kid ? certs[kid] : undefined;
    if (!pem || decoded?.header.alg !== 'RS256') throw new Error('unknown key');
    const claims = jwt.verify(token, crypto.createPublicKey(pem), {
      algorithms: ['RS256'],
      audience: this.projectId,
      issuer: `https://securetoken.google.com/${this.projectId}`,
    }) as FirebaseClaims;
    if (!claims.sub) throw new Error('no subject');
    if (!claims.auth_time || Date.now() / 1000 - claims.auth_time > this.maxAuthAgeSec) throw new Error('stale auth');
    const digest = crypto.createHash('sha256').update(token).digest('hex');
    if (!(await this.once(digest, this.maxAuthAgeSec + 3600))) throw new Error('token replayed');
    return claims;
  }

  async verify(otpToken: string): Promise<string> {
    try {
      const claims = await this.claims(otpToken);
      if (!claims.phone_number) throw new Error('no phone');
      const phone = normaliseEgyptianMobile(claims.phone_number);
      if (!phone) throw new Error('non-Egyptian number');
      return phone;
    } catch (e) {
      securityEvent('otp_token_rejected', { reason: e instanceof Error ? e.message : 'invalid' });
      throw new AppError('PHONE_NOT_VERIFIED');
    }
  }

  async verifySocial(idToken: string): Promise<SocialIdentity> {
    try {
      const claims = await this.claims(idToken);
      const provider = claims.firebase?.sign_in_provider;
      if (provider !== 'google.com') throw new Error('not a Google sign-in');
      return { uid: claims.sub!, provider, email: claims.email && claims.email_verified ? claims.email.toLowerCase() : null };
    } catch (e) {
      securityEvent('social_token_rejected', { reason: e instanceof Error ? e.message : 'invalid' });
      throw new AppError('INVALID_CREDENTIALS');
    }
  }
}

/**
 * Local demo (IMP-33): real Firebase phone OTP (test numbers) together with simulated Google sign-in,
 * because no app exists yet to complete a real Google flow. Refused in production by env validation.
 */
export class FirebasePhoneDevGoogleVerifier implements OtpVerifier {
  private readonly dev = new DevOtpVerifier();
  constructor(private readonly firebase: FirebaseOtpVerifier) {}
  verify(otpToken: string): Promise<string> {
    return this.firebase.verify(otpToken);
  }
  verifySocial(idToken: string): Promise<SocialIdentity> {
    return idToken.startsWith('dev-google:') ? this.dev.verifySocial(idToken) : this.firebase.verifySocial(idToken);
  }
}

export function createOtpVerifier(): OtpVerifier {
  if (env.OTP_PROVIDER === 'dev') return new DevOtpVerifier();
  if (!env.FIREBASE_PROJECT_ID) throw new Error('FIREBASE_PROJECT_ID is required when OTP_PROVIDER=firebase');
  const firebase = new FirebaseOtpVerifier(env.FIREBASE_PROJECT_ID);
  return env.DEV_GOOGLE_SIGN_IN ? new FirebasePhoneDevGoogleVerifier(firebase) : firebase;
}
