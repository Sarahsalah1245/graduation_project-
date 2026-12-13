import 'package:flutter/widgets.dart';

import '../storage/key_value_store.dart';

/// App language. Arabic (RTL) is the default (NFR-010); the user can switch at any time.
/// The choice is kept on the device and sent as `x-lang` with every request.
class LocaleController extends ChangeNotifier {
  LocaleController([Locale initial = arabic, this.store]) : _locale = initial;

  static const Locale arabic = Locale('ar');
  static const Locale english = Locale('en');
  static const List<Locale> supported = [arabic, english];

  final KeyValueStore? store;

  Locale _locale;
  Locale get locale => _locale;
  bool get isArabic => _locale.languageCode == 'ar';
  String get code => _locale.languageCode;

  /// Reads the saved choice (if any) at start-up.
  Future<void> load() async {
    final saved = await store?.read(StoreKeys.language);
    if (saved == 'en' || saved == 'ar') {
      _locale = Locale(saved!);
      notifyListeners();
    }
  }

  void setLocale(Locale locale) {
    store?.write(StoreKeys.language, locale.languageCode);
    if (locale.languageCode == _locale.languageCode) return;
    _locale = locale;
    notifyListeners();
  }

  void toggle() => setLocale(isArabic ? english : arabic);
}
