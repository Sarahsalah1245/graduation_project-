import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

/** Admin texts, Arabic first (default, NFR-010). Server error messages arrive already localised (x-lang). */
export const resources = {
  ar: {
    translation: {
      appName: 'Fenak',
      adminTitle: 'لوحة الإدارة',
      language: 'English',
      loginTitle: 'دخول الإدارة',
      loginSubtitle: 'للمسؤولين فقط. الدخول يحتاج كلمة المرور ورمز تطبيق المصادقة.',
      phone: 'رقم الموبايل',
      password: 'كلمة المرور',
      next: 'التالي',
      mfaTitle: 'رمز المصادقة',
      mfaSubtitle: 'اكتب الرمز المكوّن من 6 أرقام من تطبيق المصادقة.',
      mfaCode: 'الرمز',
      useRecovery: 'استخدم رمز استرداد بدلاً من ذلك',
      useAuthenticator: 'استخدم تطبيق المصادقة',
      recoveryCode: 'رمز الاسترداد',
      recoveryHint: 'مثال: ABCD-EFGH-JKLM. كل رمز يُستخدم مرة واحدة.',
      signIn: 'دخول',
      back: 'رجوع',
      required: 'هذا الحقل مطلوب.',
      phoneInvalid: 'اكتب رقم موبايل مصري، مثلاً 01012345678.',
      codeInvalid: 'اكتب 6 أرقام.',
      recoveryInvalid: 'اكتب الرمز بالشكل ABCD-EFGH-JKLM.',
      networkError: 'لا يوجد اتصال بالخادم. حاول مرة أخرى.',
      sessionEnded: 'انتهت جلستك. سجّل الدخول مرة أخرى.',
      navDashboard: 'لوحة التحكم',
      navVerification: 'التحقق',
      navUsers: 'المستخدمون',
      navReports: 'البلاغات',
      comingLater: 'قريباً',
      logout: 'تسجيل الخروج',
      welcome: 'أهلاً {{name}}',
      levelVerifier: 'مُراجِع',
      levelSuper: 'مسؤول أعلى',
      pendingVerifications: 'ميكانيكية في انتظار التحقق',
      newReports: 'بلاغات جديدة',
      openQueue: 'فتح قائمة التحقق',
      recoveryLow: 'تبقّى لديك {{count}} من رموز الاسترداد.',
      loading: 'جارٍ التحميل…',
      errorTitle: 'حدث خطأ',
      retry: 'حاول مرة أخرى',
      dashboardNote: 'الأرقام من الخادم. الصفحات الأخرى تُضاف في مراحل لاحقة.',
    },
  },
  en: {
    translation: {
      appName: 'Fenak',
      adminTitle: 'Admin dashboard',
      language: 'العربية',
      loginTitle: 'Admin sign-in',
      loginSubtitle: 'Administrators only. Sign-in needs your password and an authenticator code.',
      phone: 'Phone number',
      password: 'Password',
      next: 'Next',
      mfaTitle: 'Authentication code',
      mfaSubtitle: 'Enter the 6-digit code from your authenticator app.',
      mfaCode: 'Code',
      useRecovery: 'Use a recovery code instead',
      useAuthenticator: 'Use the authenticator app',
      recoveryCode: 'Recovery code',
      recoveryHint: 'For example ABCD-EFGH-JKLM. Each code works once.',
      signIn: 'Sign in',
      back: 'Back',
      required: 'This field is required.',
      phoneInvalid: 'Enter an Egyptian mobile number, e.g. 01012345678.',
      codeInvalid: 'Enter 6 digits.',
      recoveryInvalid: 'Enter the code as ABCD-EFGH-JKLM.',
      networkError: 'No connection to the server. Try again.',
      sessionEnded: 'Your session has ended. Please sign in again.',
      navDashboard: 'Dashboard',
      navVerification: 'Verification',
      navUsers: 'Users',
      navReports: 'Reports',
      comingLater: 'Coming later',
      logout: 'Log out',
      welcome: 'Welcome, {{name}}',
      levelVerifier: 'Verifier',
      levelSuper: 'Super-admin',
      pendingVerifications: 'Mechanics waiting for verification',
      newReports: 'New reports',
      openQueue: 'Open the verification queue',
      recoveryLow: 'You have {{count}} recovery codes left.',
      loading: 'Loading…',
      errorTitle: 'Something went wrong',
      retry: 'Try again',
      dashboardNote: 'Figures come from the server. Other pages are added in later sprints.',
    },
  },
} as const;

export type Lang = keyof typeof resources;
export const LANG_KEY = 'fenak-admin-lang';

export function initialLang(): Lang {
  const saved = typeof localStorage === 'undefined' ? null : localStorage.getItem(LANG_KEY);
  return saved === 'en' ? 'en' : 'ar';
}

export function setupI18n(lang: Lang = initialLang()) {
  // A separate instance per app root (tests mount several roots).
  const instance = i18n.createInstance();
  void instance.use(initReactI18next).init({
    resources,
    lng: lang,
    fallbackLng: 'ar',
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  return instance;
}
