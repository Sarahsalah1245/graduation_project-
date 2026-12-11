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
  CORS_ORIGINS: z.string().default(''),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(3).default(0),
  ID_HMAC_KEY: secret,
  // GAP-29: apps below this version get 426 UPDATE_REQUIRED and show a blocking update screen.
  MIN_APP_VERSION: z.string().regex(/^\d+\.\d+\.\d+$/).default('1.0.0'),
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
  if (new Set([env.JWT_ACCESS_SECRET, env.JWT_REFRESH_SECRET, env.ADMIN_JWT_SECRET]).size !== 3) {
    throw new Error('JWT secrets must be distinct per token type and audience');
  }
  return env;
}

export const env: Env = load();
