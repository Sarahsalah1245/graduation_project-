import 'package:material_ui/material_ui.dart';

import '../theme/fenak_tokens.dart';

enum FenakButtonSize { small, medium, large }

enum FenakButtonVariant { primary, secondary, emergency }

/// Button from Figma component 9:26 (Small 40 / Medium 48 / Large 56 × Primary / Secondary,
/// Default / Disabled) plus a loading state. Pass `onPressed: null` to disable.
class FenakButton extends StatelessWidget {
  const FenakButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.variant = FenakButtonVariant.primary,
    this.size = FenakButtonSize.medium,
    this.loading = false,
    this.expand = true,
    this.icon,
  });

  final String label;
  final VoidCallback? onPressed;
  final FenakButtonVariant variant;
  final FenakButtonSize size;
  final bool loading;
  final bool expand;
  final IconData? icon;

  double get _height => switch (size) {
    FenakButtonSize.small => FenakSizes.buttonSmall,
    FenakButtonSize.medium => FenakSizes.buttonMedium,
    FenakButtonSize.large => FenakSizes.buttonLarge,
  };

  @override
  Widget build(BuildContext context) {
    final enabled = onPressed != null && !loading;
    final textTheme = Theme.of(context).textTheme;
    final baseText = size == FenakButtonSize.small ? textTheme.labelMedium! : textTheme.labelLarge!;

    final (Color bg, Color fg, BorderSide side) = switch ((enabled || loading, variant)) {
      (false, FenakButtonVariant.secondary) => (
        FenakColors.surfaceSubtle,
        FenakColors.textSecondary,
        const BorderSide(color: FenakColors.border),
      ),
      (false, _) => (FenakColors.surfaceSubtle, FenakColors.textSecondary, BorderSide.none),
      (true, FenakButtonVariant.primary) => (FenakColors.primary, FenakColors.textOnBrand, BorderSide.none),
      (true, FenakButtonVariant.emergency) => (FenakColors.emergency, FenakColors.textOnBrand, BorderSide.none),
      (true, FenakButtonVariant.secondary) => (
        FenakColors.surface,
        FenakColors.textPrimary,
        const BorderSide(color: FenakColors.border),
      ),
    };

    final child = loading
        ? SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2, color: fg))
        : Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (icon != null) ...[Icon(icon, size: 20, color: fg), const SizedBox(width: FenakSpacing.sm)],
              Flexible(
                child: Text(
                  label,
                  style: baseText.copyWith(color: fg),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          );

    final button = Semantics(
      button: true,
      enabled: enabled,
      label: loading ? label : null,
      excludeSemantics: loading,
      child: Material(
        color: bg,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(FenakRadius.md), side: side),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: enabled ? onPressed : null,
          child: Container(
            height: _height,
            padding: EdgeInsets.symmetric(horizontal: size == FenakButtonSize.small ? FenakSpacing.lg : 20),
            alignment: Alignment.center,
            child: child,
          ),
        ),
      ),
    );

    // Small buttons stay at least 48 px tall to tap (touch targets 48 – 56 px).
    final tappable = size == FenakButtonSize.small
        ? ConstrainedBox(
            constraints: const BoxConstraints(minHeight: FenakSizes.minTouchTarget),
            child: Center(widthFactor: 1, child: button),
          )
        : button;

    return expand ? SizedBox(width: double.infinity, child: tappable) : tappable;
  }
}
