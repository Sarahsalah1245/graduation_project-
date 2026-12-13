import 'dart:convert';

import 'package:fenak_app/app.dart';
import 'package:fenak_app/core/app_services.dart';
import 'package:fenak_app/core/locale/locale_controller.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'fake_backend.dart';

bool _fontsLoaded = false;

/// Loads every font in the FontManifest (Cairo, Inter, Material Icons) so goldens show real glyphs.
Future<void> loadAppFonts() async {
  if (_fontsLoaded) return;
  final manifest = json.decode(await rootBundle.loadString('FontManifest.json')) as List<dynamic>;
  for (final entry in manifest.cast<Map<String, dynamic>>()) {
    final loader = FontLoader(entry['family'] as String);
    for (final font in (entry['fonts'] as List<dynamic>).cast<Map<String, dynamic>>()) {
      loader.addFont(rootBundle.load(font['asset'] as String));
    }
    await loader.load();
  }
  _fontsLoaded = true;
}

/// Phone-sized surface (Galaxy A17 logical size ≈ 390 × 844).
void usePhoneSize(WidgetTester tester, {Size size = const Size(390, 844)}) {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
}

/// Pumps one screen with fake services (no router). [settle] is false for screens with endless
/// animations (the style guide's loading spinner).
Future<LocaleController> pumpScreen(
  WidgetTester tester,
  Widget screen, {
  Locale locale = LocaleController.arabic,
  bool settle = true,
  AppServices? services,
}) async {
  final s = services ?? fakeServices(FakeBackend(), locale: locale);
  await tester.pumpWidget(FenakRoot(services: s, home: screen));
  if (settle) {
    await tester.pumpAndSettle();
  } else {
    await tester.pump(const Duration(milliseconds: 500));
  }
  return s.locale;
}

/// Pumps the whole app with the router, after [AppServices.start] (stored tokens, language).
Future<void> pumpApp(WidgetTester tester, AppServices services) async {
  await tester.pumpWidget(FenakRoot(services: services));
  await tester.runAsync(services.start);
  await tester.pumpAndSettle();
}
