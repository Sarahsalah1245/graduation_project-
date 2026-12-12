import crypto from 'node:crypto';
import { prisma } from '../../shared/prisma';

/**
 * One-time admin MFA recovery codes (IMP-08). Issued at MFA set-up and at every MFA reset, shown once.
 * Each code has 60 random bits, so a keyed SHA-256 is a sufficient one-way store (no slow hash needed);
 * a code is removed atomically when used, so it works exactly once.
 */
export const RECOVERY_CODE_COUNT = 10;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function hashCode(code: string): string {
  const normalised = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return crypto.createHmac('sha256', process.env.ID_HMAC_KEY ?? '').update(`mfa-recovery:${normalised}`).digest('hex');
}

export function generateRecoveryCodes(): { codes: string[]; hashes: string[] } {
  const codes = Array.from({ length: RECOVERY_CODE_COUNT }, () => {
    const chars = Array.from(crypto.randomBytes(12), (b) => ALPHABET[b % ALPHABET.length]).join('');
    return `${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
  });
  return { codes, hashes: codes.map(hashCode) };
}

/** Uses up a recovery code; true only for an unused code of this admin. */
export async function consumeRecoveryCode(userId: string, code: string): Promise<boolean> {
  const h = hashCode(code);
  const n = await prisma.$executeRaw`
    UPDATE users SET "mfaRecoveryCodes" = array_remove("mfaRecoveryCodes", ${h})
    WHERE id = ${userId}::uuid AND ${h} = ANY("mfaRecoveryCodes")`;
  return n === 1;
}
