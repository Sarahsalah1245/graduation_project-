import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_services.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/verification/verification_models.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';
import '../auth/auth_widgets.dart';
import 'verification_labels.dart';
import 'verification_view_model.dart';

/// M-02 document upload (S4 task 1, RC-04, no Figma frame). The mechanic chooses the national ID (front and
/// back) or a driving licence, takes a live selfie after its own consent, may add a proof of experience,
/// and sends the set for review. Each file uploads with progress and can be retried; "Send for review"
/// stays disabled until every required document is uploaded (TC-VER-003). After a rejection only the
/// documents the admin marked must be taken again. Pops with `true` when the documents were sent.
class DocumentsScreen extends StatelessWidget {
  const DocumentsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final services = context.read<AppServices>();
    return ChangeNotifierProvider(
      create: (_) => VerificationViewModel(api: services.verification, picker: services.documents)..load(),
      child: const _DocumentsView(),
    );
  }
}

class _DocumentsView extends StatelessWidget {
  const _DocumentsView();

  Future<void> _take(BuildContext context, DocType type, {bool fromGallery = false}) async {
    final vm = context.read<VerificationViewModel>();
    final l10n = AppLocalizations.of(context);
    if (type == DocType.selfie && vm.needsSelfieConsent) {
      final agreed = await showFenakConfirmation(
        context,
        title: l10n.selfieConsentTitle,
        body: l10n.selfieConsentBody,
        confirmLabel: l10n.selfieConsentAgree,
        cancelLabel: l10n.cancel,
      );
      if (!agreed || !await vm.acceptSelfieConsent()) return;
    }
    if (type == DocType.experienceProof) {
      await vm.pickProof();
    } else {
      await vm.take(type, fromGallery: fromGallery);
    }
  }

  Future<void> _submit(BuildContext context) async {
    final vm = context.read<VerificationViewModel>();
    final l10n = AppLocalizations.of(context);
    final ok = await showFenakConfirmation(
      context,
      title: l10n.docsSubmitConfirmTitle,
      body: l10n.docsSubmitConfirmBody,
      confirmLabel: l10n.docsSubmit,
      cancelLabel: l10n.cancel,
    );
    if (!ok || !context.mounted) return;
    if (await vm.submit() && context.mounted) context.pop(true);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final vm = context.watch<VerificationViewModel>();
    final s = vm.status;
    final text = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(title: Text(l10n.docsTitle)),
      body: SafeArea(
        child: s == null
            ? (vm.loading
                  ? const Center(child: CircularProgressIndicator())
                  : MessageView(
                      icon: Icons.cloud_off_rounded,
                      title: l10n.errorTitle,
                      body: vm.loadError == null ? l10n.errorBody : errorText(l10n, vm.loadError!),
                      actionLabel: l10n.retry,
                      onAction: vm.load,
                    ))
            : Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: FenakSizes.contentMaxWidth),
                  // A short list (at most 7 tiles): built in full, so "Send" exists without scrolling first.
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(FenakSpacing.lg),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(l10n.docsIntro, style: text.bodyMedium),
                        const SizedBox(height: FenakSpacing.md),
                        if (s.reuploadNeeded.isNotEmpty) ...[
                          InfoBanner(
                            key: const Key('docs-reupload'),
                            message: l10n.verifyReuploadList(s.reuploadNeeded.map((t) => docLabel(l10n, t)).join('، ')),
                            icon: Icons.restart_alt_rounded,
                            color: FenakColors.warning,
                          ),
                          const SizedBox(height: FenakSpacing.md),
                        ],
                        if (vm.loadError != null) ...[FormErrorBanner(message: errorText(l10n, vm.loadError!))],
                        Text(l10n.docsIdentityLabel, style: text.titleSmall),
                        const SizedBox(height: FenakSpacing.sm),
                        SegmentedButton<IdentityOption>(
                          key: const Key('docs-identity'),
                          segments: [
                            ButtonSegment(value: IdentityOption.idCard, label: Text(l10n.docsIdCard)),
                            ButtonSegment(value: IdentityOption.licence, label: Text(l10n.docsLicence)),
                          ],
                          selected: {vm.identity},
                          onSelectionChanged: vm.busy || !s.canUpload ? null : (v) => vm.identity = v.first,
                        ),
                        const SizedBox(height: FenakSpacing.md),
                        for (final t in vm.required)
                          _DocTile(
                            type: t,
                            onTake: (g) => _take(context, t, fromGallery: g),
                          ),
                        for (final t in VerificationViewModel.optional)
                          _DocTile(
                            type: t,
                            optional: true,
                            onTake: (g) => _take(context, t, fromGallery: g),
                          ),
                        const SizedBox(height: FenakSpacing.md),
                        FormErrorBanner(message: vm.submitError == null ? null : errorText(l10n, vm.submitError!)),
                        FenakButton(
                          key: const Key('docs-submit'),
                          label: l10n.docsSubmit,
                          icon: Icons.send_rounded,
                          size: FenakButtonSize.large,
                          loading: vm.submitting,
                          onPressed: vm.canSubmit ? () => _submit(context) : null,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
      ),
    );
  }
}

