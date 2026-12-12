import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/config/app_config.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';
import 'login_view_model.dart';

/// G-05 Log in (no Figma frame; built from the spec and the design system).
/// Phone + password, Google sign-in, link to G-06 password reset and to registration.
class LoginScreen extends StatelessWidget {
  const LoginScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(create: (_) => LoginViewModel(), child: const _LoginView());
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

  void _preview(BuildContext context, String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final vm = context.watch<LoginViewModel>();

    return Scaffold(
      appBar: AppBar(),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: FenakSizes.contentMaxWidth),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(FenakSpacing.xl, 0, FenakSpacing.xl, FenakSpacing.xl),
              children: [
                if (AppConfig.isDevOtp) ...[
                  InfoBanner.devOtp(message: l10n.devOtpBanner),
                  const SizedBox(height: FenakSpacing.lg),
                ],
                Semantics(header: true, child: Text(l10n.loginTitle, style: text.headlineSmall)),
                const SizedBox(height: FenakSpacing.xs),
                Text(l10n.loginSubtitle, style: text.bodySmall),
                const SizedBox(height: FenakSpacing.xl),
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
                  suffix: IconButton(
                    tooltip: vm.obscurePassword ? l10n.showPassword : l10n.hidePassword,
                    icon: Icon(vm.obscurePassword ? Icons.visibility_outlined : Icons.visibility_off_outlined),
                    color: FenakColors.textSecondary,
                    onPressed: vm.togglePasswordVisibility,
                  ),
                ),
                Align(
                  alignment: AlignmentDirectional.centerEnd,
                  child: TextButton(
                    style: TextButton.styleFrom(minimumSize: const Size(0, FenakSizes.minTouchTarget)),
                    onPressed: () => _preview(context, l10n.comingSoon),
                    child: Text(l10n.forgotPassword, style: text.labelSmall!.copyWith(color: FenakColors.primary)),
                  ),
                ),
                const SizedBox(height: FenakSpacing.sm),
                FenakButton(
                  key: const Key('login-submit'),
                  label: l10n.loginButton,
                  size: FenakButtonSize.large,
                  loading: vm.submitting,
                  onPressed: () {
                    if (vm.validate()) _preview(context, l10n.previewNotConnected);
                  },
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
                  label: l10n.googleButton,
                  icon: Icons.g_mobiledata_rounded,
                  variant: FenakButtonVariant.secondary,
                  size: FenakButtonSize.large,
                  onPressed: () => _preview(context, l10n.previewNotConnected),
                ),
                const SizedBox(height: FenakSpacing.xl),
                Wrap(
                  alignment: WrapAlignment.center,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(l10n.noAccount, style: text.bodySmall),
                    TextButton(
                      style: TextButton.styleFrom(minimumSize: const Size(0, FenakSizes.minTouchTarget)),
                      onPressed: () => _preview(context, l10n.comingSoon),
                      child: Text(l10n.registerLink, style: text.labelSmall!.copyWith(color: FenakColors.primary)),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
