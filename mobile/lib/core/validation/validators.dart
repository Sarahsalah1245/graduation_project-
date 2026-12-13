/// Client-side checks that mirror the server (the server stays the authority).
abstract final class Validators {
  static final RegExp _egyptMobile = RegExp(r'^01[0125][0-9]{8}$');

  /// Same rule as `business.auth.password.minLength`; the common-password list is checked on the server.
  static const int passwordMinLength = 8;
  static const int passwordMaxLength = 72;
  static const int nameMaxLength = 50;

  /// Converts Arabic-Indic digits to Latin and drops spaces and dashes.
  static String normalisePhone(String raw) {
    const arabicIndic = '٠١٢٣٤٥٦٧٨٩';
    final buffer = StringBuffer();
    for (final ch in raw.split('')) {
      final i = arabicIndic.indexOf(ch);
      if (i >= 0) {
        buffer.write(i);
      } else if (ch != ' ' && ch != '-') {
        buffer.write(ch);
      }
    }
    return buffer.toString();
  }

  static bool isEgyptianMobile(String normalised) => _egyptMobile.hasMatch(normalised);

  static bool isOtp(String code) => RegExp(r'^[0-9]{6}$').hasMatch(normaliseDigits(code));

  /// Arabic-Indic digits to Latin, nothing else removed.
  static String normaliseDigits(String raw) => normalisePhone(raw);
}
