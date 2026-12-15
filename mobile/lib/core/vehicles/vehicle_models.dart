/// A saved car (`/v1/vehicles`, F-03). Make and model come from the fixed list (OQ-17); no plate or
/// mileage (INC-05). One car is the default (AL-07): the first one, changeable on C-15.
class Vehicle {
  const Vehicle({
    required this.id,
    required this.make,
    required this.model,
    required this.year,
    required this.isDefault,
  });

  factory Vehicle.fromJson(Map<String, dynamic> j) => Vehicle(
    id: j['id'] as String,
    make: j['make'] as String,
    model: j['model'] as String,
    year: j['year'] as int,
    isDefault: j['isDefault'] == true,
  );

  final String id;
  final String make;
  final String model;
  final int year;
  final bool isDefault;

  String get title => '$make $model';
}

/// The fixed make → model list and year range for C-16 (`GET /v1/vehicles/catalogue`).
class VehicleCatalogue {
  const VehicleCatalogue({
    required this.makes,
    required this.yearMin,
    required this.yearMax,
    required this.maxVehicles,
  });

  factory VehicleCatalogue.fromJson(Map<String, dynamic> j) => VehicleCatalogue(
    makes: {
      for (final m in (j['makes'] as List? ?? const []))
        (m as Map)['make'] as String: [for (final model in (m['models'] as List)) model as String],
    },
    yearMin: j['yearMin'] as int,
    yearMax: j['yearMax'] as int,
    maxVehicles: j['maxVehicles'] as int? ?? 5,
  );

  final Map<String, List<String>> makes;
  final int yearMin;
  final int yearMax;
  final int maxVehicles;

  /// Newest first, as people usually pick a recent year.
  List<int> get years => [for (var y = yearMax; y >= yearMin; y--) y];
}

/// The customer's cars and the limit (`GET /v1/vehicles`).
class VehicleList {
  const VehicleList({required this.vehicles, required this.maxVehicles});

  factory VehicleList.fromJson(Map<String, dynamic> j) => VehicleList(
    vehicles: [for (final v in (j['vehicles'] as List? ?? const [])) Vehicle.fromJson(v as Map<String, dynamic>)],
    maxVehicles: j['maxVehicles'] as int? ?? 5,
  );

  final List<Vehicle> vehicles;
  final int maxVehicles;

  bool get full => vehicles.length >= maxVehicles;
}
