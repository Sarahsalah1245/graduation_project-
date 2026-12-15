import '../api/api_client.dart';
import 'vehicle_models.dart';

/// Calls for C-15 / C-16 (`/v1/vehicles`, customers only; the catalogue also for mechanics).
class VehicleApi {
  VehicleApi(this._api);

  final ApiClient _api;

  Future<VehicleCatalogue> catalogue() async => VehicleCatalogue.fromJson(await _api.get('/v1/vehicles/catalogue'));

  Future<VehicleList> list() async => VehicleList.fromJson(await _api.get('/v1/vehicles'));

  Future<Vehicle> add({required String make, required String model, required int year}) async =>
      Vehicle.fromJson(await _api.post('/v1/vehicles', {'make': make, 'model': model, 'year': year}));

  /// Sends only what changed (the server refuses an empty edit).
  Future<Vehicle> edit(String id, {String? make, String? model, int? year}) async =>
      Vehicle.fromJson(await _api.patch('/v1/vehicles/$id', {'make': ?make, 'model': ?model, 'year': ?year}));

  Future<void> remove(String id) => _api.delete('/v1/vehicles/$id');

  Future<Vehicle> makeDefault(String id) async => Vehicle.fromJson(await _api.put('/v1/vehicles/$id/default'));
}
