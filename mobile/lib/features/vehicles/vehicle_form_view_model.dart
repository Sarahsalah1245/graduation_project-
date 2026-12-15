import 'package:material_ui/material_ui.dart';

import '../../core/api/api_exception.dart';
import '../../core/vehicles/vehicle_api.dart';
import '../../core/vehicles/vehicle_models.dart';

enum VehicleFormResult { saved, unchanged }

/// C-16 add / edit a car. Make, model and year come only from the server's fixed list (OQ-17); the
/// server checks them again. Editing sends only the changed fields.
class VehicleFormViewModel extends ChangeNotifier {
  VehicleFormViewModel({required this.api, this.original}) {
    make = original?.make;
    model = original?.model;
    year = original?.year;
    load();
  }

  final VehicleApi api;
  final Vehicle? original;

  VehicleCatalogue? catalogue;
  bool loadFailed = false;
  String? make;
  String? model;
  int? year;
  bool showErrors = false;
  bool saving = false;
  ApiException? error;

  bool get isEdit => original != null;

  List<String> get makes => catalogue == null ? const [] : (catalogue!.makes.keys.toList()..sort());

  List<String> get models => make == null ? const [] : (catalogue?.makes[make] ?? const []);

  List<int> get years {
    final list = catalogue?.years ?? const <int>[];
    // An old car saved before the range changed keeps its year selectable.
    final y = original?.year;
    return y != null && !list.contains(y) ? [...list, y] : list;
  }

  bool get makeMissing => showErrors && make == null;
  bool get modelMissing => showErrors && model == null;
  bool get yearMissing => showErrors && year == null;

  Future<void> load() async {
    loadFailed = false;
    notifyListeners();
    try {
      catalogue = await api.catalogue();
    } on ApiException {
      loadFailed = true;
    }
    notifyListeners();
  }

  void setMake(String? v) {
    if (v == make) return;
    make = v;
    model = null; // models belong to one make
    error = null;
    notifyListeners();
  }

  void setModel(String? v) {
    model = v;
    error = null;
    notifyListeners();
  }

  void setYear(int? v) {
    year = v;
    error = null;
    notifyListeners();
  }

  /// Null when the form is incomplete or the server refused (see [error]).
  Future<VehicleFormResult?> submit() async {
    if (saving) return null;
    if (make == null || model == null || year == null) {
      showErrors = true;
      notifyListeners();
      return null;
    }
    final o = original;
    if (o != null && o.make == make && o.model == model && o.year == year) return VehicleFormResult.unchanged;
    saving = true;
    error = null;
    notifyListeners();
    try {
      if (o == null) {
        await api.add(make: make!, model: model!, year: year!);
      } else {
        await api.edit(
          o.id,
          make: make != o.make ? make : null,
          model: model != o.model ? model : null,
          year: year != o.year ? year : null,
        );
      }
      return VehicleFormResult.saved;
    } on ApiException catch (e) {
      error = e;
      return null;
    } finally {
      saving = false;
      notifyListeners();
    }
  }
}
