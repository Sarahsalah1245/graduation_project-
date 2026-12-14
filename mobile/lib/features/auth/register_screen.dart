import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_services.dart';
import '../../core/auth/auth_models.dart';
import '../../core/auth/identity_services.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/validation/validators.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';
import 'auth_widgets.dart';
import 'register_view_model.dart';

/// G-04 Registration with G-03 Consent (no Figma frames; built from the spec and the design system).
class RegisterScreen extends StatelessWidget {
  const RegisterScreen({super.key, this.googleToken});

  /// Present when a new customer arrives from "Continue with Google".
  final String? googleToken;

  @override
  Widget build(BuildContext context) {
    final s = context.read<AppServices>();
    return ChangeNotifierProvider(
      create: (_) => RegisterViewModel(
        api: s.auth,
        session: s.session,
        otp: s.otp,
        language: () => s.locale.code,
        googleToken: googleToken,
      ),
      child: const _RegisterView(),
    );
  }
}

class _RegisterView extends StatefulWidget {
  const _RegisterView();

  @override
  State<_RegisterView> createState() => _RegisterViewState();
}

class _RegisterViewState extends State<_RegisterView> {
  // Controllers keep what was typed when the user goes back a step and forward again.
  final _first = TextEditingController();
  final _last = TextEditingController();
  final _phone = TextEditingController();
  final _password = TextEditingController();

  @override
  void dispose() {
    for (final c in [_first, _last, _phone, _password]) {
      c.dispose();
    }
    super.dispose();
  }

  String? _fieldError(AppLocalizations l10n, RegisterFieldError? e, {bool phone = false}) => switch (e) {
    RegisterFieldError.required => phone ? l10n.phoneRequired : l10n.nameRequired,
    RegisterFieldError.phoneInvalid => l10n.phoneInvalid,
    RegisterFieldError.passwordShort => l10n.passwordTooShort,
    null => null,
  };

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final vm = context.watch<RegisterViewModel>();
    final services = context.read<AppServices>();

    final (String title, String? subtitle) = switch (vm.step) {
      RegisterStep.role => (l10n.registerTitle, l10n.roleQuestion),
      RegisterStep.details => (
        vm.isGoogle ? l10n.googleProfileTitle : l10n.detailsTitle,
        vm.isGoogle ? l10n.googleProfileBody : null,
      ),
      RegisterStep.consent => (l10n.consentTitle, l10n.consentIntro),
      RegisterStep.otp => (l10n.otpTitle, null),
    };
    final last = vm.stepIndex == vm.steps.length - 1;

