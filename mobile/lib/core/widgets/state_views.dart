import 'package:material_ui/material_ui.dart';

import '../theme/fenak_tokens.dart';
import 'fenak_button.dart';

/// Shared loading / empty / error views and the offline and DEV OTP banners, so every screen
/// shows these states the same way (Master Prompt §7).
class LoadingView extends StatelessWidget {
  const LoadingView({super.key, required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      label: label,
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const CircularProgressIndicator(),
            const SizedBox(height: FenakSpacing.md),
            Text(label, style: Theme.of(context).textTheme.bodySmall),
          ],
        ),
      ),
    );
  }
}

class MessageView extends StatelessWidget {
  const MessageView({
    super.key,
    required this.icon,
    required this.title,
    required this.body,
    this.actionLabel,
    this.onAction,
    this.isError = false,
  });

  final IconData icon;
  final String title;
  final String body;
  final String? actionLabel;
  final VoidCallback? onAction;
  final bool isError;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.all(FenakSpacing.xl),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            padding: const EdgeInsets.all(FenakSpacing.md),
            decoration: BoxDecoration(
              color: isError ? FenakColors.emergency.withValues(alpha: 0.08) : FenakColors.brandSubtle,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, size: 28, color: isError ? FenakColors.emergency : FenakColors.primary),
          ),
          const SizedBox(height: FenakSpacing.md),
          Text(title, style: text.titleSmall, textAlign: TextAlign.center),
          const SizedBox(height: FenakSpacing.xs),
          Text(body, style: text.bodySmall, textAlign: TextAlign.center),
          if (actionLabel != null) ...[
            const SizedBox(height: FenakSpacing.lg),
            FenakButton(
              label: actionLabel!,
              onPressed: onAction,
              variant: FenakButtonVariant.secondary,
              size: FenakButtonSize.small,
              expand: false,
            ),
          ],
        ],
      ),
    );
  }
}

class InfoBanner extends StatelessWidget {
  const InfoBanner({super.key, required this.message, required this.icon, required this.color});

  /// Offline / reconnecting banner.
  const InfoBanner.offline({super.key, required this.message})
    : icon = Icons.cloud_off_rounded,
      color = FenakColors.warning;

  /// Shown on every OTP and Google screen while OTP_MODE=dev (DevOtpService).
  const InfoBanner.devOtp({super.key, required this.message}) : icon = Icons.science_outlined, color = FenakColors.info;

  final String message;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: FenakSpacing.md, vertical: FenakSpacing.sm),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(FenakRadius.sm),
          border: Border.all(color: color.withValues(alpha: 0.4)),
        ),
        child: Row(
          children: [
            Icon(icon, size: 18, color: color),
            const SizedBox(width: FenakSpacing.sm),
            Expanded(
              child: Text(message, style: Theme.of(context).textTheme.labelSmall!.copyWith(color: color)),
            ),
          ],
        ),
      ),
    );
  }
}
