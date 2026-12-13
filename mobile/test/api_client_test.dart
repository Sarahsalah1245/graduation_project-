import 'dart:async';

import 'package:fenak_app/core/api/api_exception.dart';
import 'package:fenak_app/core/locale/locale_controller.dart';
import 'package:fenak_app/core/storage/key_value_store.dart';
import 'package:flutter_test/flutter_test.dart';

import 'helpers/fake_backend.dart';

void main() {
  late FakeBackend backend;

  setUp(() => backend = FakeBackend());

  Map<String, String> signedIn([String n = '1']) => {
    StoreKeys.accessToken: Fixtures.tokens(n)['accessToken'] as String,
    StoreKeys.refreshToken: Fixtures.tokens(n)['refreshToken'] as String,
    StoreKeys.language: 'ar',
  };

  test('sends x-lang, x-app-version, x-device-id and the bearer token', () async {
    final s = fakeServices(backend, stored: signedIn(), locale: LocaleController.english);
    backend.reply('GET /v1/me', 200, Fixtures.customer());
    await s.auth.me();
    final h = backend.calls.single.headers;
    expect(h['x-lang'], 'en');
    expect(h['x-app-version'], '1.0.0');
    expect(h['x-device-id'], 'testdevice0001');
    expect(h['authorization'], 'Bearer access-1');
  });

  test('login is sent without a token, with the strict body the server expects', () async {
    final s = fakeServices(backend, stored: signedIn());
    backend.reply('POST /v1/auth/login', 200, {...Fixtures.tokens(), 'next': 'C-01'});
    await s.auth.login('01000000999', 'correct horse');
    final call = backend.calls.single;
    expect(call.headers.containsKey('authorization'), isFalse);
    expect(call.body, {'phone': '01000000999', 'password': 'correct horse'});
  });

  test('server errors keep the stable code, the localised message and the fields', () async {
    final s = fakeServices(backend);
    backend.reply(
      'POST /v1/auth/register',
      400,
      FakeBackend.error('VALIDATION_FAILED', 'بعض البيانات ناقصة أو غير صحيحة.', [
        {'field': 'phone', 'issue': 'invalid_phone'},
      ]),
    );
    await expectLater(
      s.api.post('/v1/auth/register', {}, false),
      throwsA(
        isA<ApiException>()
            .having((e) => e.code, 'code', 'VALIDATION_FAILED')
            .having((e) => e.status, 'status', 400)
            .having((e) => e.message, 'message', 'بعض البيانات ناقصة أو غير صحيحة.')
            .having((e) => e.fields, 'fields', ['phone']),
      ),
    );
  });

  test('no response becomes a NETWORK error', () async {
    final s = fakeServices(backend, stored: signedIn());
    backend.on('GET /v1/me', (_) => throw Exception('connection refused'));
    await expectLater(s.auth.me(), throwsA(isA<ApiException>().having((e) => e.isNetwork, 'network', isTrue)));
  });

  test('401 refreshes once, stores the rotated tokens and repeats the call', () async {
    final s = fakeServices(backend, stored: signedIn());
    backend.on('GET /v1/me', (c) {
      return c.headers['authorization'] == 'Bearer access-2'
          ? (200, Fixtures.customer())
          : (401, FakeBackend.error('UNAUTHENTICATED'));
    });
    backend.reply('POST /v1/auth/refresh', 200, Fixtures.tokens('2'));
    final me = await s.auth.me();
    expect(me.firstName, 'Test');
    expect(backend.callsTo('POST /v1/auth/refresh').single.body, {
      'refreshToken': Fixtures.tokens('1')['refreshToken'],
    });
    expect(await s.store.read(StoreKeys.accessToken), 'access-2');
    expect(await s.store.read(StoreKeys.refreshToken), Fixtures.tokens('2')['refreshToken']);
  });

  test('parallel 401s share one refresh (a rotated token is single use)', () async {
    final s = fakeServices(backend, stored: signedIn());
    final gate = Completer<void>();
    backend.on('GET /v1/me', (c) {
      return c.headers['authorization'] == 'Bearer access-2'
          ? (200, Fixtures.customer())
          : (401, FakeBackend.error('UNAUTHENTICATED'));
    });
    backend.on('POST /v1/auth/refresh', (_) async {
      await gate.future;
      return (200, Fixtures.tokens('2'));
    });
    final calls = [s.auth.me(), s.auth.me(), s.auth.me()];
    await Future<void>.delayed(Duration.zero);
    gate.complete();
    await Future.wait(calls);
    expect(backend.callsTo('POST /v1/auth/refresh'), hasLength(1));
  });

  test('a refused refresh clears the tokens and ends the session', () async {
    final s = fakeServices(backend, stored: signedIn());
    backend.reply('GET /v1/me', 401, FakeBackend.error('UNAUTHENTICATED'));
    backend.reply('POST /v1/auth/refresh', 401, FakeBackend.error('SESSION_EXPIRED'));
    await s.session.start();
    expect(s.session.status.name, 'signedOut');
    expect(s.session.sessionExpiredNotice, isTrue);
    expect(await s.store.read(StoreKeys.refreshToken), isNull);
    expect(await s.store.read(StoreKeys.accessToken), isNull);
  });

  test('426 UPDATE_REQUIRED switches the app to the update screen', () async {
    final s = fakeServices(backend, stored: signedIn());
    backend.reply('GET /v1/me', 426, FakeBackend.error('UPDATE_REQUIRED'));
    await s.session.start();
    expect(s.session.updateRequired, isTrue);
  });

  test('other 401 codes (wrong password on a protected call) do not trigger a refresh', () async {
    final s = fakeServices(backend, stored: signedIn());
    backend.reply('POST /v1/me/phone', 401, FakeBackend.error('INVALID_CREDENTIALS'));
    await expectLater(s.api.post('/v1/me/phone', {}), throwsA(isA<ApiException>()));
    expect(backend.callsTo('POST /v1/auth/refresh'), isEmpty);
  });
}
