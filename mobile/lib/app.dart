import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'core/app_services.dart';
import 'core/auth/session_controller.dart';
import 'core/locale/locale_controller.dart';
import 'core/routing/app_router.dart';
import 'core/theme/fenak_theme.dart';
import 'l10n/app_localizations.dart';

/// Provides the services, the session and the language to every screen.
class FenakRoot extends StatefulWidget {
  const FenakRoot({super.key, required this.services, this.home});

  final AppServices services;

  /// Tests pass a single screen instead of the router.
  final Widget? home;

  @override
  State<FenakRoot> createState() => _FenakRootState();
}

class _FenakRootState extends State<FenakRoot> {
  GoRouter? _router;

  @override
  void initState() {
    super.initState();
    if (widget.home == null) _router = createRouter(widget.services);
  }

  @override
  void dispose() {
    _router?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider<AppServices>.value(value: widget.services),
        ChangeNotifierProvider<LocaleController>.value(value: widget.services.locale),
        ChangeNotifierProvider<SessionController>.value(value: widget.services.session),
      ],
      child: FenakApp(home: widget.home, router: _router),
    );
  }
}

class FenakApp extends StatelessWidget {
  const FenakApp({super.key, this.home, this.router});

  final Widget? home;
  final GoRouter? router;

  @override
  Widget build(BuildContext context) {
    final locale = context.watch<LocaleController>().locale;
    if (router != null) {
      return MaterialApp.router(
        onGenerateTitle: (ctx) => AppLocalizations.of(ctx).appName,
        debugShowCheckedModeBanner: false,
        locale: locale,
        supportedLocales: LocaleController.supported,
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        theme: FenakTheme.light(locale),
        routerConfig: router,
      );
    }
    return MaterialApp(
      onGenerateTitle: (ctx) => AppLocalizations.of(ctx).appName,
      debugShowCheckedModeBanner: false,
      locale: locale,
      supportedLocales: LocaleController.supported,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      theme: FenakTheme.light(locale),
      home: home,
    );
  }
}
