import { z } from 'zod';

/**
 * Environment configuration, validated at start-up. The process refuses to start with
 * missing or weak secrets (SEC-02, SEC-23). In the lab and production the values are
 * injected from OpenBao; .env files are for local development only.
 */
const secret = z.string().min(32, 'secrets must be at least 32 characters');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  JWT_ACCESS_SECRET: secret,
  JWT_REFRESH_SECRET: secret,
  ADMIN_JWT_SECRET: secret,
  OTP_PROVIDER: z.enum(['firebase', 'dev']).default('firebase'),
  FIREBASE_PROJECT_ID: z.string().optional(),
  // IMP-33: local demo only – accept simulated Google sign-in tokens next to real Firebase phone OTP.
  DEV_GOOGLE_SIGN_IN: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  CORS_ORIGINS: z.string().default(''),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(3).default(0),
  ID_HMAC_KEY: secret,
  // GAP-29: apps below this version get 426 UPDATE_REQUIRED and show a blocking update screen.
  MIN_APP_VERSION: z.string().regex(/^\d+\.\d+\.\d+$/).default('1.0.0'),
  // File storage (TD-02): S3 API for the cloud demo bucket and the lab's Garage. "memory" is for
  // development/tests only and is refused in production.
  STORAGE_DRIVER: z.enum(['s3', 'memory']).default('s3'),
  S3_ENDPOINT: z.string().url().optional(),
  S3_REGION: z.string().min(1).default('garage'),
  S3_BUCKET: z.string().min(3).default('fenak-files'),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),
  // Signs the short-lived, user-bound file links (photos are never public URLs).
  FILE_LINK_SECRET: secret,
  // Malware scanning (TD-14, OQ-31): clamd for every upload; "dev" (EICAR test string only) is
  // for development/tests and is refused in production. Uploads fail closed when clamd is down.
  MALWARE_SCANNER: z.enum(['clamd', 'dev']).default('clamd'),
  CLAMD_HOST: z.string().min(1).default('127.0.0.1'),
  CLAMD_PORT: z.coerce.number().int().positive().default(3310),
  // Document service (S3A): mTLS client certificate of the API (PRO-14; lab: issued by step-ca).
  DOCUMENT_SERVICE_URL: z.string().url().optional(),
  DOCUMENT_SERVICE_CERT_FILE: z.string().optional(),
  DOCUMENT_SERVICE_KEY_FILE: z.string().optional(),
  DOCUMENT_SERVICE_CA_FILE: z.string().optional(),
});

export type Env = z.infer<typeof schema>;

function load(): Env {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  const env = parsed.data;
  if (env.NODE_ENV === 'production' && env.OTP_PROVIDER === 'dev') {
    // Fail closed: the development OTP verifier must never run in production (SEC-38).
    throw new Error('OTP_PROVIDER=dev is not allowed in production');
  }
  if (env.NODE_ENV === 'production' && env.DEV_GOOGLE_SIGN_IN) {
    throw new Error('DEV_GOOGLE_SIGN_IN is not allowed in production');
  }
  if (env.NODE_ENV === 'production' && (env.STORAGE_DRIVER === 'memory' || env.MALWARE_SCANNER === 'dev')) {
    throw new Error('STORAGE_DRIVER=memory and MALWARE_SCANNER=dev are not allowed in production');
  }
  if (env.DOCUMENT_SERVICE_URL && !(env.DOCUMENT_SERVICE_CERT_FILE && env.DOCUMENT_SERVICE_KEY_FILE && env.DOCUMENT_SERVICE_CA_FILE)) {
    throw new Error('DOCUMENT_SERVICE_CERT_FILE, _KEY_FILE and _CA_FILE are required with DOCUMENT_SERVICE_URL');
  }
  if (env.DOCUMENT_SERVICE_URL && !env.DOCUMENT_SERVICE_URL.startsWith('https://')) {
    throw new Error('DOCUMENT_SERVICE_URL must use https (mutual TLS)');
  }
  if (env.STORAGE_DRIVER === 's3' && (!env.S3_ACCESS_KEY || !env.S3_SECRET_KEY)) {
    throw new Error('S3_ACCESS_KEY and S3_SECRET_KEY are required when STORAGE_DRIVER=s3');
  }
  if (new Set([env.JWT_ACCESS_SECRET, env.JWT_REFRESH_SECRET, env.ADMIN_JWT_SECRET]).size !== 3) {
    throw new Error('JWT secrets must be distinct per token type and audience');
  }
  return env;
}

export const env: Env = load();
