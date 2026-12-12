import 'package:material_ui/material_ui.dart';

import '../../core/theme/fenak_tokens.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';

/// Style guide: every token and shared widget in one scrollable page, for the owner's look approval.
class StyleGuideScreen extends StatefulWidget {
  const StyleGuideScreen({super.key});

  @override
  State<StyleGuideScreen> createState() => _StyleGuideScreenState();
}

class _StyleGuideScreenState extends State<StyleGuideScreen> {
  int _tab = 0;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;

    Widget section(String title, Widget child) => Padding(
      padding: const EdgeInsets.only(bottom: FenakSpacing.xl),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(header: true, child: Text(title, style: text.titleMedium)),
          const SizedBox(height: FenakSpacing.md),
          child,
        ],
      ),
    );

    const swatches = <(String, Color)>[
      ('primary #087F5B', FenakColors.primary),
      ('pressed #066A4B', FenakColors.primaryPressed),
      ('brand-subtle #E6F4EE', FenakColors.brandSubtle),
      ('background #F7F9F8', FenakColors.background),
      ('surface #FFFFFF', FenakColors.surface),
      ('subtle #EEF2EF', FenakColors.surfaceSubtle),
      ('border #DCE4DF', FenakColors.border),
      ('text #17211D', FenakColors.textPrimary),
      ('text-2 #65736C', FenakColors.textSecondary),
      ('emergency #D92D20', FenakColors.emergency),
      ('warning #B54708', FenakColors.warning),
      ('info #175CD3', FenakColors.info),
    ];

    return Scaffold(
      appBar: AppBar(title: Text(l10n.styleGuideTitle)),
      bottomNavigationBar: FenakBottomNav(
        currentIndex: _tab,
        onTap: (i) => setState(() => _tab = i),
        items: [
          FenakNavItem(label: l10n.tabHome, icon: Icons.home_outlined, activeIcon: Icons.home_rounded),
          FenakNavItem(
            label: l10n.tabRequests,
            icon: Icons.receipt_long_outlined,
            activeIcon: Icons.receipt_long_rounded,
          ),
          FenakNavItem(label: l10n.tabParts, icon: Icons.settings_outlined, activeIcon: Icons.settings_rounded),
          FenakNavItem(label: l10n.tabAccount, icon: Icons.person_outline_rounded, activeIcon: Icons.person_rounded),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(FenakSpacing.lg),
        children: [
          section(
            l10n.sectionColors,
            Wrap(
              spacing: FenakSpacing.sm,
              runSpacing: FenakSpacing.sm,
              children: [
                for (final (name, color) in swatches)
                  SizedBox(
                    width: 104,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          height: 44,
                          decoration: BoxDecoration(
                            color: color,
                            borderRadius: BorderRadius.circular(FenakRadius.sm),
                            border: Border.all(color: FenakColors.border),
                          ),
                        ),
                        const SizedBox(height: FenakSpacing.xs),
                        Text(name, style: text.bodySmall!.copyWith(fontSize: 10), textDirection: TextDirection.ltr),
                      ],
                    ),
                  ),
              ],
            ),
          ),
          section(
            l10n.sectionTypography,
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('${l10n.appName} 24 Bold', style: text.headlineSmall),
                Text('${l10n.greetingTitle} · 20', style: text.titleLarge),
                Text('${l10n.chooseService} · 17', style: text.titleMedium),
                Text('${l10n.serviceRepairTitle} · 15', style: text.titleSmall),
                Text('${l10n.loginSubtitle} · 14', style: text.bodyMedium),
                Text('${l10n.greetingSubtitle} · 13', style: text.bodySmall),
              ],
            ),
          ),
          section(
            l10n.sectionButtons,
            Column(
              children: [
                FenakButton(label: l10n.buttonPrimary, size: FenakButtonSize.large, onPressed: () {}),
                const SizedBox(height: FenakSpacing.sm),
                FenakButton(label: l10n.buttonSecondary, variant: FenakButtonVariant.secondary, onPressed: () {}),
                const SizedBox(height: FenakSpacing.sm),
                Row(
                  children: [
                    Expanded(child: FenakButton(label: l10n.buttonDisabled, onPressed: null)),
                    const SizedBox(width: FenakSpacing.sm),
                    Expanded(
                      child: FenakButton(label: l10n.buttonLoading, loading: true, onPressed: () {}),
                    ),
                  ],
                ),
                const SizedBox(height: FenakSpacing.sm),
                Row(
                  children: [
                    FenakButton(label: l10n.confirm, size: FenakButtonSize.small, expand: false, onPressed: () {}),
                    const SizedBox(width: FenakSpacing.sm),
                    FenakButton(
                      label: l10n.cancel,
                      size: FenakButtonSize.small,
                      expand: false,
                      variant: FenakButtonVariant.secondary,
                      onPressed: () {},
                    ),
                  ],
                ),
              ],
            ),
          ),
          section(
            l10n.sectionInputs,
            Column(
              children: [
                FenakTextField(label: l10n.fieldLabel, hint: l10n.fieldHint),
                const SizedBox(height: FenakSpacing.md),
                FenakTextField(label: l10n.fieldLabel, hint: l10n.fieldHint, errorText: l10n.fieldErrorExample),
                const SizedBox(height: FenakSpacing.md),
                FenakTextField(label: l10n.fieldLabel, hint: l10n.fieldHint, enabled: false),
              ],
            ),
          ),
          section(
            l10n.sectionBadges,
            Wrap(
              spacing: FenakSpacing.sm,
              runSpacing: FenakSpacing.sm,
              children: [
                StatusBadge(label: l10n.statusVerified),
                StatusBadge(label: l10n.statusPending, type: StatusBadgeType.warning),
                StatusBadge(label: l10n.statusOnTheWay, type: StatusBadgeType.info),
                StatusBadge(label: l10n.statusEmergency, type: StatusBadgeType.emergency),
              ],
            ),
          ),
          section(
            l10n.sectionCards,
            Column(
              children: [
                IntrinsicHeight(
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Expanded(
                        child: ServiceTile(
                          title: l10n.serviceRepairTitle,
                          subtitle: l10n.serviceRepairSubtitle,
                          icon: Icons.build_outlined,
                          onTap: () {},
                        ),
                      ),
                      const SizedBox(width: FenakSpacing.md),
                      Expanded(
                        child: ServiceTile(
                          title: l10n.servicePartsTitle,
                          subtitle: l10n.servicePartsSubtitle,
                          icon: Icons.settings_outlined,
                          onTap: () {},
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: FenakSpacing.md),
                // Synthetic sample data only.
                ProviderCard(
                  name: 'Test Mechanic 01',
                  rating: 4.6,
                  distanceLabel: l10n.distanceKm('2.4'),
                  statusLabel: l10n.statusVerified,
                  onTap: () {},
                ),
              ],
            ),
          ),
          section(
            l10n.sectionEmergency,
            EmergencyButton(label: l10n.emergencyButton, hint: l10n.emergencyHint, onPressed: () {}),
          ),
          section(
            l10n.sectionDialogs,
            Column(
              children: [
                FenakConfirmationDialog(
                  title: l10n.standardDialogTitle,
                  body: l10n.standardDialogBody,
                  confirmLabel: l10n.confirm,
                  cancelLabel: l10n.cancel,
                  onConfirm: () {},
                  onCancel: () {},
                ),
                FenakConfirmationDialog(
                  title: l10n.emergencyDialogTitle,
                  body: l10n.emergencyDialogBody,
                  confirmLabel: l10n.emergencyDialogConfirm,
                  cancelLabel: l10n.cancel,
                  emergency: true,
                  onConfirm: () {},
                  onCancel: () {},
                ),
              ],
            ),
          ),
          section(
            l10n.sectionStates,
            Column(
              children: [
                InfoBanner.offline(message: l10n.offlineBanner),
                const SizedBox(height: FenakSpacing.sm),
                InfoBanner.devOtp(message: l10n.devOtpBanner),
                const SizedBox(height: FenakSpacing.md),
                FenakCard(
                  child: SizedBox(height: 96, child: LoadingView(label: l10n.loadingLabel)),
                ),
                const SizedBox(height: FenakSpacing.md),
                FenakCard(
                  child: MessageView(icon: Icons.inbox_outlined, title: l10n.emptyTitle, body: l10n.emptyBody),
                ),
                const SizedBox(height: FenakSpacing.md),
                FenakCard(
                  child: MessageView(
                    icon: Icons.error_outline_rounded,
                    title: l10n.errorTitle,
                    body: l10n.errorBody,
                    actionLabel: l10n.retry,
                    onAction: () {},
                    isError: true,
                  ),
                ),
                const SizedBox(height: FenakSpacing.md),
                FenakCard(
                  child: MessageView(
                    icon: Icons.search_off_rounded,
                    title: l10n.noProviderTitle,
                    body: l10n.noProviderBody,
                  ),
                ),
              ],
            ),
          ),
          section(l10n.sectionNavigation, Text('↓', style: text.titleLarge, textAlign: TextAlign.center)),
        ],
      ),
    );
  }
}
