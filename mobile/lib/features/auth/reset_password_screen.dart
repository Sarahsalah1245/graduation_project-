import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/api/api_exception.dart';
import '../../core/app_services.dart';
import '../../core/auth/auth_api.dart';
import '../../core/auth/identity_services.dart';
import '../../core/routing/routes.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/validation/validators.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';
import 'auth_widgets.dart';

enum ResetStep { phone, code, password, done }

/// G-06 password recovery (RC-02 / IA-02): phone → 6-digit code → new password. The server answers the
/// same whether or not an account exists, signs the account out everywhere, and tells Google accounts to
/// use Google (`USE_PROVIDER_SIGN_IN`).
class ResetPasswordViewModel extends ChangeNotifier {
  ResetPasswordViewModel({required this.api, required this.otp});

  final AuthApi api;
  final OtpService otp;

  ResetStep step = ResetStep.phone;
  String phone = '';
  String code = '';
  String password = '';
  String? _otpToken;
  bool showErrors = false;
  bool busy = false;
  bool obscurePassword = true;
  ApiException? error;

  bool get phoneInvalid => showErrors && !Validators.isEgyptianMobile(phone);
  bool get codeInvalid => showErrors && !Validators.isOtp(code);
  bool get passwordShort => showErrors && password.length < Validators.passwordMinLength;
  bool get usesGoogle => error?.code == 'USE_PROVIDER_SIGN_IN';

  void _edit(void Function() f) {
    f();
    error = null;
    notifyListeners();
  }

  void setPhone(String v) => _edit(() => phone = Validators.normalisePhone(v));
  void setCode(String v) => _edit(() => code = Validators.normaliseDigits(v));
  void setPassword(String v) => _edit(() => password = v);
  void togglePassword() => _edit(() => obscurePassword = !obscurePassword);

  bool back() {
    if (step == ResetStep.phone || step == ResetStep.done) return false;
    step = ResetStep.values[step.index - 1];
    showErrors = false;
    error = null;
    notifyListeners();
    return true;
  }

  Future<void> next() async {
    if (busy) return;
    final valid = switch (step) {
      ResetStep.phone => Validators.isEgyptianMobile(phone),
      ResetStep.code => Validators.isOtp(code),
      ResetStep.password => password.length >= Validators.passwordMinLength,
      ResetStep.done => true,
    };
    if (!valid) {
      showErrors = true;
      notifyListeners();
      return;
    }
    showErrors = false;
    await _run(() async {
      switch (step) {
        case ResetStep.phone:
          await otp.sendCode(phone);
          step = ResetStep.code;
        case ResetStep.code:
          _otpToken = await otp.verifyCode(phone, code);
          step = ResetStep.password;
        case ResetStep.password:
          await api.resetPassword(phone, _otpToken!, password);
          step = ResetStep.done;
        case ResetStep.done:
          break;
      }
    });
  }

  Future<void> resend() => _run(() => otp.sendCode(phone));

  Future<void> _run(Future<void> Function() action) async {
    busy = true;
    error = null;
    notifyListeners();
    try {
      await action();
    } on ApiException catch (e) {
      error = e;
      // A rejected or expired code needs a new one: start the code step again.
      if (e.code == 'PHONE_NOT_VERIFIED' && step == ResetStep.password) {
        step = ResetStep.code;
        code = '';
      }
    } finally {
      busy = false;
      notifyListeners();
    }
  }
}

class ResetPasswordScreen extends StatelessWidget {
  const ResetPasswordScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final s = context.read<AppServices>();
    return ChangeNotifierProvider(
      create: (_) => ResetPasswordViewModel(api: s.auth, otp: s.otp),
      child: const _ResetView(),
    );
  }
}

class _ResetView extends StatelessWidget {
  const _ResetView();

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final vm = context.watch<ResetPasswordViewModel>();
    final otp = context.read<AppServices>().otp;

    if (vm.step == ResetStep.done) {
      return AuthPage(
        showBack: false,
        children: [
          MessageView(
            icon: Icons.lock_reset_rounded,
            title: l10n.resetTitle,
            body: l10n.resetDone,
            actionLabel: l10n.loginButton,
            onAction: () => context.go(Routes.login),
          ),
        ],
      );
    }

    return PopScope(
      canPop: vm.step == ResetStep.phone,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) vm.back();
      },
      child: AuthPage(
        onBack: () {
          if (!vm.back()) Navigator.of(context).maybePop();
        },
        children: [
          if (otp.isDev && vm.step == ResetStep.phone) ...[
            InfoBanner.devOtp(message: l10n.devOtpBanner),
            const SizedBox(height: FenakSpacing.lg),
          ],
          PageHeading(
            title: vm.step == ResetStep.password ? l10n.resetNewPasswordTitle : l10n.resetTitle,
            subtitle: vm.step == ResetStep.phone ? l10n.resetBody : null,
            step: l10n.stepOf(vm.step.index + 1, 3),
          ),
          if (vm.error != null)
            FormErrorBanner(message: vm.usesGoogle ? l10n.useGoogleSignIn : errorText(l10n, vm.error!)),
          ...switch (vm.step) {
            ResetStep.phone => [
              FenakTextField(
                fieldKey: const Key('reset-phone'),
                label: l10n.phoneLabel,
                hint: l10n.phoneHint,
                keyboardType: TextInputType.phone,
                textDirection: TextDirection.ltr,
                autofillHints: const [AutofillHints.telephoneNumber],
                errorText: vm.phoneInvalid ? (vm.phone.isEmpty ? l10n.phoneRequired : l10n.phoneInvalid) : null,
                onChanged: vm.setPhone,
              ),
            ],
            ResetStep.code => [
              OtpEntry(
                phone: vm.phone,
                devCode: otp.isDev ? DevOtpService.code : null,
                errorText: vm.codeInvalid ? l10n.otpInvalid : null,
                onChanged: vm.setCode,
                onResend: vm.resend,
              ),
            ],
            ResetStep.password => [
              FenakTextField(
                fieldKey: const Key('reset-password'),
                label: l10n.newPasswordLabel,
                hint: l10n.passwordRule,
                obscureText: vm.obscurePassword,
                textDirection: TextDirection.ltr,
                autofillHints: const [AutofillHints.newPassword],
                inputFormatters: [LengthLimitingTextInputFormatter(Validators.passwordMaxLength)],
                errorText: vm.passwordShort ? l10n.passwordTooShort : null,
                onChanged: vm.setPassword,
                suffix: IconButton(
                  tooltip: vm.obscurePassword ? l10n.showPassword : l10n.hidePassword,
                  icon: Icon(vm.obscurePassword ? Icons.visibility_outlined : Icons.visibility_off_outlined),
                  color: FenakColors.textSecondary,
                  onPressed: vm.togglePassword,
                ),
              ),
              const SizedBox(height: FenakSpacing.xs),
              Text(l10n.passwordRule, style: text.bodySmall),
            ],
            ResetStep.done => const <Widget>[],
          },
          const SizedBox(height: FenakSpacing.xl),
          FenakButton(
            key: const Key('reset-next'),
            label: vm.step == ResetStep.password ? l10n.resetSubmit : l10n.nextLabel,
            size: FenakButtonSize.large,
            loading: vm.busy,
            onPressed: vm.next,
          ),
        ],
      ),
    );
  }
}
