import 'dart:typed_data';

import '../api/api_client.dart';
import '../media/photo_picker.dart';
import 'auth_models.dart';

/// The auth and profile endpoints used in S2 (backend `modules/auth/routes.ts`, `modules/users/routes.ts`).
/// Unchanged server contracts; the app only calls them.
class AuthApi {
  AuthApi(this._api);

  final ApiClient _api;

  /// Current consent notice version (RC-15). Must equal the server's `business.auth.consentNoticeVersion`.
  static const String consentNoticeVersion = '2026-12-v1';

  Future<Map<String, dynamic>> login(String phone, String password) =>
      _api.post('/v1/auth/login', {'phone': phone, 'password': password}, false);

  Future<Map<String, dynamic>> register(RegistrationData d, String otpToken) => _api.post('/v1/auth/register', {
    'role': d.role.name,
    'firstName': d.firstName,
    'lastName': d.lastName,
    'phone': d.phone,
    'password': d.password,
    'otpToken': otpToken,
    'language': d.language,
    'ageConfirmed': true,
    'consent': {'accepted': true, 'noticeVersion': d.noticeVersion},
  }, false);

  /// Google sign-in (customers only, RC-01). Without [profile] a new user gets `registrationRequired`.
  Future<Map<String, dynamic>> social(
    String idToken, {
    ({String firstName, String lastName, String language})? profile,
  }) => _api.post('/v1/auth/social', {
    'idToken': idToken,
    if (profile != null)
      'profile': {
        'firstName': profile.firstName,
        'lastName': profile.lastName,
        'language': profile.language,
        'ageConfirmed': true,
        'consent': {'accepted': true, 'noticeVersion': consentNoticeVersion},
      },
  }, false);

  Future<Map<String, dynamic>> verifyPhone(String otpToken) =>
      _api.post('/v1/auth/phone/verify', {'otpToken': otpToken});

  Future<Map<String, dynamic>> resetPassword(String phone, String otpToken, String newPassword) =>
      _api.post('/v1/auth/password/reset', {'phone': phone, 'otpToken': otpToken, 'newPassword': newPassword}, false);

  Future<void> logout() => _api.post('/v1/auth/logout', {});

  Future<Profile> me() async => Profile.fromJson(await _api.get('/v1/me'));

  Future<Profile> updateMe({String? firstName, String? lastName, String? language}) async => Profile.fromJson(
    await _api.patch('/v1/me', {'firstName': ?firstName, 'lastName': ?lastName, 'language': ?language}),
  );

  Future<PrivacyInfo> privacy() async => PrivacyInfo.fromJson(await _api.get('/v1/me/privacy'));

  /// Profile photo (US-005 AC2): image bytes, compressed on the phone first. Returns the new photo link.
  Future<String?> uploadPhoto(Uint8List image) async =>
      (await _api.putBytes('/v1/me/photo', image, imageContentType(image)))['photoUrl'] as String?;

  Future<void> removePhoto() => _api.delete('/v1/me/photo');

  /// Photo bytes through the user-bound link.
  Future<Uint8List> photo(String photoUrl) => _api.getBytes(photoUrl);

  /// Phone change (RC-02, GAP-31): current password + a code sent to the new number. Returns the new phone.
  Future<String> changePhone({required String currentPassword, required String otpToken}) async =>
      (await _api.post('/v1/me/phone', {'currentPassword': currentPassword, 'otpToken': otpToken}))['phone'] as String;
}
