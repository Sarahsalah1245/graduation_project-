import 'package:flutter/foundation.dart';

import '../../core/api/api_exception.dart';
import '../../core/auth/auth_api.dart';
import '../../core/auth/auth_models.dart';
import '../../core/auth/identity_services.dart';
import '../../core/auth/session_controller.dart';
import '../../core/validation/validators.dart';

enum RegisterStep { role, details, consent, otp }

enum RegisterFieldError { required, phoneInvalid, passwordShort }

/// G-04 registration with G-03 consent (FR-AUTH-01/02, US-001, US-002, US-006, RC-01, RC-15).
///
/// Phone flow: role → details (name, phone, password, 18+) → privacy notice → phone code → account.
/// Google flow (customers only): details (name, 18+) → privacy notice → account; the phone is confirmed
/// once afterwards (SD-02). Nothing is stored on the server until the last step succeeds.
class RegisterViewModel extends ChangeNotifier {
  RegisterViewModel({
    required this.api,
    required this.session,
    required this.otp,
    required this.language,
    this.googleToken,
  });

  final AuthApi api;
  final SessionController session;
  final OtpService otp;
  final String Function() language;

  /// Set when the user came from "Continue with Google" and has no account yet.
  final String? googleToken;

  bool get isGoogle => googleToken != null;

  List<RegisterStep> get steps => isGoogle
      ? const [RegisterStep.details, RegisterStep.consent]
      : const [RegisterStep.role, RegisterStep.details, RegisterStep.consent, RegisterStep.otp];

  int _index = 0;
  int get stepIndex => _index;
  RegisterStep get step => steps[_index];

  UserRole? role;
  String firstName = '';
  String lastName = '';
  String phone = '';
  String password = '';
  String code = '';
  bool ageConfirmed = false;
  bool consentAccepted = false;
  bool obscurePassword = true;

  bool showErrors = false;
  bool busy = false;
  ApiException? error;

  String get noticeVersion => AuthApi.consentNoticeVersion;

  // ---- field errors (shown after the first "Next" on a step) ----

  bool get roleMissing => showErrors && step == RegisterStep.role && role == null;
  RegisterFieldError? get firstNameError => showErrors && firstName.trim().isEmpty ? RegisterFieldError.required : null;
  RegisterFieldError? get lastNameError => showErrors && lastName.trim().isEmpty ? RegisterFieldError.required : null;
  RegisterFieldError? get phoneError {
    if (!showErrors || isGoogle) return null;
    if (phone.isEmpty) return RegisterFieldError.required;
    return Validators.isEgyptianMobile(phone) ? null : RegisterFieldError.phoneInvalid;
  }

  RegisterFieldError? get passwordError {
    if (!showErrors || isGoogle) return null;
    if (password.isEmpty) return RegisterFieldError.required;
    return password.length < Validators.passwordMinLength ? RegisterFieldError.passwordShort : null;
  }

  bool get ageMissing => showErrors && !ageConfirmed;
  bool get consentMissing => showErrors && step == RegisterStep.consent && !consentAccepted;
  bool get codeInvalid => showErrors && step == RegisterStep.otp && !Validators.isOtp(code);

  bool _stepValid() => switch (step) {
    RegisterStep.role => role != null,
    RegisterStep.details =>
      firstName.trim().isNotEmpty &&
          lastName.trim().isNotEmpty &&
          ageConfirmed &&
          (isGoogle || (Validators.isEgyptianMobile(phone) && password.length >= Validators.passwordMinLength)),
    RegisterStep.consent => consentAccepted,
    RegisterStep.otp => Validators.isOtp(code),
  };

  // ---- inputs ----

  void _edit(void Function() change) {
    change();
    error = null;
    notifyListeners();
  }

  void setRole(UserRole r) => _edit(() => role = r);
  void setFirstName(String v) => _edit(() => firstName = v);
  void setLastName(String v) => _edit(() => lastName = v);
  void setPhone(String v) => _edit(() => phone = Validators.normalisePhone(v));
  void setPassword(String v) => _edit(() => password = v);
  void setCode(String v) => _edit(() => code = Validators.normaliseDigits(v));
  void setAge(bool v) => _edit(() => ageConfirmed = v);
  void setConsent(bool v) => _edit(() => consentAccepted = v);
  void togglePassword() => _edit(() => obscurePassword = !obscurePassword);

  /// Back within the flow; returns false on the first step (the screen then leaves).
  bool back() {
    if (_index == 0) return false;
    _index--;
    showErrors = false;
    error = null;
    notifyListeners();
    return true;
  }

  /// Validates the step and moves on. The consent step starts the phone code (or, for Google, creates
  /// the account); the code step creates the account.
  Future<void> next() async {
    if (busy) return;
    if (!_stepValid()) {
      showErrors = true;
      notifyListeners();
      return;
    }
    showErrors = false;
    switch (step) {
      case RegisterStep.role || RegisterStep.details:
        _index++;
        notifyListeners();
      case RegisterStep.consent:
        await _run(() async {
          if (isGoogle) {
            await _createGoogleAccount();
          } else {
            await otp.sendCode(phone);
            _index++;
          }
        });
      case RegisterStep.otp:
        await _run(() async {
          final token = await otp.verifyCode(phone, code);
          final res = await api.register(
            RegistrationData(
              role: role!,
              firstName: firstName.trim(),
              lastName: lastName.trim(),
              phone: phone,
              password: password,
              language: language(),
              noticeVersion: noticeVersion,
            ),
            token,
          );
          await session.acceptAuthResponse(res);
        });
    }
  }

  Future<void> resendCode() => _run(() => otp.sendCode(phone));

  Future<void> _createGoogleAccount() async {
    final res = await api.social(
      googleToken!,
      profile: (firstName: firstName.trim(), lastName: lastName.trim(), language: language()),
    );
    await session.acceptAuthResponse(res);
  }

  Future<void> _run(Future<void> Function() action) async {
    busy = true;
    error = null;
    notifyListeners();
    try {
      await action();
    } on ApiException catch (e) {
      error = e;
      // Errors about the details go back to the details step, where they can be fixed.
      if (e.code == 'WEAK_PASSWORD' || e.code == 'ACCOUNT_EXISTS' || e.fields.contains('phone')) {
        _index = steps.indexOf(RegisterStep.details);
      }
    } finally {
      busy = false;
      notifyListeners();
    }
  }
}
