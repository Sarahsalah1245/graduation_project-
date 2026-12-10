import bcrypt from 'bcryptjs';
import { business } from '../../config/business';

/** SEC-05: bcrypt only; SEC-06 / GAP-01: policy values in configuration. */
const COMMON = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwerty123', 'qwertyuiop',
  '11111111', '00000000', 'abc12345', 'iloveyou1', 'admin123', 'welcome1', 'fenak123', 'egypt123', 'cairo123',
]);

export function passwordAcceptable(pw: string): boolean {
  const p = business.auth.password;
  if (pw.length < p.minLength || pw.length > p.maxLength) return false;
  if (p.requireLetter && !/\p{L}/u.test(pw)) return false;
  if (p.requireDigit && !/\d/.test(pw)) return false;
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