class _DocTile extends StatelessWidget {
  const _DocTile({required this.type, required this.onTake, this.optional = false});

  final DocType type;
  final bool optional;
  final void Function(bool fromGallery) onTake;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final vm = context.watch<VerificationViewModel>();
    final s = vm.status!;
    final up = vm.uploadOf(type);
    final text = Theme.of(context).textTheme;
    final done = vm.isDone(type);
    final reupload = s.reuploadNeeded.contains(type);
    final canChange = s.canUpload && !vm.busy;
    final (String state, Color color, IconData icon) = switch (up.phase) {
      UploadPhase.uploading => (
        l10n.docStateUploading((up.progress * 100).round()),
        FenakColors.info,
        Icons.cloud_upload_outlined,
      ),
      UploadPhase.failed => (
        '${l10n.docStateFailed} ${up.error == null ? '' : errorText(l10n, up.error!)}'.trim(),
        FenakColors.emergency,
        Icons.error_outline_rounded,
      ),
      UploadPhase.idle when reupload => (l10n.docStateReupload, FenakColors.warning, Icons.restart_alt_rounded),
      UploadPhase.idle when done => (l10n.docStateUploaded, FenakColors.success, Icons.check_circle_rounded),
      UploadPhase.idle => (
        optional ? l10n.docsOptional : l10n.docStateMissing,
        FenakColors.textSecondary,
        Icons.radio_button_unchecked,
      ),
    };
    final key = type.wire.toLowerCase();
    return Padding(
      padding: const EdgeInsets.only(bottom: FenakSpacing.md),
      child: FenakCard(
        key: Key('doc-$key'),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(icon, color: color),
                const SizedBox(width: FenakSpacing.md),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(docLabel(l10n, type), style: text.titleSmall),
                      const SizedBox(height: FenakSpacing.xs),
                      Text(
                        state,
                        key: Key('doc-$key-state'),
                        style: text.bodySmall?.copyWith(color: color),
                      ),
                      if (optional) Text(l10n.docsExperienceHint, style: text.bodySmall),
                    ],
                  ),
                ),
              ],
            ),
            if (up.phase == UploadPhase.uploading) ...[
              const SizedBox(height: FenakSpacing.sm),
              LinearProgressIndicator(value: up.progress == 0 ? null : up.progress),
            ],
            if (up.rejected != null) ...[
              const SizedBox(height: FenakSpacing.sm),
              Text(
                switch (up.rejected!) {
                  LocalReject.tooLarge => l10n.docPdfTooLarge,
                  LocalReject.notPdf => l10n.docNotPdf,
                },
                key: Key('doc-$key-rejected'),
                style: text.bodySmall?.copyWith(color: FenakColors.emergency),
              ),
            ],
            if (up.warnings.contains('retake_clearer_photo')) ...[
              const SizedBox(height: FenakSpacing.sm),
              Text(
                l10n.docWarningRetake,
                key: Key('doc-$key-warning'),
                style: text.bodySmall?.copyWith(color: FenakColors.warning),
              ),
            ],
            const SizedBox(height: FenakSpacing.md),
            if (up.phase == UploadPhase.failed)
              FenakButton(
                key: Key('doc-$key-retry'),
                label: l10n.retry,
                icon: Icons.refresh_rounded,
                variant: FenakButtonVariant.secondary,
                onPressed: canChange ? () => vm.retry(type) : null,
              )
            else if (type == DocType.experienceProof)
              FenakButton(
                key: Key('doc-$key-pick'),
                label: done ? l10n.docReplacePdf : l10n.docChoosePdf,
                icon: Icons.picture_as_pdf_outlined,
                variant: done ? FenakButtonVariant.secondary : FenakButtonVariant.primary,
                onPressed: canChange ? () => onTake(false) : null,
              )
            else
              FenakButton(
                key: Key('doc-$key-take'),
                label: done ? l10n.docRetakePhoto : l10n.docTakePhoto,
                icon: Icons.photo_camera_outlined,
                variant: done ? FenakButtonVariant.secondary : FenakButtonVariant.primary,
                onPressed: canChange ? () => onTake(false) : null,
              ),
            if (!type.cameraOnly && type != DocType.experienceProof && up.phase != UploadPhase.failed) ...[
              const SizedBox(height: FenakSpacing.sm),
              FenakButton(
                key: Key('doc-$key-gallery'),
                label: l10n.docChooseGallery,
                icon: Icons.photo_library_outlined,
                variant: FenakButtonVariant.secondary,
                onPressed: canChange ? () => onTake(true) : null,
              ),
            ],
          ],
        ),
      ),
    );
  }
}
