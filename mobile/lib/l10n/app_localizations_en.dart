// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appName => 'Fenak';

  @override
  String get continueLabel => 'Continue';

  @override
  String get cancel => 'Cancel';

  @override
  String get confirm => 'Confirm';

  @override
  String get retry => 'Try again';

  @override
  String get comingSoon => 'Coming soon';

  @override
  String get languageTitle => 'Choose your language';

  @override
  String get languageSubtitle => 'You can change it later in your account settings.';

  @override
  String get languageArabic => 'العربية';

  @override
  String get languageEnglish => 'English';

  @override
  String get loginTitle => 'Log in';

  @override
  String get loginSubtitle => 'Welcome back. Log in with your phone number.';

  @override
  String get phoneLabel => 'Phone number';

  @override
  String get phoneHint => '01X XXXX XXXX';

  @override
  String get passwordLabel => 'Password';

  @override
  String get passwordHint => 'Enter your password';

  @override
  String get showPassword => 'Show password';

  @override
  String get hidePassword => 'Hide password';

  @override
  String get forgotPassword => 'Forgot password?';

  @override
  String get loginButton => 'Log in';

  @override
  String get orDivider => 'or';

  @override
  String get googleButton => 'Continue with Google';

  @override
  String get noAccount => 'New to Fenak?';

  @override
  String get registerLink => 'Create an account';

  @override
  String get phoneRequired => 'Enter your phone number.';

  @override
  String get phoneInvalid => 'Enter an Egyptian mobile number, e.g. 01012345678.';

  @override
  String get passwordRequired => 'Enter your password.';

  @override
  String get previewNotConnected => 'Design preview: log-in connects to the server in sprint S2.';

  @override
  String get devOtpBanner => 'DEV OTP: simulated codes, no SMS is sent';

  @override
  String get notifications => 'Notifications';

  @override
  String get unreadNotifications => 'You have unread notifications';

  @override
  String get greetingTitle => 'Welcome to Fenak';

  @override
  String get greetingSubtitle => 'Need help with your car? We\'re here to help.';

  @override
  String get currentLocation => 'Your current location';

  @override
  String get setLocation => 'Set your location';

  @override
  String get nearbyServices => 'Services near you';

  @override
  String get mapNotLive => 'Preview only: not a live map. Google Maps is connected in a later sprint.';

  @override
  String get emergencyButton => 'Roadside emergency help';

  @override
  String get emergencyHint => 'You confirm before an emergency request is sent.';

  @override
  String get chooseService => 'Choose a service';

  @override
  String get serviceRepairTitle => 'Repair and maintenance';

  @override
  String get serviceRepairSubtitle => 'Find a mechanic';

  @override
  String get servicePartsTitle => 'Spare parts';

  @override
  String get servicePartsSubtitle => 'Find a part';

  @override
  String get tabHome => 'Home';

  @override
  String get tabRequests => 'My requests';

  @override
  String get tabParts => 'Parts';

  @override
  String get tabAccount => 'Account';

  @override
  String get emergencyDialogTitle => 'Send an emergency request?';

  @override
  String get emergencyDialogBody => 'We will alert the nearest verified roadside mechanics.';

  @override
  String get emergencyDialogConfirm => 'Send request';

  @override
  String get previewEmergencyNotSent => 'Design preview: no request was sent.';

  @override
  String get loadingLabel => 'Loading…';

  @override
  String get emptyTitle => 'Nothing here yet';

  @override
  String get emptyBody => 'Your requests will appear here.';

  @override
  String get errorTitle => 'Something went wrong';

  @override
  String get errorBody => 'Check your connection and try again.';

  @override
  String get offlineBanner => 'You\'re offline. We\'ll retry when you\'re back online.';

  @override
  String get reconnecting => 'Reconnecting…';

  @override
  String get sessionExpired => 'Your session has expired. Please log in again.';

  @override
  String get rateLimited => 'Too many attempts. Please wait a minute and try again.';

  @override
  String get permissionDenied => 'Location permission is off. You can enter your address instead.';

  @override
  String get noProviderTitle => 'No mechanic available right now';

  @override
  String get noProviderBody => 'We\'ll keep searching nearby. You can also try again later.';

  @override
  String distanceKm(String km) {
    return '$km km';
  }

  @override
  String get statusVerified => 'Verified';

  @override
  String get statusPending => 'Pending review';

  @override
  String get statusOnTheWay => 'On the way';

  @override
  String get statusEmergency => 'Emergency';

  @override
  String get styleGuideTitle => 'Fenak style guide';

  @override
  String get designPreviewTitle => 'Design preview';

  @override
  String get designPreviewNote =>
      'Debug builds only. Screens are previews for design approval; server connections come in sprint S2.';

  @override
  String get sectionColors => 'Colours';

  @override
  String get sectionTypography => 'Typography';

  @override
  String get sectionButtons => 'Buttons';

  @override
  String get sectionInputs => 'Inputs';

  @override
  String get sectionCards => 'Cards and tiles';

  @override
  String get sectionBadges => 'Status badges';

  @override
  String get sectionEmergency => 'Emergency button';

  @override
  String get sectionDialogs => 'Confirmation dialogs';

  @override
  String get sectionStates => 'Loading, empty, error and offline states';

  @override
  String get sectionNavigation => 'Bottom navigation';

  @override
  String get buttonPrimary => 'Primary';

  @override
  String get buttonSecondary => 'Secondary';

  @override
  String get buttonDisabled => 'Disabled';

  @override
  String get buttonLoading => 'Loading';

  @override
  String get fieldLabel => 'Field label';

  @override
  String get fieldHint => 'Enter a value';

  @override
  String get fieldErrorExample => 'This field is required.';

  @override
  String get openDialogStandard => 'Standard dialog';

  @override
  String get openDialogEmergency => 'Emergency dialog';

  @override
  String get standardDialogTitle => 'Confirm your action';

  @override
  String get standardDialogBody => 'Please review this action before continuing.';

  @override
  String get openStyleGuide => 'Style guide';

  @override
  String get openLanguage => 'G-01 Language';

  @override
  String get openLogin => 'G-05 Log in';

  @override
  String get openHome => 'C-01 Customer home';

  @override
  String get switchLanguage => 'Switch to Arabic';
}
