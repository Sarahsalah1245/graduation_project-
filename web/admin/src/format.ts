import type { Lang } from './i18n';

/** Dates in Cairo time (PRO-11), in the admin's language. */
export function formatDate(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return '–';
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Cairo',
  }).format(new Date(iso));
}

/** +201000000000 → 01000000000 (how admins type and read Egyptian numbers). */
export function localPhone(phone: string | null): string {
  if (!phone) return '–';
  return phone.startsWith('+20') ? `0${phone.slice(3)}` : phone;
}
