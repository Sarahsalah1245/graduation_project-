import 'dart:typed_data';

import 'package:fenak_app/core/storage/key_value_store.dart';
import 'package:fenak_app/core/widgets/widgets.dart';
import 'package:fenak_app/features/gates/gate_screens.dart';
import 'package:fenak_app/features/mechanic/documents_screen.dart';
import 'package:fenak_app/features/mechanic/mechanic_shell.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'helpers/fake_backend.dart';
import 'helpers/pump_app.dart';

/// S4 mechanic screens on a fake API that follows the server's RC-04 rules: M-01 states (not sent,
/// under review – TC-VER-007, rejected with reason and documents, locked), M-02 uploads with the separate
/// selfie consent, failure and retry (TC-VER-003), ID card or licence, and resubmission of only what failed.
/// A stateful `/v1/mechanic/*` with the server's rules (backend `modules/mechanic/routes.ts`).
class Mech {
  Mech({this.status = 'pending'});

  String status;
  String? submittedAt;
  final Map<String, String> docs = {}; // docType -> uploadedAt
  String? rejectionCode;
  String? rejectionReason;
  List<String> failed = [];
  String? decidedAt;
  bool locked = false;
  int left = 3;
  bool consent = false;
  int clock = 0;

  String now() => '2026-12-15T10:${(clock++).toString().padLeft(2, '0')}:00.000Z';

  List<String> get missing => [
    if (!(docs.containsKey('ID_FRONT') && docs.containsKey('ID_BACK')) && !docs.containsKey('DRIVING_LICENCE'))
      ...['ID_FRONT', 'ID_BACK'].where((t) => !docs.containsKey(t)),
    if (!docs.containsKey('SELFIE')) 'SELFIE',
  ];

  List<String> get reupload => status != 'rejected' || decidedAt == null
      ? []
      : failed.where((t) => docs[t] == null || docs[t]!.compareTo(decidedAt!) <= 0).toList();

  Map<String, dynamic> json() => {
    'verificationStatus': status,
    'rejectionReason': rejectionReason,
    'submittedAt': submittedAt,
    'resubmissionsLeft': left,
    'documents': [
      for (final e in docs.entries) {'id': 'd-${e.key}', 'docType': e.key, 'uploadedAt': e.value, 'aiFindings': null},
    ],
    'missing': missing,
    'identityOption': docs.containsKey('ID_FRONT') && docs.containsKey('ID_BACK')
        ? 'id_card'
        : docs.containsKey('DRIVING_LICENCE')
        ? 'licence'
        : null,
    'rejectionCode': rejectionCode,
    'failedDocTypes': failed,
    'reuploadNeeded': reupload,
    'resubmissionLocked': locked,
    'selfieConsent': consent,
    'work': {'isAvailable': false},
  };

  void reject(String code, List<String> failedDocs, {String? note, bool lock = false}) {
    status = 'rejected';
    rejectionCode = code;
    rejectionReason = note;
    failed = failedDocs;
    decidedAt = now();
    locked = lock;
  }
}

