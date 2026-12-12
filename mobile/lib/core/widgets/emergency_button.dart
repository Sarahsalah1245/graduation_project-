import 'package:material_ui/material_ui.dart';

import '../theme/fenak_tokens.dart';

/// Large red roadside-emergency action (Figma C-01 node 12:23; NFR-008: reachable in one tap
/// from home, 56 px tall). It only opens the emergency confirmation; it never sends by itself.
class EmergencyButton extends StatelessWidget {
  const EmergencyButton({super.key, required this.label, required this.onPressed, this.hint});

  final String label;
  final String? hint;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: label,
      hint: hint,
      excludeSemantics: true,
      child: Material(
        color: FenakColors.emergency,
        borderRadius: BorderRadius.circular(FenakRadius.md),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onPressed,
          child: SizedBox(
            height: FenakSizes.emergencyButton,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.sos_rounded, color: FenakColors.textOnBrand, size: 24),
                const SizedBox(width: FenakSpacing.sm),
                Flexible(
                  child: Text(
                    label,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.titleSmall!.copyWith(color: FenakColors.textOnBrand),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
