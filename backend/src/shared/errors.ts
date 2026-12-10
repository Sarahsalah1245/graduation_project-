/**
 * Stable error codes (PRO-10). The API returns { error: { code, message } } where `message`
 * is localised from the catalogue in the caller's language; clients may localise by code.
 */
export const messages = {
  VALIDATION_FAILED: { en: 'Some fields are missing or invalid.', ar: 'بعض البيانات ناقصة أو غير صحيحة.' },
  UNAUTHENTICATED: { en: 'Please log in again.', ar: 'من فضلك سجّل الدخول مرة أخرى.' },
  FORBIDDEN: { en: 'You are not allowed to do this.', ar: 'غير مسموح لك بتنفيذ هذا الإجراء.' },
  NOT_FOUND: { en: 'Not found.', ar: 'غير موجود.' },
  INVALID_CREDENTIALS: { en: 'Incorrect login details.', ar: 'بيانات الدخول غير صحيحة.' },
  ACCOUNT_LOCKED: {
    en: 'Too many attempts. Please try again later.',
    ar: 'محاولات كثيرة. من فضلك حاول مرة أخرى لاحقًا.',
  },
  RATE_LIMITED: { en: 'Too many requests. Please wait and try again.', ar: 'طلبات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.' },
  ACCOUNT_EXISTS: {
    en: 'An account already exists for this phone number. Please log in.',
    ar: 'يوجد حساب بهذا الرقم بالفعل. من فضلك سجّل الدخول.',
  },
  CONSENT_REQUIRED: { en: 'You must accept the privacy notice to register.', ar: 'يجب الموافقة على إشعار الخصوصية للتسجيل.' },
  AGE_REQUIREMENT: { en: 'You must be 18 or older to use Fenak.', ar: 'يجب أن يكون عمرك 18 عامًا أو أكثر لاستخدام فنّك.' },
  PHONE_NOT_VERIFIED: { en: 'Phone verification failed. Please request a new code.', ar: 'فشل التحقق من الهاتف. اطلب رمزًا جديدًا.' },
  WEAK_PASSWORD: {
    en: 'Password must be at least 8 characters and include letters and numbers.',
    ar: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل وتحتوي على حروف وأرقام.',
  },
  ACCOUNT_SUSPENDED: { en: 'This account is suspended.', ar: 'هذا الحساب موقوف.' },
  MFA_REQUIRED: { en: 'Enter the code from your authenticator app.', ar: 'أدخل الرمز من تطبيق المصادقة.' },
  SESSION_EXPIRED: { en: 'Your session has ended. Please log in again.', ar: 'انتهت جلستك. من فضلك سجّل الدخول مرة أخرى.' },
  CONFLICT: { en: 'This action conflicts with the current state. Refresh and try again.', ar: 'هذا الإجراء يتعارض مع الحالة الحالية. حدّث الصفحة وحاول مرة أخرى.' },
  INTERNAL: { en: 'Something went wrong. Please try again.', ar: 'حدث خطأ ما. من فضلك حاول مرة أخرى.' },
} as const;

export type ErrorCode = keyof typeof messages;
export type Lang = 'ar' | 'en';

const STATUS: Record<ErrorCode, number> = {
  VALIDATION_FAILED: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INVALID_CREDENTIALS: 401,
  ACCOUNT_LOCKED: 429,
  RATE_LIMITED: 429,
  ACCOUNT_EXISTS: 409,
  CONSENT_REQUIRED: 400,
  AGE_REQUIREMENT: 400,
  PHONE_NOT_VERIFIED: 400,
  WEAK_PASSWORD: 400,
  ACCOUNT_SUSPENDED: 403,
  MFA_REQUIRED: 401,
  SESSION_EXPIRED: 401,
  CONFLICT: 409,
  INTERNAL: 500,
};

export class AppError extends Error {
  readonly status: number;
  constructor(
    readonly code: ErrorCode,
    readonly details?: unknown,
  ) {
    super(code);
    this.status = STATUS[code];
  }
}

export function localise(code: ErrorCode, lang: Lang): string {
  return messages[code][lang];
}