    return PopScope(
      canPop: vm.stepIndex == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) vm.back();
      },
      child: AuthPage(
        onBack: () {
          if (!vm.back()) Navigator.of(context).maybePop();
        },
        children: [
          if (services.otp.isDev && vm.isGoogle) ...[
            InfoBanner.devOtp(message: l10n.devGoogleNote),
            const SizedBox(height: FenakSpacing.lg),
          ],
          PageHeading(title: title, subtitle: subtitle, step: l10n.stepOf(vm.stepIndex + 1, vm.steps.length)),
          FormErrorBanner(message: vm.error == null ? null : errorText(l10n, vm.error!)),
          ...switch (vm.step) {
            RegisterStep.role => _role(context, l10n, vm),
            RegisterStep.details => _details(l10n, vm),
            RegisterStep.consent => _consent(context, l10n, vm),
            RegisterStep.otp => [
              OtpEntry(
                phone: vm.phone,
                devCode: services.otp.isDev ? DevOtpService.code : null,
                errorText: vm.codeInvalid ? l10n.otpInvalid : null,
                onChanged: vm.setCode,
                onResend: () async {
                  await vm.resendCode();
                  if (context.mounted && vm.error == null) {
                    ScaffoldMessenger.of(context)
                      ..hideCurrentSnackBar()
                      ..showSnackBar(SnackBar(content: Text(l10n.otpResent)));
                  }
                },
              ),
            ],
          },
          const SizedBox(height: FenakSpacing.xl),
          FenakButton(
            key: const Key('register-next'),
            label: last ? l10n.createAccountButton : l10n.nextLabel,
            size: FenakButtonSize.large,
            loading: vm.busy,
            onPressed: vm.next,
          ),
        ],
      ),
    );
  }

  List<Widget> _role(BuildContext context, AppLocalizations l10n, RegisterViewModel vm) {
    final text = Theme.of(context).textTheme;
    Widget option(UserRole role, String title, String body, IconData icon) {
      final selected = vm.role == role;
      return Padding(
        padding: const EdgeInsets.only(bottom: FenakSpacing.md),
        child: Semantics(
          selected: selected,
          button: true,
          child: InkWell(
            key: Key('role-${role.name}'),
            borderRadius: BorderRadius.circular(FenakRadius.md),
            onTap: () => vm.setRole(role),
            child: Container(
              padding: const EdgeInsets.all(FenakSpacing.lg),
              decoration: BoxDecoration(
                color: selected ? FenakColors.brandSubtle : FenakColors.surface,
                borderRadius: BorderRadius.circular(FenakRadius.md),
                border: Border.all(color: selected ? FenakColors.primary : FenakColors.border, width: selected ? 2 : 1),
              ),
              child: Row(
                children: [
                  Icon(icon, color: FenakColors.primary),
                  const SizedBox(width: FenakSpacing.md),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(title, style: text.titleSmall),
                        const SizedBox(height: FenakSpacing.xs),
                        Text(body, style: text.bodySmall),
                      ],
                    ),
                  ),
                  Icon(
                    selected ? Icons.radio_button_checked_rounded : Icons.radio_button_off_rounded,
                    color: selected ? FenakColors.primary : FenakColors.textSecondary,
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    return [
      option(UserRole.customer, l10n.roleCustomer, l10n.roleCustomerBody, Icons.directions_car_outlined),
      option(UserRole.mechanic, l10n.roleMechanic, l10n.roleMechanicBody, Icons.build_outlined),
      if (vm.roleMissing) Text(l10n.roleRequired, style: text.bodySmall!.copyWith(color: FenakColors.emergency)),
    ];
  }

  List<Widget> _details(AppLocalizations l10n, RegisterViewModel vm) => [
    FenakTextField(
      fieldKey: const Key('reg-first'),
      controller: _first,
      label: l10n.firstNameLabel,
      textInputAction: TextInputAction.next,
      autofillHints: const [AutofillHints.givenName],
      inputFormatters: [LengthLimitingTextInputFormatter(Validators.nameMaxLength)],
      errorText: _fieldError(l10n, vm.firstNameError),
      onChanged: vm.setFirstName,
    ),
    const SizedBox(height: FenakSpacing.lg),
    FenakTextField(
      fieldKey: const Key('reg-last'),
      controller: _last,
      label: l10n.lastNameLabel,
      textInputAction: TextInputAction.next,
      autofillHints: const [AutofillHints.familyName],
      inputFormatters: [LengthLimitingTextInputFormatter(Validators.nameMaxLength)],
      errorText: _fieldError(l10n, vm.lastNameError),
      onChanged: vm.setLastName,
    ),
    if (!vm.isGoogle) ...[
      const SizedBox(height: FenakSpacing.lg),
      FenakTextField(
        fieldKey: const Key('reg-phone'),
        controller: _phone,
        label: l10n.phoneLabel,
        hint: l10n.phoneHint,
        keyboardType: TextInputType.phone,
        textInputAction: TextInputAction.next,
        textDirection: TextDirection.ltr,
        autofillHints: const [AutofillHints.telephoneNumber],
        errorText: _fieldError(l10n, vm.phoneError, phone: true),
        onChanged: vm.setPhone,
      ),
      const SizedBox(height: FenakSpacing.lg),
      FenakTextField(
        fieldKey: const Key('reg-password'),
        controller: _password,
        label: l10n.newPasswordLabel,
        obscureText: vm.obscurePassword,
        textDirection: TextDirection.ltr,
        autofillHints: const [AutofillHints.newPassword],
        inputFormatters: [LengthLimitingTextInputFormatter(Validators.passwordMaxLength)],
        errorText: vm.passwordError == RegisterFieldError.required
            ? l10n.passwordRequired
            : _fieldError(l10n, vm.passwordError),
        onChanged: vm.setPassword,
        suffix: IconButton(
          tooltip: vm.obscurePassword ? l10n.showPassword : l10n.hidePassword,
          icon: Icon(vm.obscurePassword ? Icons.visibility_outlined : Icons.visibility_off_outlined),
          color: FenakColors.textSecondary,
          onPressed: vm.togglePassword,
        ),
      ),
      // The rule is too long for a hint inside the field (it was cut off on the phone).
      const SizedBox(height: FenakSpacing.xs),
      Text(l10n.passwordRule, style: Theme.of(context).textTheme.bodySmall),
    ],
    const SizedBox(height: FenakSpacing.md),
    CheckRow(
      key: const Key('reg-age'),
      value: vm.ageConfirmed,
      label: l10n.ageConfirm,
      onChanged: vm.setAge,
      errorText: vm.ageMissing ? l10n.ageRequired : null,
    ),
  ];

  List<Widget> _consent(BuildContext context, AppLocalizations l10n, RegisterViewModel vm) {
    final text = Theme.of(context).textTheme;
    final points = [l10n.consentPoint1, l10n.consentPoint2, l10n.consentPoint3, l10n.consentPoint4];
    return [
      FenakCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (final p in points)
              Padding(
                padding: const EdgeInsets.only(bottom: FenakSpacing.md),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Padding(
                      padding: EdgeInsets.only(top: 2),
                      child: Icon(Icons.check_circle_outline_rounded, size: 18, color: FenakColors.primary),
                    ),
                    const SizedBox(width: FenakSpacing.sm),
                    Expanded(child: Text(p, style: text.bodyMedium)),
                  ],
                ),
              ),
            Text(l10n.consentVersion(ltrIsolate(vm.noticeVersion)), style: text.bodySmall),
          ],
        ),
      ),
      const SizedBox(height: FenakSpacing.md),
      CheckRow(
        key: const Key('reg-consent'),
        value: vm.consentAccepted,
        label: l10n.consentAccept,
        onChanged: vm.setConsent,
        errorText: vm.consentMissing ? l10n.consentRequired : null,
      ),
    ];
  }
}
