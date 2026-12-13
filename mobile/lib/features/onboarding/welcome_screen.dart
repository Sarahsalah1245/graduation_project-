import 'package:flutter/foundation.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/routing/routes.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';

/// G-02 Welcome (no Figma frame): what Fenak is, then log in or create an account.
class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: FenakSizes.contentMaxWidth),
            child: LayoutBuilder(
              builder: (context, constraints) => SingleChildScrollView(
                padding: const EdgeInsets.all(FenakSpacing.xl),
                child: ConstrainedBox(
                  constraints: BoxConstraints(minHeight: constraints.maxHeight - FenakSpacing.xl * 2),
                  child: IntrinsicHeight(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Spacer(),
                        Container(
                          height: 96,
                          width: 96,
                          alignment: Alignment.center,
                          decoration: const BoxDecoration(color: FenakColors.brandSubtle, shape: BoxShape.circle),
                          child: const Icon(Icons.car_repair_rounded, size: 48, color: FenakColors.primary),
                        ),
                        const SizedBox(height: FenakSpacing.xl),
                        Text(
                          l10n.appName,
                          textAlign: TextAlign.center,
                          style: text.headlineSmall!.copyWith(color: FenakColors.primary, fontSize: 40),
                        ),
                        const SizedBox(height: FenakSpacing.md),
                        Semantics(
                          header: true,
                          child: Text(l10n.welcomeTitle, textAlign: TextAlign.center, style: text.titleLarge),
                        ),
                        const SizedBox(height: FenakSpacing.sm),
                        Text(l10n.welcomeBody, textAlign: TextAlign.center, style: text.bodyMedium),
                        const Spacer(flex: 2),
                        const SizedBox(height: FenakSpacing.xl),
                        FenakButton(
                          key: const Key('welcome-register'),
                          label: l10n.registerLink,
                          size: FenakButtonSize.large,
                          onPressed: () => context.push(Routes.register),
                        ),
                        const SizedBox(height: FenakSpacing.md),
                        FenakButton(
                          key: const Key('welcome-login'),
                          label: l10n.loginButton,
                          variant: FenakButtonVariant.secondary,
                          size: FenakButtonSize.large,
                          onPressed: () => context.push(Routes.login),
                        ),
                        if (kDebugMode)
                          TextButton(
                            style: TextButton.styleFrom(minimumSize: const Size(0, FenakSizes.minTouchTarget)),
                            onPressed: () => context.push(Routes.designPreview),
                            child: Text(l10n.designPreviewTitle, style: text.labelSmall),
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
