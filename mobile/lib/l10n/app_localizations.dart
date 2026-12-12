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
