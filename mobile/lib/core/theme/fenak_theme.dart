import 'package:material_ui/material_ui.dart';

import 'fenak_tokens.dart';
import 'fenak_typography.dart';

/// Material 3 light theme built only from the Fenak tokens. Light is the default (Master Prompt §7);
/// a dark theme is optional and not built yet.
abstract final class FenakTheme {
  static ThemeData light(Locale locale) {
    final text = FenakTypography.textTheme(locale);
    const scheme = ColorScheme(
      brightness: Brightness.light,
      primary: FenakColors.primary,
      onPrimary: FenakColors.textOnBrand,
      primaryContainer: FenakColors.brandSubtle,
      onPrimaryContainer: FenakColors.primaryPressed,
      secondary: FenakColors.primaryPressed,
      onSecondary: FenakColors.textOnBrand,
      error: FenakColors.emergency, // critical danger and validation errors only
      onError: FenakColors.textOnBrand,
      surface: FenakColors.surface,
      onSurface: FenakColors.textPrimary,
      onSurfaceVariant: FenakColors.textSecondary,
      surfaceContainerHighest: FenakColors.surfaceSubtle,
      outline: FenakColors.border,
      outlineVariant: FenakColors.border,
    );

    final fieldBorder = OutlineInputBorder(
      borderRadius: BorderRadius.circular(FenakRadius.md),
      borderSide: const BorderSide(color: FenakColors.border, width: FenakSizes.borderThin),
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: FenakColors.background,
      fontFamily: FenakTypography.familyFor(locale),
      fontFamilyFallback: FenakTypography.fallbackFor(locale),
      textTheme: text,
      materialTapTargetSize: MaterialTapTargetSize.padded,
      visualDensity: VisualDensity.standard,
      appBarTheme: AppBarTheme(
        backgroundColor: FenakColors.background,
        foregroundColor: FenakColors.textPrimary,
        elevation: FenakElevation.none,
        scrolledUnderElevation: FenakElevation.low,
        centerTitle: false,
        titleTextStyle: text.titleMedium,
      ),
      dividerTheme: const DividerThemeData(color: FenakColors.border, thickness: FenakSizes.borderThin),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: FenakColors.surface,
        hintStyle: text.bodyMedium!.copyWith(color: FenakColors.textSecondary),
        errorStyle: text.bodySmall!.copyWith(color: FenakColors.emergency),
        contentPadding: const EdgeInsets.symmetric(horizontal: FenakSpacing.lg, vertical: FenakSpacing.md),
        border: fieldBorder,
        enabledBorder: fieldBorder,
        disabledBorder: fieldBorder,
        focusedBorder: fieldBorder.copyWith(
          borderSide: const BorderSide(color: FenakColors.primary, width: FenakSizes.borderFocus),
        ),
        errorBorder: fieldBorder.copyWith(
          borderSide: const BorderSide(color: FenakColors.emergency, width: FenakSizes.borderFocus),
        ),
        focusedErrorBorder: fieldBorder.copyWith(
          borderSide: const BorderSide(color: FenakColors.emergency, width: FenakSizes.borderFocus),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: FenakColors.textPrimary,
        contentTextStyle: text.bodyMedium!.copyWith(color: FenakColors.textOnBrand),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(FenakRadius.md)),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: FenakColors.surface,
        elevation: FenakElevation.dialog,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(FenakRadius.lg),
          side: const BorderSide(color: FenakColors.border),
        ),
        titleTextStyle: text.titleLarge!.copyWith(fontWeight: FenakTypography.semiBold),
        contentTextStyle: text.bodyMedium!.copyWith(color: FenakColors.textSecondary),
      ),
      progressIndicatorTheme: const ProgressIndicatorThemeData(color: FenakColors.primary),
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.selected) ? FenakColors.textOnBrand : FenakColors.textSecondary,
        ),
        trackColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.selected) ? FenakColors.primary : FenakColors.surfaceSubtle,
        ),
      ),
    );
  }
}
