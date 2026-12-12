import 'package:material_ui/material_ui.dart';

import '../theme/fenak_tokens.dart';

class FenakNavItem {
  const FenakNavItem({required this.label, required this.icon, required this.activeIcon});

  final String label;
  final IconData icon;
  final IconData activeIcon;
}

/// Bottom navigation (Figma item 11:21, Active / Inactive): green dot + label when active.
/// Customer tabs follow register IA-01: Home, My requests, Parts, Account.
class FenakBottomNav extends StatelessWidget {
  const FenakBottomNav({super.key, required this.items, required this.currentIndex, required this.onTap});

  final List<FenakNavItem> items;
  final int currentIndex;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return DecoratedBox(
      decoration: const BoxDecoration(
        color: FenakColors.surface,
        border: Border(top: BorderSide(color: FenakColors.border)),
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: FenakSizes.bottomNavHeight,
          child: Row(
            children: [
              for (var i = 0; i < items.length; i++)
                Expanded(
                  child: Semantics(
                    selected: i == currentIndex,
                    button: true,
                    label: items[i].label,
                    excludeSemantics: true,
                    child: InkWell(
                      onTap: () => onTap(i),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            i == currentIndex ? items[i].activeIcon : items[i].icon,
                            size: 24,
                            color: i == currentIndex ? FenakColors.primary : FenakColors.textSecondary,
                          ),
                          const SizedBox(height: 2),
                          Text(
                            items[i].label,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: text.labelSmall!.copyWith(
                              fontSize: 11,
                              fontWeight: i == currentIndex ? FontWeight.w600 : FontWeight.w400,
                              color: i == currentIndex ? FenakColors.primary : FenakColors.textSecondary,
                            ),
                          ),
                          const SizedBox(height: 3),
                          AnimatedOpacity(
                            opacity: i == currentIndex ? 1 : 0,
                            duration: const Duration(milliseconds: 150),
                            child: Container(
                              width: FenakSizes.navIndicator,
                              height: FenakSizes.navIndicator,
                              decoration: const BoxDecoration(color: FenakColors.primary, shape: BoxShape.circle),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
