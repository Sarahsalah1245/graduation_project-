import 'package:material_ui/material_ui.dart';

import '../theme/fenak_tokens.dart';
import '../theme/fenak_typography.dart';
import 'status_badge.dart';

/// Bordered white surface used by every card (Figma Service Card 9:77 / Provider Card 9:78).
class FenakCard extends StatelessWidget {
  const FenakCard({super.key, required this.child, this.onTap, this.padding});

  final Widget child;
  final VoidCallback? onTap;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: FenakColors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(FenakRadius.md),
        side: const BorderSide(color: FenakColors.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(padding: padding ?? const EdgeInsets.all(FenakSpacing.lg), child: child),
      ),
    );
  }
}

/// Compact service entry tile (Figma 11:14). Choosing a tile opens a flow; it never creates a request.
class ServiceTile extends StatelessWidget {
  const ServiceTile({super.key, required this.title, required this.subtitle, required this.icon, this.onTap});

  final String title;
  final String subtitle;
  final IconData icon;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Semantics(
      button: true,
      label: '$title. $subtitle',
      excludeSemantics: true,
      child: ConstrainedBox(
        // Grows for long titles and large system font sizes instead of cutting text off.
        constraints: const BoxConstraints(minHeight: FenakSizes.serviceTileHeight),
        child: FenakCard(
          onTap: onTap,
          padding: const EdgeInsetsDirectional.fromSTEB(FenakSpacing.md, 14, FenakSpacing.md, FenakSpacing.md),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: const BoxDecoration(color: FenakColors.brandSubtle, shape: BoxShape.circle),
                child: Icon(icon, size: 18, color: FenakColors.primary),
              ),
              const SizedBox(height: FenakSpacing.lg),
              Text(title, style: text.titleSmall, maxLines: 2, overflow: TextOverflow.ellipsis),
              Text(subtitle, style: FenakTypography.caption(context), maxLines: 1, overflow: TextOverflow.ellipsis),
            ],
          ),
        ),
      ),
    );
  }
}

/// Mechanic / provider summary (Figma Provider Card 9:78): name, rating, distance, status.
class ProviderCard extends StatelessWidget {
  const ProviderCard({
    super.key,
    required this.name,
    required this.rating,
    required this.distanceLabel,
    required this.statusLabel,
    this.statusType = StatusBadgeType.success,
    this.onTap,
  });

  final String name;
  final double rating;
  final String distanceLabel;
  final String statusLabel;
  final StatusBadgeType statusType;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return FenakCard(
      onTap: onTap,
      child: Row(
        children: [
          const CircleAvatar(
            radius: 24,
            backgroundColor: FenakColors.brandSubtle,
            child: Icon(Icons.build_outlined, color: FenakColors.primary),
          ),
          const SizedBox(width: FenakSpacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name, style: text.titleSmall, maxLines: 1, overflow: TextOverflow.ellipsis),
                const SizedBox(height: FenakSpacing.xs),
                Row(
                  children: [
                    const Icon(Icons.star_rounded, size: 16, color: FenakColors.warning),
                    const SizedBox(width: FenakSpacing.xs),
                    Text(rating.toStringAsFixed(1), style: text.bodySmall),
                    const SizedBox(width: FenakSpacing.md),
                    const Icon(Icons.place_outlined, size: 16, color: FenakColors.textSecondary),
                    const SizedBox(width: FenakSpacing.xs),
                    Flexible(
                      child: Text(distanceLabel, style: text.bodySmall, overflow: TextOverflow.ellipsis),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(width: FenakSpacing.sm),
          StatusBadge(label: statusLabel, type: statusType),
        ],
      ),
    );
  }
}
