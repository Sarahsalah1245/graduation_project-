import 'dart:typed_data';

import 'package:fenak_app/core/media/photo_picker.dart';
import 'package:fenak_app/core/storage/key_value_store.dart';
import 'package:fenak_app/features/account/account_screen.dart';
import 'package:fenak_app/features/account/phone_change_screen.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'helpers/fake_backend.dart';
import 'helpers/pump_app.dart';

/// S3 parts of C-17 / M-10: profile photo (US-005 AC2, TC-PRF-003 / 004) and phone change with the
/// current password and a code to the new number (RC-02, GAP-31, TC-PRF-001 / 002).
void main() {
  const signedInEn = {
    StoreKeys.language: 'en',
    StoreKeys.accessToken: 'access-1',
    StoreKeys.refreshToken: 'refresh-token-number-1-0000000000',
  };

  // A tiny valid JPEG header is enough: the app never decodes the upload, the server does.
  final jpeg = Uint8List.fromList([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00]);
  // 1 × 1 transparent PNG, so the avatar can really show it.
  final png = Uint8List.fromList([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    0x00,
    0x00,
    0x00,
    0x0d,
    0x49,
    0x48,
    0x44,
    0x52,
    0x00,
    0x00,
    0x00,
    0x01, //
    0x00,
    0x00,
    0x00,
    0x01,
    0x08,
    0x06,
    0x00,
    0x00,
    0x00,
    0x1f,
    0x15,
    0xc4,
    0x89,
    0x00,
    0x00,
    0x00,
    0x0a,
    0x49,
    0x44,
    0x41,
    0x54,
    0x78,
    0x9c,
    0x63,
    0x00,
    0x01,
    0x00,
    0x00,
    0x05,
    0x00,
    0x01,
    0x0d,
    0x0a,
    0x2d,
    0xb4,
    0x00,
    0x00,
    0x00,
    0x00,
    0x49,
    0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);

  Future<void> tapKey(WidgetTester tester, String key) async {
    await tester.ensureVisible(find.byKey(Key(key)));
    await tester.tap(find.byKey(Key(key)));
    await tester.pumpAndSettle();
  }

  Future<void> enter(WidgetTester tester, String key, String value) async {
    await tester.enterText(find.byKey(Key(key)), value);
    await tester.pump();
  }

  Future<void> openAccount(WidgetTester tester) async {
    await tester.tap(find.text('Account'));
    await tester.pumpAndSettle();
    expect(find.byType(AccountScreen), findsOneWidget);
  }

  testWidgets('photo: picked from the gallery, uploaded as bytes, then shown through the user-bound link', (
    tester,
  ) async {
    usePhoneSize(tester);
    String? photoUrl;
    final picker = FakePhotoPicker()..next = jpeg;
    final backend = FakeBackend()
      ..on(
        'GET /v1/me',
        (_) => (200, {...Fixtures.customer(language: 'en'), 'hasPhoto': photoUrl != null, 'photoUrl': photoUrl}),
      )
      ..reply('GET /v1/me/privacy', 200, Fixtures.privacy())
      ..on('PUT /v1/me/photo', (_) {
        photoUrl = '/v1/files/link-1';
        return (200, {'photoUrl': photoUrl, 'width': 1, 'height': 1});
      })
      ..reply('GET /v1/files/link-1', 200, png);
    await pumpApp(tester, fakeServices(backend, stored: signedInEn, photos: picker));
    await openAccount(tester);
    expect(find.text('Add a profile photo'), findsOneWidget);

    await tapKey(tester, 'account-photo');
    expect(find.byKey(const Key('photo-remove')), findsNothing); // nothing to remove yet
    await tapKey(tester, 'photo-gallery');
    expect(picker.asked, [PhotoSourceKind.gallery]);
    final upload = backend.callsTo('PUT /v1/me/photo').single;
    expect(upload.bytes, jpeg);
    expect(upload.contentType, 'image/jpeg');
    expect(find.text('Photo updated.'), findsOneWidget);
    expect(find.text('Change profile photo'), findsOneWidget);
    expect(backend.callsTo('GET /v1/files/link-1').single.headers['authorization'], 'Bearer access-1');
    final avatar = tester.widget<CircleAvatar>(
      find.descendant(of: find.byKey(const Key('account-avatar')), matching: find.byType(CircleAvatar)).first,
    );
    expect(avatar.foregroundImage, isA<MemoryImage>());
  });

  testWidgets('photo: a failed upload keeps the previous photo and shows the server message (TC-PRF-004)', (
    tester,
  ) async {
    usePhoneSize(tester);
    final picker = FakePhotoPicker()..next = jpeg;
    final backend = FakeBackend()
      ..reply('GET /v1/me', 200, {...Fixtures.customer(language: 'en'), 'hasPhoto': true, 'photoUrl': '/v1/files/old'})
      ..reply('GET /v1/me/privacy', 200, Fixtures.privacy())
      ..reply('GET /v1/files/old', 200, png)
      ..reply('PUT /v1/me/photo', 503, FakeBackend.error('UPLOAD_UNAVAILABLE', 'Uploading is not possible right now.'));
    await pumpApp(tester, fakeServices(backend, stored: signedInEn, photos: picker));
    await openAccount(tester);
    await tapKey(tester, 'account-photo');
    await tapKey(tester, 'photo-camera');
    expect(picker.asked, [PhotoSourceKind.camera]);
    expect(find.text('Uploading is not possible right now.'), findsOneWidget);
    expect(find.text('Change profile photo'), findsOneWidget);
    expect(backend.callsTo('DELETE /v1/me/photo'), isEmpty);
  });

  testWidgets('photo: cancelling the picker sends nothing; remove deletes the photo', (tester) async {
    usePhoneSize(tester);
    String? photoUrl = '/v1/files/old';
    final picker = FakePhotoPicker(); // returns null: the user cancelled
    final backend = FakeBackend()
      ..on(
        'GET /v1/me',
        (_) => (200, {...Fixtures.customer(language: 'en'), 'hasPhoto': photoUrl != null, 'photoUrl': photoUrl}),
      )
      ..reply('GET /v1/me/privacy', 200, Fixtures.privacy())
      ..reply('GET /v1/files/old', 200, png)
      ..on('DELETE /v1/me/photo', (_) {
        photoUrl = null;
        return (204, null);
      });
    await pumpApp(tester, fakeServices(backend, stored: signedInEn, photos: picker));
    await openAccount(tester);
    await tapKey(tester, 'account-photo');
    await tapKey(tester, 'photo-gallery');
    expect(backend.callsTo('PUT /v1/me/photo'), isEmpty);

    await tapKey(tester, 'account-photo');
    await tapKey(tester, 'photo-remove');
    expect(backend.callsTo('DELETE /v1/me/photo'), hasLength(1));
    expect(find.text('Photo removed.'), findsOneWidget);
    expect(find.text('Add a profile photo'), findsOneWidget);
  });

  testWidgets('phone change: new number + current password → code → saved; the profile shows the new number', (
    tester,
  ) async {
    usePhoneSize(tester);
    var phone = '+201000000999';
    final backend = FakeBackend()
      ..on('GET /v1/me', (_) => (200, {...Fixtures.customer(language: 'en'), 'phone': phone}))
      ..reply('GET /v1/me/privacy', 200, Fixtures.privacy())
      ..on('POST /v1/me/phone', (_) {
        phone = '+201112223334';
        return (200, {'phone': phone});
      });
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    await openAccount(tester);
    await tapKey(tester, 'account-phone');
    expect(find.byType(PhoneChangeScreen), findsOneWidget);

    await tapKey(tester, 'phone-change-next'); // empty
    expect(find.text('Enter an Egyptian mobile number, e.g. 01012345678.'), findsOneWidget);
    expect(find.text('Enter your password.'), findsOneWidget);
    await enter(tester, 'phone-change-number', '01000000999'); // the current number
    await enter(tester, 'phone-change-password', 'correct horse');
    await tapKey(tester, 'phone-change-next');
    expect(find.text('This is already your number.'), findsOneWidget);

    await enter(tester, 'phone-change-number', '٠١١ ١٢٢٢ ٣٣٣٤'); // Arabic-Indic digits, spaces
    await tapKey(tester, 'phone-change-next');
    expect(find.textContaining('123456'), findsWidgets); // DEV OTP banner
    await enter(tester, 'otp-code', '123456');
    await tapKey(tester, 'phone-change-next');
    expect(backend.callsTo('POST /v1/me/phone').single.body, {
      'currentPassword': 'correct horse',
      'otpToken': 'dev-otp:01112223334',
    });
    expect(find.byType(AccountScreen), findsOneWidget);
    expect(find.text('+201112223334'), findsOneWidget);
  });

  testWidgets('phone change: a wrong password returns to the first step with the server message', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()
      ..reply('GET /v1/me', 200, Fixtures.customer(language: 'en'))
      ..reply('GET /v1/me/privacy', 200, Fixtures.privacy())
      ..reply('POST /v1/me/phone', 401, FakeBackend.error('INVALID_CREDENTIALS', 'Incorrect login details.'));
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    await openAccount(tester);
    await tapKey(tester, 'account-phone');
    await enter(tester, 'phone-change-number', '01112223334');
    await enter(tester, 'phone-change-password', 'wrong one');
    await tapKey(tester, 'phone-change-next');
    await enter(tester, 'otp-code', '123456');
    await tapKey(tester, 'phone-change-next');
    expect(find.text('Incorrect login details.'), findsOneWidget);
    expect(find.byKey(const Key('phone-change-password')), findsOneWidget); // back on the first step
    expect(find.byType(PhoneChangeScreen), findsOneWidget);
    // The fields still show what will be sent (found on the phone: they came back empty while the old
    // number and password were kept and would have been used).
    String shown(String key) => tester
        .widget<EditableText>(find.descendant(of: find.byKey(Key(key)), matching: find.byType(EditableText)))
        .controller
        .text;
    expect(shown('phone-change-number'), '01112223334');
    expect(shown('phone-change-password'), 'wrong one');

    await enter(tester, 'phone-change-password', 'right one');
    await tapKey(tester, 'phone-change-next');
    await enter(tester, 'otp-code', '123456');
    await tapKey(tester, 'phone-change-next');
    expect(backend.callsTo('POST /v1/me/phone').last.body, {
      'currentPassword': 'right one',
      'otpToken': 'dev-otp:01112223334',
    });
  });

  testWidgets('M-10: a verified mechanic can change the phone but has no "My cars"', (tester) async {
    usePhoneSize(tester);
    final backend = FakeBackend()
      ..reply('GET /v1/me', 200, {...Fixtures.mechanic('verified'), 'language': 'en'})
      ..reply('GET /v1/me/privacy', 200, Fixtures.privacy());
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    await openAccount(tester);
    expect(find.byKey(const Key('account-vehicles')), findsNothing);
    await tapKey(tester, 'account-phone');
    expect(find.byType(PhoneChangeScreen), findsOneWidget);
  });
}
