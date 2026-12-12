import 'package:material_ui/material_ui.dart';

import '../theme/fenak_tokens.dart';
import 'fenak_button.dart';

/// Confirmation dialog (Figma 9:101, Standard / Emergency). Visual pattern only: the backend
/// still validates every request. Returns true when the user confirms.
Future<bool> showFenakConfirmation(
  BuildContext context, {
  required String title,
  required String body,
  required String confirmLabel,
  required String cancelLabel,
  bool emergency = false,
}) async {
  final result = await showDialog<bool>(
    context: context,
    builder: (ctx) => FenakConfirmationDialog(
      title: title,
      body: body,
      confirmLabel: confirmLabel,
      cancelLabel: cancelLabel,
      emergency: emergency,
      onCancel: () => Navigator.of(ctx).pop(false),
      onConfirm: () => Navigator.of(ctx).pop(true),
    ),
  );
  return result ?? false;
}

class FenakConfirmationDialog extends StatelessWidget {
  const FenakConfirmationDialog({
    super.key,
    required this.title,
    required this.body,
    required this.confirmLabel,
    required this.cancelLabel,
    required this.onConfirm,
    required this.onCancel,
    this.emergency = false,
  });

  final String title;
  final String body;
  final String confirmLabel;
  final String cancelLabel;
  final VoidCallback onConfirm;
  final VoidCallback onCancel;
  final bool emergency;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Dialog(
      insetPadding: const EdgeInsets.all(FenakSpacing.xl),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 360),
        child: Padding(
          padding: const EdgeInsetsDirectional.fromSTEB(FenakSpacing.xl, FenakSpacing.xl, FenakSpacing.xl, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (emergency) ...[
                const Icon(Icons.warning_amber_rounded, color: FenakColors.emergency, size: 28),
                const SizedBox(height: FenakSpacing.sm),
              ],
              Semantics(header: true, child: Text(title, style: theme.dialogTheme.titleTextStyle)),
              const SizedBox(height: FenakSpacing.md),
              Text(body, style: theme.dialogTheme.contentTextStyle),
              const SizedBox(height: FenakSpacing.xl),
              Row(
                children: [
                  Expanded(
                    child: FenakButton(label: cancelLabel, onPressed: onCancel, variant: FenakButtonVariant.secondary),
                  ),
                  const SizedBox(width: FenakSpacing.sm),
                  Expanded(
                    child: FenakButton(
                      label: confirmLabel,
                      onPressed: onConfirm,
                      variant: emergency ? FenakButtonVariant.emergency : FenakButtonVariant.primary,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
