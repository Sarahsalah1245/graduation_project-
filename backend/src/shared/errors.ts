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
    en: 'Choose a password of at least 8 characters that is not a common password.',
    ar: 'اختر كلمة مرور من 8 أحرف على الأقل وليست من كلمات المرور الشائعة.',
  },
  PHONE_VERIFICATION_REQUIRED: {
    en: 'Verify your phone number to continue.',
    ar: 'من فضلك أكّد رقم هاتفك للمتابعة.',
  },
  USE_PROVIDER_SIGN_IN: {
    en: 'This account signs in with Google. Use that option to recover it.',
    ar: 'هذا الحساب يسجّل الدخول عبر Google. استخدم هذا الخيار لاستعادته.',
  },
  CSRF_INVALID: { en: 'Your session needs refreshing. Reload the page.', ar: 'الجلسة تحتاج إلى تحديث. أعد تحميل الصفحة.' },
  UPDATE_REQUIRED: {
    en: 'A new version of Fenak is required. Please update the app.',
    ar: 'يلزم إصدار أحدث من فنّك. من فضلك حدّث التطبيق.',
  },
  ACCOUNT_SUSPENDED: { en: 'This account is suspended.', ar: 'هذا الحساب موقوف.' },
  MFA_REQUIRED: { en: 'Enter the code from your authenticator app.', ar: 'أدخل الرمز من تطبيق المصادقة.' },
  SESSION_EXPIRED: { en: 'Your session has ended. Please log in again.', ar: 'انتهت جلستك. من فضلك سجّل الدخول مرة أخرى.' },
  CONFLICT: { en: 'This action conflicts with the current state. Refresh and try again.', ar: 'هذا الإجراء يتعارض مع الحالة الحالية. حدّث الصفحة وحاول مرة أخرى.' },
  FILE_TOO_LARGE: { en: 'This file is too large.', ar: 'هذا الملف كبير جدًا.' },
  UNSUPPORTED_FILE_TYPE: { en: 'Use a JPG, PNG or WebP photo.', ar: 'استخدم صورة بصيغة JPG أو PNG أو WebP.' },
  UPLOAD_REJECTED: {
    en: 'This photo could not be accepted. Try another photo.',
    ar: 'تعذّر قبول هذه الصورة. جرّب صورة أخرى.',
  },
  UPLOAD_UNAVAILABLE: {
    en: 'Uploads are unavailable right now. Your previous photo was kept. Please try again later.',
    ar: 'الرفع غير متاح الآن. تم الاحتفاظ بصورتك السابقة. من فضلك حاول لاحقًا.',
  },
  DOCUMENT_INTEGRITY_FAILED: {
    en: 'Document integrity check failed. The document is blocked and the team has been alerted.',
    ar: 'فشل التحقق من سلامة المستند. تم حظر المستند وتنبيه الفريق.',
  },
  VEHICLE_LIMIT: { en: 'You can save up to 5 vehicles.', ar: 'يمكنك حفظ 5 سيارات كحد أقصى.' },
  VEHICLE_IN_USE: {
    en: 'This vehicle has an open request, so it cannot be changed or removed until the request ends.',
    ar: 'هذه السيارة مرتبطة بطلب مفتوح، لذا لا يمكن تعديلها أو حذفها حتى ينتهي الطلب.',
  },
  NOT_VERIFIED: {
    en: 'Your account is under review. You can take jobs once it is verified.',
    ar: 'حسابك قيد المراجعة. يمكنك استقبال الطلبات بعد التحقق منه.',
  },
  DOCUMENTS_INCOMPLETE: {
    en: 'Upload all required documents before submitting.',
    ar: 'ارفع كل المستندات المطلوبة قبل الإرسال.',
  },
  REUPLOAD_REQUIRED: {
    en: 'Upload new copies of the documents the admin marked before submitting again.',
    ar: 'ارفع نسخًا جديدة من المستندات التي حددها المشرف قبل الإرسال مرة أخرى.',
  },
  SELFIE_CONSENT_REQUIRED: {
    en: 'Agree to the selfie notice before uploading your selfie.',
    ar: 'وافق على إشعار الصورة الشخصية قبل رفعها.',
  },
  RESUBMISSION_LOCKED: {
    en: 'Resubmission is on hold until the Fenak team reviews your case.',
    ar: 'إعادة الإرسال متوقفة حتى يراجع فريق فنّك حالتك.',
  },
  OFFER_TAKEN: {
    en: 'Another mechanic has already accepted this request.',
    ar: 'قبل فني آخر هذا الطلب بالفعل.',
  },
  OFFER_EXPIRED: { en: 'This offer has expired.', ar: 'انتهت صلاحية هذا العرض.' },
  EMERGENCY_ALREADY_OPEN: {
    en: 'You already have an open emergency request.',
    ar: 'لديك طلب طوارئ مفتوح بالفعل.',
  },
  MECHANIC_NOT_AVAILABLE: {
    en: 'This mechanic is no longer available. Choose another one.',
    ar: 'هذا الفني لم يعد متاحاً. اختر فنياً آخر.',
  },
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
  PHONE_VERIFICATION_REQUIRED: 403,
  USE_PROVIDER_SIGN_IN: 400,
  CSRF_INVALID: 403,
  UPDATE_REQUIRED: 426,
  ACCOUNT_SUSPENDED: 403,
  MFA_REQUIRED: 401,
  SESSION_EXPIRED: 401,
  CONFLICT: 409,
  FILE_TOO_LARGE: 413,
  UNSUPPORTED_FILE_TYPE: 415,
  UPLOAD_REJECTED: 422,
  UPLOAD_UNAVAILABLE: 503,
  DOCUMENT_INTEGRITY_FAILED: 409,
  VEHICLE_LIMIT: 409,
  VEHICLE_IN_USE: 409,
  NOT_VERIFIED: 403,
  DOCUMENTS_INCOMPLETE: 409,
  REUPLOAD_REQUIRED: 409,
  SELFIE_CONSENT_REQUIRED: 409,
  RESUBMISSION_LOCKED: 409,
  OFFER_TAKEN: 409,
  OFFER_EXPIRED: 410,
  EMERGENCY_ALREADY_OPEN: 409,
  MECHANIC_NOT_AVAILABLE: 409,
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
