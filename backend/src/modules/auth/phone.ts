/**
 * Egyptian mobile numbers only in v1 (foreign numbers are future work – Revision 3 fixes).
 * Accepts 01XXXXXXXXX, +201XXXXXXXXX or 00201XXXXXXXXX; returns E.164 (+201XXXXXXXXX).
 */
const EG_MOBILE = /^(?:\+20|0020|0)?(1[0125]\d{8})$/;

export function normaliseEgyptianMobile(input: string): string | null {
  const compact = input.replace(/[\s-]/g, '');
  const m = EG_MOBILE.exec(compact);
  return m ? `+20${m[1]}` : null;
}
