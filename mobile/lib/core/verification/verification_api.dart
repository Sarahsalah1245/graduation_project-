import 'dart:typed_data';

import '../api/api_client.dart';
import '../media/photo_picker.dart';
import 'verification_models.dart';

/// Calls for M-01 / M-02 (`/v1/mechanic/*`, mechanics only). Documents go API → document service
/// (scan, hash, encryption); the app never receives a document back (BR-09).
class VerificationApi {
  VerificationApi(this._api);

  final ApiClient _api;

  /// Separate selfie consent (INC-22, RC-15). Must match the server's current version.
  static const selfieNoticeVersion = '2026-12-selfie-v1';

  Future<VerificationStatus> status() async => VerificationStatus.fromJson(await _api.get('/v1/mechanic/status'));

  Future<UploadResult> upload(DocType type, Uint8List bytes, {void Function(int sent, int total)? onProgress}) async =>
      UploadResult.fromJson(
        await _api.postBytes(
          '/v1/mechanic/documents?docType=${type.wire}',
          bytes,
          documentContentType(bytes),
          onProgress: onProgress,
        ),
      );

  Future<void> acceptSelfieConsent() =>
      _api.post('/v1/mechanic/consents/selfie', {'noticeVersion': selfieNoticeVersion});

  Future<VerificationStatus> submit() async =>
      VerificationStatus.fromJson(await _api.post('/v1/mechanic/verification/submit', <String, dynamic>{}));
}

/// The server decides by the real type anyway (IMP-25); this only labels the upload.
String documentContentType(Uint8List b) {
  if (b.length >= 4 && b[0] == 0x25 && b[1] == 0x50 && b[2] == 0x44 && b[3] == 0x46) return 'application/pdf';
  return imageContentType(b);
}
