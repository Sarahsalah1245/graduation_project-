import 'dart:typed_data';

import 'package:material_ui/material_ui.dart';

import '../../core/api/api_exception.dart';
import '../../core/media/document_picker.dart';
import '../../core/verification/verification_api.dart';
import '../../core/verification/verification_models.dart';

enum UploadPhase { idle, uploading, failed }

/// One document's upload on M-02: progress, and the bytes kept for a retry after a failure (TC-VER-003).
/// Why the app refused a chosen file before sending it (the server checks again, IMP-25).
enum LocalReject { tooLarge, notPdf }

class DocUpload {
  const DocUpload({
    this.phase = UploadPhase.idle,
    this.progress = 0,
    this.error,
    this.bytes,
    this.warnings = const [],
    this.rejected,
  });

  final UploadPhase phase;
  final double progress;
  final ApiException? error;
  final Uint8List? bytes;
  final List<String> warnings;

  /// Set when the chosen file was refused on the phone; nothing was sent and "Send" is not blocked.
  final LocalReject? rejected;
}

/// M-02 (S4 task 1, RC-04): the mechanic uploads ID front and back or a driving licence, and a live selfie
/// (after its own consent), optionally an experience proof, then submits once everything required is
/// uploaded. Each file is sent on its own; nothing is submitted while an upload is running or has failed.
class VerificationViewModel extends ChangeNotifier {
  VerificationViewModel({required this._api, required this._picker});

  final VerificationApi _api;
  final DocumentPicker _picker;

  VerificationStatus? status;
  ApiException? loadError;
  ApiException? submitError;
  bool loading = false;
  bool submitting = false;
  IdentityOption? _identity;
  final Map<DocType, DocUpload> uploads = {};

  IdentityOption get identity => _identity ?? status?.identityOption ?? IdentityOption.idCard;

  set identity(IdentityOption v) {
    _identity = v;
    notifyListeners();
  }

  List<DocType> get required => [
    ...switch (identity) {
      IdentityOption.idCard => const [DocType.idFront, DocType.idBack],
      IdentityOption.licence => const [DocType.drivingLicence],
    },
    DocType.selfie,
  ];

  /// Optional documents offered on M-02. The experience proof is a PDF file (IMP-25), chosen with the
  /// system file picker.
  static const optional = <DocType>[DocType.experienceProof];

  DocUpload uploadOf(DocType t) => uploads[t] ?? const DocUpload();

  /// Uploaded and accepted for this round (a document the admin marked as failed needs a new copy).
  bool isDone(DocType t) => (status?.has(t) ?? false) && !(status?.reuploadNeeded.contains(t) ?? false);

  bool get busy => uploads.values.any((u) => u.phase == UploadPhase.uploading) || submitting;

  bool get canSubmit {
    final s = status;
    if (s == null || !s.canUpload || busy) return false;
    if (uploads.values.any((u) => u.phase == UploadPhase.failed)) return false;
    return required.every(isDone) && s.missing.isEmpty && s.reuploadNeeded.isEmpty;
  }

  Future<void> load() async {
    loading = true;
    loadError = null;
    notifyListeners();
    try {
      status = await _api.status();
    } on ApiException catch (e) {
      loadError = e;
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  /// The selfie needs its own consent first (INC-22); the screen asks, then calls this.
  bool get needsSelfieConsent => !(status?.selfieConsent ?? false);

  Future<bool> acceptSelfieConsent() async {
    try {
      await _api.acceptSelfieConsent();
      await load();
      return true;
    } on ApiException catch (e) {
      loadError = e;
      notifyListeners();
      return false;
    }
  }

  /// Takes the photo and uploads it. Returns false when the user cancelled.
  Future<bool> take(DocType type, {bool fromGallery = false}) async {
    final bytes = await _picker.take(type, fromGallery: fromGallery);
    if (bytes == null) return false;
    await _upload(type, bytes);
    return true;
  }

  /// Lets the mechanic choose the experience proof as a PDF and uploads it. Returns false when the user
  /// cancelled. A file over the server's limit, or one that is not a PDF, is refused before sending.
  Future<bool> pickProof() async {
    const type = DocType.experienceProof;
    final Uint8List? bytes;
    try {
      bytes = await _picker.pickPdf();
    } on DocumentTooLarge {
      uploads[type] = const DocUpload(rejected: LocalReject.tooLarge);
      notifyListeners();
      return true;
    }
    if (bytes == null) return false;
    if (bytes.length > maxDocumentBytes) {
      uploads[type] = const DocUpload(rejected: LocalReject.tooLarge);
    } else if (!isPdf(bytes)) {
      uploads[type] = const DocUpload(rejected: LocalReject.notPdf);
    } else {
      await _upload(type, bytes);
      return true;
    }
    notifyListeners();
    return true;
  }

  Future<void> retry(DocType type) async {
    final bytes = uploadOf(type).bytes;
    if (bytes != null) await _upload(type, bytes);
  }

  Future<void> _upload(DocType type, Uint8List bytes) async {
    uploads[type] = DocUpload(phase: UploadPhase.uploading, bytes: bytes);
    submitError = null;
    notifyListeners();
    try {
      final result = await _api.upload(
        type,
        bytes,
        onProgress: (sent, total) {
          if (total <= 0) return;
          uploads[type] = DocUpload(phase: UploadPhase.uploading, progress: sent / total, bytes: bytes);
          notifyListeners();
        },
      );
      uploads[type] = DocUpload(warnings: result.warnings);
      status = await _api.status();
    } on ApiException catch (e) {
      uploads[type] = DocUpload(phase: UploadPhase.failed, error: e, bytes: bytes);
    }
    notifyListeners();
  }

  /// Sends the set for review. Returns true when the server accepted it.
  Future<bool> submit() async {
    if (!canSubmit) return false;
    submitting = true;
    submitError = null;
    notifyListeners();
    try {
      status = await _api.submit();
      return true;
    } on ApiException catch (e) {
      submitError = e;
      // The server is the judge (e.g. REUPLOAD_REQUIRED): show its current view.
      try {
        status = await _api.status();
      } on ApiException {
        // keep the last known status
      }
      return false;
    } finally {
      submitting = false;
      notifyListeners();
    }
  }
}

/// A PDF starts with `%PDF` (the same check the upload uses to label the file).
bool isPdf(Uint8List b) => b.length >= 4 && b[0] == 0x25 && b[1] == 0x50 && b[2] == 0x44 && b[3] == 0x46;