void main() {
  const signedInEn = {
    StoreKeys.language: 'en',
    StoreKeys.accessToken: 'access-1',
    StoreKeys.refreshToken: 'refresh-token-number-1-0000000000',
  };

  FakeBackend mechanicBackend(Mech m, {Set<String> failOnce = const {}}) {
    final failing = {...failOnce};
    final backend = FakeBackend()
      ..on('GET /v1/me', (_) => (200, Fixtures.mechanic(m.status, reason: m.rejectionReason)))
      ..on('GET /v1/mechanic/status', (_) => (200, m.json()))
      ..on('POST /v1/mechanic/consents/selfie', (c) {
        m.consent = true;
        return (201, {'purpose': 'selfie_biometric', 'noticeVersion': c.body!['noticeVersion']});
      })
      ..on('POST /v1/mechanic/verification/submit', (_) {
        if (m.missing.isNotEmpty) return (409, FakeBackend.error('DOCUMENTS_INCOMPLETE'));
        if (m.reupload.isNotEmpty) return (409, FakeBackend.error('REUPLOAD_REQUIRED'));
        if (m.status == 'rejected') m.left -= 1;
        m
          ..status = 'pending'
          ..submittedAt = m.now()
          ..rejectionCode = null
          ..rejectionReason = null
          ..failed = [];
        return (200, m.json());
      });
    for (final t in ['ID_FRONT', 'ID_BACK', 'DRIVING_LICENCE', 'SELFIE', 'EXPERIENCE_PROOF']) {
      backend.on('POST /v1/mechanic/documents?docType=$t', (c) {
        if (failing.remove(t)) {
          return (503, FakeBackend.error('UPLOAD_UNAVAILABLE', 'Uploads are unavailable right now.'));
        }
        if (m.locked) return (409, FakeBackend.error('RESUBMISSION_LOCKED'));
        if (t == 'SELFIE' && !m.consent) return (409, FakeBackend.error('SELFIE_CONSENT_REQUIRED'));
        m.docs[t] = m.now();
        return (
          201,
          {
            'id': 'd-$t',
            'docType': t,
            'warnings': t == 'ID_BACK' ? ['retake_clearer_photo'] : <String>[],
            'aiFindings': null,
          },
        );
      });
    }
    return backend;
  }

  Future<void> tapKey(WidgetTester tester, String key) async {
    await tester.ensureVisible(find.byKey(Key(key)));
    await tester.tap(find.byKey(Key(key)));
    await tester.pumpAndSettle();
  }

  bool enabled(WidgetTester tester, String key) => tester.widget<FenakButton>(find.byKey(Key(key))).onPressed != null;

  String stateOf(WidgetTester tester, String doc) => tester.widget<Text>(find.byKey(Key('doc-$doc-state'))).data!;

  testWidgets('M-01 → M-02: ID card and a selfie after its consent, sent for review (TC-VER-001, TC-VER-007)', (
    tester,
  ) async {
    usePhoneSize(tester);
    final m = Mech();
    final backend = mechanicBackend(m);
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    expect(find.text('Verify your account'), findsOneWidget);
    await tester.tap(find.text('Upload documents'));
    await tester.pumpAndSettle();
    expect(find.byType(DocumentsScreen), findsOneWidget);
    expect(find.byKey(const Key('doc-experience_proof')), findsOneWidget); // optional PDF, not required to send
    expect(find.byKey(const Key('doc-experience_proof-gallery')), findsNothing); // PDF file only, no photo
    expect(enabled(tester, 'docs-submit'), isFalse);

    await tapKey(tester, 'doc-id_front-take');
    await tapKey(tester, 'doc-id_back-take');
    expect(stateOf(tester, 'id_front'), 'Uploaded');
    expect(find.byKey(const Key('doc-id_back-warning')), findsOneWidget); // IMP-25 retake hint
    expect(enabled(tester, 'docs-submit'), isFalse); // the selfie is still missing

    // The selfie needs its own consent first; cancelling takes no photo.
    await tapKey(tester, 'doc-selfie-take');
    expect(find.text('Consent for your selfie'), findsOneWidget);
    await tester.tap(find.text('Cancel'));
    await tester.pumpAndSettle();
    expect(backend.callsTo('POST /v1/mechanic/consents/selfie'), isEmpty);
    expect(backend.callsTo('POST /v1/mechanic/documents?docType=SELFIE'), isEmpty);
    await tapKey(tester, 'doc-selfie-take');
    await tester.tap(find.text('I agree'));
    await tester.pumpAndSettle();
    expect(backend.callsTo('POST /v1/mechanic/consents/selfie').single.body, {'noticeVersion': '2026-12-selfie-v1'});
    expect(stateOf(tester, 'selfie'), 'Uploaded');

    final upload = backend.callsTo('POST /v1/mechanic/documents?docType=ID_FRONT').single;
    expect(upload.contentType, 'image/jpeg');
    expect(upload.bytes!.sublist(0, 2), [0xff, 0xd8]); // sent as taken, not re-encoded

    expect(enabled(tester, 'docs-submit'), isTrue);
    await tapKey(tester, 'docs-submit');
    expect(find.text('Send your documents?'), findsOneWidget);
    await tester.tap(find.text('Send for review').last);
    await tester.pumpAndSettle();
    expect(backend.callsTo('POST /v1/mechanic/verification/submit'), hasLength(1));
    expect(find.byType(MechanicGateScreen), findsOneWidget);
    expect(find.text('Your account is being reviewed'), findsOneWidget);
    expect(find.textContaining('Documents under review'), findsOneWidget);
    expect(find.text('Documents sent for review.'), findsOneWidget);
    expect(find.byType(MechanicShell), findsNothing);
  });

  testWidgets('a failed upload keeps "Send" disabled until the retry succeeds (TC-VER-003)', (tester) async {
    usePhoneSize(tester);
    final m = Mech()..consent = true; // selfie consent given earlier
    final backend = mechanicBackend(m, failOnce: {'DRIVING_LICENCE'});
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    await tester.tap(find.text('Upload documents'));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Driving licence').first); // identity by licence
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('doc-id_front')), findsNothing);
    await tapKey(tester, 'doc-selfie-take');
    await tapKey(tester, 'doc-driving_licence-take');
    expect(stateOf(tester, 'driving_licence'), startsWith('Upload failed. Nothing was sent for review.'));
    expect(stateOf(tester, 'driving_licence'), contains('Uploads are unavailable right now.'));
    expect(enabled(tester, 'docs-submit'), isFalse);
    expect(backend.callsTo('POST /v1/mechanic/verification/submit'), isEmpty);

    await tapKey(tester, 'doc-driving_licence-retry');
    expect(stateOf(tester, 'driving_licence'), 'Uploaded');
    expect(backend.callsTo('POST /v1/mechanic/documents?docType=DRIVING_LICENCE'), hasLength(2));
    expect(enabled(tester, 'docs-submit'), isTrue); // licence + selfie is a complete set (RC-04)
  });

  testWidgets('the optional experience proof is chosen as a PDF file and sent as application/pdf (IMP-25)', (
    tester,
  ) async {
    usePhoneSize(tester);
    final m = Mech()..consent = true;
    final backend = mechanicBackend(m);
    final picker = FakeDocumentPicker();
    await pumpApp(tester, fakeServices(backend, stored: signedInEn, documents: picker));
    await tester.tap(find.text('Upload documents'));
    await tester.pumpAndSettle();

    expect(stateOf(tester, 'experience_proof'), 'Optional');
    expect(find.byKey(const Key('doc-experience_proof-take')), findsNothing); // no camera for a PDF
    await tapKey(tester, 'doc-experience_proof-pick');
    expect(picker.pdfAsked, 1);
    expect(picker.asked, isEmpty); // the camera and gallery were not opened
    expect(stateOf(tester, 'experience_proof'), 'Uploaded');
    final upload = backend.callsTo('POST /v1/mechanic/documents?docType=EXPERIENCE_PROOF').single;
    expect(upload.contentType, 'application/pdf');
    expect(String.fromCharCodes(upload.bytes!.sublist(0, 4)), '%PDF');
    expect(find.text('Replace PDF file'), findsOneWidget);

    // The proof alone is not a complete set: the identity documents are still required.
    expect(enabled(tester, 'docs-submit'), isFalse);
  });

  testWidgets('a PDF over 10 MB or a file that is not a PDF is refused on the phone; nothing is sent', (tester) async {
    usePhoneSize(tester);
    final m = Mech()..consent = true;
    final backend = mechanicBackend(m);
    final picker = FakeDocumentPicker()..pdfTooLarge = true;
    await pumpApp(tester, fakeServices(backend, stored: signedInEn, documents: picker));
    await tester.tap(find.text('Upload documents'));
    await tester.pumpAndSettle();

    await tapKey(tester, 'doc-experience_proof-pick');
    expect(find.text('This file is larger than 10 MB. Choose a smaller PDF.'), findsOneWidget);

    picker
      ..pdfTooLarge = false
      ..pdf = Uint8List.fromList([0xff, 0xd8, 0xff, 0xe0, 0x00, 0xff, 0xd9]); // a JPEG renamed to .pdf
    await tapKey(tester, 'doc-experience_proof-pick');
    expect(find.text('This file is not a PDF. Choose a PDF file.'), findsOneWidget);
    expect(backend.callsTo('POST /v1/mechanic/documents?docType=EXPERIENCE_PROOF'), isEmpty);

    // A refused optional file does not block sending the required documents.
    await tapKey(tester, 'doc-id_front-take');
    await tapKey(tester, 'doc-id_back-take');
    await tapKey(tester, 'doc-selfie-take');
    expect(enabled(tester, 'docs-submit'), isTrue);

    // Cancelling the picker changes nothing.
    picker.cancel = true;
    await tapKey(tester, 'doc-experience_proof-pick');
    expect(backend.callsTo('POST /v1/mechanic/documents?docType=EXPERIENCE_PROOF'), isEmpty);
  });

  testWidgets('rejected: reason, documents to upload again and attempts left; only the marked selfie must be retaken', (
    tester,
  ) async {
    usePhoneSize(tester);
    final m = Mech()
      ..docs.addAll({
        'ID_FRONT': '2026-12-15T09:00:00.000Z',
        'ID_BACK': '2026-12-15T09:01:00.000Z',
        'SELFIE': '2026-12-15T09:02:00.000Z',
      })
      ..consent = true
      ..submittedAt = '2026-12-15T09:03:00.000Z';
    m.reject('face_mismatch', ['SELFIE'], note: 'Please face the camera');
    final backend = mechanicBackend(m);
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    expect(find.text('Your documents need changes'), findsOneWidget);
    expect(find.textContaining('Reason: The selfie does not match the ID photo'), findsOneWidget);
    expect(find.textContaining('“Please face the camera”'), findsOneWidget);
    expect(find.textContaining('Upload again: Live selfie'), findsOneWidget);
    expect(find.text('You can send your documents 3 more times.'), findsOneWidget);

    await tester.tap(find.text('Fix and send again'));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('docs-reupload')), findsOneWidget);
    expect(stateOf(tester, 'selfie'), 'The admin asked for a new photo');
    expect(stateOf(tester, 'id_front'), 'Uploaded');
    expect(enabled(tester, 'docs-submit'), isFalse);

    await tapKey(tester, 'doc-selfie-take');
    expect(stateOf(tester, 'selfie'), 'Uploaded');
    expect(backend.callsTo('POST /v1/mechanic/documents?docType=ID_FRONT'), isEmpty);
    await tapKey(tester, 'docs-submit');
    await tester.tap(find.text('Send for review').last);
    await tester.pumpAndSettle();
    expect(find.textContaining('Documents under review'), findsOneWidget);
    expect(m.left, 2);
  });

  testWidgets('locked after suspected tampering: no resubmission, the hold is explained', (tester) async {
    usePhoneSize(tester);
    final m = Mech()
      ..docs.addAll({'DRIVING_LICENCE': '2026-12-15T09:00:00.000Z', 'SELFIE': '2026-12-15T09:02:00.000Z'})
      ..submittedAt = '2026-12-15T09:03:00.000Z';
    m.reject('suspected_tampering', ['DRIVING_LICENCE'], lock: true);
    await pumpApp(tester, fakeServices(mechanicBackend(m), stored: signedInEn));
    expect(find.textContaining('Reason: A document looks altered'), findsOneWidget);
    expect(
      find.text('Resubmission is on hold until the Fenak team reviews your case. We will contact you.'),
      findsOneWidget,
    );
    expect(find.text('Fix and send again'), findsNothing);
    expect(find.byKey(const Key('gate-logout')), findsOneWidget);
  });

  testWidgets('no resubmissions left: the mechanic is told to contact the team', (tester) async {
    usePhoneSize(tester);
    final m = Mech()
      ..docs.addAll({'DRIVING_LICENCE': '2026-12-15T09:00:00.000Z', 'SELFIE': '2026-12-15T09:02:00.000Z'})
      ..submittedAt = '2026-12-15T09:03:00.000Z'
      ..left = 0;
    m.reject('missing_document', []);
    await pumpApp(tester, fakeServices(mechanicBackend(m), stored: signedInEn));
    expect(find.text('You have used all 3 resubmissions. Contact the Fenak team for help.'), findsOneWidget);
    expect(find.text('Fix and send again'), findsNothing);
  });

  testWidgets('an approval seen on "Check again" opens the job tabs (TC-VER-009)', (tester) async {
    usePhoneSize(tester);
    final m = Mech()
      ..docs.addAll({'DRIVING_LICENCE': '2026-12-15T09:00:00.000Z', 'SELFIE': '2026-12-15T09:02:00.000Z'})
      ..submittedAt = '2026-12-15T09:03:00.000Z';
    final backend = mechanicBackend(m)..reply('GET /v1/me/privacy', 200, Fixtures.privacy());
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    expect(find.textContaining('Documents under review'), findsOneWidget);
    m.status = 'verified'; // the admin approves
    await tester.tap(find.text('Check again'));
    await tester.pumpAndSettle();
    expect(find.byType(MechanicShell), findsOneWidget);
  });

  testWidgets('Arabic: the rejected screen reads right to left with the Arabic reason', (tester) async {
    usePhoneSize(tester);
    final m = Mech()
      ..docs.addAll({
        'ID_FRONT': '2026-12-15T09:00:00.000Z',
        'ID_BACK': '2026-12-15T09:01:00.000Z',
        'SELFIE': '2026-12-15T09:02:00.000Z',
      })
      ..submittedAt = '2026-12-15T09:03:00.000Z';
    m.reject('unreadable_blurry', ['ID_BACK']);
    await pumpApp(tester, fakeServices(mechanicBackend(m), stored: {...signedInEn, StoreKeys.language: 'ar'}));
    expect(find.textContaining('صورة غير واضحة أو غير مقروءة'), findsOneWidget);
    expect(find.textContaining('بطاقة الرقم القومي – الظهر'), findsOneWidget);
    expect(Directionality.of(tester.element(find.byType(MessageView))), TextDirection.rtl);
  });
}
