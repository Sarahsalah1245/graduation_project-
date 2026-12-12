import 'dart:convert';

import 'package:fenak_app/app.dart';
import 'package:fenak_app/core/locale/locale_controller.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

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

/// [settle] is false for screens with endless animations (the style guide's loading spinner).
Future<LocaleController> pumpScreen(
  WidgetTester tester,
  Widget screen, {
  Locale locale = LocaleController.arabic,
  bool settle = true,
}) async {
  final controller = LocaleController(locale);
  await tester.pumpWidget(
    ChangeNotifierProvider.value(
      value: controller,
      child: FenakApp(home: screen),
    ),
  );
  if (settle) {
    await tester.pumpAndSettle();
  } else {
    await tester.pump(const Duration(milliseconds: 500));
  }
  return controller;
}
