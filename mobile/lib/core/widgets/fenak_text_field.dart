import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../theme/fenak_tokens.dart';

/// Labelled input from Figma component 9:52 (Default / Focused / Error / Disabled).
/// Visual states come from the theme's InputDecorationTheme.
class FenakTextField extends StatelessWidget {
  const FenakTextField({
    super.key,
    required this.label,
    this.hint,
    this.controller,
    this.errorText,
    this.enabled = true,
    this.obscureText = false,
    this.keyboardType,
    this.textInputAction,
    this.inputFormatters,
    this.onChanged,
    this.onSubmitted,
    this.suffix,
    this.textDirection,
    this.autofillHints,
    this.fieldKey,
  });

  final String label;
  final String? hint;
  final TextEditingController? controller;
  final String? errorText;
  final bool enabled;
  final bool obscureText;
  final TextInputType? keyboardType;
  final TextInputAction? textInputAction;
  final List<TextInputFormatter>? inputFormatters;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final Widget? suffix;

  /// Phone numbers and passwords are always typed left-to-right, even in Arabic.
  final TextDirection? textDirection;
  final Iterable<String>? autofillHints;
  final Key? fieldKey;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(label, style: theme.textTheme.labelMedium),
        const SizedBox(height: FenakSpacing.sm),
        TextField(
          key: fieldKey,
          controller: controller,
          enabled: enabled,
          obscureText: obscureText,
          keyboardType: keyboardType,
          textInputAction: textInputAction,
          inputFormatters: inputFormatters,
          onChanged: onChanged,
          onSubmitted: onSubmitted,
          textDirection: textDirection,
          autofillHints: autofillHints,
          style: theme.textTheme.bodyMedium,
          decoration: InputDecoration(
            hintText: hint,
            hintTextDirection: textDirection,
            errorText: errorText,
            errorMaxLines: 2,
            suffixIcon: suffix,
            fillColor: enabled ? FenakColors.surface : FenakColors.surfaceSubtle,
            constraints: const BoxConstraints(minHeight: FenakSizes.inputHeight),
          ),
        ),
      ],
    );
  }
}
