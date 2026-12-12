import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/locale/locale_controller.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';
import '../auth/login_screen.dart';
import '../customer/home/customer_home_screen.dart';
import '../onboarding/language_screen.dart';
import 'style_guide_screen.dart';

/// Temporary start screen for the design-approval step: opens the style guide, G-01, G-05 and C-01
/// and switches the language. Replaced by real routing in sprint S2.
class DesignPreviewMenu extends StatelessWidget {
  const DesignPreviewMenu({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    void open(Widget screen) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => screen));

    return Scaffold(
      appBar: AppBar(title: Text(l10n.designPreviewTitle)),
      body: ListView(
        padding: const EdgeInsets.all(FenakSpacing.lg),
        children: [
          Text(l10n.designPreviewNote, style: text.bodySmall),
          const SizedBox(height: FenakSpacing.lg),
          FenakButton(
            key: const Key('switch-language'),
            label: l10n.switchLanguage,
            icon: Icons.translate_rounded,
            variant: FenakButtonVariant.secondary,
            onPressed: context.read<LocaleController>().toggle,
          ),
          const SizedBox(height: FenakSpacing.xl),
          for (final (label, screen) in <(String, Widget)>[
            (l10n.openStyleGuide, const StyleGuideScreen()),
            (l10n.openLanguage, LanguageScreen(onContinue: () => open(const LoginScreen()))),
            (l10n.openLogin, const LoginScreen()),
            (l10n.openHome, const CustomerHomeScreen()),
          ]) ...[FenakButton(label: label, onPressed: () => open(screen)), const SizedBox(height: FenakSpacing.md)],
        ],
      ),
    );
  }
}
