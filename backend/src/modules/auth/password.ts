import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { business } from '../../config/business';

/**
 * SEC-05: bcrypt only. SEC-06 / GAP-01 (register): at least 8 characters, no forced complexity
 * rules, and the 10,000 most common or known-breached passwords refused, checked on the server.
 */
const COMMON: ReadonlySet<string> = new Set(
  fs
    .readFileSync(path.join(__dirname, 'data', 'common-passwords-10k.txt'), 'utf8')
    .split('\n')
    .map((l) => l.trim().toLowerCase())
    .filter((l) => l && !l.startsWith('#')),
);

export function passwordAcceptable(pw: string): boolean {
  const p = business.auth.password;
  if (pw.length < p.minLength || pw.length > p.maxLength) return false;
  if (COMMON.has(pw.toLowerCase())) return false;
  return true;
}

export const hashPassword = (pw: string): Promise<string> => bcrypt.hash(pw, business.auth.bcryptCost);

// Pre-computed hash used when the identifier is unknown so both paths cost one bcrypt compare (SEC-07).
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing-0', business.auth.bcryptCost);

export async function verifyPassword(pw: string, hash: string | null | undefined): Promise<boolean> {
  const ok = await bcrypt.compare(pw, hash ?? DUMMY_HASH);
  return ok && !!hash;
}
