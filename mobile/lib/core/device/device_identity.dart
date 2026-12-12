import 'package:package_info_plus/package_info_plus.dart';
import 'package:uuid/uuid.dart';

import '../storage/key_value_store.dart';

/// Values the app sends on every request: `x-device-id` (rate limits per device, SD-06) and
/// `x-app-version` (GAP-29: below the server's minimum the API answers 426 UPDATE_REQUIRED).
class DeviceIdentity {
  const DeviceIdentity({required this.deviceId, required this.appVersion});

  final String deviceId;
  final String appVersion;

  /// A random id created once per installation; it identifies no person and no hardware.
  static Future<DeviceIdentity> load(KeyValueStore store) async {
    var id = await store.read(StoreKeys.deviceId);
    if (id == null || !RegExp(r'^[A-Za-z0-9_-]{8,128}$').hasMatch(id)) {
      id = const Uuid().v4().replaceAll('-', '');
      await store.write(StoreKeys.deviceId, id);
    }
    final info = await PackageInfo.fromPlatform();
    return DeviceIdentity(deviceId: id, appVersion: info.version);
  }
}
