import 'package:material_ui/material_ui.dart';

import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';
import '../account/account_screen.dart';

/// Verified mechanic (IA-01): three tabs — Jobs, Profile, Account (M-10).
/// Jobs (M-03 availability, M-04 offers) and the public profile come in S5 / S6 and S10.
class MechanicShell extends StatefulWidget {
  const MechanicShell({super.key});

  @override
  State<MechanicShell> createState() => _MechanicShellState();
}

class _MechanicShellState extends State<MechanicShell> {
  int _tab = 0;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      body: SafeArea(
        child: switch (_tab) {
          0 => MessageView(icon: Icons.work_outline_rounded, title: l10n.jobsEmptyTitle, body: l10n.jobsEmptyBody),
          1 => MessageView(icon: Icons.badge_outlined, title: l10n.tabProfile, body: l10n.publicProfileSoon),
          _ => const AccountScreen(),
        },
      ),
      bottomNavigationBar: FenakBottomNav(
        currentIndex: _tab,
        onTap: (i) => setState(() => _tab = i),
        items: [
          FenakNavItem(label: l10n.tabJobs, icon: Icons.work_outline_rounded, activeIcon: Icons.work_rounded),
          FenakNavItem(label: l10n.tabProfile, icon: Icons.badge_outlined, activeIcon: Icons.badge_rounded),
          FenakNavItem(label: l10n.tabAccount, icon: Icons.person_outline_rounded, activeIcon: Icons.person_rounded),
        ],
      ),
    );
  }
}
