import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_services.dart';
import '../../core/auth/session_controller.dart';
import '../../core/routing/routes.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';
import 'auth_widgets.dart';
import 'login_view_model.dart';

/// G-05 Log in (no Figma frame; built from the spec and the design system).
/// Phone + password, Google sign-in (customers), links to G-06 password reset and G-04 registration.
/// After success the session routes by role and verification status (role gate).
class LoginScreen extends StatelessWidget {
  const LoginScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final s = context.read<AppServices>();
    return ChangeNotifierProvider(
      create: (_) => LoginViewModel(api: s.auth, session: s.session, google: s.google),
      child: const _LoginView(),
    );
  }
}

class _LoginView extends StatelessWidget {
  const _LoginView();

  String? _message(AppLocalizations l10n, LoginFieldError? e) => switch (e) {
    LoginFieldError.phoneRequired => l10n.phoneRequired,
    LoginFieldError.phoneInvalid => l10n.phoneInvalid,
    LoginFieldError.passwordRequired => l10n.passwordRequired,
    null => null,
  };

  Future<void> _google(BuildContext context, LoginViewModel vm) async {
    final outcome = await vm.signInWithGoogle();
    if (outcome == GoogleOutcome.registrationRequired && context.mounted) {
      context.push(Routes.register, extra: vm.pendingGoogleToken);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final vm = context.watch<LoginViewModel>();
    final services = context.read<AppServices>();
    final session = context.watch<SessionController>();

    return AuthPage(
      children: [
        if (services.otp.isDev) ...[
          InfoBanner.devOtp(message: l10n.devOtpBanner),
          const SizedBox(height: FenakSpacing.lg),
        ],
        PageHeading(title: l10n.loginTitle, subtitle: l10n.loginSubtitle),
        if (session.sessionExpiredNotice && vm.error == null) FormErrorBanner(message: l10n.sessionExpired),
        if (vm.error != null) FormErrorBanner(message: errorText(l10n, vm.error!)),
        AutofillGroup(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              FenakTextField(
                fieldKey: const Key('login-phone'),
                label: l10n.phoneLabel,
                hint: l10n.phoneHint,
                keyboardType: TextInputType.phone,
                textInputAction: TextInputAction.next,
                textDirection: TextDirection.ltr,
                autofillHints: const [AutofillHints.telephoneNumber],
                errorText: _message(l10n, vm.phoneError),
                onChanged: vm.setPhone,
              ),
              const SizedBox(height: FenakSpacing.lg),
              FenakTextField(
                fieldKey: const Key('login-password'),
                label: l10n.passwordLabel,
                hint: l10n.passwordHint,
                obscureText: vm.obscurePassword,
                textInputAction: TextInputAction.done,
                textDirection: TextDirection.ltr,
                autofillHints: const [AutofillHints.password],
                errorText: _message(l10n, vm.passwordError),
                onChanged: vm.setPassword,
                onSubmitted: (_) => vm.submit(),
                suffix: IconButton(
                  tooltip: vm.obscurePassword ? l10n.showPassword : l10n.hidePassword,
                  icon: Icon(vm.obscurePassword ? Icons.visibility_outlined : Icons.visibility_off_outlined),
                  color: FenakColors.textSecondary,
                  onPressed: vm.togglePasswordVisibility,
                ),
              ),
            ],
          ),
        ),
        Align(
          alignment: AlignmentDirectional.centerEnd,
          child: TextButton(
            key: const Key('login-forgot'),
            style: TextButton.styleFrom(minimumSize: const Size(0, FenakSizes.minTouchTarget)),
            onPressed: () => context.push(Routes.reset),
            child: Text(l10n.forgotPassword, style: text.labelSmall!.copyWith(color: FenakColors.primary)),
          ),
        ),
        const SizedBox(height: FenakSpacing.sm),
        FenakButton(
          key: const Key('login-submit'),
          label: l10n.loginButton,
          size: FenakButtonSize.large,
          loading: vm.submitting,
          onPressed: vm.submit,
        ),
        const SizedBox(height: FenakSpacing.xl),
        Row(
          children: [
            const Expanded(child: Divider()),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: FenakSpacing.md),
              child: Text(l10n.orDivider, style: text.bodySmall),
            ),
            const Expanded(child: Divider()),
          ],
        ),
        const SizedBox(height: FenakSpacing.xl),
        FenakButton(
          key: const Key('login-google'),
          label: l10n.googleButton,
          icon: Icons.g_mobiledata_rounded,
          variant: FenakButtonVariant.secondary,
          size: FenakButtonSize.large,
          onPressed: services.google.available && !vm.submitting ? () => _google(context, vm) : null,
        ),
        if (!services.google.available) ...[
          const SizedBox(height: FenakSpacing.xs),
          Text(l10n.googleUnavailable, style: text.bodySmall, textAlign: TextAlign.center),
        ],
        const SizedBox(height: FenakSpacing.xl),
        Wrap(
          alignment: WrapAlignment.center,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text(l10n.noAccount, style: text.bodySmall),
            TextButton(
              key: const Key('login-register'),
              style: TextButton.styleFrom(minimumSize: const Size(0, FenakSizes.minTouchTarget)),
              onPressed: () => context.push(Routes.register),
              child: Text(l10n.registerLink, style: text.labelSmall!.copyWith(color: FenakColors.primary)),
            ),
          ],
        ),
      ],
    );
  }
}
