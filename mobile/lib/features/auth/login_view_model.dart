import 'package:flutter/foundation.dart';

import '../../core/api/api_exception.dart';
import '../../core/auth/auth_api.dart';
import '../../core/auth/identity_services.dart';
import '../../core/auth/session_controller.dart';
import '../../core/validation/validators.dart';

enum LoginFieldError { phoneRequired, phoneInvalid, passwordRequired }

/// What the screen does after Google sign-in.
enum GoogleOutcome { signedIn, registrationRequired, failed }

/// G-05 log-in ViewModel (MVVM, register TD-04): validation, `POST /v1/auth/login`, Google sign-in
/// (`POST /v1/auth/social`) and error mapping. The session routes by role afterwards (role gate).
class LoginViewModel extends ChangeNotifier {
  LoginViewModel({this.api, this.session, this.google});

  final AuthApi? api;
  final SessionController? session;
  final GoogleSignInService? google;

  String _phone = '';
  String _password = '';
  bool obscurePassword = true;
  bool submitting = false;
  LoginFieldError? phoneError;
  LoginFieldError? passwordError;
  ApiException? error;

  /// The Google ID token of a new customer, kept for the registration form (G-04).
  String? pendingGoogleToken;

  static String normalisePhone(String raw) => Validators.normalisePhone(raw);

  void setPhone(String value) {
    _phone = normalisePhone(value);
    if (phoneError != null || error != null) {
      phoneError = null;
      error = null;
      notifyListeners();
    }
  }

  void setPassword(String value) {
    _password = value;
    if (passwordError != null || error != null) {
      passwordError = null;
      error = null;
      notifyListeners();
    }
  }

  void togglePasswordVisibility() {
    obscurePassword = !obscurePassword;
    notifyListeners();
  }

  /// Returns true when the form is valid and could be sent.
  bool validate() {
    phoneError = _phone.isEmpty
        ? LoginFieldError.phoneRequired
        : (Validators.isEgyptianMobile(_phone) ? null : LoginFieldError.phoneInvalid);
    passwordError = _password.isEmpty ? LoginFieldError.passwordRequired : null;
    notifyListeners();
    return phoneError == null && passwordError == null;
  }

  Future<bool> submit() async {
    if (submitting || !validate()) return false;
    submitting = true;
    error = null;
    notifyListeners();
    try {
      final res = await api!.login(_phone, _password);
      await session!.acceptAuthResponse(res);
      return true;
    } on ApiException catch (e) {
      error = e;
      return false;
    } finally {
      submitting = false;
      notifyListeners();
    }
  }

  Future<GoogleOutcome> signInWithGoogle() async {
    if (submitting) return GoogleOutcome.failed;
    submitting = true;
    error = null;
    notifyListeners();
    try {
      final token = await google!.idToken();
      final res = await api!.social(token);
      if (res['registrationRequired'] == true) {
        pendingGoogleToken = token;
        return GoogleOutcome.registrationRequired;
      }
      await session!.acceptAuthResponse(res);
      return GoogleOutcome.signedIn;
    } on ApiException catch (e) {
      error = e;
      return GoogleOutcome.failed;
    } finally {
      submitting = false;
      notifyListeners();
    }
  }
}
