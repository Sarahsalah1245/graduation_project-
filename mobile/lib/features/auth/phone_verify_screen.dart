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
import 'auth_widgets.dart';

/// One-time phone confirmation of a Google customer (SD-02, `POST /v1/auth/phone/verify`).
/// Until it is done the account can do nothing else (`PHONE_VERIFICATION_REQUIRED`).
class PhoneVerifyViewModel extends ChangeNotifier {
  PhoneVerifyViewModel({required this.api, required this.session, required this.otp});

  final AuthApi api;
  final SessionController session;
  final OtpService otp;

  bool codeSent = false;
  String phone = '';
  String code = '';
  bool showErrors = false;
  bool busy = false;
  ApiException? error;

  bool get phoneInvalid => showErrors && !codeSent && !Validators.isEgyptianMobile(phone);
  bool get codeInvalid => showErrors && codeSent && !Validators.isOtp(code);

  void setPhone(String v) {
    phone = Validators.normalisePhone(v);
    error = null;
    notifyListeners();
  }

  void setCode(String v) {
    code = Validators.normaliseDigits(v);
    error = null;
    notifyListeners();
  }

  void changeNumber() {
    codeSent = false;
    code = '';
    showErrors = false;
    error = null;
    notifyListeners();
  }

  Future<void> next() async {
    if (busy) return;
    final valid = codeSent ? Validators.isOtp(code) : Validators.isEgyptianMobile(phone);
    if (!valid) {
      showErrors = true;
      notifyListeners();
      return;
    }
    showErrors = false;
    busy = true;
    error = null;
    notifyListeners();
    try {
      if (!codeSent) {
        await otp.sendCode(phone);
        codeSent = true;
      } else {
        final token = await otp.verifyCode(phone, code);
        final res = await api.verifyPhone(token);
        await session.phoneVerified(res['next'] as String?);
      }
    } on ApiException catch (e) {
      error = e;
    } finally {
      busy = false;
      notifyListeners();
    }
  }
}

class PhoneVerifyScreen extends StatelessWidget {
  const PhoneVerifyScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final s = context.read<AppServices>();
    return ChangeNotifierProvider(
      create: (_) => PhoneVerifyViewModel(api: s.auth, session: s.session, otp: s.otp),
      child: const _PhoneVerifyView(),
    );
  }
}

class _PhoneVerifyView extends StatelessWidget {
  const _PhoneVerifyView();

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final vm = context.watch<PhoneVerifyViewModel>();
    final services = context.read<AppServices>();

    return AuthPage(
      showBack: vm.codeSent,
      onBack: vm.changeNumber,
      children: [
        PageHeading(title: l10n.phoneVerifyTitle, subtitle: vm.codeSent ? null : l10n.phoneVerifyBody),
        FormErrorBanner(message: vm.error == null ? null : errorText(l10n, vm.error!)),
        if (!vm.codeSent)
          FenakTextField(
            fieldKey: const Key('verify-phone'),
            label: l10n.phoneLabel,
            hint: l10n.phoneHint,
            keyboardType: TextInputType.phone,
            textDirection: TextDirection.ltr,
            autofillHints: const [AutofillHints.telephoneNumber],
            errorText: vm.phoneInvalid ? (vm.phone.isEmpty ? l10n.phoneRequired : l10n.phoneInvalid) : null,
            onChanged: vm.setPhone,
          )
        else
          OtpEntry(
            phone: vm.phone,
            devCode: services.otp.isDev ? DevOtpService.code : null,
            errorText: vm.codeInvalid ? l10n.otpInvalid : null,
            onChanged: vm.setCode,
            onResend: () => services.otp.sendCode(vm.phone),
          ),
        const SizedBox(height: FenakSpacing.xl),
        FenakButton(
          key: const Key('verify-next'),
          label: vm.codeSent ? l10n.verifyButton : l10n.sendCode,
          size: FenakButtonSize.large,
          loading: vm.busy,
          onPressed: vm.next,
        ),
        const SizedBox(height: FenakSpacing.md),
        FenakButton(
          label: l10n.logout,
          variant: FenakButtonVariant.secondary,
          size: FenakButtonSize.large,
          onPressed: services.session.logout,
        ),
      ],
    );
  }
}
