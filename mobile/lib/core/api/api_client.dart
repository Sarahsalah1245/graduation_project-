import 'dart:async';

import 'package:dio/dio.dart';

import '../device/device_identity.dart';
import '../storage/key_value_store.dart';
import 'api_exception.dart';

/// HTTP client for the Fenak API (`/v1`, mobile audience).
///
/// - Sends `x-lang`, `x-app-version`, `x-device-id` and the bearer access token.
/// - On 401 it refreshes once (`POST /v1/auth/refresh`, rotated refresh token, SD-01) and repeats the
///   call. Concurrent 401s share one refresh ("single flight"): a rotated token can be used only once,
///   so two parallel refreshes would end the session (reuse detection).
/// - Every failure becomes an [ApiException]. When the session cannot be renewed, [onSessionEnded] runs.
class ApiClient {
  ApiClient({
    required String baseUrl,
    required this.store,
    required this.identity,
    required this.language,
    HttpClientAdapter? adapter,
  }) : _dio = Dio(
         BaseOptions(
           baseUrl: baseUrl,
           connectTimeout: const Duration(seconds: 10),
           receiveTimeout: const Duration(seconds: 20),
           contentType: Headers.jsonContentType,
           responseType: ResponseType.json,
         ),
       ) {
    if (adapter != null) _dio.httpClientAdapter = adapter;
  }

  final Dio _dio;
  final KeyValueStore store;
  final DeviceIdentity identity;

  /// Current app language, read on every request.
  final String Function() language;

  /// Called once when refresh fails (session revoked, expired or reused).
  void Function()? onSessionEnded;

  /// Called when the server requires a newer app (426).
  void Function()? onUpdateRequired;

  Future<String?>? _refreshing;

  Future<Map<String, dynamic>> get(String path) => _send('GET', path);

  Future<Map<String, dynamic>> post(String path, [Map<String, dynamic>? body, bool auth = true]) =>
      _send('POST', path, body: body, auth: auth);

  Future<Map<String, dynamic>> patch(String path, Map<String, dynamic> body) => _send('PATCH', path, body: body);

  Future<Map<String, dynamic>> _send(String method, String path, {Map<String, dynamic>? body, bool auth = true}) async {
    var token = auth ? await store.read(StoreKeys.accessToken) : null;
    try {
      return await _request(method, path, body, token);
    } on ApiException catch (e) {
      if (!auth || e.status != 401 || e.code != 'UNAUTHENTICATED') rethrow;
      token = await _refreshOnce();
      if (token == null) {
        onSessionEnded?.call();
        throw const ApiException(code: 'SESSION_EXPIRED', status: 401);
      }
      return _request(method, path, body, token);
    }
  }

  Future<Map<String, dynamic>> _request(String method, String path, Map<String, dynamic>? body, String? token) async {
    try {
      final res = await _dio.request<dynamic>(
        path,
        data: body,
        options: Options(
          method: method,
          headers: {
            'x-lang': language(),
            'x-app-version': identity.appVersion,
            'x-device-id': identity.deviceId,
            if (token != null) 'authorization': 'Bearer $token',
          },
        ),
      );
      final data = res.data;
      return data is Map<String, dynamic> ? data : <String, dynamic>{};
    } on DioException catch (e) {
      throw _toApiException(e);
    }
  }

  ApiException _toApiException(DioException e) {
    final res = e.response;
    if (res == null) return const ApiException.network();
    final data = res.data;
    final error = data is Map && data['error'] is Map ? data['error'] as Map : null;
    final code = error?['code'] as String? ?? 'INTERNAL';
    final details = error?['details'];
    final fields = details is List
        ? [
            for (final d in details)
              if (d is Map && d['field'] is String) d['field'] as String,
          ]
        : const <String>[];
    final ex = ApiException(code: code, message: error?['message'] as String?, status: res.statusCode, fields: fields);
    if (code == 'UPDATE_REQUIRED') onUpdateRequired?.call();
    return ex;
  }

  /// One refresh at a time; callers waiting on the same refresh get the same new access token.
  Future<String?> _refreshOnce() {
    return _refreshing ??= _refresh().whenComplete(() => _refreshing = null);
  }

  Future<String?> _refresh() async {
    final refresh = await store.read(StoreKeys.refreshToken);
    if (refresh == null) return null;
    try {
      final tokens = await _request('POST', '/v1/auth/refresh', {'refreshToken': refresh}, null);
      final access = tokens['accessToken'] as String?;
      final next = tokens['refreshToken'] as String?;
      if (access == null || next == null) return null;
      await store.write(StoreKeys.accessToken, access);
      await store.write(StoreKeys.refreshToken, next);
      return access;
    } on ApiException catch (e) {
      if (e.isNetwork) rethrow; // offline: keep the session, the caller shows the offline state
      await store.delete(StoreKeys.accessToken);
      await store.delete(StoreKeys.refreshToken);
      return null;
    }
  }
}
