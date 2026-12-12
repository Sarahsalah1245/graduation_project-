@Tags(['golden'])
library;

import 'package:fenak_app/core/locale/locale_controller.dart';
import 'package:fenak_app/features/auth/login_screen.dart';
import 'package:fenak_app/features/customer/home/customer_home_screen.dart';
import 'package:fenak_app/features/design_preview/style_guide_screen.dart';
import 'package:fenak_app/features/onboarding/language_screen.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'helpers/pump_app.dart';

void main() {
  setUpAll(loadAppFonts);

  final screens = <String, Widget>{
    'g01_language': const LanguageScreen(),
    'g05_login': const LoginScreen(),
    'c01_home': const CustomerHomeScreen(),
  };

  for (final locale in LocaleController.supported) {
    for (final MapEntry(key: name, value: screen) in screens.entries) {
      testWidgets('$name ${locale.languageCode}', (tester) async {
        usePhoneSize(tester);
        await pumpScreen(tester, screen, locale: locale);
        await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/${name}_${locale.languageCode}.png'));
      });
    }
    testWidgets('style_guide ${locale.languageCode}', (tester) async {
      usePhoneSize(tester, size: const Size(390, 3600));
      await pumpScreen(tester, const StyleGuideScreen(), locale: locale, settle: false);
      await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/style_guide_${locale.languageCode}.png'));
    });
  }
}
