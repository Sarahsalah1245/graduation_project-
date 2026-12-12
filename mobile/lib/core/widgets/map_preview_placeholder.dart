import 'package:material_ui/material_ui.dart';

import '../theme/fenak_tokens.dart';

/// Map preview used until Google Maps is connected (no MAPS_API_KEY yet). It is drawn, not live,
/// and says so on screen (Master Prompt §14: never pretend a fallback map is live).
/// Geometry follows Figma C-01 node 12:14.
class MapPreviewPlaceholder extends StatelessWidget {
  const MapPreviewPlaceholder({super.key, required this.title, required this.notLiveLabel});

  final String title;
  final String notLiveLabel;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Semantics(
      label: '$title. $notLiveLabel',
      excludeSemantics: true,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(FenakRadius.lg),
        child: SizedBox(
          height: FenakSizes.mapPreviewHeight,
          child: Stack(
            children: [
              const Positioned.fill(child: CustomPaint(painter: _RoadsPainter())),
              PositionedDirectional(
                top: FenakSpacing.md,
                start: FenakSpacing.lg,
                end: FenakSpacing.lg,
                child: Text(title, style: text.labelSmall),
              ),
              const Align(
                alignment: Alignment(-0.3, -0.15),
                child: _Marker(size: 16, color: FenakColors.primary),
              ),
              const Align(
                alignment: Alignment(0.42, 0.25),
                child: _Marker(size: 20, color: FenakColors.emergency),
              ),
              PositionedDirectional(
                bottom: FenakSpacing.sm,
                start: FenakSpacing.md,
                end: FenakSpacing.md,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: FenakSpacing.sm, vertical: FenakSpacing.xs),
                  decoration: BoxDecoration(
                    color: FenakColors.surface.withValues(alpha: 0.9),
                    borderRadius: BorderRadius.circular(FenakRadius.sm),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.info_outline_rounded, size: 14, color: FenakColors.textSecondary),
                      const SizedBox(width: FenakSpacing.xs),
                      Expanded(child: Text(notLiveLabel, style: text.bodySmall!.copyWith(fontSize: 10), maxLines: 2)),
                    ],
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

class _Marker extends StatelessWidget {
  const _Marker({required this.size, required this.color});

  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: color,
        shape: BoxShape.circle,
        border: Border.all(color: FenakColors.surface, width: 3),
      ),
    );
  }
}

class _RoadsPainter extends CustomPainter {
  const _RoadsPainter();

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(Offset.zero & size, Paint()..color = FenakColors.brandSubtle);
    final road = Paint()
      ..color = FenakColors.surface
      ..strokeCap = StrokeCap.round;
    final w = size.width, h = size.height;
    canvas.drawLine(Offset(-12, h * 0.35), Offset(w + 12, h * 0.35), road..strokeWidth = 16);
    canvas.drawLine(Offset(w * 0.06, h * 0.75), Offset(w + 12, h * 0.75), road..strokeWidth = 13);
    canvas.drawLine(Offset(w * 0.25, -12), Offset(w * 0.25, h + 12), road..strokeWidth = 15);
    canvas.drawLine(Offset(w * 0.68, -12), Offset(w * 0.5, h + 12), road..strokeWidth = 15);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
