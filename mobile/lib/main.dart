import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'core/app_services.dart';
import 'core/device/device_identity.dart';
import 'core/storage/key_value_store.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final store = SecureKeyValueStore();
  final services = AppServices.create(store: store, identity: await DeviceIdentity.load(store));
  runApp(FenakRoot(services: services));
  await services.start();
}
