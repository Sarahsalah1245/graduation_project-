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
import 'package:fenak_app/core/verification/verification_models.dart' as v;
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

  Future<(AppServices, String)> newCustomer() async {
    final s = services();
    final p = phone();
    final reg = await s.auth.register(
      RegistrationData(
        role: UserRole.customer,
        firstName: 'Live',
        lastName: 'Cars',
        phone: p,
        password: 'live check password 1',
        language: 'en',
        noticeVersion: '2026-12-v1',
      ),
      await s.otp.verifyCode(p, DevOtpService.code),
    );
    await s.session.acceptAuthResponse(reg);
    return (s, p);
  }

  test(
    'S3 cars: catalogue → first car lifts the C-16 gate → default switch → removal promotes → in-use rules',
    () async {
      final (s, _) = await newCustomer();
      final cat = await s.vehicles.catalogue();
      expect(cat.makes['Toyota'], contains('Corolla'));
      expect(cat.maxVehicles, 5);

      final first = await s.vehicles.add(make: 'Toyota', model: 'Corolla', year: 2015);
      expect(first.isDefault, isTrue);
      await s.session.reloadProfile();
      expect(s.session.destination, Destination.customerHome);

      final second = await s.vehicles.add(make: 'Kia', model: 'Rio', year: 2019);
      expect(second.isDefault, isFalse);
      expect((await s.vehicles.makeDefault(second.id)).isDefault, isTrue);
      expect((await s.vehicles.list()).vehicles.where((v) => v.isDefault).map((v) => v.id), [second.id]);

      final edited = await s.vehicles.edit(first.id, year: 2016);
      expect((edited.make, edited.model, edited.year), ('Toyota', 'Corolla', 2016));
      await expectLater(
        s.vehicles.edit(first.id, model: 'Rio'), // a Toyota Rio is not on the list
        throwsA(isA<ApiException>().having((e) => e.code, 'code', 'VALIDATION_FAILED')),
      );

      await s.vehicles.remove(second.id);
      final left = (await s.vehicles.list()).vehicles;
      expect(left.single.id, first.id);
      expect(left.single.isDefault, isTrue);

      await s.vehicles.remove(first.id);
      await s.session.reloadProfile();
      expect(s.session.destination, Destination.addVehicle); // back to the gate
    },
  );

  test('S3 phone change: wrong password refused; right password + code to the new number changes the login', () async {
    final (s, oldPhone) = await newCustomer();
    final newPhone = phone();
    await expectLater(
      s.auth.changePhone(
        currentPassword: 'not my password',
        otpToken: await s.otp.verifyCode(newPhone, DevOtpService.code),
      ),
      throwsA(isA<ApiException>().having((e) => e.code, 'code', 'INVALID_CREDENTIALS')),
    );
    final changed = await s.auth.changePhone(
      currentPassword: 'live check password 1',
      otpToken: await s.otp.verifyCode(newPhone, DevOtpService.code),
    );
    expect(changed, endsWith(newPhone.substring(1)));
    await s.session.logout();
    await expectLater(s.auth.login(oldPhone, 'live check password 1'), throwsA(isA<ApiException>()));
    expect((await s.auth.login(newPhone, 'live check password 1'))['accessToken'], isA<String>());
  });

  test(
    'S4 M-01 / M-02: the real status parses as "not sent"; selfie consent once; submit refused with the missing set',
    () async {
      final s = services();
      final p = phone();
      final reg = await s.auth.register(
        RegistrationData(
          role: UserRole.mechanic,
          firstName: 'Live',
          lastName: 'Documents',
          phone: p,
          password: 'live check password 1',
          language: 'en',
          noticeVersion: '2026-12-v1',
        ),
        await s.otp.verifyCode(p, DevOtpService.code),
      );
      await s.session.acceptAuthResponse(reg);
      final before = await s.verification.status();
      expect(before.notSubmitted, isTrue);
      expect(before.selfieConsent, isFalse);
      expect(before.identityOption, isNull);
      expect(before.missing, containsAll([v.DocType.idFront, v.DocType.idBack, v.DocType.selfie]));
      await s.verification.acceptSelfieConsent();
      await s.verification.acceptSelfieConsent(); // idempotent
      expect((await s.verification.status()).selfieConsent, isTrue);
      await expectLater(
        s.verification.submit(),
        throwsA(isA<ApiException>().having((e) => e.code, 'code', 'DOCUMENTS_INCOMPLETE')),
      );
    },
  );
}
