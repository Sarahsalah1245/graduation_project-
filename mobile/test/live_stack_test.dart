@Tags(['live'])
library;

import 'dart:io';
import 'dart:math';

import 'package:dio/io.dart';
import 'package:fenak_app/core/api/api_exception.dart';
import 'package:fenak_app/core/app_services.dart';
import 'package:fenak_app/core/auth/auth_models.dart';
import 'package:fenak_app/core/auth/identity_services.dart';
import 'package:fenak_app/core/device/device_identity.dart';
import 'package:fenak_app/core/locale/locale_controller.dart';
import 'package:fenak_app/core/storage/key_value_store.dart';
import 'package:flutter_test/flutter_test.dart';

/// Opt-in check of the app's real API calls against the local stack (`npm run up`, OTP_PROVIDER=dev,
/// DEV_GOOGLE_SIGN_IN=true). Not part of CI:
///   flutter test --tags live --dart-define=LIVE_API=http://127.0.0.1:8080
/// Creates synthetic accounts with random numbers in the 0109 range.
void main() {
  const base = String.fromEnvironment('LIVE_API');
  if (base.isEmpty) {
    test('live stack checks', () {}, skip: 'set --dart-define=LIVE_API=http://127.0.0.1:8080');
    return;
  }
  final rnd = Random();
  String phone() => '0109${List.generate(7, (_) => rnd.nextInt(10)).join()}';

  AppServices services() {
    final store = MemoryKeyValueStore({StoreKeys.language: 'en'});
    return AppServices.create(
      store: store,
      identity: DeviceIdentity(deviceId: 'live${rnd.nextInt(1 << 30)}abcd', appVersion: '1.0.0'),
      locale: LocaleController(LocaleController.english, store),
      baseUrl: base,
      adapter: IOHttpClientAdapter(createHttpClient: HttpClient.new),
      otp: DevOtpService(),
      google: DevGoogleSignInService('live${rnd.nextInt(1 << 30)}'),
    );
  }

  test('customer: register → C-16 gate → profile, privacy, edit → refresh → logout → login → reset', () async {
    final s = services();
    final p = phone();
    final reg = await s.auth.register(
      RegistrationData(
        role: UserRole.customer,
        firstName: 'Live',
        lastName: 'Customer',
        phone: p,
        password: 'live check password 1',
        language: 'en',
        noticeVersion: '2026-12-v1',
      ),
      await s.otp.verifyCode(p, DevOtpService.code),
    );
    expect(reg['next'], 'C-16');
    await s.session.acceptAuthResponse(reg);
    expect(s.session.destination, Destination.addVehicle);
    expect(s.session.profile!.vehicleCount, 0);

    final privacy = await s.auth.privacy();
    expect(privacy.consents.single.version, '2026-12-v1');
    expect((await s.auth.updateMe(firstName: 'Renamed')).firstName, 'Renamed');

    // Force a refresh: a broken access token is renewed with the stored refresh token.
    await s.store.write(StoreKeys.accessToken, 'broken');
    expect((await s.auth.me()).firstName, 'Renamed');

    await s.session.logout();
    await expectLater(s.auth.me(), throwsA(isA<ApiException>()));

    final login = await s.auth.login(p, 'live check password 1');
    expect(login['next'], 'C-01'); // the app still routes to the C-16 gate: no car yet
    await s.session.acceptAuthResponse(login);
    expect(s.session.destination, Destination.addVehicle);

    final reset = await s.auth.resetPassword(p, await s.otp.verifyCode(p, DevOtpService.code), 'live check password 2');
    expect(reset['next'], 'G-05');
    await expectLater(
      s.auth.login(p, 'live check password 1'),
      throwsA(isA<ApiException>().having((e) => e.code, 'code', 'INVALID_CREDENTIALS')),
    );
    expect((await s.auth.login(p, 'live check password 2'))['next'], 'C-01');
  });

  test('mechanic: register → M-02 hint → pending gate', () async {
    final s = services();
    final p = phone();
    final reg = await s.auth.register(
      RegistrationData(
        role: UserRole.mechanic,
        firstName: 'Live',
        lastName: 'Mechanic',
        phone: p,
        password: 'live check password 1',
        language: 'ar',
        noticeVersion: '2026-12-v1',
      ),
      await s.otp.verifyCode(p, DevOtpService.code),
    );
    expect(reg['next'], 'M-02');
    await s.session.acceptAuthResponse(reg);
    expect(s.session.profile!.verificationStatus, VerificationStatus.pending);
    expect(s.session.destination, Destination.mechanicGate);
  });

  test('Google customer: registration required → profile + consent → phone OTP → C-16', () async {
    final s = services();
    final token = await s.google.idToken();
    expect((await s.auth.social(token))['registrationRequired'], isTrue);
    final created = await s.auth.social(token, profile: (firstName: 'Live', lastName: 'Google', language: 'en'));
    await s.session.acceptAuthResponse(created);
    expect(s.session.destination, Destination.phoneVerify);
    final p = phone();
    final verified = await s.auth.verifyPhone(await s.otp.verifyCode(p, DevOtpService.code));
    await s.session.phoneVerified(verified['next'] as String?);
    expect(s.session.destination, Destination.addVehicle);
  });

  test('a password account told to reset gets the same answer for an unknown number', () async {
    final s = services();
    final p = phone();
    final r = await s.auth.resetPassword(p, await s.otp.verifyCode(p, DevOtpService.code), 'live check password 3');
    expect(r, {'status': 'ok', 'next': 'G-05'});
  });

  test('server messages arrive in the app language and the app version is accepted', () async {
    final s = services();
    await expectLater(
      s.auth.login('01000000101', 'definitely wrong'),
      throwsA(isA<ApiException>().having((e) => e.message, 'message', 'Incorrect login details.')),
    );
    s.locale.setLocale(LocaleController.arabic);
    await expectLater(
      s.auth.login('01000000101', 'definitely wrong'),
      throwsA(isA<ApiException>().having((e) => e.message, 'message', 'بيانات الدخول غير صحيحة.')),
    );
  });
}
