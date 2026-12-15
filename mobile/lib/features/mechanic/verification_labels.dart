import '../../core/verification/verification_models.dart';
import '../../l10n/app_localizations.dart';

/// Localised names for the RC-04 documents and rejection reasons (M-01, M-02).
String docLabel(AppLocalizations l10n, DocType t) => switch (t) {
  DocType.idFront => l10n.docIdFront,
  DocType.idBack => l10n.docIdBack,
  DocType.drivingLicence => l10n.docLicence,
  DocType.selfie => l10n.docSelfie,
  DocType.experienceProof => l10n.docExperience,
};

String rejectionLabel(AppLocalizations l10n, RejectionCode c) => switch (c) {
  RejectionCode.unreadableBlurry => l10n.rejectUnreadable,
  RejectionCode.expired => l10n.rejectExpired,
  RejectionCode.nameMismatch => l10n.rejectNameMismatch,
  RejectionCode.faceMismatch => l10n.rejectFaceMismatch,
  RejectionCode.suspectedTampering => l10n.rejectTampering,
  RejectionCode.duplicateDocument => l10n.rejectDuplicate,
  RejectionCode.missingDocument => l10n.rejectMissing,
  RejectionCode.other => l10n.rejectOther,
};
