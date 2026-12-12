import 'dart:ui' show Color;

/// Fenak design tokens. The only place colours and sizes are defined.
///
/// Values come from the Figma variables (file 8LRJr1CFforcN0jiD9GtHL, `--fenak-*`)
/// and the "Brand & Foundations" frame (node 2:10). Screens use these tokens through
/// the theme and the shared widgets in `core/widgets/`, never raw values.
abstract final class FenakColors {
  // Brand (action-primary family).
  static const Color primary = Color(0xFF087F5B); // --fenak-action-primary
  static const Color primaryPressed = Color(0xFF066A4B);
  static const Color brandSubtle = Color(0xFFE6F4EE); // --fenak-bg-brand-subtle

  // Neutrals.
  static const Color background = Color(0xFFF7F9F8); // --fenak-bg-default
  static const Color surface = Color(0xFFFFFFFF); // --fenak-bg-surface
  static const Color surfaceSubtle = Color(0xFFEEF2EF); // --fenak-bg-subtle (disabled fills)
  static const Color border = Color(0xFFDCE4DF); // --fenak-border-default
  static const Color textPrimary = Color(0xFF17211D); // --fenak-text-primary
  static const Color textSecondary = Color(0xFF65736C); // --fenak-text-secondary
  static const Color textOnBrand = Color(0xFFFFFFFF); // --fenak-text-on-brand

  // Status. Emergency red is reserved for emergency and critical-danger states only.
  static const Color emergency = Color(0xFFD92D20); // --fenak-status-emergency
  static const Color warning = Color(0xFFB54708); // --fenak-status-warning
  static const Color info = Color(0xFF175CD3); // --fenak-status-info
  static const Color success = primary; // Figma "Success" badge uses the brand green

  // Dark theme starting tokens (Foundations frame). Dark mode is optional (Master Prompt §7).
  static const Color darkBackground = Color(0xFF101916);
  static const Color darkSurface = Color(0xFF18231F);
  static const Color darkElevated = Color(0xFF202D27);
  static const Color darkText = Color(0xFFF1F5F2);
  static const Color darkTextSecondary = Color(0xFFB0BDB5);
}

/// Spacing scale: 4 · 8 · 12 · 16 · 24 · 32 px.
abstract final class FenakSpacing {
  static const double xs = 4;
  static const double sm = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 24;
  static const double xxl = 32;
}

/// Corner radii: 8 · 12 · 16 · 24 px, plus fully rounded pills.
abstract final class FenakRadius {
  static const double sm = 8;
  static const double md = 12; // --fenak-radius-md
  static const double lg = 16; // --fenak-radius-lg
  static const double xl = 24;
  static const double full = 999; // --fenak-radius-full
}

/// Elevation. The Figma components use borders instead of shadows; elevation is kept low.
abstract final class FenakElevation {
  static const double none = 0;
  static const double low = 1;
  static const double dialog = 3;
}

/// Component sizes from the Figma component library (page 2:3).
abstract final class FenakSizes {
  static const double minTouchTarget = 48; // touch targets 48 – 56 px
  static const double buttonSmall = 40;
  static const double buttonMedium = 48;
  static const double buttonLarge = 56;
  static const double inputHeight = 52;
  static const double emergencyButton = 56; // large and one-hand reachable (NFR-008)
  static const double bottomNavHeight = 64;
  static const double bottomNavItemWidth = 82;
  static const double borderThin = 1;
  static const double borderFocus = 2;
  static const double navIndicator = 6;
  static const double accentDot = 12;
  static const double unreadDot = 7;
  static const double mapPreviewHeight = 184;
  static const double serviceTileHeight = 112;
  static const double contentMaxWidth = 480;
}
