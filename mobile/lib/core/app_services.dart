import 'package:dio/dio.dart';

import 'api/api_client.dart';
import 'auth/auth_api.dart';
import 'auth/identity_services.dart';
import 'auth/session_controller.dart';
import 'config/app_config.dart';
import 'device/device_identity.dart';
import 'locale/locale_controller.dart';
import 'storage/key_value_store.dart';

/// Everything the screens need, created once at start-up (tests build it with fakes).
class AppServices {
  AppServices._({
    required this.store,
    required this.locale,
    required this.api,
    required this.auth,
    required this.session,
    required this.otp,
    required this.google,
  });

  factory AppServices.create({
    required KeyValueStore store,
    required DeviceIdentity identity,
    LocaleController? locale,
    String baseUrl = AppConfig.apiBaseUrl,
    HttpClientAdapter? adapter,
    OtpService? otp,
    GoogleSignInService? google,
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
      session: session,
      otp: otp ?? (AppConfig.isDevOtp ? DevOtpService() : UnavailableOtpService()),
      google:
          google ?? (AppConfig.isDevOtp ? DevGoogleSignInService(identity.deviceId) : UnavailableGoogleSignInService()),
    );
  }

  final KeyValueStore store;
  final LocaleController locale;
  final ApiClient api;
  final AuthApi auth;
  final SessionController session;
  final OtpService otp;
  final GoogleSignInService google;

  Future<void> start() async {
    await locale.load();
    await session.start();
  }
}
