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

  @override
  String get back => 'رجوع';

  @override
  String get nextLabel => 'التالي';

  @override
  String get save => 'حفظ';

  @override
  String get saved => 'اتحفظ';

  @override
  String get welcomeTitle => 'عربيتك عطلانة؟ Fenak معاك';

  @override
  String get welcomeBody => 'ميكانيكية موثّقين، مساعدة على الطريق وقطع غيار في القاهرة والجيزة.';

  @override
  String get haveAccount => 'عندك حساب بالفعل؟';

  @override
  String get registerTitle => 'إنشاء حساب';

  @override
  String stepOf(int step, int total) {
    return 'خطوة $step من $total';
  }

  @override
  String get roleQuestion => 'هتستخدم Fenak إزاي؟';

  @override
  String get roleCustomer => 'محتاج مساعدة لعربيتي';

  @override
  String get roleCustomerBody => 'اطلب ميكانيكي أو مساعدة على الطريق أو قطع غيار.';

  @override
  String get roleMechanic => 'أنا ميكانيكي';

  @override
  String get roleMechanicBody => 'استقبل شغل قريب منك بعد توثيق مستنداتك.';

  @override
  String get roleRequired => 'اختار اختيار واحد.';

  @override
  String get detailsTitle => 'بياناتك';

  @override
  String get firstNameLabel => 'الاسم الأول';

  @override
  String get lastNameLabel => 'اسم العائلة';

  @override
  String get nameRequired => 'اكتب اسمك.';

  @override
  String get newPasswordLabel => 'اعمل كلمة مرور';

  @override
  String get passwordRule => '8 حروف على الأقل. ابعد عن كلمات المرور المشهورة.';

  @override
  String get passwordTooShort => 'استخدم 8 حروف على الأقل.';

  @override
  String get ageConfirm => 'أؤكد إن سني 18 سنة أو أكتر.';

  @override
  String get ageRequired => 'لازم يكون سنك 18 سنة أو أكتر علشان تستخدم Fenak.';

  @override
  String get consentTitle => 'خصوصيتك';

  @override
  String get consentIntro => 'قبل ما تكمل، ده إزاي Fenak بيستخدم بياناتك:';

  @override
  String get consentPoint1 => 'اسمك ورقم موبايلك بيُستخدموا لحسابك وبيظهروا للطرف التاني في الطلب.';

  @override
  String get consentPoint2 => 'موقعك بيُستخدم بس وقت ما تطلب خدمة أو تنفّذ شغل. هنطلب الإذن أول ما نحتاجه.';

  @override
  String get consentPoint3 => 'مستندات الميكانيكية بتتخزن مشفّرة وبيشوفها فريق المراجعة بس.';

  @override
  String get consentPoint4 => 'تقدر تشوف الإشعار اللي وافقت عليه وتطلب بياناتك من إعدادات حسابك.';

  @override
  String consentVersion(String version) {
    return 'إشعار الخصوصية – إصدار $version';
  }

  @override
  String get consentAccept => 'قرأت إشعار الخصوصية وموافق عليه.';

  @override
  String get consentRequired => 'وافق على إشعار الخصوصية علشان تكمل.';

  @override
  String get otpTitle => 'اكتب الكود';

  @override
  String otpSubtitle(String phone) {
    return 'بعتنا كود من 6 أرقام على $phone.';
  }

  @override
  String get otpLabel => 'كود من 6 أرقام';

  @override
  String get otpInvalid => 'اكتب الـ 6 أرقام.';

  @override
  String get otpWrong => 'الكود ده مش صحيح. جرّب تاني.';

  @override
  String get otpResend => 'ابعت كود جديد';

  @override
  String get otpResent => 'اتبعت كود جديد.';

  @override
  String devOtpCode(String code) {
    return 'رمز تجريبي (DEV OTP): مفيش SMS. استخدم الكود $code.';
  }

  @override
  String get otpUnavailable => 'التحقق من الموبايل مش متاح في النسخة دي لسه.';

  @override
  String get createAccountButton => 'إنشاء الحساب';

  @override
  String get googleProfileTitle => 'كمّل بيانات حسابك';

  @override
  String get googleProfileBody => 'حسابات Google للعملاء بس. الميكانيكية بيسجّلوا برقم الموبايل.';

  @override
  String get googleUnavailable => 'الدخول بـ Google مش متاح في النسخة دي لسه.';

  @override
  String get devGoogleNote => 'تجريبي: حساب Google محاكي للموبايل ده.';

  @override
  String get phoneVerifyTitle => 'أكّد رقم موبايلك';

  @override
  String get phoneVerifyBody => 'بنأكّد رقم الموبايل مرة واحدة، علشان الميكانيكي يقدر يكلمك وقت الطلب.';

  @override
  String get sendCode => 'ابعت الكود';

  @override
  String get verifyButton => 'تأكيد';

  @override
  String get resetTitle => 'استرجاع كلمة المرور';

  @override
  String get resetBody => 'اكتب رقم موبايلك. هنبعتلك كود نتأكد بيه إنك إنت.';

  @override
  String get resetNewPasswordTitle => 'اختار كلمة مرور جديدة';

  @override
  String get resetSubmit => 'حفظ كلمة المرور الجديدة';

  @override
  String get resetDone => 'كلمة المرور اتغيرت. اتعمل تسجيل خروج من كل الأجهزة. سجّل دخولك بكلمة المرور الجديدة.';

  @override
  String get useGoogleSignIn => 'الحساب ده بيستخدم Google. استخدم «المتابعة باستخدام Google» علشان تدخل.';

  @override
  String get addVehicleTitle => 'أضف عربيتك';

  @override
  String get addVehicleBody => 'Fenak محتاج ماركة وموديل وسنة عربيتك علشان يلاقيلك الميكانيكي والقطع المناسبة.';

  @override
  String get mechanicPendingTitle => 'حسابك تحت المراجعة';

  @override
  String get mechanicPendingBody => 'ارفع مستنداتك. هتبدأ تستقبل شغل بعد ما تتوثّق.';

  @override
  String get mechanicRejectedTitle => 'مستنداتك محتاجة تعديل';

  @override
  String mechanicRejectedReason(String reason) {
    return 'السبب: $reason';
  }

  @override
  String get mechanicDocsSoon => 'رفع المستندات هييجي في التحديث الجاي.';

  @override
  String get tabJobs => 'الشغل';

  @override
  String get tabProfile => 'الملف';

  @override
  String get jobsEmptyTitle => 'مفيش شغل لسه';

  @override
  String get jobsEmptyBody => 'فعّل التوفر علشان تستقبل شغل. ده هييجي في تحديث لاحق.';

  @override
  String get publicProfileSoon => 'ملفك العام هييجي في تحديث لاحق.';

  @override
  String get accountTitle => 'الحساب';

  @override
  String get profileSection => 'البيانات الشخصية';

  @override
  String get editName => 'تعديل الاسم';

  @override
  String get settingsSection => 'الإعدادات';

  @override
  String get languageSetting => 'اللغة';

  @override
  String get privacySection => 'الخصوصية';

  @override
  String privacyAccepted(String version, String date) {
    return 'الإشعار $version، وافقت عليه يوم $date';
  }

  @override
  String get reconsentNeeded => 'فيه إشعار خصوصية جديد محتاج تراجعه.';

  @override
  String get verificationLabel => 'التوثيق';

  @override
  String get statusRejected => 'محتاج تعديل';

  @override
  String get logout => 'تسجيل الخروج';

  @override
  String get logoutConfirmTitle => 'تسجيل الخروج؟';

  @override
  String get logoutConfirmBody => 'هتحتاج رقم موبايلك وكلمة المرور علشان تدخل تاني.';

  @override
  String get updateTitle => 'حدّث Fenak';

  @override
  String get updateBody => 'النسخة دي مبقتش مدعومة. نزّل أحدث نسخة علشان تكمل.';

  @override
  String get networkError => 'مفيش اتصال بـ Fenak. اتأكد من الإنترنت وجرّب تاني.';

  @override
  String get vehiclesTitle => 'عربياتي';

  @override
  String get vehiclesSubtitle => 'العربية الأساسية بتتستخدم في الطلبات الجديدة وقطع الغيار.';

  @override
  String get vehicleDefault => 'الأساسية';

  @override
  String get vehicleMakeDefault => 'خليها الأساسية';

  @override
  String vehicleDefaultSet(String car) {
    return '$car بقت عربيتك الأساسية.';
  }

  @override
  String get vehicleEdit => 'تعديل';

  @override
  String get vehicleRemove => 'امسح';

  @override
  String vehicleActions(String car) {
    return 'اختيارات $car';
  }

  @override
  String get vehicleRemoveTitle => 'تمسح العربية دي؟';

  @override
  String vehicleRemoveBody(String car) {
    return '$car هتتشال من عربياتك. الطلبات القديمة بتفضل بتفاصيلها.';
  }

  @override
  String vehicleRemoveLastBody(String car) {
    return '$car هي عربيتك الوحيدة. هتحتاج تضيف عربية تاني قبل ما تطلب مساعدة.';
  }

  @override
  String get vehicleRemoved => 'العربية اتمسحت.';

  @override
  String get vehicleAdd => 'أضف عربية';

  @override
  String vehicleLimitReached(int max) {
    return 'تقدر تسجل لحد $max عربيات.';
  }

  @override
  String get vehicleEditTitle => 'تعديل العربية';

  @override
  String get vehicleFormBody => 'اختار عربيتك من القائمة علشان نلاقيلك الميكانيكي والقطع المناسبة.';

  @override
  String get vehicleMakeLabel => 'الماركة';

  @override
  String get vehicleModelLabel => 'الموديل';

  @override
  String get vehicleYearLabel => 'سنة الصنع';

  @override
  String get vehicleMakeHint => 'اختار الماركة';

  @override
  String get vehicleModelHint => 'اختار الموديل';

  @override
  String get vehicleModelFirst => 'اختار الماركة الأول';

  @override
  String get vehicleYearHint => 'اختار السنة';

  @override
  String get vehicleMakeRequired => 'اختار الماركة.';

  @override
  String get vehicleModelRequired => 'اختار الموديل.';

  @override
  String get vehicleYearRequired => 'اختار السنة.';

  @override
  String get vehicleSave => 'احفظ العربية';

  @override
  String get vehicleSaved => 'العربية اتحفظت.';

  @override
  String vehicleCount(int count, int max) {
    return '$count من $max';
  }

  @override
  String get photoAdd => 'أضف صورة شخصية';

  @override
  String get photoChange => 'غيّر الصورة الشخصية';

  @override
  String get photoRemove => 'امسح الصورة';

  @override
  String get photoFromCamera => 'صوّر دلوقتي';

  @override
  String get photoFromGallery => 'اختار من الصور';

  @override
  String get photoUpdated => 'الصورة اتغيرت.';

  @override
  String get photoRemoved => 'الصورة اتمسحت.';

  @override
  String photoOf(String name) {
    return 'الصورة الشخصية لـ $name';
  }

  @override
  String get phoneChangeTitle => 'تغيير رقم الموبايل';

  @override
  String get phoneChangeBody => 'هنبعت كود على الرقم الجديد، وكلمة المرور الحالية بتأكد إنه إنت.';

  @override
  String get newPhoneLabel => 'رقم الموبايل الجديد';

  @override
  String get currentPasswordLabel => 'كلمة المرور الحالية';

  @override
  String get phoneSame => 'ده رقمك الحالي فعلاً.';

  @override
  String get phoneChanged => 'رقم الموبايل اتغير. استخدمه من دلوقتي في تسجيل الدخول.';

  @override
  String get verifyStartTitle => 'وثّق حسابك';

  @override
  String get verifyStartBody =>
      'ارفع بطاقة الرقم القومي (الوجه والظهر) أو رخصة القيادة، والتقط صورة سيلفي مباشرة. ستبدأ في استقبال الطلبات بعد مراجعة المشرف لها.';

  @override
  String get verifyUploadAction => 'رفع المستندات';

  @override
  String get verifyReviewBody =>
      'المستندات قيد المراجعة. يراجعها أحد المشرفين، وستبدأ في استقبال الطلبات بعد الموافقة عليها.';

  @override
  String get verifyCheckAgain => 'تحقق مرة أخرى';

  @override
  String verifyReuploadList(String docs) {
    return 'ارفع من جديد: $docs';
  }

  @override
  String verifyAttemptsLeft(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'يمكنك إرسال مستنداتك $count مرة أخرى.',
      few: 'يمكنك إرسال مستنداتك $count مرات أخرى.',
      two: 'يمكنك إرسال مستنداتك مرتين أخريين.',
      one: 'يمكنك إرسال مستنداتك مرة واحدة أخرى.',
    );
    return '$_temp0';
  }

  @override
  String get verifyNoAttemptsLeft => 'استخدمت كل محاولات إعادة الإرسال الثلاث. تواصل مع فريق فنّك للمساعدة.';

  @override
  String get verifyLocked => 'إعادة الإرسال متوقفة حتى يراجع فريق فنّك حالتك. سنتواصل معك.';

  @override
  String get verifyResubmitAction => 'صحّح وأرسل مرة أخرى';

  @override
  String get rejectUnreadable => 'صورة غير واضحة أو غير مقروءة';

  @override
  String get rejectExpired => 'أحد المستندات منتهي الصلاحية';

  @override
  String get rejectNameMismatch => 'الاسم لا يطابق ملفك الشخصي';

  @override
  String get rejectFaceMismatch => 'صورة السيلفي لا تطابق صورة البطاقة';

  @override
  String get rejectTampering => 'يبدو أن أحد المستندات معدّل';

  @override
  String get rejectDuplicate => 'هذا المستند مستخدم في حساب آخر';

  @override
  String get rejectMissing => 'أحد المستندات ناقص';

  @override
  String get rejectOther => 'سبب آخر';

  @override
  String get docIdFront => 'بطاقة الرقم القومي – الوجه';

  @override
  String get docIdBack => 'بطاقة الرقم القومي – الظهر';

  @override
  String get docLicence => 'رخصة القيادة';

  @override
  String get docSelfie => 'صورة سيلفي مباشرة';

  @override
  String get docExperience => 'إثبات الخبرة';

  @override
  String get docsTitle => 'مستنداتك';

  @override
  String get docsIntro => 'التقط صورًا واضحة في إضاءة جيدة، مع ظهور المستند كاملًا. لا يراها إلا مشرفو فنّك.';

  @override
  String get docsIdentityLabel => 'أثبت هويتك بـ';

  @override
  String get docsIdCard => 'بطاقة الرقم القومي';

  @override
  String get docsLicence => 'رخصة القيادة';

  @override
  String get docsOptional => 'اختياري';

  @override
  String get docsExperienceHint => 'شهادة مهنية أو خطاب من الورشة، كملف PDF (حتى 10 ميجابايت).';

  @override
  String get docStateMissing => 'لم يُرفع بعد';

  @override
  String get docStateUploaded => 'تم الرفع';

  @override
  String get docStateReupload => 'طلب المشرف صورة جديدة';

  @override
  String docStateUploading(int percent) {
    return 'جارٍ الرفع… $percent%';
  }

  @override
  String get docStateFailed => 'فشل الرفع. لم يُرسل شيء للمراجعة.';

  @override
  String get docTakePhoto => 'التقط صورة';

  @override
  String get docRetakePhoto => 'التقط مرة أخرى';

  @override
  String get docChoosePdf => 'اختر ملف PDF';

  @override
  String get docReplacePdf => 'استبدل ملف PDF';

  @override
  String get docPdfTooLarge => 'هذا الملف أكبر من 10 ميجابايت. اختر ملف PDF أصغر.';

  @override
  String get docNotPdf => 'هذا الملف ليس PDF. اختر ملف PDF.';

  @override
  String get docChooseGallery => 'اختر من المعرض';

  @override
  String get docWarningRetake => 'تم القبول. صورة أوضح ستجعل المراجعة أسرع.';

  @override
  String get docsSubmit => 'إرسال للمراجعة';

  @override
  String get docsSubmitConfirmTitle => 'إرسال مستنداتك؟';

  @override
  String get docsSubmitConfirmBody => 'سيراجعها أحد المشرفين. لا يمكنك تغييرها أثناء المراجعة.';

  @override
  String get docsSent => 'تم إرسال المستندات للمراجعة.';

  @override
  String get selfieConsentTitle => 'الموافقة على صورة السيلفي';

  @override
  String get selfieConsentBody =>
      'يستخدم فنّك صورة السيلفي فقط للتأكد من أنك صاحب البطاقة. يراجعها أحد المشرفين، وتُحفظ مشفّرة وتُحذف بعد 30 يومًا من القرار.';

  @override
  String get selfieConsentAgree => 'أوافق';
}
