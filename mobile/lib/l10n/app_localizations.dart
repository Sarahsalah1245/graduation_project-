import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:material_ui/material_ui.dart' show GlobalMaterialLocalizations;
import 'package:intl/intl.dart' as intl;

import 'app_localizations_ar.dart';
import 'app_localizations_en.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale) : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate = _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegates.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates = <LocalizationsDelegate<dynamic>>[
    delegate,
    ...GlobalMaterialLocalizations.delegates,
  ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[Locale('ar'), Locale('en')];

  /// No description provided for @appName.
  ///
  /// In en, this message translates to:
  /// **'Fenak'**
  String get appName;

  /// No description provided for @continueLabel.
  ///
  /// In en, this message translates to:
  /// **'Continue'**
  String get continueLabel;

  /// No description provided for @cancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get cancel;

  /// No description provided for @confirm.
  ///
  /// In en, this message translates to:
  /// **'Confirm'**
  String get confirm;

  /// No description provided for @retry.
  ///
  /// In en, this message translates to:
  /// **'Try again'**
  String get retry;

  /// No description provided for @comingSoon.
  ///
  /// In en, this message translates to:
  /// **'Coming soon'**
  String get comingSoon;

  /// No description provided for @languageTitle.
  ///
  /// In en, this message translates to:
  /// **'Choose your language'**
  String get languageTitle;

  /// No description provided for @languageSubtitle.
  ///
  /// In en, this message translates to:
  /// **'You can change it later in your account settings.'**
  String get languageSubtitle;

  /// No description provided for @languageArabic.
  ///
  /// In en, this message translates to:
  /// **'العربية'**
  String get languageArabic;

  /// No description provided for @languageEnglish.
  ///
  /// In en, this message translates to:
  /// **'English'**
  String get languageEnglish;

  /// No description provided for @loginTitle.
  ///
  /// In en, this message translates to:
  /// **'Log in'**
  String get loginTitle;

  /// No description provided for @loginSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Welcome back. Log in with your phone number.'**
  String get loginSubtitle;

  /// No description provided for @phoneLabel.
  ///
  /// In en, this message translates to:
  /// **'Phone number'**
  String get phoneLabel;

  /// No description provided for @phoneHint.
  ///
  /// In en, this message translates to:
  /// **'01X XXXX XXXX'**
  String get phoneHint;

  /// No description provided for @passwordLabel.
  ///
  /// In en, this message translates to:
  /// **'Password'**
  String get passwordLabel;

  /// No description provided for @passwordHint.
  ///
  /// In en, this message translates to:
  /// **'Enter your password'**
  String get passwordHint;

  /// No description provided for @showPassword.
  ///
  /// In en, this message translates to:
  /// **'Show password'**
  String get showPassword;

  /// No description provided for @hidePassword.
  ///
  /// In en, this message translates to:
  /// **'Hide password'**
  String get hidePassword;

  /// No description provided for @forgotPassword.
  ///
  /// In en, this message translates to:
  /// **'Forgot password?'**
  String get forgotPassword;

  /// No description provided for @loginButton.
  ///
  /// In en, this message translates to:
  /// **'Log in'**
  String get loginButton;

  /// No description provided for @orDivider.
  ///
  /// In en, this message translates to:
  /// **'or'**
  String get orDivider;

  /// No description provided for @googleButton.
  ///
  /// In en, this message translates to:
  /// **'Continue with Google'**
  String get googleButton;

  /// No description provided for @noAccount.
  ///
  /// In en, this message translates to:
  /// **'New to Fenak?'**
  String get noAccount;

  /// No description provided for @registerLink.
  ///
  /// In en, this message translates to:
  /// **'Create an account'**
  String get registerLink;

  /// No description provided for @phoneRequired.
  ///
  /// In en, this message translates to:
  /// **'Enter your phone number.'**
  String get phoneRequired;

  /// No description provided for @phoneInvalid.
  ///
  /// In en, this message translates to:
  /// **'Enter an Egyptian mobile number, e.g. 01012345678.'**
  String get phoneInvalid;

  /// No description provided for @passwordRequired.
  ///
  /// In en, this message translates to:
  /// **'Enter your password.'**
  String get passwordRequired;

  /// No description provided for @previewNotConnected.
  ///
  /// In en, this message translates to:
  /// **'Design preview: log-in connects to the server in sprint S2.'**
  String get previewNotConnected;

  /// No description provided for @devOtpBanner.
  ///
  /// In en, this message translates to:
  /// **'DEV OTP: simulated codes, no SMS is sent'**
  String get devOtpBanner;

  /// No description provided for @notifications.
  ///
  /// In en, this message translates to:
  /// **'Notifications'**
  String get notifications;

  /// No description provided for @unreadNotifications.
  ///
  /// In en, this message translates to:
  /// **'You have unread notifications'**
  String get unreadNotifications;

  /// No description provided for @greetingTitle.
  ///
  /// In en, this message translates to:
  /// **'Welcome to Fenak'**
  String get greetingTitle;

  /// No description provided for @greetingSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Need help with your car? We\'re here to help.'**
  String get greetingSubtitle;

  /// No description provided for @currentLocation.
  ///
  /// In en, this message translates to:
  /// **'Your current location'**
  String get currentLocation;

  /// No description provided for @setLocation.
  ///
  /// In en, this message translates to:
  /// **'Set your location'**
  String get setLocation;

  /// No description provided for @nearbyServices.
  ///
  /// In en, this message translates to:
  /// **'Services near you'**
  String get nearbyServices;

  /// No description provided for @mapNotLive.
  ///
  /// In en, this message translates to:
  /// **'Preview only: not a live map. Google Maps is connected in a later sprint.'**
  String get mapNotLive;

  /// No description provided for @emergencyButton.
  ///
  /// In en, this message translates to:
  /// **'Roadside emergency help'**
  String get emergencyButton;

  /// No description provided for @emergencyHint.
  ///
  /// In en, this message translates to:
  /// **'You confirm before an emergency request is sent.'**
  String get emergencyHint;

  /// No description provided for @chooseService.
  ///
  /// In en, this message translates to:
  /// **'Choose a service'**
  String get chooseService;

  /// No description provided for @serviceRepairTitle.
  ///
  /// In en, this message translates to:
  /// **'Repair and maintenance'**
  String get serviceRepairTitle;

  /// No description provided for @serviceRepairSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Find a mechanic'**
  String get serviceRepairSubtitle;

  /// No description provided for @servicePartsTitle.
  ///
  /// In en, this message translates to:
  /// **'Spare parts'**
  String get servicePartsTitle;

  /// No description provided for @servicePartsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Find a part'**
  String get servicePartsSubtitle;

  /// No description provided for @tabHome.
  ///
  /// In en, this message translates to:
  /// **'Home'**
  String get tabHome;

  /// No description provided for @tabRequests.
  ///
  /// In en, this message translates to:
  /// **'My requests'**
  String get tabRequests;

  /// No description provided for @tabParts.
  ///
  /// In en, this message translates to:
  /// **'Parts'**
  String get tabParts;

  /// No description provided for @tabAccount.
  ///
  /// In en, this message translates to:
  /// **'Account'**
  String get tabAccount;

  /// No description provided for @emergencyDialogTitle.
  ///
  /// In en, this message translates to:
  /// **'Send an emergency request?'**
  String get emergencyDialogTitle;

  /// No description provided for @emergencyDialogBody.
  ///
  /// In en, this message translates to:
  /// **'We will alert the nearest verified roadside mechanics.'**
  String get emergencyDialogBody;

  /// No description provided for @emergencyDialogConfirm.
  ///
  /// In en, this message translates to:
  /// **'Send request'**
  String get emergencyDialogConfirm;

  /// No description provided for @previewEmergencyNotSent.
  ///
  /// In en, this message translates to:
  /// **'Design preview: no request was sent.'**
  String get previewEmergencyNotSent;

  /// No description provided for @loadingLabel.
  ///
  /// In en, this message translates to:
  /// **'Loading…'**
  String get loadingLabel;

  /// No description provided for @emptyTitle.
  ///
  /// In en, this message translates to:
  /// **'Nothing here yet'**
  String get emptyTitle;

  /// No description provided for @emptyBody.
  ///
  /// In en, this message translates to:
  /// **'Your requests will appear here.'**
  String get emptyBody;

  /// No description provided for @errorTitle.
  ///
  /// In en, this message translates to:
  /// **'Something went wrong'**
  String get errorTitle;

  /// No description provided for @errorBody.
  ///
  /// In en, this message translates to:
  /// **'Check your connection and try again.'**
  String get errorBody;

  /// No description provided for @offlineBanner.
  ///
  /// In en, this message translates to:
  /// **'You\'re offline. We\'ll retry when you\'re back online.'**
  String get offlineBanner;

  /// No description provided for @reconnecting.
  ///
  /// In en, this message translates to:
  /// **'Reconnecting…'**
  String get reconnecting;

  /// No description provided for @sessionExpired.
  ///
  /// In en, this message translates to:
  /// **'Your session has expired. Please log in again.'**
  String get sessionExpired;

  /// No description provided for @rateLimited.
  ///
  /// In en, this message translates to:
  /// **'Too many attempts. Please wait a minute and try again.'**
  String get rateLimited;

  /// No description provided for @permissionDenied.
  ///
  /// In en, this message translates to:
  /// **'Location permission is off. You can enter your address instead.'**
  String get permissionDenied;

  /// No description provided for @noProviderTitle.
  ///
  /// In en, this message translates to:
  /// **'No mechanic available right now'**
  String get noProviderTitle;

  /// No description provided for @noProviderBody.
  ///
  /// In en, this message translates to:
  /// **'We\'ll keep searching nearby. You can also try again later.'**
  String get noProviderBody;

  /// No description provided for @distanceKm.
  ///
  /// In en, this message translates to:
  /// **'{km} km'**
  String distanceKm(String km);

  /// No description provided for @statusVerified.
  ///
  /// In en, this message translates to:
  /// **'Verified'**
  String get statusVerified;

  /// No description provided for @statusPending.
  ///
  /// In en, this message translates to:
  /// **'Pending review'**
  String get statusPending;

  /// No description provided for @statusOnTheWay.
  ///
  /// In en, this message translates to:
  /// **'On the way'**
  String get statusOnTheWay;

  /// No description provided for @statusEmergency.
  ///
  /// In en, this message translates to:
  /// **'Emergency'**
  String get statusEmergency;

  /// No description provided for @styleGuideTitle.
  ///
  /// In en, this message translates to:
  /// **'Fenak style guide'**
  String get styleGuideTitle;

  /// No description provided for @designPreviewTitle.
  ///
  /// In en, this message translates to:
  /// **'Design preview'**
  String get designPreviewTitle;

  /// No description provided for @designPreviewNote.
  ///
  /// In en, this message translates to:
  /// **'Debug builds only. Screens are previews for design approval; server connections come in sprint S2.'**
  String get designPreviewNote;

  /// No description provided for @sectionColors.
  ///
  /// In en, this message translates to:
  /// **'Colours'**
  String get sectionColors;

  /// No description provided for @sectionTypography.
  ///
  /// In en, this message translates to:
  /// **'Typography'**
  String get sectionTypography;

  /// No description provided for @sectionButtons.
  ///
  /// In en, this message translates to:
  /// **'Buttons'**
  String get sectionButtons;

  /// No description provided for @sectionInputs.
  ///
  /// In en, this message translates to:
  /// **'Inputs'**
  String get sectionInputs;

  /// No description provided for @sectionCards.
  ///
  /// In en, this message translates to:
  /// **'Cards and tiles'**
  String get sectionCards;

  /// No description provided for @sectionBadges.
  ///
  /// In en, this message translates to:
  /// **'Status badges'**
  String get sectionBadges;

  /// No description provided for @sectionEmergency.
  ///
  /// In en, this message translates to:
  /// **'Emergency button'**
  String get sectionEmergency;

  /// No description provided for @sectionDialogs.
  ///
  /// In en, this message translates to:
  /// **'Confirmation dialogs'**
  String get sectionDialogs;

  /// No description provided for @sectionStates.
  ///
  /// In en, this message translates to:
  /// **'Loading, empty, error and offline states'**
  String get sectionStates;

  /// No description provided for @sectionNavigation.
  ///
  /// In en, this message translates to:
  /// **'Bottom navigation'**
  String get sectionNavigation;

  /// No description provided for @buttonPrimary.
  ///
  /// In en, this message translates to:
  /// **'Primary'**
  String get buttonPrimary;

  /// No description provided for @buttonSecondary.
  ///
  /// In en, this message translates to:
  /// **'Secondary'**
  String get buttonSecondary;

  /// No description provided for @buttonDisabled.
  ///
  /// In en, this message translates to:
  /// **'Disabled'**
  String get buttonDisabled;

  /// No description provided for @buttonLoading.
  ///
  /// In en, this message translates to:
  /// **'Loading'**
  String get buttonLoading;

  /// No description provided for @fieldLabel.
  ///
  /// In en, this message translates to:
  /// **'Field label'**
  String get fieldLabel;

  /// No description provided for @fieldHint.
  ///
  /// In en, this message translates to:
  /// **'Enter a value'**
  String get fieldHint;

  /// No description provided for @fieldErrorExample.
  ///
  /// In en, this message translates to:
  /// **'This field is required.'**
  String get fieldErrorExample;

  /// No description provided for @openDialogStandard.
  ///
  /// In en, this message translates to:
  /// **'Standard dialog'**
  String get openDialogStandard;

  /// No description provided for @openDialogEmergency.
  ///
  /// In en, this message translates to:
  /// **'Emergency dialog'**
  String get openDialogEmergency;

  /// No description provided for @standardDialogTitle.
  ///
  /// In en, this message translates to:
  /// **'Confirm your action'**
  String get standardDialogTitle;

  /// No description provided for @standardDialogBody.
  ///
  /// In en, this message translates to:
  /// **'Please review this action before continuing.'**
  String get standardDialogBody;

  /// No description provided for @openStyleGuide.
  ///
  /// In en, this message translates to:
  /// **'Style guide'**
  String get openStyleGuide;

  /// No description provided for @openLanguage.
  ///
  /// In en, this message translates to:
  /// **'G-01 Language'**
  String get openLanguage;

  /// No description provided for @openLogin.
  ///
  /// In en, this message translates to:
  /// **'G-05 Log in'**
  String get openLogin;

  /// No description provided for @openHome.
  ///
  /// In en, this message translates to:
  /// **'C-01 Customer home'**
  String get openHome;

  /// No description provided for @switchLanguage.
  ///
  /// In en, this message translates to:
  /// **'Switch to Arabic'**
  String get switchLanguage;

  /// No description provided for @back.
  ///
  /// In en, this message translates to:
  /// **'Back'**
  String get back;

  /// No description provided for @nextLabel.
  ///
  /// In en, this message translates to:
  /// **'Next'**
  String get nextLabel;

  /// No description provided for @save.
  ///
  /// In en, this message translates to:
  /// **'Save'**
  String get save;

  /// No description provided for @saved.
  ///
  /// In en, this message translates to:
  /// **'Saved'**
  String get saved;

  /// No description provided for @welcomeTitle.
  ///
  /// In en, this message translates to:
  /// **'Car trouble? Fenak is here'**
  String get welcomeTitle;

  /// No description provided for @welcomeBody.
  ///
  /// In en, this message translates to:
  /// **'Verified mechanics, roadside help and spare parts in Cairo and Giza.'**
  String get welcomeBody;

  /// No description provided for @haveAccount.
  ///
  /// In en, this message translates to:
  /// **'Already have an account?'**
  String get haveAccount;

  /// No description provided for @registerTitle.
  ///
  /// In en, this message translates to:
  /// **'Create an account'**
  String get registerTitle;

  /// No description provided for @stepOf.
  ///
  /// In en, this message translates to:
  /// **'Step {step} of {total}'**
  String stepOf(int step, int total);

  /// No description provided for @roleQuestion.
  ///
  /// In en, this message translates to:
  /// **'How will you use Fenak?'**
  String get roleQuestion;

  /// No description provided for @roleCustomer.
  ///
  /// In en, this message translates to:
  /// **'I need help with my car'**
  String get roleCustomer;

  /// No description provided for @roleCustomerBody.
  ///
  /// In en, this message translates to:
  /// **'Request a mechanic, roadside help or spare parts.'**
  String get roleCustomerBody;

  /// No description provided for @roleMechanic.
  ///
  /// In en, this message translates to:
  /// **'I\'m a mechanic'**
  String get roleMechanic;

  /// No description provided for @roleMechanicBody.
  ///
  /// In en, this message translates to:
  /// **'Get jobs near you once your documents are verified.'**
  String get roleMechanicBody;

  /// No description provided for @roleRequired.
  ///
  /// In en, this message translates to:
  /// **'Choose one option.'**
  String get roleRequired;

  /// No description provided for @detailsTitle.
  ///
  /// In en, this message translates to:
  /// **'Your details'**
  String get detailsTitle;

  /// No description provided for @firstNameLabel.
  ///
  /// In en, this message translates to:
  /// **'First name'**
  String get firstNameLabel;

  /// No description provided for @lastNameLabel.
  ///
  /// In en, this message translates to:
  /// **'Last name'**
  String get lastNameLabel;

  /// No description provided for @nameRequired.
  ///
  /// In en, this message translates to:
  /// **'Enter your name.'**
  String get nameRequired;

  /// No description provided for @newPasswordLabel.
  ///
  /// In en, this message translates to:
  /// **'Create a password'**
  String get newPasswordLabel;

  /// No description provided for @passwordRule.
  ///
  /// In en, this message translates to:
  /// **'At least 8 characters. Avoid common passwords.'**
  String get passwordRule;

  /// No description provided for @passwordTooShort.
  ///
  /// In en, this message translates to:
  /// **'Use at least 8 characters.'**
  String get passwordTooShort;

  /// No description provided for @ageConfirm.
  ///
  /// In en, this message translates to:
  /// **'I confirm I am 18 or older.'**
  String get ageConfirm;

  /// No description provided for @ageRequired.
  ///
  /// In en, this message translates to:
  /// **'You must be 18 or older to use Fenak.'**
  String get ageRequired;

  /// No description provided for @consentTitle.
  ///
  /// In en, this message translates to:
  /// **'Your privacy'**
  String get consentTitle;

  /// No description provided for @consentIntro.
  ///
  /// In en, this message translates to:
  /// **'Before you continue, here is how Fenak uses your data:'**
  String get consentIntro;

  /// No description provided for @consentPoint1.
  ///
  /// In en, this message translates to:
  /// **'Your name and phone number are used for your account and shown to the other side of a job.'**
  String get consentPoint1;

  /// No description provided for @consentPoint2.
  ///
  /// In en, this message translates to:
  /// **'Your location is used only while you request or do a job. We ask for permission when it is first needed.'**
  String get consentPoint2;

  /// No description provided for @consentPoint3.
  ///
  /// In en, this message translates to:
  /// **'Mechanics\' documents are stored encrypted and seen only by the review team.'**
  String get consentPoint3;

  /// No description provided for @consentPoint4.
  ///
  /// In en, this message translates to:
  /// **'You can see the notice you accepted and ask for your data in your account settings.'**
  String get consentPoint4;

  /// No description provided for @consentVersion.
  ///
  /// In en, this message translates to:
  /// **'Privacy notice version {version}'**
  String consentVersion(String version);

  /// No description provided for @consentAccept.
  ///
  /// In en, this message translates to:
  /// **'I have read and accept the privacy notice.'**
  String get consentAccept;

  /// No description provided for @consentRequired.
  ///
  /// In en, this message translates to:
  /// **'Accept the privacy notice to continue.'**
  String get consentRequired;

  /// No description provided for @otpTitle.
  ///
  /// In en, this message translates to:
  /// **'Enter the code'**
  String get otpTitle;

  /// No description provided for @otpSubtitle.
  ///
  /// In en, this message translates to:
  /// **'We sent a 6-digit code to {phone}.'**
  String otpSubtitle(String phone);

  /// No description provided for @otpLabel.
  ///
  /// In en, this message translates to:
  /// **'6-digit code'**
  String get otpLabel;

  /// No description provided for @otpInvalid.
  ///
  /// In en, this message translates to:
  /// **'Enter the 6 digits.'**
  String get otpInvalid;

  /// No description provided for @otpWrong.
  ///
  /// In en, this message translates to:
  /// **'That code is not correct. Try again.'**
  String get otpWrong;

  /// No description provided for @otpResend.
  ///
  /// In en, this message translates to:
  /// **'Send a new code'**
  String get otpResend;

  /// No description provided for @otpResent.
  ///
  /// In en, this message translates to:
  /// **'A new code was sent.'**
  String get otpResent;

  /// No description provided for @devOtpCode.
  ///
  /// In en, this message translates to:
  /// **'DEV OTP: no SMS is sent. Use code {code}.'**
  String devOtpCode(String code);

  /// No description provided for @otpUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Phone verification is not available in this build yet.'**
  String get otpUnavailable;

  /// No description provided for @createAccountButton.
  ///
  /// In en, this message translates to:
  /// **'Create account'**
  String get createAccountButton;

  /// No description provided for @googleProfileTitle.
  ///
  /// In en, this message translates to:
  /// **'Complete your account'**
  String get googleProfileTitle;

  /// No description provided for @googleProfileBody.
  ///
  /// In en, this message translates to:
  /// **'Google accounts are for customers. Mechanics register with a phone number.'**
  String get googleProfileBody;

  /// No description provided for @googleUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Google sign-in is not available in this build yet.'**
  String get googleUnavailable;

  /// No description provided for @devGoogleNote.
  ///
  /// In en, this message translates to:
  /// **'DEV: simulated Google account for this phone.'**
  String get devGoogleNote;

  /// No description provided for @phoneVerifyTitle.
  ///
  /// In en, this message translates to:
  /// **'Confirm your phone number'**
  String get phoneVerifyTitle;

  /// No description provided for @phoneVerifyBody.
  ///
  /// In en, this message translates to:
  /// **'We confirm a phone number once, so mechanics can reach you during a job.'**
  String get phoneVerifyBody;

  /// No description provided for @sendCode.
  ///
  /// In en, this message translates to:
  /// **'Send code'**
  String get sendCode;

  /// No description provided for @verifyButton.
  ///
  /// In en, this message translates to:
  /// **'Verify'**
  String get verifyButton;

  /// No description provided for @resetTitle.
  ///
  /// In en, this message translates to:
  /// **'Reset your password'**
  String get resetTitle;

  /// No description provided for @resetBody.
  ///
  /// In en, this message translates to:
  /// **'Enter your phone number. We\'ll send a code to confirm it\'s you.'**
  String get resetBody;

  /// No description provided for @resetNewPasswordTitle.
  ///
  /// In en, this message translates to:
  /// **'Choose a new password'**
  String get resetNewPasswordTitle;

  /// No description provided for @resetSubmit.
  ///
  /// In en, this message translates to:
  /// **'Save new password'**
  String get resetSubmit;

  /// No description provided for @resetDone.
  ///
  /// In en, this message translates to:
  /// **'Password changed. You were signed out on all devices. Log in with your new password.'**
  String get resetDone;

  /// No description provided for @useGoogleSignIn.
  ///
  /// In en, this message translates to:
  /// **'This account uses Google. Use “Continue with Google” to log in.'**
  String get useGoogleSignIn;

  /// No description provided for @addVehicleTitle.
  ///
  /// In en, this message translates to:
  /// **'Add your car'**
  String get addVehicleTitle;

  /// No description provided for @addVehicleBody.
  ///
  /// In en, this message translates to:
  /// **'Fenak needs your car\'s make, model and year to find the right mechanic and parts.'**
  String get addVehicleBody;

  /// No description provided for @mechanicPendingTitle.
  ///
  /// In en, this message translates to:
  /// **'Your account is being reviewed'**
  String get mechanicPendingTitle;

  /// No description provided for @mechanicPendingBody.
  ///
  /// In en, this message translates to:
  /// **'Upload your documents. You start getting jobs once they are verified.'**
  String get mechanicPendingBody;

  /// No description provided for @mechanicRejectedTitle.
  ///
  /// In en, this message translates to:
  /// **'Your documents need changes'**
  String get mechanicRejectedTitle;

  /// No description provided for @mechanicRejectedReason.
  ///
  /// In en, this message translates to:
  /// **'Reason: {reason}'**
  String mechanicRejectedReason(String reason);

  /// No description provided for @mechanicDocsSoon.
  ///
  /// In en, this message translates to:
  /// **'Document upload arrives in the next update.'**
  String get mechanicDocsSoon;

  /// No description provided for @tabJobs.
  ///
  /// In en, this message translates to:
  /// **'Jobs'**
  String get tabJobs;

  /// No description provided for @tabProfile.
  ///
  /// In en, this message translates to:
  /// **'Profile'**
  String get tabProfile;

  /// No description provided for @jobsEmptyTitle.
  ///
  /// In en, this message translates to:
  /// **'No jobs yet'**
  String get jobsEmptyTitle;

  /// No description provided for @jobsEmptyBody.
  ///
  /// In en, this message translates to:
  /// **'Turn on availability to receive jobs. This arrives in a later update.'**
  String get jobsEmptyBody;

  /// No description provided for @publicProfileSoon.
  ///
  /// In en, this message translates to:
  /// **'Your public profile arrives in a later update.'**
  String get publicProfileSoon;

  /// No description provided for @accountTitle.
  ///
  /// In en, this message translates to:
  /// **'Account'**
  String get accountTitle;

  /// No description provided for @profileSection.
  ///
  /// In en, this message translates to:
  /// **'Profile'**
  String get profileSection;

  /// No description provided for @editName.
  ///
  /// In en, this message translates to:
  /// **'Edit name'**
  String get editName;

  /// No description provided for @settingsSection.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get settingsSection;

  /// No description provided for @languageSetting.
  ///
  /// In en, this message translates to:
  /// **'Language'**
  String get languageSetting;

  /// No description provided for @privacySection.
  ///
  /// In en, this message translates to:
  /// **'Privacy'**
  String get privacySection;

  /// No description provided for @privacyAccepted.
  ///
  /// In en, this message translates to:
  /// **'Notice {version}, accepted on {date}'**
  String privacyAccepted(String version, String date);

  /// No description provided for @reconsentNeeded.
  ///
  /// In en, this message translates to:
  /// **'There is a new privacy notice for you to review.'**
  String get reconsentNeeded;

  /// No description provided for @verificationLabel.
  ///
  /// In en, this message translates to:
  /// **'Verification'**
  String get verificationLabel;

  /// No description provided for @statusRejected.
  ///
  /// In en, this message translates to:
  /// **'Needs changes'**
  String get statusRejected;

  /// No description provided for @logout.
  ///
  /// In en, this message translates to:
  /// **'Log out'**
  String get logout;

  /// No description provided for @logoutConfirmTitle.
  ///
  /// In en, this message translates to:
  /// **'Log out?'**
  String get logoutConfirmTitle;

  /// No description provided for @logoutConfirmBody.
  ///
  /// In en, this message translates to:
  /// **'You\'ll need your phone number and password to log in again.'**
  String get logoutConfirmBody;

  /// No description provided for @updateTitle.
  ///
  /// In en, this message translates to:
  /// **'Update Fenak'**
  String get updateTitle;

  /// No description provided for @updateBody.
  ///
  /// In en, this message translates to:
  /// **'This version is no longer supported. Install the latest version to continue.'**
  String get updateBody;

  /// No description provided for @networkError.
  ///
  /// In en, this message translates to:
  /// **'No connection to Fenak. Check your internet and try again.'**
  String get networkError;

  /// No description provided for @vehiclesTitle.
  ///
  /// In en, this message translates to:
  /// **'My cars'**
  String get vehiclesTitle;

  /// No description provided for @vehiclesSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Your default car is used for new requests and for spare parts.'**
  String get vehiclesSubtitle;

  /// No description provided for @vehicleDefault.
  ///
  /// In en, this message translates to:
  /// **'Default'**
  String get vehicleDefault;

  /// No description provided for @vehicleMakeDefault.
  ///
  /// In en, this message translates to:
  /// **'Make default'**
  String get vehicleMakeDefault;

  /// No description provided for @vehicleDefaultSet.
  ///
  /// In en, this message translates to:
  /// **'{car} is now your default car.'**
  String vehicleDefaultSet(String car);

  /// No description provided for @vehicleEdit.
  ///
  /// In en, this message translates to:
  /// **'Edit'**
  String get vehicleEdit;

  /// No description provided for @vehicleRemove.
  ///
  /// In en, this message translates to:
  /// **'Remove'**
  String get vehicleRemove;

  /// No description provided for @vehicleActions.
  ///
  /// In en, this message translates to:
  /// **'Options for {car}'**
  String vehicleActions(String car);

  /// No description provided for @vehicleRemoveTitle.
  ///
  /// In en, this message translates to:
  /// **'Remove this car?'**
  String get vehicleRemoveTitle;

  /// No description provided for @vehicleRemoveBody.
  ///
  /// In en, this message translates to:
  /// **'{car} will be removed from your cars. Past requests keep their details.'**
  String vehicleRemoveBody(String car);

  /// No description provided for @vehicleRemoveLastBody.
  ///
  /// In en, this message translates to:
  /// **'{car} is your only car. You\'ll need to add a car again before you can request help.'**
  String vehicleRemoveLastBody(String car);

  /// No description provided for @vehicleRemoved.
  ///
  /// In en, this message translates to:
  /// **'Car removed.'**
  String get vehicleRemoved;

  /// No description provided for @vehicleAdd.
  ///
  /// In en, this message translates to:
  /// **'Add a car'**
  String get vehicleAdd;

  /// No description provided for @vehicleLimitReached.
  ///
  /// In en, this message translates to:
  /// **'You can save up to {max} cars.'**
  String vehicleLimitReached(int max);

  /// No description provided for @vehicleEditTitle.
  ///
  /// In en, this message translates to:
  /// **'Edit car'**
  String get vehicleEditTitle;

  /// No description provided for @vehicleFormBody.
  ///
  /// In en, this message translates to:
  /// **'Choose your car from the list so we can match the right mechanics and parts.'**
  String get vehicleFormBody;

  /// No description provided for @vehicleMakeLabel.
  ///
  /// In en, this message translates to:
  /// **'Make'**
  String get vehicleMakeLabel;

  /// No description provided for @vehicleModelLabel.
  ///
  /// In en, this message translates to:
  /// **'Model'**
  String get vehicleModelLabel;

  /// No description provided for @vehicleYearLabel.
  ///
  /// In en, this message translates to:
  /// **'Year'**
  String get vehicleYearLabel;

  /// No description provided for @vehicleMakeHint.
  ///
  /// In en, this message translates to:
  /// **'Choose the make'**
  String get vehicleMakeHint;

  /// No description provided for @vehicleModelHint.
  ///
  /// In en, this message translates to:
  /// **'Choose the model'**
  String get vehicleModelHint;

  /// No description provided for @vehicleModelFirst.
  ///
  /// In en, this message translates to:
  /// **'Choose the make first'**
  String get vehicleModelFirst;

  /// No description provided for @vehicleYearHint.
  ///
  /// In en, this message translates to:
  /// **'Choose the year'**
  String get vehicleYearHint;

  /// No description provided for @vehicleMakeRequired.
  ///
  /// In en, this message translates to:
  /// **'Choose the make.'**
  String get vehicleMakeRequired;

  /// No description provided for @vehicleModelRequired.
  ///
  /// In en, this message translates to:
  /// **'Choose the model.'**
  String get vehicleModelRequired;

  /// No description provided for @vehicleYearRequired.
  ///
  /// In en, this message translates to:
  /// **'Choose the year.'**
  String get vehicleYearRequired;

  /// No description provided for @vehicleSave.
  ///
  /// In en, this message translates to:
  /// **'Save car'**
  String get vehicleSave;

  /// No description provided for @vehicleSaved.
  ///
  /// In en, this message translates to:
  /// **'Car saved.'**
  String get vehicleSaved;

  /// No description provided for @vehicleCount.
  ///
  /// In en, this message translates to:
  /// **'{count} of {max}'**
  String vehicleCount(int count, int max);

  /// No description provided for @photoAdd.
  ///
  /// In en, this message translates to:
  /// **'Add a profile photo'**
  String get photoAdd;

  /// No description provided for @photoChange.
  ///
  /// In en, this message translates to:
  /// **'Change profile photo'**
  String get photoChange;

  /// No description provided for @photoRemove.
  ///
  /// In en, this message translates to:
  /// **'Remove photo'**
  String get photoRemove;

  /// No description provided for @photoFromCamera.
  ///
  /// In en, this message translates to:
  /// **'Take a photo'**
  String get photoFromCamera;

  /// No description provided for @photoFromGallery.
  ///
  /// In en, this message translates to:
  /// **'Choose from your photos'**
  String get photoFromGallery;

  /// No description provided for @photoUpdated.
  ///
  /// In en, this message translates to:
  /// **'Photo updated.'**
  String get photoUpdated;

  /// No description provided for @photoRemoved.
  ///
  /// In en, this message translates to:
  /// **'Photo removed.'**
  String get photoRemoved;

  /// No description provided for @photoOf.
  ///
  /// In en, this message translates to:
  /// **'Profile photo of {name}'**
  String photoOf(String name);

  /// No description provided for @phoneChangeTitle.
  ///
  /// In en, this message translates to:
  /// **'Change phone number'**
  String get phoneChangeTitle;

  /// No description provided for @phoneChangeBody.
  ///
  /// In en, this message translates to:
  /// **'We\'ll send a code to the new number. Your current password confirms it\'s you.'**
  String get phoneChangeBody;

  /// No description provided for @newPhoneLabel.
  ///
  /// In en, this message translates to:
  /// **'New phone number'**
  String get newPhoneLabel;

  /// No description provided for @currentPasswordLabel.
  ///
  /// In en, this message translates to:
  /// **'Current password'**
  String get currentPasswordLabel;

  /// No description provided for @phoneSame.
  ///
  /// In en, this message translates to:
  /// **'This is already your number.'**
  String get phoneSame;

  /// No description provided for @phoneChanged.
  ///
  /// In en, this message translates to:
  /// **'Phone number changed. Use it from now on to log in.'**
  String get phoneChanged;

  /// No description provided for @verifyStartTitle.
  ///
  /// In en, this message translates to:
  /// **'Verify your account'**
  String get verifyStartTitle;

  /// No description provided for @verifyStartBody.
  ///
  /// In en, this message translates to:
  /// **'Upload your national ID (front and back) or your driving licence, and take a live selfie. You start getting jobs once an admin has reviewed them.'**
  String get verifyStartBody;

  /// No description provided for @verifyUploadAction.
  ///
  /// In en, this message translates to:
  /// **'Upload documents'**
  String get verifyUploadAction;

  /// No description provided for @verifyReviewBody.
  ///
  /// In en, this message translates to:
  /// **'Documents under review. An admin is checking them; you start getting jobs once they are approved.'**
  String get verifyReviewBody;

  /// No description provided for @verifyCheckAgain.
  ///
  /// In en, this message translates to:
  /// **'Check again'**
  String get verifyCheckAgain;

  /// No description provided for @verifyReuploadList.
  ///
  /// In en, this message translates to:
  /// **'Upload again: {docs}'**
  String verifyReuploadList(String docs);

  /// No description provided for @verifyAttemptsLeft.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{You can send your documents 1 more time.} other{You can send your documents {count} more times.}}'**
  String verifyAttemptsLeft(int count);

  /// No description provided for @verifyNoAttemptsLeft.
  ///
  /// In en, this message translates to:
  /// **'You have used all 3 resubmissions. Contact the Fenak team for help.'**
  String get verifyNoAttemptsLeft;

  /// No description provided for @verifyLocked.
  ///
  /// In en, this message translates to:
  /// **'Resubmission is on hold until the Fenak team reviews your case. We will contact you.'**
  String get verifyLocked;

  /// No description provided for @verifyResubmitAction.
  ///
  /// In en, this message translates to:
  /// **'Fix and send again'**
  String get verifyResubmitAction;

  /// No description provided for @rejectUnreadable.
  ///
  /// In en, this message translates to:
  /// **'A photo is unreadable or blurry'**
  String get rejectUnreadable;

  /// No description provided for @rejectExpired.
  ///
  /// In en, this message translates to:
  /// **'A document has expired'**
  String get rejectExpired;

  /// No description provided for @rejectNameMismatch.
  ///
  /// In en, this message translates to:
  /// **'The name does not match your profile'**
  String get rejectNameMismatch;

  /// No description provided for @rejectFaceMismatch.
  ///
  /// In en, this message translates to:
  /// **'The selfie does not match the ID photo'**
  String get rejectFaceMismatch;

  /// No description provided for @rejectTampering.
  ///
  /// In en, this message translates to:
  /// **'A document looks altered'**
  String get rejectTampering;

  /// No description provided for @rejectDuplicate.
  ///
  /// In en, this message translates to:
  /// **'This document is used on another account'**
  String get rejectDuplicate;

  /// No description provided for @rejectMissing.
  ///
  /// In en, this message translates to:
  /// **'A document is missing'**
  String get rejectMissing;

  /// No description provided for @rejectOther.
  ///
  /// In en, this message translates to:
  /// **'Other reason'**
  String get rejectOther;

  /// No description provided for @docIdFront.
  ///
  /// In en, this message translates to:
  /// **'National ID – front'**
  String get docIdFront;

  /// No description provided for @docIdBack.
  ///
  /// In en, this message translates to:
  /// **'National ID – back'**
  String get docIdBack;

  /// No description provided for @docLicence.
  ///
  /// In en, this message translates to:
  /// **'Driving licence'**
  String get docLicence;

  /// No description provided for @docSelfie.
  ///
  /// In en, this message translates to:
  /// **'Live selfie'**
  String get docSelfie;

  /// No description provided for @docExperience.
  ///
  /// In en, this message translates to:
  /// **'Proof of experience'**
  String get docExperience;

  /// No description provided for @docsTitle.
  ///
  /// In en, this message translates to:
  /// **'Your documents'**
  String get docsTitle;

  /// No description provided for @docsIntro.
  ///
  /// In en, this message translates to:
  /// **'Take clear photos in good light, with the whole document in the frame. Only Fenak admins can see them.'**
  String get docsIntro;

  /// No description provided for @docsIdentityLabel.
  ///
  /// In en, this message translates to:
  /// **'Prove your identity with'**
  String get docsIdentityLabel;

  /// No description provided for @docsIdCard.
  ///
  /// In en, this message translates to:
  /// **'National ID'**
  String get docsIdCard;

  /// No description provided for @docsLicence.
  ///
  /// In en, this message translates to:
  /// **'Driving licence'**
  String get docsLicence;

  /// No description provided for @docsOptional.
  ///
  /// In en, this message translates to:
  /// **'Optional'**
  String get docsOptional;

  /// No description provided for @docsExperienceHint.
  ///
  /// In en, this message translates to:
  /// **'Vocational certificate or a letter from your workshop, as a PDF file (up to 10 MB).'**
  String get docsExperienceHint;

  /// No description provided for @docStateMissing.
  ///
  /// In en, this message translates to:
  /// **'Not uploaded yet'**
  String get docStateMissing;

  /// No description provided for @docStateUploaded.
  ///
  /// In en, this message translates to:
  /// **'Uploaded'**
  String get docStateUploaded;

  /// No description provided for @docStateReupload.
  ///
  /// In en, this message translates to:
  /// **'The admin asked for a new photo'**
  String get docStateReupload;

  /// No description provided for @docStateUploading.
  ///
  /// In en, this message translates to:
  /// **'Uploading… {percent}%'**
  String docStateUploading(int percent);

  /// No description provided for @docStateFailed.
  ///
  /// In en, this message translates to:
  /// **'Upload failed. Nothing was sent for review.'**
  String get docStateFailed;

  /// No description provided for @docTakePhoto.
  ///
  /// In en, this message translates to:
  /// **'Take photo'**
  String get docTakePhoto;

  /// No description provided for @docRetakePhoto.
  ///
  /// In en, this message translates to:
  /// **'Take again'**
  String get docRetakePhoto;

  /// No description provided for @docChoosePdf.
  ///
  /// In en, this message translates to:
  /// **'Choose PDF file'**
  String get docChoosePdf;

  /// No description provided for @docReplacePdf.
  ///
  /// In en, this message translates to:
  /// **'Replace PDF file'**
  String get docReplacePdf;

  /// No description provided for @docPdfTooLarge.
  ///
  /// In en, this message translates to:
  /// **'This file is larger than 10 MB. Choose a smaller PDF.'**
  String get docPdfTooLarge;

  /// No description provided for @docNotPdf.
  ///
  /// In en, this message translates to:
  /// **'This file is not a PDF. Choose a PDF file.'**
  String get docNotPdf;

  /// No description provided for @docChooseGallery.
  ///
  /// In en, this message translates to:
  /// **'Choose from gallery'**
  String get docChooseGallery;

  /// No description provided for @docWarningRetake.
  ///
  /// In en, this message translates to:
  /// **'Accepted. A clearer, sharper photo will make the review faster.'**
  String get docWarningRetake;

  /// No description provided for @docsSubmit.
  ///
  /// In en, this message translates to:
  /// **'Send for review'**
  String get docsSubmit;

  /// No description provided for @docsSubmitConfirmTitle.
  ///
  /// In en, this message translates to:
  /// **'Send your documents?'**
  String get docsSubmitConfirmTitle;

  /// No description provided for @docsSubmitConfirmBody.
  ///
  /// In en, this message translates to:
  /// **'An admin will check them. You can\'t change them while they are being reviewed.'**
  String get docsSubmitConfirmBody;

  /// No description provided for @docsSent.
  ///
  /// In en, this message translates to:
  /// **'Documents sent for review.'**
  String get docsSent;

  /// No description provided for @selfieConsentTitle.
  ///
  /// In en, this message translates to:
  /// **'Consent for your selfie'**
  String get selfieConsentTitle;

  /// No description provided for @selfieConsentBody.
  ///
  /// In en, this message translates to:
  /// **'Fenak uses your selfie only to check that you are the person on the ID. An admin reviews it; the photo is kept encrypted and deleted 30 days after the decision.'**
  String get selfieConsentBody;

  /// No description provided for @selfieConsentAgree.
  ///
  /// In en, this message translates to:
  /// **'I agree'**
  String get selfieConsentAgree;
}

class _AppLocalizationsDelegate extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) => <String>['ar', 'en'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'ar':
      return AppLocalizationsAr();
    case 'en':
      return AppLocalizationsEn();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
