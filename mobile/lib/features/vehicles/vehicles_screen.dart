import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/api/api_exception.dart';
import '../../core/app_services.dart';
import '../../core/routing/routes.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/vehicles/vehicle_models.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';
import '../auth/auth_widgets.dart';

enum _Action { edit, makeDefault, remove }

/// C-15 My cars (no Figma frame). Lists the saved cars with the default one marked (AL-07), and adds,
/// edits, removes (`/v1/vehicles`) or changes the default (`PUT /v1/vehicles/:id/default`). A car with an
/// open request cannot be edited or removed: the server refuses with VEHICLE_IN_USE and its message is
/// shown. The service history per car arrives with S10.
class VehiclesScreen extends StatefulWidget {
  const VehiclesScreen({super.key});

  @override
  State<VehiclesScreen> createState() => _VehiclesScreenState();
}

class _VehiclesScreenState extends State<VehiclesScreen> {
  VehicleList? _list;
  bool _failed = false;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _failed = false);
    try {
      final list = await context.read<AppServices>().vehicles.list();
      if (mounted) setState(() => _list = list);
    } on ApiException {
      if (mounted) setState(() => _failed = true);
    }
  }

  void _snack(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  /// Runs one change, then reloads the list and the profile (the vehicle gate counts the cars).
  Future<void> _change(Future<void> Function() action, String done) async {
    final services = context.read<AppServices>();
    final l10n = AppLocalizations.of(context);
    setState(() => _busy = true);
    try {
      await action();
      if (!mounted) return;
      _snack(done);
      await _load();
      await services.session.reloadProfile();
    } on ApiException catch (e) {
      if (mounted) _snack(errorText(l10n, e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _openForm([Vehicle? v]) async {
    final saved = await context.push<bool>(Routes.vehicleForm, extra: v);
    if (saved == true && mounted) {
      _snack(AppLocalizations.of(context).vehicleSaved);
      await _load();
      if (mounted) await context.read<AppServices>().session.reloadProfile();
    }
  }

  Future<void> _onAction(_Action a, Vehicle v) async {
    final services = context.read<AppServices>();
    final l10n = AppLocalizations.of(context);
    switch (a) {
      case _Action.edit:
        await _openForm(v);
      case _Action.makeDefault:
        await _change(() => services.vehicles.makeDefault(v.id), l10n.vehicleDefaultSet(ltrIsolate(v.title)));
      case _Action.remove:
        final last = (_list?.vehicles.length ?? 0) <= 1;
        final ok = await showFenakConfirmation(
          context,
          title: l10n.vehicleRemoveTitle,
          body: last ? l10n.vehicleRemoveLastBody(ltrIsolate(v.title)) : l10n.vehicleRemoveBody(ltrIsolate(v.title)),
          confirmLabel: l10n.vehicleRemove,
          cancelLabel: l10n.cancel,
        );
        if (ok && mounted) await _change(() => services.vehicles.remove(v.id), l10n.vehicleRemoved);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final list = _list;
    return Scaffold(
      appBar: AppBar(title: Text(l10n.vehiclesTitle)),
      body: SafeArea(
        child: list == null
            ? (_failed
                  ? MessageView(
                      icon: Icons.cloud_off_rounded,
                      title: l10n.errorTitle,
                      body: l10n.networkError,
                      actionLabel: l10n.retry,
                      onAction: _load,
                      isError: true,
                    )
                  : LoadingView(label: l10n.loadingLabel))
            : RefreshIndicator(
                onRefresh: _load,
                child: ListView(
                  padding: const EdgeInsets.all(FenakSpacing.lg),
                  children: [
                    Text(l10n.vehiclesSubtitle, style: text.bodySmall),
                    const SizedBox(height: FenakSpacing.lg),
                    for (final v in list.vehicles)
                      Padding(
                        padding: const EdgeInsets.only(bottom: FenakSpacing.md),
                        child: _VehicleCard(vehicle: v, busy: _busy, onAction: (a) => _onAction(a, v)),
                      ),
                    if (_busy) const LinearProgressIndicator(),
                    const SizedBox(height: FenakSpacing.md),
                    FenakButton(
                      key: const Key('vehicles-add'),
                      label: l10n.vehicleAdd,
                      icon: Icons.add_rounded,
                      variant: FenakButtonVariant.secondary,
                      size: FenakButtonSize.large,
                      onPressed: list.full || _busy ? null : _openForm,
                    ),
                    const SizedBox(height: FenakSpacing.sm),
                    Text(
                      list.full
                          ? l10n.vehicleLimitReached(list.maxVehicles)
                          : l10n.vehicleCount(list.vehicles.length, list.maxVehicles),
                      key: const Key('vehicles-limit'),
                      style: text.bodySmall,
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
      ),
    );
  }
}

class _VehicleCard extends StatelessWidget {
  const _VehicleCard({required this.vehicle, required this.busy, required this.onAction});

  final Vehicle vehicle;
  final bool busy;
  final ValueChanged<_Action> onAction;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final v = vehicle;
    return FenakCard(
      key: Key('vehicle-${v.id}'),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: FenakColors.brandSubtle,
              borderRadius: BorderRadius.circular(FenakRadius.md),
            ),
            child: const Icon(Icons.directions_car_outlined, color: FenakColors.primary),
          ),
          const SizedBox(width: FenakSpacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Latin names: isolated so they read correctly in an Arabic layout.
                Text(ltrIsolate(v.title), style: text.titleMedium),
                Text('${v.year}', style: text.bodySmall),
                if (v.isDefault) ...[
                  const SizedBox(height: FenakSpacing.xs),
                  StatusBadge(
                    key: Key('vehicle-default-${v.id}'),
                    label: l10n.vehicleDefault,
                    type: StatusBadgeType.success,
                  ),
                ],
              ],
            ),
          ),
          PopupMenuButton<_Action>(
            key: Key('vehicle-menu-${v.id}'),
            enabled: !busy,
            tooltip: l10n.vehicleActions(ltrIsolate(v.title)),
            icon: const Icon(Icons.more_vert_rounded),
            onSelected: onAction,
            itemBuilder: (_) => [
              PopupMenuItem(key: const Key('vehicle-action-edit'), value: _Action.edit, child: Text(l10n.vehicleEdit)),
              if (!v.isDefault)
                PopupMenuItem(
                  key: const Key('vehicle-action-default'),
                  value: _Action.makeDefault,
                  child: Text(l10n.vehicleMakeDefault),
                ),
              PopupMenuItem(
                key: const Key('vehicle-action-remove'),
                value: _Action.remove,
                child: Text(l10n.vehicleRemove, style: const TextStyle(color: FenakColors.emergency)),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
