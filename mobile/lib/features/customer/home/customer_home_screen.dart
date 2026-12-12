import 'package:material_ui/material_ui.dart';

import '../../../core/theme/fenak_tokens.dart';
import '../../../core/widgets/widgets.dart';
import '../../../l10n/app_localizations.dart';
import '../../account/account_screen.dart';

/// C-01 Customer home (Figma frame 12:2). Tabs follow register IA-01 (Home, My requests, Parts,
/// Account) rather than the Figma draft's "My cars" tab. Account is C-17. Requests (S5), parts (S10 / S11)
/// and the emergency flow (S8) are not connected yet: their actions show a notice.
class CustomerHomeScreen extends StatefulWidget {
  const CustomerHomeScreen({super.key});

  @override
  State<CustomerHomeScreen> createState() => _CustomerHomeScreenState();
}

class _CustomerHomeScreenState extends State<CustomerHomeScreen> {
  int _tab = 0;

  void _notice(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _emergency(AppLocalizations l10n) async {
    final confirmed = await showFenakConfirmation(
      context,
      title: l10n.emergencyDialogTitle,
      body: l10n.emergencyDialogBody,
      confirmLabel: l10n.emergencyDialogConfirm,
      cancelLabel: l10n.cancel,
      emergency: true,
    );
    if (confirmed && mounted) _notice(l10n.previewEmergencyNotSent);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;

    return Scaffold(
      body: SafeArea(
        child: switch (_tab) {
          0 => _home(l10n, text),
          1 => MessageView(icon: Icons.receipt_long_outlined, title: l10n.emptyTitle, body: l10n.emptyBody),
          2 => MessageView(icon: Icons.settings_outlined, title: l10n.servicePartsTitle, body: l10n.comingSoon),
          _ => const AccountScreen(),
        },
      ),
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
    );
  }

  Widget _home(AppLocalizations l10n, TextTheme text) {
    return ListView(
      padding: const EdgeInsets.symmetric(horizontal: FenakSpacing.lg, vertical: FenakSpacing.sm),
      children: [
        // Header: brand wordmark + notifications pill (node 12:3).
        ConstrainedBox(
          constraints: const BoxConstraints(minHeight: FenakSizes.minTouchTarget),
          child: Row(
            children: [
              Text(l10n.appName, style: text.headlineSmall!.copyWith(color: FenakColors.primary)),
              const SizedBox(width: FenakSpacing.md),
              const Spacer(),
              Flexible(
                flex: 4,
                child: _NotificationsPill(
                  label: l10n.notifications,
                  semanticsLabel: l10n.unreadNotifications,
                  onTap: () => _notice(l10n.comingSoon),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: FenakSpacing.sm),
        Semantics(header: true, child: Text(l10n.greetingTitle, style: text.titleLarge)),
        Text(l10n.greetingSubtitle, style: text.bodySmall),
        const SizedBox(height: FenakSpacing.sm),
        // Location selector (node 12:11).
        InkWell(
          borderRadius: BorderRadius.circular(FenakRadius.sm),
          onTap: () => _notice(l10n.comingSoon),
          child: SizedBox(
            height: FenakSizes.minTouchTarget,
            child: Row(
              children: [
                const Icon(Icons.my_location_rounded, size: 18, color: FenakColors.textPrimary),
                const SizedBox(width: FenakSpacing.sm),
                Expanded(child: Text(l10n.currentLocation, style: text.labelMedium!.copyWith(fontSize: 13))),
                Text(l10n.setLocation, style: text.labelSmall!.copyWith(color: FenakColors.primary)),
                const Icon(Icons.chevron_right_rounded, size: 18, color: FenakColors.primary),
              ],
            ),
          ),
        ),
        const SizedBox(height: FenakSpacing.sm),
        MapPreviewPlaceholder(title: l10n.nearbyServices, notLiveLabel: l10n.mapNotLive),
        const SizedBox(height: FenakSpacing.lg),
        EmergencyButton(label: l10n.emergencyButton, hint: l10n.emergencyHint, onPressed: () => _emergency(l10n)),
        const SizedBox(height: FenakSpacing.xl),
        Semantics(header: true, child: Text(l10n.chooseService, style: text.titleMedium)),
        const SizedBox(height: FenakSpacing.sm),
        IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                child: ServiceTile(
                  title: l10n.serviceRepairTitle,
                  subtitle: l10n.serviceRepairSubtitle,
                  icon: Icons.build_outlined,
                  onTap: () => _notice(l10n.comingSoon),
                ),
              ),
              const SizedBox(width: FenakSpacing.md),
              Expanded(
                child: ServiceTile(
                  title: l10n.servicePartsTitle,
                  subtitle: l10n.servicePartsSubtitle,
                  icon: Icons.settings_outlined,
                  onTap: () => _notice(l10n.comingSoon),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _NotificationsPill extends StatelessWidget {
  const _NotificationsPill({required this.label, required this.semanticsLabel, required this.onTap});

  final String label;
  final String semanticsLabel;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: '$label. $semanticsLabel',
      excludeSemantics: true,
      child: Material(
        color: FenakColors.surface,
        shape: const StadiumBorder(side: BorderSide(color: FenakColors.border)),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: FenakSpacing.md, vertical: 10),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.notifications_none_rounded, size: 18, color: FenakColors.textPrimary),
                const SizedBox(width: 6),
                Flexible(
                  child: Text(label, style: Theme.of(context).textTheme.labelSmall, overflow: TextOverflow.ellipsis),
                ),
                const SizedBox(width: 6),
                Container(
                  width: FenakSizes.unreadDot,
                  height: FenakSizes.unreadDot,
                  decoration: const BoxDecoration(color: FenakColors.emergency, shape: BoxShape.circle),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
