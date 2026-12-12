import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'core/locale/locale_controller.dart';
import 'core/theme/fenak_theme.dart';
import 'features/design_preview/design_preview_menu.dart';
import 'l10n/app_localizations.dart';

class FenakApp extends StatelessWidget {
  const FenakApp({super.key, this.home});

  /// Tests pass a single screen; the app opens the design preview until S2 adds routing.
  final Widget? home;

  @override
  Widget build(BuildContext context) {
    final locale = context.watch<LocaleController>().locale;
    return MaterialApp(
      onGenerateTitle: (ctx) => AppLocalizations.of(ctx).appName,
      debugShowCheckedModeBanner: false,
      locale: locale,
      supportedLocales: LocaleController.supported,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      theme: FenakTheme.light(locale),
      home: home ?? const DesignPreviewMenu(),
    );
  }
}
