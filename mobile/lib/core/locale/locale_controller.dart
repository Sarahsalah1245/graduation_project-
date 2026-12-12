import 'package:flutter/widgets.dart';

/// App language. Arabic (RTL) is the default (NFR-010); the user can switch at any time.
/// Persisting the choice and sending it as `x-lang` arrive with the API client in sprint S2.
class LocaleController extends ChangeNotifier {
  LocaleController([Locale initial = arabic]) : _locale = initial;

  static const Locale arabic = Locale('ar');
  static const Locale english = Locale('en');
  static const List<Locale> supported = [arabic, english];

  Locale _locale;
  Locale get locale => _locale;
  bool get isArabic => _locale.languageCode == 'ar';

  void setLocale(Locale locale) {
    if (locale.languageCode == _locale.languageCode) return;
    _locale = locale;
    notifyListeners();
  }

  void toggle() => setLocale(isArabic ? english : arabic);
}
