import 'package:material_ui/material_ui.dart';

import '../theme/fenak_tokens.dart';

enum StatusBadgeType { success, warning, info, emergency }

/// Pill badge from Figma component 9:35. Emergency red only for critical / emergency status.
class StatusBadge extends StatelessWidget {
  const StatusBadge({super.key, required this.label, this.type = StatusBadgeType.success});

  final String label;
  final StatusBadgeType type;

  Color get _color => switch (type) {
    StatusBadgeType.success => FenakColors.success,
    StatusBadgeType.warning => FenakColors.warning,
    StatusBadgeType.info => FenakColors.info,
    StatusBadgeType.emergency => FenakColors.emergency,
  };

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: FenakSpacing.md, vertical: 5),
      decoration: BoxDecoration(color: _color, borderRadius: BorderRadius.circular(FenakRadius.full)),
      child: Text(label, style: Theme.of(context).textTheme.labelSmall!.copyWith(color: FenakColors.textOnBrand)),
    );
  }
}
