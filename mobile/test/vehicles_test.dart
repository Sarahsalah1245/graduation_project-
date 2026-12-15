import 'package:fenak_app/core/storage/key_value_store.dart';
import 'package:fenak_app/core/widgets/widgets.dart';
import 'package:fenak_app/features/customer/home/customer_home_screen.dart';
import 'package:fenak_app/features/vehicles/vehicle_form_screen.dart';
import 'package:fenak_app/features/vehicles/vehicles_screen.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'helpers/fake_backend.dart';
import 'helpers/pump_app.dart';

/// S3 car screens on a fake API with the server's shapes: the C-16 gate after registration (INC-09,
/// BR-10, TC-VEH-001 / 002 / 004), C-15 with the default car (AL-07), edit (TC-VEH-007), removal
/// (TC-VEH-008 / 009) and the limit of 5 (RC-03).
void main() {
  const signedInEn = {
    StoreKeys.language: 'en',
    StoreKeys.accessToken: 'access-1',
    StoreKeys.refreshToken: 'refresh-token-number-1-0000000000',
  };

  Future<void> tapKey(WidgetTester tester, String key) async {
    await tester.ensureVisible(find.byKey(Key(key)));
    await tester.tap(find.byKey(Key(key)));
    await tester.pumpAndSettle();
  }

  /// Opens a dropdown by its shown text and picks [item].
  Future<void> pick(WidgetTester tester, String shown, String item) async {
    await tester.ensureVisible(find.text(shown).first);
    // The label sits inside the dropdown's own tap area.
    await tester.tap(find.text(shown).first, warnIfMissed: false);
    await tester.pumpAndSettle();
    await tester.tap(find.text(item).last);
    await tester.pumpAndSettle();
  }

  /// A stateful fake of `/v1/vehicles` that follows the server rules for the default car.
  FakeBackend carsBackend(List<Map<String, dynamic>> cars) {
    final backend = FakeBackend()
      ..on('GET /v1/me', (_) => (200, Fixtures.customer(vehicles: cars.length, language: 'en')))
      ..reply('GET /v1/me/privacy', 200, Fixtures.privacy())
      ..reply('GET /v1/vehicles/catalogue', 200, Fixtures.catalogue())
      ..on('GET /v1/vehicles', (_) => (200, Fixtures.vehicles(cars)))
      ..on('POST /v1/vehicles', (c) {
        final v = Fixtures.vehicle(
          'v${cars.length + 1}',
          c.body!['make'] as String,
          c.body!['model'] as String,
          c.body!['year'] as int,
          isDefault: cars.isEmpty,
        );
        cars.add(v);
        return (201, v);
      });
    return backend;
  }

  Future<void> openMyCars(WidgetTester tester) async {
    await tester.tap(find.text('Account'));
    await tester.pumpAndSettle();
    await tapKey(tester, 'account-vehicles');
    expect(find.byType(VehiclesScreen), findsOneWidget);
  }

  testWidgets('C-16 gate: a new customer must add a car; every field is required; then C-01 opens', (tester) async {
    usePhoneSize(tester);
    final cars = <Map<String, dynamic>>[];
    final backend = carsBackend(cars);
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    expect(find.byType(VehicleFormScreen), findsOneWidget);
    expect(find.byType(BackButton), findsNothing); // a gate, not a page you can leave
    expect(find.text('Choose the make first'), findsOneWidget); // the model waits for the make

    await tapKey(tester, 'vehicle-save');
    expect(find.text('Choose the make.'), findsOneWidget);
    expect(find.text('Choose the model.'), findsOneWidget);
    expect(find.text('Choose the year.'), findsOneWidget);
    expect(backend.callsTo('POST /v1/vehicles'), isEmpty);

    await pick(tester, 'Choose the make', 'Toyota');
    await pick(tester, 'Choose the model', 'Corolla');
    await pick(tester, 'Choose the year', '2026');
    await tapKey(tester, 'vehicle-save');
    expect(backend.callsTo('POST /v1/vehicles').single.body, {'make': 'Toyota', 'model': 'Corolla', 'year': 2026});
    expect(find.byType(CustomerHomeScreen), findsOneWidget);
  });

  testWidgets('C-16: a new make clears the model, so a Toyota Rio cannot be sent', (tester) async {
    usePhoneSize(tester);
    final backend = carsBackend([]);
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    await pick(tester, 'Choose the make', 'Kia');
    await pick(tester, 'Choose the model', 'Rio');
    await pick(tester, 'Kia', 'Toyota');
    expect(find.text('Rio'), findsNothing);
    expect(find.text('Choose the model'), findsOneWidget);
    await pick(tester, 'Choose the year', '2026');
    await tapKey(tester, 'vehicle-save');
    expect(find.text('Choose the model.'), findsOneWidget);
    expect(backend.callsTo('POST /v1/vehicles'), isEmpty);
  });

  testWidgets('C-16 gate: the server message is shown and the form keeps the choice', (tester) async {
    usePhoneSize(tester);
    final backend = carsBackend([])
      ..reply(
        'POST /v1/vehicles',
        400,
        FakeBackend.error('VALIDATION_FAILED', 'Some details are missing or invalid.', [
          {'field': 'model', 'issue': 'not_in_list'},
        ]),
      );
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    await pick(tester, 'Choose the make', 'Hyundai');
    await pick(tester, 'Choose the model', 'Accent');
    await pick(tester, 'Choose the year', '2026');
    await tapKey(tester, 'vehicle-save');
    expect(find.text('Some details are missing or invalid.'), findsOneWidget);
    expect(find.text('Accent'), findsOneWidget);
    expect(find.byType(VehicleFormScreen), findsOneWidget);
  });

  testWidgets('C-15: cars listed with the default marked; make default; remove with confirmation', (tester) async {
    usePhoneSize(tester);
    final cars = [
      Fixtures.vehicle('v1', 'Toyota', 'Corolla', 2015, isDefault: true),
      Fixtures.vehicle('v2', 'Kia', 'Rio', 2019),
    ];
    final backend = carsBackend(cars)
      ..on('PUT /v1/vehicles/v2/default', (_) {
        cars[0] = {...cars[0], 'isDefault': false};
        cars[1] = {...cars[1], 'isDefault': true};
        return (200, cars[1]);
      })
      ..on('DELETE /v1/vehicles/v1', (_) {
        cars.removeAt(0);
        return (204, null);
      });
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    await openMyCars(tester);
    expect(find.byKey(const Key('vehicle-default-v1')), findsOneWidget);
    expect(find.byKey(const Key('vehicle-default-v2')), findsNothing);
    expect(find.text('2 of 5'), findsOneWidget);

    await tapKey(tester, 'vehicle-menu-v2');
    await tapKey(tester, 'vehicle-action-default');
    expect(backend.callsTo('PUT /v1/vehicles/v2/default'), hasLength(1));
    expect(find.byKey(const Key('vehicle-default-v2')), findsOneWidget);
    expect(find.byKey(const Key('vehicle-default-v1')), findsNothing);

    await tapKey(tester, 'vehicle-menu-v1');
    expect(find.byKey(const Key('vehicle-action-default')), findsOneWidget); // v1 is no longer the default
    await tapKey(tester, 'vehicle-action-remove');
    expect(find.text('Remove this car?'), findsOneWidget);
    await tester.tap(find.text('Cancel'));
    await tester.pumpAndSettle();
    expect(backend.callsTo('DELETE /v1/vehicles/v1'), isEmpty);

    await tapKey(tester, 'vehicle-menu-v1');
    await tapKey(tester, 'vehicle-action-remove');
    await tester.tap(find.text('Remove').last);
    await tester.pumpAndSettle();
    expect(backend.callsTo('DELETE /v1/vehicles/v1'), hasLength(1));
    expect(find.byKey(const Key('vehicle-v1')), findsNothing);
    expect(find.text('1 of 5'), findsOneWidget);
  });

  testWidgets('TC-VEH-009: a car with an open request is kept; the server explains why', (tester) async {
    usePhoneSize(tester);
    final cars = [
      Fixtures.vehicle('v1', 'Toyota', 'Corolla', 2015, isDefault: true),
      Fixtures.vehicle('v2', 'Kia', 'Rio', 2019),
    ];
    final backend = carsBackend(cars)
      ..reply(
        'DELETE /v1/vehicles/v2',
        409,
        FakeBackend.error('VEHICLE_IN_USE', 'This vehicle has an open request, so it cannot be changed or removed.'),
      );
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    await openMyCars(tester);
    await tapKey(tester, 'vehicle-menu-v2');
    await tapKey(tester, 'vehicle-action-remove');
    await tester.tap(find.text('Remove').last);
    await tester.pumpAndSettle();
    expect(find.text('This vehicle has an open request, so it cannot be changed or removed.'), findsOneWidget);
    expect(find.byKey(const Key('vehicle-v2')), findsOneWidget);
  });

  testWidgets('TC-VEH-007: edit opens with the saved values and sends only what changed', (tester) async {
    usePhoneSize(tester);
    final cars = [Fixtures.vehicle('v1', 'Toyota', 'Corolla', 2015, isDefault: true)];
    final backend = carsBackend(cars)
      ..on('PATCH /v1/vehicles/v1', (c) {
        cars[0] = {...cars[0], ...c.body!};
        return (200, cars[0]);
      });
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    await openMyCars(tester);
    await tapKey(tester, 'vehicle-menu-v1');
    await tapKey(tester, 'vehicle-action-edit');
    expect(find.text('Edit car'), findsOneWidget);
    expect(find.text('Toyota'), findsOneWidget);
    expect(find.text('Corolla'), findsOneWidget);
    await pick(tester, '2015', '2016'); // the menu opens at the saved year
    await tapKey(tester, 'vehicle-save');
    expect(backend.callsTo('PATCH /v1/vehicles/v1').single.body, {'year': 2016});
    expect(find.byType(VehiclesScreen), findsOneWidget);
    expect(find.text('Car saved.'), findsOneWidget);
    expect(find.text('2016'), findsOneWidget);
  });

  testWidgets('C-15 add: the second car is not the default; at 5 cars adding is disabled (RC-03)', (tester) async {
    usePhoneSize(tester);
    final cars = [Fixtures.vehicle('v1', 'Toyota', 'Corolla', 2015, isDefault: true)];
    final backend = carsBackend(cars);
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    await openMyCars(tester);
    await tapKey(tester, 'vehicles-add');
    expect(find.byType(BackButton), findsOneWidget);
    await pick(tester, 'Choose the make', 'Kia');
    await pick(tester, 'Choose the model', 'Cerato');
    await pick(tester, 'Choose the year', '2026');
    await tapKey(tester, 'vehicle-save');
    expect(find.byKey(const Key('vehicle-v2')), findsOneWidget);
    expect(find.byKey(const Key('vehicle-default-v2')), findsNothing);

    cars.addAll([
      Fixtures.vehicle('v3', 'Kia', 'Rio', 2019),
      Fixtures.vehicle('v4', 'Hyundai', 'Accent', 2020),
      Fixtures.vehicle('v5', 'Toyota', 'Yaris', 2021),
    ]);
    await tester.drag(find.byType(ListView), const Offset(0, 300)); // pull to refresh
    await tester.pumpAndSettle();
    expect(find.text('You can save up to 5 cars.'), findsOneWidget);
    final add = tester.widget<FenakButton>(find.byKey(const Key('vehicles-add')));
    expect(add.onPressed, isNull);
  });

  testWidgets('removing the only car returns the customer to the C-16 gate (BR-10)', (tester) async {
    usePhoneSize(tester);
    final cars = [Fixtures.vehicle('v1', 'Toyota', 'Corolla', 2015, isDefault: true)];
    final backend = carsBackend(cars)
      ..on('DELETE /v1/vehicles/v1', (_) {
        cars.clear();
        return (204, null);
      });
    await pumpApp(tester, fakeServices(backend, stored: signedInEn));
    await openMyCars(tester);
    await tapKey(tester, 'vehicle-menu-v1');
    await tapKey(tester, 'vehicle-action-remove');
    expect(find.textContaining('is your only car'), findsOneWidget);
    await tester.tap(find.text('Remove').last);
    await tester.pumpAndSettle();
    expect(find.byType(VehicleFormScreen), findsOneWidget);
    expect(find.byType(BackButton), findsNothing);
  });
}
