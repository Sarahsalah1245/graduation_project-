import 'package:flutter/foundation.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../features/account/phone_change_screen.dart';
import '../../features/auth/login_screen.dart';
import '../../features/auth/phone_verify_screen.dart';
import '../../features/auth/register_screen.dart';
import '../../features/auth/reset_password_screen.dart';
import '../../features/customer/home/customer_home_screen.dart';
import '../../features/design_preview/design_preview_menu.dart';
import '../../features/gates/gate_screens.dart';
import '../../features/mechanic/documents_screen.dart';
import '../../features/mechanic/mechanic_shell.dart';
import '../../features/onboarding/language_screen.dart';
import '../../features/onboarding/welcome_screen.dart';
import '../../features/vehicles/vehicle_form_screen.dart';
import '../../features/vehicles/vehicles_screen.dart';
import '../../l10n/app_localizations.dart';
import '../app_services.dart';
import '../vehicles/vehicle_models.dart';
import '../widgets/widgets.dart';
import 'routes.dart';

/// go_router configuration (IMP-37). It listens to the session's routing state (status and destination), so logging in, logging out, a verified
/// phone or an ended session move the user to the right screen without any screen navigating itself.
GoRouter createRouter(AppServices services) {
  final session = services.session;
  return GoRouter(
    initialLocation: Routes.starting,
    refreshListenable: session.routing,
    redirect: (context, state) => Routes.redirect(session, state.matchedLocation, allowDesignPreview: kDebugMode),
    routes: [
      GoRoute(path: Routes.starting, builder: (_, _) => const StartingScreen()),
      GoRoute(
        path: Routes.language,
        builder: (context, _) => LanguageScreen(
          onContinue: () {
            services.locale.setLocale(services.locale.locale); // saves the choice, even the default
            session.markLanguageChosen();
            context.go(Routes.welcome);
          },
        ),
      ),
      GoRoute(path: Routes.welcome, builder: (_, _) => const WelcomeScreen()),
      GoRoute(path: Routes.login, builder: (_, _) => const LoginScreen()),
      GoRoute(
        path: Routes.register,
        builder: (_, state) => RegisterScreen(googleToken: state.extra is String ? state.extra! as String : null),
      ),
      GoRoute(path: Routes.reset, builder: (_, _) => const ResetPasswordScreen()),
      GoRoute(path: Routes.phoneVerify, builder: (_, _) => const PhoneVerifyScreen()),
      GoRoute(path: Routes.addVehicle, builder: (_, _) => const VehicleFormScreen(gate: true)),
      GoRoute(
        path: Routes.customer,
        builder: (_, _) => const CustomerHomeScreen(),
        routes: [
          GoRoute(
            path: 'vehicles',
            builder: (_, _) => const VehiclesScreen(),
            routes: [
              GoRoute(
                path: 'form',
                builder: (_, state) =>
                    VehicleFormScreen(vehicle: state.extra is Vehicle ? state.extra! as Vehicle : null),
              ),
            ],
          ),
          GoRoute(path: 'phone', builder: (_, _) => const PhoneChangeScreen()),
        ],
      ),
      GoRoute(
        path: Routes.mechanicGate,
        builder: (_, _) => const MechanicGateScreen(),
        routes: [GoRoute(path: 'documents', builder: (_, _) => const DocumentsScreen())],
      ),
      GoRoute(
        path: Routes.mechanic,
        builder: (_, _) => const MechanicShell(),
        routes: [GoRoute(path: 'phone', builder: (_, _) => const PhoneChangeScreen())],
      ),
      GoRoute(path: Routes.update, builder: (_, _) => const UpdateRequiredScreen()),
      GoRoute(path: Routes.unreachable, builder: (_, _) => const UnreachableScreen()),
      if (kDebugMode) GoRoute(path: Routes.designPreview, builder: (_, _) => const DesignPreviewMenu()),
    ],
    errorBuilder: (context, _) => Scaffold(
      body: MessageView(
        icon: Icons.explore_off_outlined,
        title: AppLocalizations.of(context).errorTitle,
        body: AppLocalizations.of(context).errorBody,
        actionLabel: AppLocalizations.of(context).retry,
        onAction: () => context.go(Routes.starting),
      ),
    ),
  );
}
