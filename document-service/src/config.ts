import { readFileSync } from 'node:fs';
import { z } from 'zod';

/** Validated at start-up; the service refuses to start with missing or unsafe settings (SEC-23). */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  PORT: z.coerce.number().int().min(0).default(8443),
  // mTLS (PRO-14): server certificate plus the CA whose client certificates are accepted; then only the
  // client identities (certificate CN) listed here may call the service (task 1: "only API replicas").
  TLS_CERT_FILE: z.string().min(1),
  TLS_KEY_FILE: z.string().min(1),
  TLS_CA_FILE: z.string().min(1),
  ALLOWED_CLIENTS: z.string().default('fenak-api'),
  DOCS_DATABASE_URL: z.string().url(),
  // Storage zone (S3 API; lab: Garage/MinIO instance reachable only from this service)
  S3_ENDPOINT: z.string().url().optional(),
  S3_REGION: z.string().default('garage'),
  S3_BUCKET: z.string().min(3).default('fenak-documents'),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  MALWARE_SCANNER: z.enum(['clamd', 'dev']).default('clamd'),
  CLAMD_HOST: z.string().default('127.0.0.1'),
  CLAMD_PORT: z.coerce.number().int().positive().default(3310),
  // Keys (TD-16): OpenBao Transit wraps every per-document key. "local" is for unit tests only.
  KEY_PROVIDER: z.enum(['openbao', 'local']).default('openbao'),
  OPENBAO_ADDR: z.string().url().optional(),
  OPENBAO_TOKEN_FILE: z.string().optional(),
  OPENBAO_KEY: z.string().default('fenak-documents'),
  LOCAL_MASTER_KEY: z.string().optional(), // base64, 32 bytes
  // AI worker (IMP-32): advisory image-quality checks; optional (uploads continue without it).
  AI_WORKER_URL: z.string().url().optional(),
  AI_WORKER_TOKEN: z.string().optional(),
});

export type Config = z.infer<typeof schema> & { allowedClients: string[]; openbaoToken?: string };

export function loadConfig(source: NodeJS.ProcessEnv = process.env): Config {
  const r = schema.safeParse(source);
  if (!r.success) throw new Error(`Invalid configuration: ${r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
  const c = r.data;
  if (c.NODE_ENV === 'production' && (c.KEY_PROVIDER === 'local' || c.MALWARE_SCANNER === 'dev')) {
    throw new Error('KEY_PROVIDER=local and MALWARE_SCANNER=dev are not allowed in production');
  }
  let openbaoToken: string | undefined;
  if (c.KEY_PROVIDER === 'openbao') {
    if (!c.OPENBAO_ADDR || !c.OPENBAO_TOKEN_FILE) throw new Error('OPENBAO_ADDR and OPENBAO_TOKEN_FILE are required');
    openbaoToken = readFileSync(c.OPENBAO_TOKEN_FILE, 'utf8').trim();
  } else if (!c.LOCAL_MASTER_KEY || Buffer.from(c.LOCAL_MASTER_KEY, 'base64').length !== 32) {
    throw new Error('LOCAL_MASTER_KEY (base64, 32 bytes) is required when KEY_PROVIDER=local');
  }
  return { ...c, allowedClients: c.ALLOWED_CLIENTS.split(',').map((s) => s.trim()).filter(Boolean), openbaoToken };
}

/**
 * Document rules. RC-04 / v3 fixes: camera JPG for the ID images and the selfie, PDF for the experience
 * proof; at most 10 MB per file. Dimension values: IMP-25 (confirmed 2026-12-12).
 */
export const limits = {
  maxBytes: 10 * 1024 * 1024,
  allowedTypes: {
    ID_FRONT: ['jpeg'],
    ID_BACK: ['jpeg'],
    DRIVING_LICENCE: ['jpeg'],
    SELFIE: ['jpeg'],
    EXPERIENCE_PROOF: ['pdf'],
  } as Record<string, readonly ('jpeg' | 'pdf')[]>,
  minEdgePx: 600, // hard minimum, shorter side (RC-04, IMP-25)
  // IMP-25: ID front/back below this (shorter side) are accepted with a "retake for a clearer photo" warning.
  retakeWarning: { docTypes: ['ID_FRONT', 'ID_BACK'], belowPx: 1000 },
  maxEdgePx: 10_000,
  maxPixels: 40_000_000,
  // SIEM rules (ITR-DOC-06, GAP-36)
  bulkAccess: { count: 50, windowSec: 5 * 60 },
  // IMP-29: 150 or more documents opened by one admin within 1 hour
  hourlyAccess: { count: 150, windowSec: 60 * 60 },
  unusualHours: { fromHour: 0, toHour: 6, timeZone: 'Africa/Cairo' },
} as const;
