import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/auth/auth_models.dart';
import '../../core/auth/session_controller.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';

/// Full-screen message with an optional main action and a log-out action, for the gated states.
class _GateScaffold extends StatelessWidget {
  const _GateScaffold({
    required this.icon,
    required this.title,
    required this.body,
    this.note,
    this.actionLabel,
    this.onAction,
    this.showLogout = true,
  });

  final IconData icon;
  final String title;
  final String body;
  final String? note;
  final String? actionLabel;
  final VoidCallback? onAction;
  final bool showLogout;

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
                  InfoBanner(message: note!, icon: Icons.schedule_rounded, color: FenakColors.info),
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

/// C-16 gate: a customer finishes registration by adding a car (INC-09, BR-10). The form is S3.
class AddVehicleGateScreen extends StatelessWidget {
  const AddVehicleGateScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return _GateScaffold(
      icon: Icons.directions_car_outlined,
      title: l10n.addVehicleTitle,
      body: l10n.addVehicleBody,
      note: l10n.addVehicleSoon,
    );
  }
}

/// M-01 / M-02 gate (IA-01): a pending or rejected mechanic sees one screen until verified. The document
/// upload (M-02) is S4.
class MechanicGateScreen extends StatelessWidget {
  const MechanicGateScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final p = context.watch<SessionController>().profile;
    final rejected = p?.verificationStatus == VerificationStatus.rejected;
    final reason = p?.rejectionReason;
    return _GateScaffold(
      icon: rejected ? Icons.assignment_late_outlined : Icons.hourglass_top_rounded,
      title: rejected ? l10n.mechanicRejectedTitle : l10n.mechanicPendingTitle,
      body: rejected && reason != null && reason.isNotEmpty
          ? l10n.mechanicRejectedReason(reason)
          : l10n.mechanicPendingBody,
      note: l10n.mechanicDocsSoon,
      actionLabel: l10n.retry,
      onAction: context.read<SessionController>().reloadProfile,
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
