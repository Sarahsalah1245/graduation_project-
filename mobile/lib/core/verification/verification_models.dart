/// Mechanic verification (S4, RC-04): the shapes of `GET /v1/mechanic/status` and the upload answer.
library;

/// Document types of RC-04. The ID card (front and back) or a driving licence proves identity; the live
/// selfie is always required; the experience proof is optional.
enum DocType {
  idFront('ID_FRONT'),
  idBack('ID_BACK'),
  drivingLicence('DRIVING_LICENCE'),
  selfie('SELFIE'),
  experienceProof('EXPERIENCE_PROOF');

  const DocType(this.wire);
  final String wire;

  static DocType? fromWire(Object? v) {
    for (final t in values) {
      if (t.wire == v) return t;
    }
    return null;
  }

  /// RC-04 (update of 10 Dec 2026): ID images and the selfie are taken with the camera, never from the gallery.
  bool get cameraOnly => this != DocType.experienceProof;
}

/// How the mechanic proves identity on M-02.
enum IdentityOption { idCard, licence }

enum VerificationState { pending, verified, rejected }

/// RC-04 fixed rejection reasons.
enum RejectionCode {
  unreadableBlurry('unreadable_blurry'),
  expired('expired'),
  nameMismatch('name_mismatch'),
  faceMismatch('face_mismatch'),
  suspectedTampering('suspected_tampering'),
  duplicateDocument('duplicate_document'),
  missingDocument('missing_document'),
  other('other');

  const RejectionCode(this.wire);
  final String wire;

  static RejectionCode? fromWire(Object? v) {
    for (final c in values) {
      if (c.wire == v) return c;
    }
    return null;
  }
}

List<DocType> _types(Object? v) => [
  if (v is List)
    for (final x in v) ?DocType.fromWire(x),
];

class UploadedDocument {
  const UploadedDocument({required this.type, required this.uploadedAt});

  factory UploadedDocument.fromJson(Map<String, dynamic> j) =>
      UploadedDocument(type: DocType.fromWire(j['docType'])!, uploadedAt: DateTime.parse(j['uploadedAt'] as String));

  final DocType type;
  final DateTime uploadedAt;
}

class VerificationStatus {
  const VerificationStatus({
    required this.state,
    required this.submittedAt,
    required this.documents,
    required this.missing,
    required this.identityOption,
    required this.rejectionCode,
    required this.rejectionReason,
    required this.failedDocTypes,
    required this.reuploadNeeded,
    required this.resubmissionLocked,
    required this.resubmissionsLeft,
    required this.selfieConsent,
  });

  factory VerificationStatus.fromJson(Map<String, dynamic> j) => VerificationStatus(
    state: switch (j['verificationStatus']) {
      'verified' => VerificationState.verified,
      'rejected' => VerificationState.rejected,
      _ => VerificationState.pending,
    },
    submittedAt: j['submittedAt'] is String ? DateTime.parse(j['submittedAt'] as String) : null,
    documents: [
      for (final d in (j['documents'] as List? ?? const []))
        if (d is Map<String, dynamic> && DocType.fromWire(d['docType']) != null) UploadedDocument.fromJson(d),
    ],
    missing: _types(j['missing']),
    identityOption: switch (j['identityOption']) {
      'id_card' => IdentityOption.idCard,
      'licence' => IdentityOption.licence,
      _ => null,
    },
    rejectionCode: RejectionCode.fromWire(j['rejectionCode']),
    rejectionReason: j['rejectionReason'] as String?,
    failedDocTypes: _types(j['failedDocTypes']),
    reuploadNeeded: _types(j['reuploadNeeded']),
    resubmissionLocked: j['resubmissionLocked'] == true,
    resubmissionsLeft: (j['resubmissionsLeft'] as num?)?.toInt() ?? 0,
    selfieConsent: j['selfieConsent'] == true,
  );

  final VerificationState state;
  final DateTime? submittedAt;
  final List<UploadedDocument> documents;
  final List<DocType> missing;
  final IdentityOption? identityOption;
  final RejectionCode? rejectionCode;
  final String? rejectionReason;
  final List<DocType> failedDocTypes;
  final List<DocType> reuploadNeeded;
  final bool resubmissionLocked;
  final int resubmissionsLeft;
  final bool selfieConsent;

  /// Pending with nothing sent yet: M-02 is the next step.
  bool get notSubmitted => state == VerificationState.pending && submittedAt == null;

  /// Pending and sent: "Documents under review" (TC-VER-007).
  bool get underReview => state == VerificationState.pending && submittedAt != null;

  /// Rejected and allowed to try again (RC-04: up to 3 times, not while locked).
  bool get canResubmit => state == VerificationState.rejected && !resubmissionLocked && resubmissionsLeft > 0;

  /// The upload screen may change documents (first submission or an allowed resubmission).
  bool get canUpload => notSubmitted || canResubmit;

  bool has(DocType t) => documents.any((d) => d.type == t);
}

/// The server's answer to one upload (`warnings` such as `retake_clearer_photo`, IMP-25).
class UploadResult {
  const UploadResult({required this.type, required this.warnings});

  factory UploadResult.fromJson(Map<String, dynamic> j) => UploadResult(
    type: DocType.fromWire(j['docType'])!,
    warnings: [
      for (final w in (j['warnings'] as List? ?? const []))
        if (w is String) w,
    ],
  );

  final DocType type;
  final List<String> warnings;
}
