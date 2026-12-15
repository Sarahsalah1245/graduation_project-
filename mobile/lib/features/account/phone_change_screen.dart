import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/api/api_exception.dart';
import '../../core/app_services.dart';
import '../../core/auth/auth_api.dart';
import '../../core/auth/identity_services.dart';
import '../../core/auth/session_controller.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/validation/validators.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';
import '../auth/auth_widgets.dart';

/// Phone number change from C-17 / M-10 (RC-02, GAP-31, `POST /v1/me/phone`): the new number gets a
/// code (DEV OTP until Firebase), and the current password confirms the owner. Wrong passwords count
/// towards the account lockout on the server (SD-06).
class PhoneChangeViewModel extends ChangeNotifier {
  PhoneChangeViewModel({required this.api, required this.session, required this.otp});

  final AuthApi api;
  final SessionController session;
  final OtpService otp;

  bool codeSent = false;
  String phone = '';
  String password = '';
  String code = '';
  bool showErrors = false;
  bool busy = false;
  bool obscurePassword = true;
  ApiException? error;

  /// The profile keeps the number in international form (+20…); the form uses the local form (01…).
  bool get sameAsCurrent {
    final current = session.profile?.phone;
    return current != null && (current == phone || current == '+20${phone.length > 1 ? phone.substring(1) : phone}');
  }

  bool get phoneInvalid => showErrors && !codeSent && !Validators.isEgyptianMobile(phone);
  bool get phoneSame => showErrors && !codeSent && Validators.isEgyptianMobile(phone) && sameAsCurrent;
  bool get passwordMissing => showErrors && !codeSent && password.isEmpty;
  bool get codeInvalid => showErrors && codeSent && !Validators.isOtp(code);

  void setPhone(String v) {
    phone = Validators.normalisePhone(v);
    error = null;
    notifyListeners();
  }

  void setPassword(String v) {
    password = v;
    error = null;
    notifyListeners();
  }

  void setCode(String v) {
    code = Validators.normaliseDigits(v);
    error = null;
    notifyListeners();
  }

  void togglePassword() {
    obscurePassword = !obscurePassword;
    notifyListeners();
  }

  void changeNumber() {
    codeSent = false;
    code = '';
    showErrors = false;
    error = null;
    notifyListeners();
  }

  /// True when the number was changed.
  Future<bool> next() async {
    if (busy) return false;
    final valid = codeSent
        ? Validators.isOtp(code)
        : Validators.isEgyptianMobile(phone) && !sameAsCurrent && password.isNotEmpty;
    if (!valid) {
      showErrors = true;
      notifyListeners();
      return false;
    }
    showErrors = false;
    busy = true;
    error = null;
    notifyListeners();
    try {
      if (!codeSent) {
        await otp.sendCode(phone);
        codeSent = true;
        return false;
      }
      final token = await otp.verifyCode(phone, code);
      await api.changePhone(currentPassword: password, otpToken: token);
      await session.reloadProfile();
      return true;
    } on ApiException catch (e) {
      error = e;
      // A wrong password or a number used by another account is fixed on the first step.
      if (const {'INVALID_CREDENTIALS', 'ACCOUNT_EXISTS', 'CONFLICT', 'ACCOUNT_LOCKED'}.contains(e.code)) {
        codeSent = false;
        code = '';
      }
      return false;
    } finally {
      busy = false;
      notifyListeners();
    }
  }
}

class PhoneChangeScreen extends StatelessWidget {
  const PhoneChangeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final s = context.read<AppServices>();
    return ChangeNotifierProvider(
      create: (_) => PhoneChangeViewModel(api: s.auth, session: s.session, otp: s.otp),
      child: const _PhoneChangeView(),
    );
  }
}

class _PhoneChangeView extends StatefulWidget {
  const _PhoneChangeView();

  @override
  State<_PhoneChangeView> createState() => _PhoneChangeViewState();
}

/// Owns the two text fields of the first step. They leave the screen during the code step; without their
/// own controllers they came back empty while the view model still held the old number and password
/// (found on the phone, 2026-12-15), so the screen no longer showed what would be sent.
class _PhoneChangeViewState extends State<_PhoneChangeView> {
  final _phone = TextEditingController();
  final _password = TextEditingController();

  @override
  void dispose() {
    _phone.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _next(BuildContext context, PhoneChangeViewModel vm) async {
    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    if (await vm.next() && context.mounted) {
      messenger.showSnackBar(SnackBar(content: Text(l10n.phoneChanged)));
      context.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final vm = context.watch<PhoneChangeViewModel>();
    final services = context.read<AppServices>();
    return AuthPage(
      onBack: vm.codeSent ? vm.changeNumber : null,
      children: [
        PageHeading(title: l10n.phoneChangeTitle, subtitle: vm.codeSent ? null : l10n.phoneChangeBody),
        FormErrorBanner(message: vm.error == null ? null : errorText(l10n, vm.error!)),
        if (!vm.codeSent) ...[
          FenakTextField(
            fieldKey: const Key('phone-change-number'),
            label: l10n.newPhoneLabel,
            hint: l10n.phoneHint,
            keyboardType: TextInputType.phone,
            textDirection: TextDirection.ltr,
            autofillHints: const [AutofillHints.telephoneNumber],
            controller: _phone,
            errorText: vm.phoneInvalid ? l10n.phoneInvalid : (vm.phoneSame ? l10n.phoneSame : null),
            onChanged: vm.setPhone,
          ),
          const SizedBox(height: FenakSpacing.lg),
          FenakTextField(
            fieldKey: const Key('phone-change-password'),
            label: l10n.currentPasswordLabel,
            obscureText: vm.obscurePassword,
            textDirection: TextDirection.ltr,
            autofillHints: const [AutofillHints.password],
            controller: _password,
            inputFormatters: [LengthLimitingTextInputFormatter(Validators.passwordMaxLength)],
            errorText: vm.passwordMissing ? l10n.passwordRequired : null,
            onChanged: vm.setPassword,
            suffix: IconButton(
              tooltip: vm.obscurePassword ? l10n.showPassword : l10n.hidePassword,
              icon: Icon(vm.obscurePassword ? Icons.visibility_outlined : Icons.visibility_off_outlined),
              color: FenakColors.textSecondary,
              onPressed: vm.togglePassword,
            ),
          ),
        ] else
          OtpEntry(
            phone: vm.phone,
            devCode: services.otp.isDev ? DevOtpService.code : null,
            errorText: vm.codeInvalid ? l10n.otpInvalid : null,
            onChanged: vm.setCode,
            onResend: () => services.otp.sendCode(vm.phone),
          ),
        const SizedBox(height: FenakSpacing.xl),
        FenakButton(
          key: const Key('phone-change-next'),
          label: vm.codeSent ? l10n.save : l10n.sendCode,
          size: FenakButtonSize.large,
          loading: vm.busy,
          onPressed: () => _next(context, vm),
        ),
      ],
    );
  }
}
