import 'package:material_ui/material_ui.dart';

import 'fenak_tokens.dart';

/// Type scale taken from the Figma frames (C-01, components page).
///
/// Arabic uses Cairo, English uses Inter (Master Prompt §7). Each family falls back to the
/// other so mixed text (e.g. the "Fenak" wordmark inside Arabic) always has real glyphs.
abstract final class FenakTypography {
  static const String arabicFamily = 'Cairo';
  static const String latinFamily = 'Inter';

  static String familyFor(Locale locale) => locale.languageCode == 'ar' ? arabicFamily : latinFamily;

  static List<String> fallbackFor(Locale locale) =>
      locale.languageCode == 'ar' ? const [latinFamily] : const [arabicFamily];

  static const FontWeight regular = FontWeight.w400;
  static const FontWeight semiBold = FontWeight.w600;
  static const FontWeight bold = FontWeight.w700;

  static TextTheme textTheme(Locale locale) {
    final family = familyFor(locale);
    final fallback = fallbackFor(locale);
    TextStyle style(double size, FontWeight weight, Color color) => TextStyle(
      fontFamily: family,
      fontFamilyFallback: fallback,
      fontSize: size,
      fontWeight: weight,
      color: color,
      height: 1.4,
      // Figma uses normal tracking; extra letter spacing also breaks Arabic letter joins.
      letterSpacing: 0,
    );

    return TextTheme(
      headlineSmall: style(24, bold, FenakColors.textPrimary), // brand wordmark / page title
      titleLarge: style(20, bold, FenakColors.textPrimary), // greeting, dialog title
      titleMedium: style(17, bold, FenakColors.textPrimary), // section title ("Choose a service")
      titleSmall: style(15, semiBold, FenakColors.textPrimary), // tile title, emergency label
      bodyLarge: style(16, regular, FenakColors.textPrimary),
      bodyMedium: style(14, regular, FenakColors.textPrimary), // field text, dialog body
      bodySmall: style(13, regular, FenakColors.textSecondary), // subtitles
      labelLarge: style(16, semiBold, FenakColors.textPrimary), // medium / large buttons
      labelMedium: style(14, semiBold, FenakColors.textPrimary), // small buttons, field labels
      labelSmall: style(12, semiBold, FenakColors.textPrimary), // badges, chips, links
    );
  }

  /// 11 px caption used by tile subtitles and bottom-navigation labels.
  static TextStyle caption(BuildContext context) => Theme.of(context).textTheme.bodySmall!.copyWith(fontSize: 11);
}
