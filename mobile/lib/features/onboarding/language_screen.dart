import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/locale/locale_controller.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';

/// G-01 Language selection (no Figma frame; built from the spec and the design system).
class LanguageScreen extends StatelessWidget {
  const LanguageScreen({super.key, this.onContinue});

  final VoidCallback? onContinue;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final controller = context.watch<LocaleController>();

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: FenakSizes.contentMaxWidth),
            child: Padding(
              padding: const EdgeInsets.all(FenakSpacing.xl),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Spacer(),
                  Text(
                    l10n.appName,
                    textAlign: TextAlign.center,
                    style: text.headlineSmall!.copyWith(color: FenakColors.primary, fontSize: 40),
                  ),
                  const SizedBox(height: FenakSpacing.xxl),
                  Semantics(header: true, child: Text(l10n.languageTitle, style: text.titleLarge)),
                  const SizedBox(height: FenakSpacing.xs),
                  Text(l10n.languageSubtitle, style: text.bodySmall),
                  const SizedBox(height: FenakSpacing.xl),
                  _LanguageOption(
                    key: const Key('lang-ar'),
                    label: l10n.languageArabic,
                    family: 'Cairo',
                    selected: controller.isArabic,
                    onTap: () => controller.setLocale(LocaleController.arabic),
                  ),
                  const SizedBox(height: FenakSpacing.md),
                  _LanguageOption(
                    key: const Key('lang-en'),
                    label: l10n.languageEnglish,
                    family: 'Inter',
                    selected: !controller.isArabic,
                    onTap: () => controller.setLocale(LocaleController.english),
                  ),
                  const Spacer(flex: 2),
                  FenakButton(
                    key: const Key('lang-continue'),
                    label: l10n.continueLabel,
                    size: FenakButtonSize.large,
                    onPressed: onContinue ?? () {},
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _LanguageOption extends StatelessWidget {
  const _LanguageOption({
    super.key,
    required this.label,
    required this.family,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final String family;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      selected: selected,
      inMutuallyExclusiveGroup: true,
      button: true,
      label: label,
      excludeSemantics: true,
      child: Material(
        color: selected ? FenakColors.brandSubtle : FenakColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(FenakRadius.md),
          side: BorderSide(
            color: selected ? FenakColors.primary : FenakColors.border,
            width: selected ? FenakSizes.borderFocus : FenakSizes.borderThin,
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: SizedBox(
            height: FenakSizes.buttonLarge,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: FenakSpacing.lg),
              child: Row(
                children: [
                  Expanded(
                    child: Text(label, style: Theme.of(context).textTheme.titleSmall!.copyWith(fontFamily: family)),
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
      ),
    );
  }
}
