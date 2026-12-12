/// An error from the Fenak API, or a network failure.
///
/// The server answers `{ error: { code, message, details } }` with a stable code and a message already
/// in the caller's language (`x-lang`, shared/errors.ts). The app shows that message; screens branch on
/// [code] only where the flow changes (for example `USE_PROVIDER_SIGN_IN` or `UPDATE_REQUIRED`).
class ApiException implements Exception {
  const ApiException({required this.code, this.message, this.status, this.fields = const []});

  /// No response from the server (offline, timeout, server down).
  const ApiException.network() : this(code: networkCode);

  static const String networkCode = 'NETWORK';

  final String code;

  /// Localised server message; null for network errors (the app has its own text).
  final String? message;
  final int? status;

  /// Field names from `VALIDATION_FAILED` details, e.g. `phone`.
  final List<String> fields;

  bool get isNetwork => code == networkCode;

  /// The session cannot continue: the user must log in again.
  bool get endsSession => code == 'UNAUTHENTICATED' || code == 'SESSION_EXPIRED';

  @override
  String toString() => 'ApiException($code, $status)';
}
