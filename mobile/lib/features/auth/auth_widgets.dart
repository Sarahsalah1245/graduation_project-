import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/api/api_exception.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';

/// The page frame shared by G-02 to G-06: app bar with back, centred column, design-system spacing.
class AuthPage extends StatelessWidget {
  const AuthPage({super.key, required this.children, this.showBack = true, this.onBack});

  final List<Widget> children;
  final bool showBack;
  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: false,
        // Only when there is somewhere to go back to (a step, or a screen underneath).
        leading: showBack && (onBack != null || (ModalRoute.of(context)?.canPop ?? false))
            ? BackButton(onPressed: onBack ?? () => Navigator.of(context).maybePop())
            : null,
      ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: FenakSizes.contentMaxWidth),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(FenakSpacing.xl, 0, FenakSpacing.xl, FenakSpacing.xl),
              children: children,
            ),
          ),
        ),
      ),
    );
  }
}

class PageHeading extends StatelessWidget {
  const PageHeading({super.key, required this.title, this.subtitle, this.step});

  final String title;
  final String? subtitle;
  final String? step;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.only(bottom: FenakSpacing.xl),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (step != null) ...[
            Text(step!, style: text.labelSmall!.copyWith(color: FenakColors.primary)),
            const SizedBox(height: FenakSpacing.xs),
          ],
          Semantics(header: true, child: Text(title, style: text.headlineSmall)),
          if (subtitle != null) ...[const SizedBox(height: FenakSpacing.xs), Text(subtitle!, style: text.bodySmall)],
        ],
      ),
    );
  }
}

/// Error text for a failed call: the server's localised message, or the app's own text.
String errorText(AppLocalizations l10n, ApiException e) => switch (e.code) {
  ApiException.networkCode => l10n.networkError,
  'OTP_WRONG_CODE' => l10n.otpWrong,
  'OTP_UNAVAILABLE' => l10n.otpUnavailable,
  'SESSION_EXPIRED' => l10n.sessionExpired,
  _ => e.message ?? l10n.errorBody,
};

/// Wraps Latin or digit text (phone numbers, notice versions) in a left-to-right isolate so it
/// keeps its order inside an Arabic sentence ("2026-12-v1" otherwise shows as "v1-12-2026").
String ltrIsolate(String value) => '\u2066$value\u2069';

/// A form-level error, announced to screen readers (live region).
/// Keep it in the widget list even when there is no error ([message] null draws nothing): adding it
/// only on error shifts the fields below it, and Flutter then rebuilds them empty (found on the phone).
class FormErrorBanner extends StatelessWidget {
  const FormErrorBanner({super.key, required this.message});

  final String? message;

  @override
  Widget build(BuildContext context) {
    final message = this.message;
    if (message == null) return const SizedBox.shrink();
    final text = Theme.of(context).textTheme;
    return Semantics(
      liveRegion: true,
      container: true,
      child: Container(
        key: const Key('form-error'),
        margin: const EdgeInsets.only(bottom: FenakSpacing.lg),
        padding: const EdgeInsets.all(FenakSpacing.md),
        decoration: BoxDecoration(
          color: FenakColors.emergency.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(FenakRadius.md),
          border: Border.all(color: FenakColors.emergency.withValues(alpha: 0.4)),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Icon(Icons.error_outline_rounded, color: FenakColors.emergency, size: 20),
            const SizedBox(width: FenakSpacing.sm),
            Expanded(
              child: Text(message, style: text.bodyMedium!.copyWith(color: FenakColors.textPrimary)),
            ),
          ],
        ),
      ),
    );
  }
}

/// Six-digit code entry with the DEV OTP hint and a "send a new code" action (RC-02).
class OtpEntry extends StatelessWidget {
  const OtpEntry({
    super.key,
    required this.phone,
    required this.onChanged,
    required this.onResend,
    this.errorText,
    this.devCode,
  });

  final String phone;
  final ValueChanged<String> onChanged;
  final VoidCallback onResend;
  final String? errorText;

  /// The fixed DEV code to show, or null when real OTP is used.
  final String? devCode;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (devCode != null) ...[
          InfoBanner.devOtp(message: l10n.devOtpCode(devCode!)),
          const SizedBox(height: FenakSpacing.lg),
        ],
        Text(l10n.otpSubtitle(ltrIsolate(phone)), style: text.bodyMedium),
        const SizedBox(height: FenakSpacing.lg),
        FenakTextField(
          fieldKey: const Key('otp-code'),
          label: l10n.otpLabel,
          hint: '••••••',
          keyboardType: TextInputType.number,
          textDirection: TextDirection.ltr,
          autofillHints: const [AutofillHints.oneTimeCode],
          inputFormatters: [LengthLimitingTextInputFormatter(6)],
          errorText: errorText,
          onChanged: onChanged,
        ),
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: TextButton(
            style: TextButton.styleFrom(minimumSize: const Size(0, FenakSizes.minTouchTarget)),
            onPressed: onResend,
            child: Text(l10n.otpResend, style: text.labelSmall!.copyWith(color: FenakColors.primary)),
          ),
        ),
      ],
    );
  }
}

/// A checkbox row whose whole width is the tap target (≥ 48 px), with an optional error line.
class CheckRow extends StatelessWidget {
  const CheckRow({super.key, required this.value, required this.label, required this.onChanged, this.errorText});

  final bool value;
  final String label;
  final ValueChanged<bool> onChanged;
  final String? errorText;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        MergeSemantics(
          child: InkWell(
            borderRadius: BorderRadius.circular(FenakRadius.sm),
            onTap: () => onChanged(!value),
            child: ConstrainedBox(
              constraints: const BoxConstraints(minHeight: FenakSizes.minTouchTarget),
              child: Row(
                children: [
                  Checkbox(value: value, onChanged: (v) => onChanged(v ?? false)),
                  const SizedBox(width: FenakSpacing.xs),
                  Expanded(child: Text(label, style: text.bodyMedium)),
                ],
              ),
            ),
          ),
        ),
        if (errorText != null)
          Padding(
            padding: const EdgeInsetsDirectional.only(start: FenakSpacing.md),
            child: Text(errorText!, style: text.bodySmall!.copyWith(color: FenakColors.emergency)),
          ),
      ],
    );
  }
}
