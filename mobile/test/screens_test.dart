import 'package:fenak_app/core/locale/locale_controller.dart';
import 'package:fenak_app/core/theme/fenak_tokens.dart';
import 'package:fenak_app/core/widgets/emergency_button.dart';
import 'package:fenak_app/features/auth/login_screen.dart';
import 'package:fenak_app/features/customer/home/customer_home_screen.dart';
import 'package:fenak_app/features/design_preview/design_preview_menu.dart';
import 'package:fenak_app/features/design_preview/style_guide_screen.dart';
import 'package:fenak_app/features/onboarding/language_screen.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter/rendering.dart';
import 'package:material_ui/material_ui.dart';

import 'helpers/pump_app.dart';

void main() {
  // Real Cairo / Inter metrics, so layout checks (overflow, cut-off labels) match the phone.
  setUpAll(loadAppFonts);

  testWidgets('Arabic is the default and lays out right-to-left', (tester) async {
    usePhoneSize(tester);
    await pumpScreen(tester, const CustomerHomeScreen());
    expect(Directionality.of(tester.element(find.byType(CustomerHomeScreen))), TextDirection.rtl);
    expect(find.text('مساعدة طارئة على الطريق'), findsOneWidget);
  });

  testWidgets('English lays out left-to-right', (tester) async {
    usePhoneSize(tester);
    await pumpScreen(tester, const CustomerHomeScreen(), locale: LocaleController.english);
    expect(Directionality.of(tester.element(find.byType(CustomerHomeScreen))), TextDirection.ltr);
    expect(find.text('Roadside emergency help'), findsOneWidget);
  });

  testWidgets('G-01 switches the language live', (tester) async {
    usePhoneSize(tester);
    final controller = await pumpScreen(tester, const LanguageScreen());
    await tester.tap(find.byKey(const Key('lang-en')));
    await tester.pumpAndSettle();
    expect(controller.isArabic, isFalse);
    expect(find.text('Choose your language'), findsOneWidget);
  });

  testWidgets('C-01 emergency asks for confirmation and cancel sends nothing', (tester) async {
    usePhoneSize(tester);
    await pumpScreen(tester, const CustomerHomeScreen(), locale: LocaleController.english);
    await tester.tap(find.text('Roadside emergency help'));
    await tester.pumpAndSettle();
    expect(find.text('Send an emergency request?'), findsOneWidget);
    await tester.tap(find.text('Cancel'));
    await tester.pumpAndSettle();
    expect(find.text('Send an emergency request?'), findsNothing);
    expect(find.text('Design preview: no request was sent.'), findsNothing);
  });

  testWidgets('C-01 shows the four IA-01 customer tabs and a labelled, not-live map', (tester) async {
    usePhoneSize(tester);
    await pumpScreen(tester, const CustomerHomeScreen(), locale: LocaleController.english);
    for (final tab in ['Home', 'My requests', 'Parts', 'Account']) {
      expect(find.text(tab), findsOneWidget, reason: tab);
    }
    expect(find.textContaining('not a live map'), findsOneWidget);
    expect(find.bySemanticsLabel(RegExp('not a live map')), findsOneWidget);
  });

  testWidgets('G-05 shows field errors in Arabic and the DEV OTP banner', (tester) async {
    usePhoneSize(tester);
    await pumpScreen(tester, const LoginScreen());
    expect(find.textContaining('DEV OTP'), findsOneWidget);
    await tester.tap(find.byKey(const Key('login-submit')));
    await tester.pumpAndSettle();
    expect(find.text('اكتب رقم موبايلك.'), findsOneWidget);
    expect(find.text('اكتب كلمة المرور.'), findsOneWidget);
  });

  testWidgets('tap targets meet the 48 px guideline', (tester) async {
    usePhoneSize(tester);
    for (final screen in const [CustomerHomeScreen(), LoginScreen(), LanguageScreen()]) {
      await pumpScreen(tester, screen);
      await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
      await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
    }
  });

  testWidgets('style guide and preview menu render in both languages', (tester) async {
    usePhoneSize(tester);
    for (final locale in LocaleController.supported) {
      await pumpScreen(tester, const StyleGuideScreen(), locale: locale, settle: false);
      expect(tester.takeException(), isNull);
      await pumpScreen(tester, const DesignPreviewMenu(), locale: locale);
      expect(tester.takeException(), isNull);
    }
  });

  testWidgets('no overflow at large text scale (1.5x) in Arabic', (tester) async {
    usePhoneSize(tester);
    tester.platformDispatcher.textScaleFactorTestValue = 1.5;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    for (final screen in const [CustomerHomeScreen(), LoginScreen(), LanguageScreen()]) {
      await pumpScreen(tester, screen);
      expect(tester.takeException(), isNull);
    }
  });

  for (final scale in [1.0, 1.3, 1.6]) {
    testWidgets('emergency dialog labels are never cut off (text scale $scale)', (tester) async {
      usePhoneSize(tester);
      tester.platformDispatcher.textScaleFactorTestValue = scale;
      addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
      for (final locale in LocaleController.supported) {
        await pumpScreen(tester, const CustomerHomeScreen(), locale: locale);
        await tester.tap(find.byType(EmergencyButton));
        await tester.pumpAndSettle();
        final label = locale.languageCode == 'ar' ? 'إرسال الطلب' : 'Send request';
        final paragraph = tester.renderObject<RenderParagraph>(find.text(label));
        expect(paragraph.didExceedMaxLines, isFalse, reason: '$label at $scale');
        expect(tester.takeException(), isNull);
        Navigator.of(tester.element(find.text(label))).pop();
        await tester.pumpAndSettle();
      }
    });
  }

  test('emergency button is at least 56 px (NFR-008)', () {
    expect(FenakSizes.emergencyButton, greaterThanOrEqualTo(56));
  });
}
