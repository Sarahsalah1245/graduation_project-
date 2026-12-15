import 'package:dio/dio.dart';

import 'api/api_client.dart';
import 'auth/auth_api.dart';
import 'auth/identity_services.dart';
import 'auth/session_controller.dart';
import 'config/app_config.dart';
import 'device/device_identity.dart';
import 'locale/locale_controller.dart';
import 'media/document_picker.dart';
import 'media/photo_picker.dart';
import 'storage/key_value_store.dart';
import 'vehicles/vehicle_api.dart';
import 'verification/verification_api.dart';

/// Everything the screens need, created once at start-up (tests build it with fakes).
class AppServices {
  AppServices._({
    required this.store,
    required this.locale,
    required this.api,
    required this.auth,
    required this.vehicles,
    required this.session,
    required this.otp,
    required this.google,
    required this.photos,
    required this.verification,
    required this.documents,
  });

  factory AppServices.create({
    required KeyValueStore store,
    required DeviceIdentity identity,
    LocaleController? locale,
    String baseUrl = AppConfig.apiBaseUrl,
    HttpClientAdapter? adapter,
    OtpService? otp,
    GoogleSignInService? google,
    PhotoPicker? photos,
    DocumentPicker? documents,
  }) {
    final loc = locale ?? LocaleController(LocaleController.arabic, store);
    final api = ApiClient(
      baseUrl: baseUrl,
      store: store,
      identity: identity,
      language: () => loc.code,
      adapter: adapter,
    );
    final auth = AuthApi(api);
    final session = SessionController(api: auth, store: store);
    api
      ..onSessionEnded = session.sessionEnded
      ..onUpdateRequired = session.markUpdateRequired;
    return AppServices._(
      store: store,
      locale: loc,
      api: api,
      auth: auth,
      vehicles: VehicleApi(api),
      session: session,
      otp: otp ?? (AppConfig.isDevOtp ? DevOtpService() : UnavailableOtpService()),
      google:
          google ?? (AppConfig.isDevOtp ? DevGoogleSignInService(identity.deviceId) : UnavailableGoogleSignInService()),
      photos: photos ?? DevicePhotoPicker(),
      verification: VerificationApi(api),
      documents: documents ?? DeviceDocumentPicker(),
    );
  }

  final KeyValueStore store;
  final LocaleController locale;
  final ApiClient api;
  final AuthApi auth;
  final VehicleApi vehicles;
  final SessionController session;
  final OtpService otp;
  final GoogleSignInService google;
  final PhotoPicker photos;
  final VerificationApi verification;
  final DocumentPicker documents;

  Future<void> start() async {
    await locale.load();
    await session.start();
  }
}
