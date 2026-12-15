import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/api/api_exception.dart';
import '../../core/app_services.dart';
import '../../core/auth/auth_models.dart' as auth;
import '../../core/auth/session_controller.dart';
import '../../core/routing/routes.dart';
import '../../core/verification/verification_models.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';
import '../auth/auth_widgets.dart';
import '../mechanic/verification_labels.dart';

/// Full-screen message with an optional main action and a log-out action, for the gated states.
class _GateScaffold extends StatelessWidget {
  const _GateScaffold({
    super.key,
    required this.icon,
    required this.title,
    required this.body,
    this.note,
    this.actionLabel,
    this.onAction,
    this.showLogout = true,
    this.noteColor = FenakColors.info,
  });

  final IconData icon;
  final String title;
  final String body;
  final String? note;
  final String? actionLabel;
  final VoidCallback? onAction;
  final bool showLogout;
  final Color noteColor;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: FenakSizes.contentMaxWidth),
            child: ListView(
              shrinkWrap: true,
              padding: const EdgeInsets.all(FenakSpacing.xl),
              children: [
                MessageView(icon: icon, title: title, body: body, actionLabel: actionLabel, onAction: onAction),
                if (note != null) ...[
                  const SizedBox(height: FenakSpacing.md),
                  InfoBanner(message: note!, icon: Icons.schedule_rounded, color: noteColor),
                ],
                if (showLogout) ...[
                  const SizedBox(height: FenakSpacing.xl),
                  FenakButton(
                    key: const Key('gate-logout'),
                    label: l10n.logout,
                    icon: Icons.logout_rounded,
                    variant: FenakButtonVariant.secondary,
                    size: FenakButtonSize.large,
                    onPressed: context.read<SessionController>().logout,
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Start-up: tokens are read and the profile loaded (the native splash shows before this).
class StartingScreen extends StatelessWidget {
  const StartingScreen({super.key});

  @override
  Widget build(BuildContext context) => const Scaffold(body: Center(child: CircularProgressIndicator()));
}

/// M-01 (IA-01, S4 task 2): the one screen a pending or rejected mechanic sees until verified. It shows
/// the verification state from `GET /v1/mechanic/status`: documents still to upload (→ M-02), "Documents
/// under review" (TC-VER-007), or Rejected with the RC-04 reason, the documents to upload again and the
/// resubmissions left; locked when the admin suspects tampering or a duplicate. It reloads when the app
/// comes back to the front, so an approval moves the mechanic to the job tabs (push arrives with S7).
class MechanicGateScreen extends StatefulWidget {
  const MechanicGateScreen({super.key});

  @override
  State<MechanicGateScreen> createState() => _MechanicGateScreenState();
}

class _MechanicGateScreenState extends State<MechanicGateScreen> with WidgetsBindingObserver {
  VerificationStatus? _status;
  ApiException? _error;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _load();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _load();
  }

  Future<void> _load() async {
    final services = context.read<AppServices>();
    setState(() => _loading = true);
    try {
      final s = await services.verification.status();
      if (!mounted) return;
      setState(() {
        _status = s;
        _error = null;
      });
      // A decision changes the profile, and with it the role gate (verified → M-03 tabs).
      final profile = services.session.profile;
      final profileState = switch (s.state) {
        VerificationState.verified => auth.VerificationStatus.verified,
        VerificationState.rejected => auth.VerificationStatus.rejected,
        VerificationState.pending => auth.VerificationStatus.pending,
      };
      if (profile != null && profile.verificationStatus != profileState) await services.session.reloadProfile();
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openDocuments() async {
    final sent = await context.push<bool>(Routes.mechanicDocuments);
    if (!mounted) return;
    if (sent == true) {
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(AppLocalizations.of(context).docsSent)));
    }
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final s = _status;
    if (s == null) {
      if (_loading) return const StartingScreen();
      // The status could not be loaded: fall back to the profile's state, with a retry.
      final p = context.watch<SessionController>().profile;
      final rejected = p?.verificationStatus == auth.VerificationStatus.rejected;
      return _GateScaffold(
        icon: rejected ? Icons.assignment_late_outlined : Icons.hourglass_top_rounded,
        title: rejected ? l10n.mechanicRejectedTitle : l10n.mechanicPendingTitle,
        body: _error == null ? l10n.errorBody : errorText(l10n, _error!),
        actionLabel: l10n.retry,
        onAction: _load,
      );
    }
    if (s.notSubmitted) {
      return _GateScaffold(
        key: const Key('gate-start'),
        icon: Icons.badge_outlined,
        title: l10n.verifyStartTitle,
        body: l10n.verifyStartBody,
        actionLabel: l10n.verifyUploadAction,
        onAction: _openDocuments,
      );
    }
    if (s.underReview || s.state == VerificationState.verified) {
      return _GateScaffold(
        key: const Key('gate-review'),
        icon: Icons.hourglass_top_rounded,
        title: l10n.mechanicPendingTitle,
        body: l10n.verifyReviewBody,
        actionLabel: l10n.verifyCheckAgain,
        onAction: _load,
      );
    }
    // Rejected (RC-04)
    final code = s.rejectionCode;
    final lines = [
      if (code != null) l10n.mechanicRejectedReason(rejectionLabel(l10n, code)),
      if (s.rejectionReason case final note? when note.isNotEmpty)
        code == null ? l10n.mechanicRejectedReason(note) : '“$note”',
      if (s.failedDocTypes.isNotEmpty)
        l10n.verifyReuploadList(s.failedDocTypes.map((t) => docLabel(l10n, t)).join('، ')),
    ];
    return _GateScaffold(
      key: const Key('gate-rejected'),
      icon: s.resubmissionLocked ? Icons.lock_clock_outlined : Icons.assignment_late_outlined,
      title: l10n.mechanicRejectedTitle,
      body: lines.isEmpty ? l10n.errorBody : lines.join('\n'),
      actionLabel: s.canResubmit ? l10n.verifyResubmitAction : null,
      onAction: s.canResubmit ? _openDocuments : null,
      note: s.resubmissionLocked
          ? l10n.verifyLocked
          : s.resubmissionsLeft > 0
          ? l10n.verifyAttemptsLeft(s.resubmissionsLeft)
          : l10n.verifyNoAttemptsLeft,
      noteColor: s.resubmissionLocked || s.resubmissionsLeft == 0 ? FenakColors.warning : FenakColors.info,
    );
  }
}

/// GAP-29: the server refused this app version (426 UPDATE_REQUIRED). Blocking.
class UpdateRequiredScreen extends StatelessWidget {
  const UpdateRequiredScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return _GateScaffold(
      icon: Icons.system_update_rounded,
      title: l10n.updateTitle,
      body: l10n.updateBody,
      showLogout: false,
    );
  }
}

/// Signed in, but the profile could not be loaded (offline or server down).
class UnreachableScreen extends StatelessWidget {
  const UnreachableScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return _GateScaffold(
      icon: Icons.cloud_off_rounded,
      title: l10n.errorTitle,
      body: l10n.networkError,
      actionLabel: l10n.retry,
      onAction: context.read<SessionController>().retry,
    );
  }
}
