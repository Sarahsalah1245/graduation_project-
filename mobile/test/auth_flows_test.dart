import 'package:fenak_app/core/auth/identity_services.dart';
import 'package:fenak_app/core/storage/key_value_store.dart';
import 'package:fenak_app/features/account/account_screen.dart';
import 'package:fenak_app/features/customer/home/customer_home_screen.dart';
import 'package:fenak_app/features/gates/gate_screens.dart';
import 'package:fenak_app/features/auth/login_screen.dart';
import 'package:fenak_app/features/auth/phone_verify_screen.dart';
import 'package:fenak_app/features/mechanic/mechanic_shell.dart';
import 'package:fenak_app/features/onboarding/welcome_screen.dart';
import 'package:fenak_app/features/vehicles/vehicle_form_screen.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'helpers/fake_backend.dart';
import 'helpers/pump_app.dart';

/// S2 end-to-end flows through the real screens, ViewModels, router and API client, against a fake API
/// with the server's real contracts (TC-AUTH, TC-PRF, TC-PRIV, TC-LOC rows that need no SMS).
void main() {
  setUpAll(loadAppFonts);

  const english = {StoreKeys.language: 'en'};
  const signedInEn = {
    StoreKeys.language: 'en',
    StoreKeys.accessToken: 'access-1',
    StoreKeys.refreshToken: 'refresh-token-number-1-0000000000',
  };

  Future<void> enter(WidgetTester tester, String key, String value) async {
    await tester.enterText(find.byKey(Key(key)), value);
    await tester.pump();
  }

  Future<void> tapKey(WidgetTester tester, String key) async {
    await tester.ensureVisible(find.byKey(Key(key)));
    await tester.tap(find.byKey(Key(key)));
    await tester.pumpAndSettle();
  }

  testWidgets('first launch: G-01 language, saved, then G-02 welcome', (tester) async {
    usePhoneSize(tester);
    final s = fakeServices(FakeBackend());
    await pumpApp(tester, s);
    expect(find.text('اختار لغتك'), findsOneWidget);
    await tester.tap(find.byKey(const Key('lang-en')));
    await tester.pumpAndSettle();
    await tapKey(tester, 'lang-continue');
    expect(find.byType(WelcomeScreen), findsOneWidget);
    expect(await s.store.read(StoreKeys.language), 'en');
  });

  testWidgets('G-05 login as a customer opens C-01; the API gets the normalised phone', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()
      ..reply('POST /v1/auth/login', 200, {
        'user': {'id': 'x', 'role': 'customer', 'firstName': 'Test', 'language': 'en'},
        ...Fixtures.tokens(),
        'next': 'C-01',
      })
      ..reply('GET /v1/me', 200, Fixtures.customer(language: 'en'));
    final s = fakeServices(backend, stored: english);
    await pumpApp(tester, s);
    await tapKey(tester, 'welcome-login');
    await enter(tester, 'login-phone', '٠١٠ ٠٠٠٠ ٠٩٩٩');
    await enter(tester, 'login-password', 'correct horse');
    await tapKey(tester, 'login-submit');
    expect(find.byType(CustomerHomeScreen), findsOneWidget);
    expect(backend.callsTo('POST /v1/auth/login').single.body, {'phone': '01000000999', 'password': 'correct horse'});
    expect(await s.store.read(StoreKeys.refreshToken), Fixtures.tokens()['refreshToken']);
  });

  testWidgets('G-05 wrong password shows the server message and stays on the form', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()
      ..reply('POST /v1/auth/login', 401, FakeBackend.error('INVALID_CREDENTIALS', 'Incorrect login details.'));
    await pumpApp(tester, fakeServices(backend, stored: english));
    await tapKey(tester, 'welcome-login');
    await enter(tester, 'login-phone', '01000000999');
    await enter(tester, 'login-password', 'wrong');
    await tapKey(tester, 'login-submit');
    expect(find.text('Incorrect login details.'), findsOneWidget);
    expect(find.byType(LoginScreen), findsOneWidget);
    // Found on the phone: the banner above the form must not wipe what the user typed.
    expect(
      tester
          .widget<EditableText>(
            find.descendant(of: find.byKey(const Key('login-phone')), matching: find.byType(EditableText)),
          )
          .controller
          .text,
      '01000000999',
    );
    // A second try sends what is on screen.
    await tapKey(tester, 'login-submit');
    expect(backend.callsTo('POST /v1/auth/login').last.body, {'phone': '01000000999', 'password': 'wrong'});
  });

  testWidgets('G-05 offline shows the connection message', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()..on('POST /v1/auth/login', (_) => throw Exception('offline'));
    await pumpApp(tester, fakeServices(backend, stored: english));
    await tapKey(tester, 'welcome-login');
    await enter(tester, 'login-phone', '01000000999');
    await enter(tester, 'login-password', 'whatever1');
    await tapKey(tester, 'login-submit');
    expect(find.textContaining('No connection to Fenak'), findsOneWidget);
  });

  testWidgets('mechanic pending: login lands on the single gated screen (IA-01)', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()
      ..reply('POST /v1/auth/login', 200, {...Fixtures.tokens(), 'next': 'M-01'})
      ..reply('GET /v1/me', 200, Fixtures.mechanic('pending'));
    await pumpApp(tester, fakeServices(backend, stored: english));
    await tapKey(tester, 'welcome-login');
    await enter(tester, 'login-phone', '01000000998');
    await enter(tester, 'login-password', 'correct horse');
    await tapKey(tester, 'login-submit');
    expect(find.byType(MechanicGateScreen), findsOneWidget);
    expect(find.text('Your account is being reviewed'), findsOneWidget);
    expect(find.byType(MechanicShell), findsNothing);
  });

  testWidgets('verified mechanic gets the three IA-01 tabs with M-10 under Account', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()
      ..reply('GET /v1/me', 200, Fixtures.mechanic('verified'))
      ..reply('GET /v1/me/privacy', 200, Fixtures.privacy());
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    expect(find.byType(MechanicShell), findsOneWidget);
    for (final tab in ['Jobs', 'Profile', 'Account']) {
      expect(find.text(tab), findsWidgets, reason: tab);
    }
    await tester.tap(find.text('Account'));
    await tester.pumpAndSettle();
    expect(find.byType(AccountScreen), findsOneWidget);
    expect(find.text('Verified'), findsOneWidget);
  });

  testWidgets('G-04 customer registration: role, details, consent, code → account → C-16 gate', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()
      ..reply('POST /v1/auth/register', 201, {...Fixtures.tokens(), 'next': 'C-16'})
      ..reply('GET /v1/me', 200, Fixtures.customer(vehicles: 0, language: 'en'));
    await pumpApp(tester, fakeServices(backend, stored: english));
    await tapKey(tester, 'welcome-register');

    await tapKey(tester, 'register-next'); // nothing chosen
    expect(find.text('Choose one option.'), findsOneWidget);
    await tapKey(tester, 'role-customer');
    await tapKey(tester, 'register-next');

    await tapKey(tester, 'register-next'); // empty details
    expect(find.text('Enter your name.'), findsNWidgets(2));
    expect(find.text('You must be 18 or older to use Fenak.'), findsOneWidget);
    await enter(tester, 'reg-first', 'Test');
    await enter(tester, 'reg-last', 'Customer');
    await enter(tester, 'reg-phone', '01000000999');
    await enter(tester, 'reg-password', 'short');
    await tapKey(tester, 'reg-age');
    await tapKey(tester, 'register-next');
    expect(find.text('Use at least 8 characters.'), findsOneWidget);
    await enter(tester, 'reg-password', 'correct horse');
    await tapKey(tester, 'register-next');

    expect(find.text('Your privacy'), findsOneWidget);
    expect(find.text('Privacy notice version \u20662026-12-v1\u2069'), findsOneWidget);
    await tapKey(tester, 'register-next');
    expect(find.text('Accept the privacy notice to continue.'), findsOneWidget);
    await tapKey(tester, 'reg-consent');
    await tapKey(tester, 'register-next');

    expect(find.textContaining('Use code ${DevOtpService.code}'), findsOneWidget);
    await enter(tester, 'otp-code', '000000');
    await tapKey(tester, 'register-next');
    expect(find.text('That code is not correct. Try again.'), findsOneWidget);
    expect(backend.callsTo('POST /v1/auth/register'), isEmpty);
    await enter(tester, 'otp-code', DevOtpService.code);
    await tapKey(tester, 'register-next');

    expect(find.byType(VehicleFormScreen), findsOneWidget);
    expect(backend.callsTo('POST /v1/auth/register').single.body, {
      'role': 'customer',
      'firstName': 'Test',
      'lastName': 'Customer',
      'phone': '01000000999',
      'password': 'correct horse',
      'otpToken': 'dev-otp:01000000999',
      'language': 'en',
      'ageConfirmed': true,
      'consent': {'accepted': true, 'noticeVersion': '2026-12-v1'},
    });
  });

  testWidgets('G-04 existing account: the server message returns the user to the details step', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()
      ..reply(
        'POST /v1/auth/register',
        409,
        FakeBackend.error('ACCOUNT_EXISTS', 'An account with this number exists.'),
      );
    await pumpApp(tester, fakeServices(backend, stored: english));
    await tapKey(tester, 'welcome-register');
    await tapKey(tester, 'role-mechanic');
    await tapKey(tester, 'register-next');
    await enter(tester, 'reg-first', 'Test');
    await enter(tester, 'reg-last', 'Mechanic');
    await enter(tester, 'reg-phone', '01000000998');
    await enter(tester, 'reg-password', 'correct horse');
    await tapKey(tester, 'reg-age');
    await tapKey(tester, 'register-next');
    await tapKey(tester, 'reg-consent');
    await tapKey(tester, 'register-next');
    await enter(tester, 'otp-code', DevOtpService.code);
    await tapKey(tester, 'register-next');
    expect(find.text('An account with this number exists.'), findsOneWidget);
    expect(find.byKey(const Key('reg-phone')), findsOneWidget);
    expect(backend.callsTo('POST /v1/auth/register').single.body!['role'], 'mechanic');
  });

  testWidgets('Google: new customer → G-04 profile + consent → one-time phone OTP → C-16', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()
      ..on('POST /v1/auth/social', (c) {
        if (c.body!['profile'] == null) {
          return (200, {'registrationRequired': true, 'next': 'G-04', 'provider': 'google.com'});
        }
        return (
          201,
          {
            'user': {'id': 'g', 'role': 'customer', 'firstName': 'Test', 'language': 'en', 'phoneVerified': false},
            ...Fixtures.tokens(),
            'next': 'PHONE_OTP',
          },
        );
      })
      ..reply('POST /v1/auth/phone/verify', 200, {'phoneVerified': true, 'next': 'C-16'})
      ..reply('GET /v1/me', 200, Fixtures.customer(vehicles: 0, language: 'en'));
    await pumpApp(tester, fakeServices(backend, stored: english));
    await tapKey(tester, 'welcome-login');
    await tapKey(tester, 'login-google');
    expect(find.text('Complete your account'), findsOneWidget);
    expect(find.byKey(const Key('reg-phone')), findsNothing); // Google accounts have no password
    await enter(tester, 'reg-first', 'Test');
    await enter(tester, 'reg-last', 'Customer');
    await tapKey(tester, 'reg-age');
    await tapKey(tester, 'register-next');
    await tapKey(tester, 'reg-consent');
    await tapKey(tester, 'register-next');

    expect(find.byType(PhoneVerifyScreen), findsOneWidget);
    final profileBody = backend.callsTo('POST /v1/auth/social').last.body!;
    expect(profileBody['idToken'], 'dev-google:dev-testdevice0001');
    expect((profileBody['profile'] as Map)['consent'], {'accepted': true, 'noticeVersion': '2026-12-v1'});

    await enter(tester, 'verify-phone', '01000000999');
    await tapKey(tester, 'verify-next');
    await enter(tester, 'otp-code', DevOtpService.code);
    await tapKey(tester, 'verify-next');
    expect(find.byType(VehicleFormScreen), findsOneWidget);
    expect(backend.callsTo('POST /v1/auth/phone/verify').single.body, {'otpToken': 'dev-otp:01000000999'});
  });

  testWidgets('G-06 reset: phone → code → new password → done; then log in', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()..reply('POST /v1/auth/password/reset', 200, {'status': 'ok', 'next': 'G-05'});
    await pumpApp(tester, fakeServices(backend, stored: english));
    await tapKey(tester, 'welcome-login');
    await tapKey(tester, 'login-forgot');
    await enter(tester, 'reset-phone', '01000000999');
    await tapKey(tester, 'reset-next');
    await enter(tester, 'otp-code', DevOtpService.code);
    await tapKey(tester, 'reset-next');
    await enter(tester, 'reset-password', 'new correct horse');
    await tapKey(tester, 'reset-next');
    expect(find.textContaining('You were signed out on all devices'), findsOneWidget);
    expect(backend.callsTo('POST /v1/auth/password/reset').single.body, {
      'phone': '01000000999',
      'otpToken': 'dev-otp:01000000999',
      'newPassword': 'new correct horse',
    });
    await tester.tap(find.text('Log in'));
    await tester.pumpAndSettle();
    expect(find.byType(LoginScreen), findsOneWidget);
  });

  testWidgets('G-06 Google account is told to use Google (IA-02)', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()
      ..reply('POST /v1/auth/password/reset', 400, FakeBackend.error('USE_PROVIDER_SIGN_IN'));
    await pumpApp(tester, fakeServices(backend, stored: english));
    await tapKey(tester, 'welcome-login');
    await tapKey(tester, 'login-forgot');
    await enter(tester, 'reset-phone', '01000000999');
    await tapKey(tester, 'reset-next');
    await enter(tester, 'otp-code', DevOtpService.code);
    await tapKey(tester, 'reset-next');
    await enter(tester, 'reset-password', 'new correct horse');
    await tapKey(tester, 'reset-next');
    expect(find.textContaining('This account uses Google'), findsOneWidget);
  });

  testWidgets('C-17: privacy notices, edit name, language saved to the profile, logout', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()
      ..reply('GET /v1/me', 200, Fixtures.customer(language: 'en'))
      ..reply('GET /v1/me/privacy', 200, Fixtures.privacy())
      ..on('PATCH /v1/me', (c) => (200, {...Fixtures.customer(language: 'en'), ...c.body!}))
      ..reply('POST /v1/auth/logout', 204, null);
    final s = fakeServices(backend, stored: signedInEn);
    await pumpApp(tester, s);
    await tester.tap(find.text('Account'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Notice \u20662026-12-v1\u2069, accepted on'), findsOneWidget);

    await tapKey(tester, 'account-edit-name');
    await tester.enterText(find.byKey(const Key('edit-first')), 'Renamed');
    await tapKey(tester, 'edit-save');
    expect(find.text('Renamed Customer'), findsOneWidget);
    expect(backend.callsTo('PATCH /v1/me').single.body, {'firstName': 'Renamed', 'lastName': 'Customer'});

    await tapKey(tester, 'account-language');
    expect(s.locale.code, 'ar');
    expect(backend.callsTo('PATCH /v1/me').last.body, {'language': 'ar'});

    // The "Saved" message covers the bottom of the screen for a few seconds, as on the phone.
    await tester.pump(const Duration(seconds: 5));
    await tester.pumpAndSettle();
    await tapKey(tester, 'account-logout');
    await tester.tap(find.text('تسجيل الخروج').last); // confirm in the dialog (now Arabic)
    await tester.pumpAndSettle();
    expect(find.byType(WelcomeScreen), findsOneWidget);
    expect(backend.callsTo('POST /v1/auth/logout'), hasLength(1));
    expect(await s.store.read(StoreKeys.refreshToken), isNull);
  });

  testWidgets('an ended session returns to G-05 with the expiry notice', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()
      ..reply('GET /v1/me', 401, FakeBackend.error('UNAUTHENTICATED'))
      ..reply('POST /v1/auth/refresh', 401, FakeBackend.error('SESSION_EXPIRED'));
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    expect(find.byType(LoginScreen), findsOneWidget);
    expect(find.text('Your session has expired. Please log in again.'), findsOneWidget);
  });

  testWidgets('426 shows the blocking update screen', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()..reply('GET /v1/me', 426, FakeBackend.error('UPDATE_REQUIRED'));
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    expect(find.byType(UpdateRequiredScreen), findsOneWidget);
    expect(find.byKey(const Key('gate-logout')), findsNothing);
  });
}
