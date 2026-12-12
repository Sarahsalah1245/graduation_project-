import '../api/api_exception.dart';

/// Phone ownership proof (RC-01, RC-02). The result is the `otpToken` the API verifies.
///
/// Only the DEV mode exists in S2: real Firebase phone OTP is on hold until the team's Firebase keys
/// arrive (owner decision). DEV mode sends no SMS; the code is fixed and shown in the DEV OTP banner, and
/// the token is the `dev-otp:<phone>` form that the server accepts only with `OTP_PROVIDER=dev`.
abstract class OtpService {
  bool get isDev;

  /// Starts verification for [phone] (Egyptian mobile, already validated).
  Future<void> sendCode(String phone);

  /// Checks the 6-digit [code]; returns the token for the API or throws [ApiException] `OTP_WRONG_CODE`.
  Future<String> verifyCode(String phone, String code);
}

class DevOtpService implements OtpService {
  static const String code = '123456';

  @override
  bool get isDev => true;

  @override
  Future<void> sendCode(String phone) async {}

  @override
  Future<String> verifyCode(String phone, String code) async {
    if (code != DevOtpService.code) throw const ApiException(code: 'OTP_WRONG_CODE');
    return 'dev-otp:$phone';
  }
}

/// Used when the build asks for Firebase OTP (on hold): every attempt explains it is not available yet.
class UnavailableOtpService implements OtpService {
  @override
  bool get isDev => false;

  @override
  Future<void> sendCode(String phone) async => throw const ApiException(code: 'OTP_UNAVAILABLE');

  @override
  Future<String> verifyCode(String phone, String code) async => throw const ApiException(code: 'OTP_UNAVAILABLE');
}

/// Google sign-in for customers (RC-01, TD-12). Returns the ID token for `POST /v1/auth/social`.
abstract class GoogleSignInService {
  bool get available;
  Future<String> idToken();
}

/// DEV: a simulated Google identity per installation (`dev-google:<uid>`, accepted only with
/// `DEV_GOOGLE_SIGN_IN=true` on the server). The real Google flow needs Firebase (on hold).
class DevGoogleSignInService implements GoogleSignInService {
  DevGoogleSignInService(this.deviceId);

  final String deviceId;

  @override
  bool get available => true;

  @override
  Future<String> idToken() async => 'dev-google:dev-${deviceId.substring(0, deviceId.length.clamp(0, 40))}';
}

class UnavailableGoogleSignInService implements GoogleSignInService {
  @override
  bool get available => false;

  @override
  Future<String> idToken() async => throw const ApiException(code: 'OTP_UNAVAILABLE');
}
