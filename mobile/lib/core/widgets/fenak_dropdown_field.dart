import 'package:material_ui/material_ui.dart';

import '../theme/fenak_tokens.dart';

/// A labelled pick-one field in the Input Field style (Figma Input Field, Default / Error / Disabled).
/// Used where the value must come from a fixed list (C-16 make, model and year, OQ-17).
class FenakDropdownField<T> extends StatelessWidget {
  const FenakDropdownField({
    super.key,
    required this.label,
    required this.items,
    required this.onChanged,
    this.value,
    this.hint,
    this.errorText,
    this.fieldKey,
    this.itemTextDirection,
  });

  final String label;
  final List<(T, String)> items;

  /// Null disables the field (for example the model until a make is chosen).
  final ValueChanged<T?>? onChanged;
  final T? value;
  final String? hint;
  final String? errorText;
  final Key? fieldKey;

  /// Car makes and models are Latin names: keep them left-to-right inside an Arabic screen.
  final TextDirection? itemTextDirection;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final enabled = onChanged != null;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(label, style: theme.textTheme.labelMedium),
        const SizedBox(height: FenakSpacing.sm),
        DropdownButtonFormField<T>(
          // A new key when the value changes from outside (a new make clears the model).
          key: ValueKey((fieldKey, value)),
          initialValue: value,
          isExpanded: true,
          menuMaxHeight: 420,
          borderRadius: BorderRadius.circular(FenakRadius.md),
          hint: hint == null
              ? null
              : Text(hint!, style: theme.textTheme.bodyMedium!.copyWith(color: FenakColors.textSecondary)),
          items: [
            for (final (v, text) in items)
              DropdownMenuItem<T>(
                value: v,
                child: Text(
                  text,
                  style: theme.textTheme.bodyMedium,
                  textDirection: itemTextDirection,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
          ],
          onChanged: onChanged,
          decoration: InputDecoration(
            errorText: errorText,
            errorMaxLines: 2,
            fillColor: enabled ? FenakColors.surface : FenakColors.surfaceSubtle,
            constraints: const BoxConstraints(minHeight: FenakSizes.inputHeight),
          ),
        ),
      ],
    );
  }
}
