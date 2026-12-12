import 'package:fenak_app/core/auth/auth_models.dart';
import 'package:fenak_app/core/routing/routes.dart';
import 'package:fenak_app/core/storage/key_value_store.dart';
import 'package:flutter_test/flutter_test.dart';

import 'helpers/fake_backend.dart';

/// Role gate (IA-01, TC-ROLE auth rows, TC-AUTH-002 / 009 / 014): which screen each account reaches,
/// and that no account can open another role's screens.
void main() {
  const signedIn = {
    StoreKeys.accessToken: 'access-1',
    StoreKeys.refreshToken: 'refresh-token-number-1-0000000000',
    StoreKeys.language: 'ar',
  };

  Future<String> landing(Map<String, dynamic> profile, {String from = Routes.customer}) async {
    final backend = FakeBackend()..reply('GET /v1/me', 200, profile);
    final s = fakeServices(backend, stored: signedIn);
    await s.session.start();
    return Routes.redirect(s.session, from) ?? from;
  }

  test('server next hints map to the same screens as the profiles', () {
    expect(destinationForNext('C-01'), Destination.customerHome);
    expect(destinationForNext('C-16'), Destination.addVehicle);
    expect(destinationForNext('M-01'), Destination.mechanicGate);
    expect(destinationForNext('M-02'), Destination.mechanicGate);
    expect(destinationForNext('M-03'), Destination.mechanicHome);
    expect(destinationForNext('PHONE_OTP'), Destination.phoneVerify);
    expect(destinationForNext('G-05'), Destination.login);

    Profile p(Map<String, dynamic> j) => Profile.fromJson(j);
    expect(destinationForProfile(p(Fixtures.customer())), destinationForNext('C-01'));
    expect(destinationForProfile(p(Fixtures.customer(vehicles: 0))), destinationForNext('C-16'));
    expect(destinationForProfile(p(Fixtures.mechanic('pending'))), destinationForNext('M-01'));
    expect(destinationForProfile(p(Fixtures.mechanic('rejected'))), destinationForNext('M-01'));
    expect(destinationForProfile(p(Fixtures.mechanic('verified'))), destinationForNext('M-03'));
  });

  test('customer with a car lands on C-01; without one on the C-16 gate', () async {
    expect(await landing(Fixtures.customer(), from: Routes.login), Routes.customer);
    expect(await landing(Fixtures.customer(vehicles: 0)), Routes.addVehicle);
  });

  test('mechanics: verified to the job tabs, pending and rejected to the single gated screen', () async {
    expect(await landing(Fixtures.mechanic('verified')), Routes.mechanic);
    expect(await landing(Fixtures.mechanic('pending')), Routes.mechanicGate);
    expect(await landing(Fixtures.mechanic('rejected', reason: 'Photo unclear')), Routes.mechanicGate);
  });

  test('no signed-in account can open another role\'s screens or the guest screens', () async {
    for (final from in [Routes.mechanic, Routes.mechanicGate, Routes.login, Routes.register, Routes.welcome]) {
      expect(await landing(Fixtures.customer(), from: from), Routes.customer, reason: from);
    }
    for (final from in [Routes.customer, Routes.addVehicle, Routes.mechanic]) {
      expect(await landing(Fixtures.mechanic('pending'), from: from), Routes.mechanicGate, reason: from);
    }
  });

  test('signed out: G-01 once, then only guest screens', () async {
    final first = fakeServices(FakeBackend());
    await first.session.start();
    expect(Routes.redirect(first.session, Routes.welcome), Routes.language);
    expect(Routes.redirect(first.session, Routes.language), isNull);

    final back = fakeServices(FakeBackend(), stored: {StoreKeys.language: 'en'});
    await back.session.start();
    expect(Routes.redirect(back.session, Routes.customer), Routes.welcome);
    expect(Routes.redirect(back.session, Routes.mechanic), Routes.welcome);
    for (final guest in Routes.guest.where((r) => r != Routes.language)) {
      expect(Routes.redirect(back.session, guest), isNull, reason: guest);
    }
  });

  test('a Google customer without a confirmed phone can only reach the phone step', () async {
    final backend = FakeBackend()..reply('GET /v1/me', 403, FakeBackend.error('PHONE_VERIFICATION_REQUIRED'));
    final s = fakeServices(backend, stored: signedIn);
    await s.session.start();
    expect(Routes.redirect(s.session, Routes.customer), Routes.phoneVerify);
    expect(Routes.redirect(s.session, Routes.phoneVerify), isNull);
  });

  test('offline at start-up keeps the session and shows the retry screen', () async {
    final backend = FakeBackend()..on('GET /v1/me', (_) => throw Exception('offline'));
    final s = fakeServices(backend, stored: signedIn);
    await s.session.start();
    expect(Routes.redirect(s.session, Routes.customer), Routes.unreachable);
    expect(await s.store.read(StoreKeys.refreshToken), isNotNull);
  });
}
