import 'package:flutter/foundation.dart';

enum LoginFieldError { phoneRequired, phoneInvalid, passwordRequired }

/// G-05 log-in ViewModel (MVVM, register TD-04). Design step: client-side validation only.
/// The call to POST /v1/auth/login, token storage and error mapping arrive in sprint S2.
class LoginViewModel extends ChangeNotifier {
  static final RegExp _egyptMobile = RegExp(r'^01[0125][0-9]{8}$');

  String _phone = '';
  String _password = '';
  bool obscurePassword = true;
  bool submitting = false;
  LoginFieldError? phoneError;
  LoginFieldError? passwordError;

  /// Converts Arabic-Indic digits to Latin and drops spaces and dashes.
  static String normalisePhone(String raw) {
    const arabicIndic = '٠١٢٣٤٥٦٧٨٩';
    final buffer = StringBuffer();
    for (final ch in raw.split('')) {
      final i = arabicIndic.indexOf(ch);
      if (i >= 0) {
        buffer.write(i);
      } else if (ch != ' ' && ch != '-') {
        buffer.write(ch);
      }
    }
    return buffer.toString();
  }

  void setPhone(String value) {
    _phone = normalisePhone(value);
    if (phoneError != null) {
      phoneError = null;
      notifyListeners();
    }
  }

  void setPassword(String value) {
    _password = value;
    if (passwordError != null) {
      passwordError = null;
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
        : (_egyptMobile.hasMatch(_phone) ? null : LoginFieldError.phoneInvalid);
    passwordError = _password.isEmpty ? LoginFieldError.passwordRequired : null;
    notifyListeners();
    return phoneError == null && passwordError == null;
  }
}
