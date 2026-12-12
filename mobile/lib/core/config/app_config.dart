/// Build-time settings from `--dart-define` (Master Prompt §14). No keys are ever committed.
abstract final class AppConfig {
  /// Phone over USB uses `adb reverse tcp:8080 tcp:8080`, so the API is on the phone's localhost.
  static const String apiBaseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: 'http://127.0.0.1:8080');

  /// Empty until the team supplies a key; the app then shows the labelled map preview.
  static const String mapsApiKey = String.fromEnvironment('MAPS_API_KEY');

  /// `dev` (simulated OTP, banner shown) or `firebase` (on hold until the team's keys arrive).
  static const String otpMode = String.fromEnvironment('OTP_MODE', defaultValue: 'dev');

  static bool get isDevOtp => otpMode != 'firebase';
  static bool get hasMapsKey => mapsApiKey.isNotEmpty;
}
