// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Arabic (`ar`).
class AppLocalizationsAr extends AppLocalizations {
  AppLocalizationsAr([String locale = 'ar']) : super(locale);

  @override
  String get appName => 'Fenak';

  @override
  String get continueLabel => 'متابعة';

  @override
  String get cancel => 'إلغاء';

  @override
  String get confirm => 'تأكيد';

  @override
  String get retry => 'حاول مرة أخرى';

  @override
  String get comingSoon => 'قريباً';

  @override
  String get languageTitle => 'اختار لغتك';

  @override
  String get languageSubtitle => 'تقدر تغيّرها بعدين من إعدادات حسابك.';

  @override
  String get languageArabic => 'العربية';

  @override
  String get languageEnglish => 'English';

  @override
  String get loginTitle => 'تسجيل الدخول';

  @override
  String get loginSubtitle => 'أهلاً بيك تاني. سجّل دخولك برقم موبايلك.';

  @override
  String get phoneLabel => 'رقم الموبايل';

  @override
  String get phoneHint => '01X XXXX XXXX';

  @override
  String get passwordLabel => 'كلمة المرور';

  @override
  String get passwordHint => 'اكتب كلمة المرور';

  @override
  String get showPassword => 'إظهار كلمة المرور';

  @override
  String get hidePassword => 'إخفاء كلمة المرور';

  @override
  String get forgotPassword => 'نسيت كلمة المرور؟';

  @override
  String get loginButton => 'تسجيل الدخول';

  @override
  String get orDivider => 'أو';

  @override
  String get googleButton => 'المتابعة باستخدام Google';

  @override
  String get noAccount => 'أول مرة في Fenak؟';

  @override
  String get registerLink => 'إنشاء حساب';

  @override
  String get phoneRequired => 'اكتب رقم موبايلك.';

  @override
  String get phoneInvalid => 'اكتب رقم موبايل مصري، مثلاً 01012345678.';

  @override
  String get passwordRequired => 'اكتب كلمة المرور.';

  @override
  String get previewNotConnected => 'معاينة تصميم: تسجيل الدخول هيتربط بالخادم في مرحلة S2.';

  @override
  String get devOtpBanner => 'رموز تحقق تجريبية (DEV OTP): لا يتم إرسال رسائل SMS';

  @override
  String get notifications => 'الإشعارات';

  @override
  String get unreadNotifications => 'عندك إشعارات جديدة';

  @override
  String get greetingTitle => 'أهلاً بيك في Fenak';

  @override
  String get greetingSubtitle => 'محتاج مساعدة لعربيتك؟ إحنا هنا نساعدك.';

  @override
  String get currentLocation => 'موقعك الحالي';

  @override
  String get setLocation => 'حدد موقعك';

  @override
  String get nearbyServices => 'خدمات قريبة منك';

  @override
  String get mapNotLive => 'معاينة فقط: ليست خريطة حية. سيتم ربط Google Maps في مرحلة لاحقة.';

  @override
  String get emergencyButton => 'مساعدة طارئة على الطريق';

  @override
  String get emergencyHint => 'هتأكد قبل ما يتبعت أي طلب طوارئ.';

  @override
  String get chooseService => 'اختار الخدمة';

  @override
  String get serviceRepairTitle => 'صيانة وإصلاح';

  @override
  String get serviceRepairSubtitle => 'ابحث عن ميكانيكي';

  @override
  String get servicePartsTitle => 'قطع غيار';

  @override
  String get servicePartsSubtitle => 'ابحث عن قطعة';

  @override
  String get tabHome => 'الرئيسية';

  @override
  String get tabRequests => 'طلباتي';

  @override
  String get tabParts => 'قطع الغيار';

  @override
  String get tabAccount => 'حسابي';

  @override
  String get emergencyDialogTitle => 'إرسال طلب طوارئ؟';

  @override
  String get emergencyDialogBody => 'هنبلّغ أقرب ميكانيكيين معتمدين للمساعدة على الطريق.';

  @override
  String get emergencyDialogConfirm => 'إرسال الطلب';

  @override
  String get previewEmergencyNotSent => 'معاينة تصميم: لم يتم إرسال أي طلب.';

  @override
  String get loadingLabel => 'جاري التحميل…';

  @override
  String get emptyTitle => 'لسه مفيش حاجة هنا';

  @override
  String get emptyBody => 'طلباتك هتظهر هنا.';

  @override
  String get errorTitle => 'حصلت مشكلة';

  @override
  String get errorBody => 'اتأكد من الاتصال وحاول تاني.';

  @override
  String get offlineBanner => 'أنت غير متصل. هنحاول تاني لما الاتصال يرجع.';

  @override
  String get reconnecting => 'جاري إعادة الاتصال…';

  @override
  String get sessionExpired => 'انتهت الجلسة. سجّل دخولك تاني.';

  @override
  String get rateLimited => 'محاولات كتير. استنى دقيقة وحاول تاني.';

  @override
  String get permissionDenied => 'إذن الموقع مقفول. تقدر تكتب عنوانك بدلاً منه.';

  @override
  String get noProviderTitle => 'مفيش ميكانيكي متاح دلوقتي';

  @override
  String get noProviderBody => 'هنفضل ندوّر قريب منك. وتقدر تحاول تاني بعدين.';

  @override
  String distanceKm(String km) {
    return '$km كم';
  }

  @override
  String get statusVerified => 'معتمد';

  @override
  String get statusPending => 'قيد المراجعة';

  @override
  String get statusOnTheWay => 'في الطريق';

  @override
  String get statusEmergency => 'طوارئ';

  @override
  String get styleGuideTitle => 'دليل تصميم Fenak';

  @override
  String get designPreviewTitle => 'معاينة التصميم';

  @override
  String get designPreviewNote => 'في نسخ التطوير فقط. الشاشات معاينات لاعتماد التصميم؛ الربط بالخادم في مرحلة S2.';

  @override
  String get sectionColors => 'الألوان';

  @override
  String get sectionTypography => 'الخطوط';

  @override
  String get sectionButtons => 'الأزرار';

  @override
  String get sectionInputs => 'حقول الإدخال';

  @override
  String get sectionCards => 'البطاقات';

  @override
  String get sectionBadges => 'شارات الحالة';

  @override
  String get sectionEmergency => 'زر الطوارئ';

  @override
  String get sectionDialogs => 'نوافذ التأكيد';

  @override
  String get sectionStates => 'حالات التحميل والفراغ والخطأ وعدم الاتصال';

  @override
  String get sectionNavigation => 'شريط التنقل السفلي';

  @override
  String get buttonPrimary => 'أساسي';

  @override
  String get buttonSecondary => 'ثانوي';

  @override
  String get buttonDisabled => 'غير مفعّل';

  @override
  String get buttonLoading => 'جاري التحميل';

  @override
  String get fieldLabel => 'اسم الحقل';

  @override
  String get fieldHint => 'اكتب قيمة';

  @override
  String get fieldErrorExample => 'هذا الحقل مطلوب.';

  @override
  String get openDialogStandard => 'نافذة عادية';

  @override
  String get openDialogEmergency => 'نافذة طوارئ';

  @override
  String get standardDialogTitle => 'تأكيد الإجراء';

  @override
  String get standardDialogBody => 'راجع الإجراء قبل المتابعة.';

  @override
  String get openStyleGuide => 'دليل التصميم';

  @override
  String get openLanguage => 'G-01 اختيار اللغة';

  @override
  String get openLogin => 'G-05 تسجيل الدخول';

  @override
  String get openHome => 'C-01 الصفحة الرئيسية للعميل';

  @override
  String get switchLanguage => 'Switch to English';
}
