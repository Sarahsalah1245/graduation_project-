import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_services.dart';
import '../../core/theme/fenak_tokens.dart';
import '../../core/vehicles/vehicle_models.dart';
import '../../core/widgets/widgets.dart';
import '../../l10n/app_localizations.dart';
import '../auth/auth_widgets.dart';
import 'vehicle_form_view_model.dart';

/// C-16 Add / edit a car (no Figma frame; built from the spec and the design system).
///
/// - As the vehicle gate ([gate] true): a customer without a car sees only this screen (INC-09, BR-10).
///   Saving reloads the profile, and the role gate then opens C-01.
/// - From C-15: add or edit ([vehicle]); returns true to C-15 when something was saved.
class VehicleFormScreen extends StatelessWidget {
  const VehicleFormScreen({super.key, this.vehicle, this.gate = false});

  final Vehicle? vehicle;
  final bool gate;

  @override
  Widget build(BuildContext context) {
    final services = context.read<AppServices>();
    return ChangeNotifierProvider(
      create: (_) => VehicleFormViewModel(api: services.vehicles, original: vehicle),
      child: _VehicleFormView(gate: gate),
    );
  }
}

class _VehicleFormView extends StatelessWidget {
  const _VehicleFormView({required this.gate});

  final bool gate;

  Future<void> _save(BuildContext context, VehicleFormViewModel vm) async {
    final services = context.read<AppServices>();
    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final result = await vm.submit();
    if (result == null || !context.mounted) return;
    if (gate) {
      messenger.showSnackBar(SnackBar(content: Text(l10n.vehicleSaved)));
      await services.session.reloadProfile(); // vehicleCount 1 → the role gate opens C-01
      return;
    }
    context.pop(result == VehicleFormResult.saved);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final vm = context.watch<VehicleFormViewModel>();
    final services = context.read<AppServices>();
    final title = gate ? l10n.addVehicleTitle : (vm.isEdit ? l10n.vehicleEditTitle : l10n.vehicleAdd);

    if (vm.catalogue == null) {
      return Scaffold(
        body: SafeArea(
          child: vm.loadFailed
              ? MessageView(
                  icon: Icons.cloud_off_rounded,
                  title: l10n.errorTitle,
                  body: l10n.networkError,
                  actionLabel: l10n.retry,
                  onAction: vm.load,
                  isError: true,
                )
              : LoadingView(label: l10n.loadingLabel),
        ),
      );
    }

    return AuthPage(
      showBack: !gate,
      children: [
        PageHeading(title: title, subtitle: gate ? l10n.addVehicleBody : l10n.vehicleFormBody),
        FormErrorBanner(message: vm.error == null ? null : errorText(l10n, vm.error!)),
        FenakDropdownField<String>(
          fieldKey: const Key('vehicle-make'),
          label: l10n.vehicleMakeLabel,
          hint: l10n.vehicleMakeHint,
          value: vm.make,
          items: [for (final m in vm.makes) (m, m)],
          itemTextDirection: TextDirection.ltr,
          errorText: vm.makeMissing ? l10n.vehicleMakeRequired : null,
          onChanged: vm.saving ? null : vm.setMake,
        ),
        const SizedBox(height: FenakSpacing.lg),
        FenakDropdownField<String>(
          fieldKey: const Key('vehicle-model'),
          label: l10n.vehicleModelLabel,
          hint: vm.make == null ? l10n.vehicleModelFirst : l10n.vehicleModelHint,
          value: vm.model,
          items: [for (final m in vm.models) (m, m)],
          itemTextDirection: TextDirection.ltr,
          errorText: vm.modelMissing ? l10n.vehicleModelRequired : null,
          onChanged: vm.make == null || vm.saving ? null : vm.setModel,
        ),
        const SizedBox(height: FenakSpacing.lg),
        FenakDropdownField<int>(
          fieldKey: const Key('vehicle-year'),
          label: l10n.vehicleYearLabel,
          hint: l10n.vehicleYearHint,
          value: vm.year,
          items: [for (final y in vm.years) (y, '$y')],
          errorText: vm.yearMissing ? l10n.vehicleYearRequired : null,
          onChanged: vm.saving ? null : vm.setYear,
        ),
        const SizedBox(height: FenakSpacing.xl),
        FenakButton(
          key: const Key('vehicle-save'),
          label: l10n.vehicleSave,
          size: FenakButtonSize.large,
          loading: vm.saving,
          onPressed: () => _save(context, vm),
        ),
        if (gate) ...[
          const SizedBox(height: FenakSpacing.lg),
          Center(
            child: TextButton.icon(
              key: const Key('vehicle-gate-logout'),
              style: TextButton.styleFrom(minimumSize: const Size(0, FenakSizes.minTouchTarget)),
              onPressed: services.session.logout,
              icon: const Icon(Icons.logout_rounded, size: 18),
              label: Text(l10n.logout),
            ),
          ),
        ],
      ],
    );
  }
}
