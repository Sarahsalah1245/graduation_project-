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

  @override
  String get back => 'Back';

  @override
  String get nextLabel => 'Next';

  @override
  String get save => 'Save';

  @override
  String get saved => 'Saved';

  @override
  String get welcomeTitle => 'Car trouble? Fenak is here';

  @override
  String get welcomeBody => 'Verified mechanics, roadside help and spare parts in Cairo and Giza.';

  @override
  String get haveAccount => 'Already have an account?';

  @override
  String get registerTitle => 'Create an account';

  @override
  String stepOf(int step, int total) {
    return 'Step $step of $total';
  }

  @override
  String get roleQuestion => 'How will you use Fenak?';

  @override
  String get roleCustomer => 'I need help with my car';

  @override
  String get roleCustomerBody => 'Request a mechanic, roadside help or spare parts.';

  @override
  String get roleMechanic => 'I\'m a mechanic';

  @override
  String get roleMechanicBody => 'Get jobs near you once your documents are verified.';

  @override
  String get roleRequired => 'Choose one option.';

  @override
  String get detailsTitle => 'Your details';

  @override
  String get firstNameLabel => 'First name';

  @override
  String get lastNameLabel => 'Last name';

  @override
  String get nameRequired => 'Enter your name.';

  @override
  String get newPasswordLabel => 'Create a password';

  @override
  String get passwordRule => 'At least 8 characters. Avoid common passwords.';

  @override
  String get passwordTooShort => 'Use at least 8 characters.';

  @override
  String get ageConfirm => 'I confirm I am 18 or older.';

  @override
  String get ageRequired => 'You must be 18 or older to use Fenak.';

  @override
  String get consentTitle => 'Your privacy';

  @override
  String get consentIntro => 'Before you continue, here is how Fenak uses your data:';

  @override
  String get consentPoint1 =>
      'Your name and phone number are used for your account and shown to the other side of a job.';

  @override
  String get consentPoint2 =>
      'Your location is used only while you request or do a job. We ask for permission when it is first needed.';

  @override
  String get consentPoint3 => 'Mechanics\' documents are stored encrypted and seen only by the review team.';

  @override
  String get consentPoint4 => 'You can see the notice you accepted and ask for your data in your account settings.';

  @override
  String consentVersion(String version) {
    return 'Privacy notice version $version';
  }

  @override
  String get consentAccept => 'I have read and accept the privacy notice.';

  @override
  String get consentRequired => 'Accept the privacy notice to continue.';

  @override
  String get otpTitle => 'Enter the code';

  @override
  String otpSubtitle(String phone) {
    return 'We sent a 6-digit code to $phone.';
  }

  @override
  String get otpLabel => '6-digit code';

  @override
  String get otpInvalid => 'Enter the 6 digits.';

  @override
  String get otpWrong => 'That code is not correct. Try again.';

  @override
  String get otpResend => 'Send a new code';

  @override
  String get otpResent => 'A new code was sent.';

  @override
  String devOtpCode(String code) {
    return 'DEV OTP: no SMS is sent. Use code $code.';
  }

  @override
  String get otpUnavailable => 'Phone verification is not available in this build yet.';

  @override
  String get createAccountButton => 'Create account';

  @override
  String get googleProfileTitle => 'Complete your account';

  @override
  String get googleProfileBody => 'Google accounts are for customers. Mechanics register with a phone number.';

  @override
  String get googleUnavailable => 'Google sign-in is not available in this build yet.';

  @override
  String get devGoogleNote => 'DEV: simulated Google account for this phone.';

  @override
  String get phoneVerifyTitle => 'Confirm your phone number';

  @override
  String get phoneVerifyBody => 'We confirm a phone number once, so mechanics can reach you during a job.';

  @override
  String get sendCode => 'Send code';

  @override
  String get verifyButton => 'Verify';

  @override
  String get resetTitle => 'Reset your password';

  @override
  String get resetBody => 'Enter your phone number. We\'ll send a code to confirm it\'s you.';

  @override
  String get resetNewPasswordTitle => 'Choose a new password';

  @override
  String get resetSubmit => 'Save new password';

  @override
  String get resetDone => 'Password changed. You were signed out on all devices. Log in with your new password.';

  @override
  String get useGoogleSignIn => 'This account uses Google. Use “Continue with Google” to log in.';

  @override
  String get addVehicleTitle => 'Add your car';

  @override
  String get addVehicleBody => 'Fenak needs your car\'s make, model and year to find the right mechanic and parts.';

  @override
  String get mechanicPendingTitle => 'Your account is being reviewed';

  @override
  String get mechanicPendingBody => 'Upload your documents. You start getting jobs once they are verified.';

  @override
  String get mechanicRejectedTitle => 'Your documents need changes';

  @override
  String mechanicRejectedReason(String reason) {
    return 'Reason: $reason';
  }

  @override
  String get mechanicDocsSoon => 'Document upload arrives in the next update.';

  @override
  String get tabJobs => 'Jobs';

  @override
  String get tabProfile => 'Profile';

  @override
  String get jobsEmptyTitle => 'No jobs yet';

  @override
  String get jobsEmptyBody => 'Turn on availability to receive jobs. This arrives in a later update.';

  @override
  String get publicProfileSoon => 'Your public profile arrives in a later update.';

  @override
  String get accountTitle => 'Account';

  @override
  String get profileSection => 'Profile';

  @override
  String get editName => 'Edit name';

  @override
  String get settingsSection => 'Settings';

  @override
  String get languageSetting => 'Language';

  @override
  String get privacySection => 'Privacy';

  @override
  String privacyAccepted(String version, String date) {
    return 'Notice $version, accepted on $date';
  }

  @override
  String get reconsentNeeded => 'There is a new privacy notice for you to review.';

  @override
  String get verificationLabel => 'Verification';

  @override
  String get statusRejected => 'Needs changes';

  @override
  String get logout => 'Log out';

  @override
  String get logoutConfirmTitle => 'Log out?';

  @override
  String get logoutConfirmBody => 'You\'ll need your phone number and password to log in again.';

  @override
  String get updateTitle => 'Update Fenak';

  @override
  String get updateBody => 'This version is no longer supported. Install the latest version to continue.';

  @override
  String get networkError => 'No connection to Fenak. Check your internet and try again.';

  @override
  String get vehiclesTitle => 'My cars';

  @override
  String get vehiclesSubtitle => 'Your default car is used for new requests and for spare parts.';

  @override
  String get vehicleDefault => 'Default';

  @override
  String get vehicleMakeDefault => 'Make default';

  @override
  String vehicleDefaultSet(String car) {
    return '$car is now your default car.';
  }

  @override
  String get vehicleEdit => 'Edit';

  @override
  String get vehicleRemove => 'Remove';

  @override
  String vehicleActions(String car) {
    return 'Options for $car';
  }

  @override
  String get vehicleRemoveTitle => 'Remove this car?';

  @override
  String vehicleRemoveBody(String car) {
    return '$car will be removed from your cars. Past requests keep their details.';
  }

  @override
  String vehicleRemoveLastBody(String car) {
    return '$car is your only car. You\'ll need to add a car again before you can request help.';
  }

  @override
  String get vehicleRemoved => 'Car removed.';

  @override
  String get vehicleAdd => 'Add a car';

  @override
  String vehicleLimitReached(int max) {
    return 'You can save up to $max cars.';
  }

  @override
  String get vehicleEditTitle => 'Edit car';

  @override
  String get vehicleFormBody => 'Choose your car from the list so we can match the right mechanics and parts.';

  @override
  String get vehicleMakeLabel => 'Make';

  @override
  String get vehicleModelLabel => 'Model';

  @override
  String get vehicleYearLabel => 'Year';

  @override
  String get vehicleMakeHint => 'Choose the make';

  @override
  String get vehicleModelHint => 'Choose the model';

  @override
  String get vehicleModelFirst => 'Choose the make first';

  @override
  String get vehicleYearHint => 'Choose the year';

  @override
  String get vehicleMakeRequired => 'Choose the make.';

  @override
  String get vehicleModelRequired => 'Choose the model.';

  @override
  String get vehicleYearRequired => 'Choose the year.';

  @override
  String get vehicleSave => 'Save car';

  @override
  String get vehicleSaved => 'Car saved.';

  @override
  String vehicleCount(int count, int max) {
    return '$count of $max';
  }

  @override
  String get photoAdd => 'Add a profile photo';

  @override
  String get photoChange => 'Change profile photo';

  @override
  String get photoRemove => 'Remove photo';

  @override
  String get photoFromCamera => 'Take a photo';

  @override
  String get photoFromGallery => 'Choose from your photos';

  @override
  String get photoUpdated => 'Photo updated.';

  @override
  String get photoRemoved => 'Photo removed.';

  @override
  String photoOf(String name) {
    return 'Profile photo of $name';
  }

  @override
  String get phoneChangeTitle => 'Change phone number';

  @override
  String get phoneChangeBody => 'We\'ll send a code to the new number. Your current password confirms it\'s you.';

  @override
  String get newPhoneLabel => 'New phone number';

  @override
  String get currentPasswordLabel => 'Current password';

  @override
  String get phoneSame => 'This is already your number.';

  @override
  String get phoneChanged => 'Phone number changed. Use it from now on to log in.';

  @override
  String get verifyStartTitle => 'Verify your account';

  @override
  String get verifyStartBody =>
      'Upload your national ID (front and back) or your driving licence, and take a live selfie. You start getting jobs once an admin has reviewed them.';

  @override
  String get verifyUploadAction => 'Upload documents';

  @override
  String get verifyReviewBody =>
      'Documents under review. An admin is checking them; you start getting jobs once they are approved.';

  @override
  String get verifyCheckAgain => 'Check again';

  @override
  String verifyReuploadList(String docs) {
    return 'Upload again: $docs';
  }

  @override
  String verifyAttemptsLeft(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: 'You can send your documents $count more times.',
      one: 'You can send your documents 1 more time.',
    );
    return '$_temp0';
  }

  @override
  String get verifyNoAttemptsLeft => 'You have used all 3 resubmissions. Contact the Fenak team for help.';

  @override
  String get verifyLocked => 'Resubmission is on hold until the Fenak team reviews your case. We will contact you.';

  @override
  String get verifyResubmitAction => 'Fix and send again';

  @override
  String get rejectUnreadable => 'A photo is unreadable or blurry';

  @override
  String get rejectExpired => 'A document has expired';

  @override
  String get rejectNameMismatch => 'The name does not match your profile';

  @override
  String get rejectFaceMismatch => 'The selfie does not match the ID photo';

  @override
  String get rejectTampering => 'A document looks altered';

  @override
  String get rejectDuplicate => 'This document is used on another account';

  @override
  String get rejectMissing => 'A document is missing';

  @override
  String get rejectOther => 'Other reason';

  @override
  String get docIdFront => 'National ID – front';

  @override
  String get docIdBack => 'National ID – back';

  @override
  String get docLicence => 'Driving licence';

  @override
  String get docSelfie => 'Live selfie';

  @override
  String get docExperience => 'Proof of experience';

  @override
  String get docsTitle => 'Your documents';

  @override
  String get docsIntro =>
      'Take clear photos in good light, with the whole document in the frame. Only Fenak admins can see them.';

  @override
  String get docsIdentityLabel => 'Prove your identity with';

  @override
  String get docsIdCard => 'National ID';

  @override
  String get docsLicence => 'Driving licence';

  @override
  String get docsOptional => 'Optional';

  @override
  String get docsExperienceHint =>
      'Vocational certificate or a letter from your workshop, as a PDF file (up to 10 MB).';

  @override
  String get docStateMissing => 'Not uploaded yet';

  @override
  String get docStateUploaded => 'Uploaded';

  @override
  String get docStateReupload => 'The admin asked for a new photo';

  @override
  String docStateUploading(int percent) {
    return 'Uploading… $percent%';
  }

  @override
  String get docStateFailed => 'Upload failed. Nothing was sent for review.';

  @override
  String get docTakePhoto => 'Take photo';

  @override
  String get docRetakePhoto => 'Take again';

  @override
  String get docChoosePdf => 'Choose PDF file';

  @override
  String get docReplacePdf => 'Replace PDF file';

  @override
  String get docPdfTooLarge => 'This file is larger than 10 MB. Choose a smaller PDF.';

  @override
  String get docNotPdf => 'This file is not a PDF. Choose a PDF file.';

  @override
  String get docChooseGallery => 'Choose from gallery';

  @override
  String get docWarningRetake => 'Accepted. A clearer, sharper photo will make the review faster.';

  @override
  String get docsSubmit => 'Send for review';

  @override
  String get docsSubmitConfirmTitle => 'Send your documents?';

  @override
  String get docsSubmitConfirmBody => 'An admin will check them. You can\'t change them while they are being reviewed.';

  @override
  String get docsSent => 'Documents sent for review.';

  @override
  String get selfieConsentTitle => 'Consent for your selfie';

  @override
  String get selfieConsentBody =>
      'Fenak uses your selfie only to check that you are the person on the ID. An admin reviews it; the photo is kept encrypted and deleted 30 days after the decision.';

  @override
  String get selfieConsentAgree => 'I agree';
}
