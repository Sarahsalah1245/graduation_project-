import 'package:flutter/foundation.dart';

import '../api/api_exception.dart';
import '../storage/key_value_store.dart';
import 'auth_api.dart';
import 'auth_models.dart';

enum SessionStatus { starting, signedOut, signedIn }

/// Who is signed in and where the app should be (role gate, IA-01). The router listens to it.
///
/// The profile from `GET /v1/me` decides the screen: role, mechanic verification status and the vehicle
/// gate (BR-10, INC-09: a customer without a vehicle finishes registration at C-16 first). The server's
/// `next` hint routes the steps that have no profile yet (Google customer before the phone OTP) and is the
/// fallback; for every account the two agree (tests).
class SessionController extends ChangeNotifier {
  SessionController({required this.api, required this.store});

  final AuthApi api;
  final KeyValueStore store;

  SessionStatus status = SessionStatus.starting;
  Profile? profile;
  bool languageChosen = false;
  bool needsPhoneVerification = false;
  bool updateRequired = false;
  bool unreachable = false;

  /// Shown once on the login screen after the session ended on the server (TC-AUTH: expired session).
  bool sessionExpiredNotice = false;

  String? _next;

  /// What the role gate decides on. The router listens to this, not to every session change: a reloaded
  /// profile (new name, photo, phone or another car) must not rebuild the pages the user has open (found in
  /// S3: the phone-change page was recreated before it could close).
  final ValueNotifier<Object?> routing = ValueNotifier<Object?>(null);

  @override
  void notifyListeners() {
    super.notifyListeners();
    routing.value = (status, destination, languageChosen, sessionExpiredNotice);
  }

  @override
  void dispose() {
    routing.dispose();
    super.dispose();
  }

  Destination get destination {
    if (updateRequired) return Destination.updateRequired;
    if (status != SessionStatus.signedIn) return languageChosen ? Destination.welcome : Destination.language;
    if (needsPhoneVerification) return Destination.phoneVerify;
    if (profile != null) return destinationForProfile(profile!);
    if (unreachable) return Destination.unreachable;
    return destinationForNext(_next) ?? Destination.unreachable;
  }

  Future<void> start() async {
    languageChosen = await store.read(StoreKeys.language) != null;
    if (await store.read(StoreKeys.refreshToken) == null) {
      status = SessionStatus.signedOut;
    } else {
      status = SessionStatus.signedIn;
      await reloadProfile();
    }
    notifyListeners();
  }

  void markLanguageChosen() {
    if (languageChosen) return;
    languageChosen = true;
    notifyListeners();
  }

  /// Stores the tokens of a login / register / social response and routes by its `next` hint.
  Future<void> acceptAuthResponse(Map<String, dynamic> res) async {
    await store.write(StoreKeys.accessToken, res['accessToken'] as String);
    await store.write(StoreKeys.refreshToken, res['refreshToken'] as String);
    status = SessionStatus.signedIn;
    sessionExpiredNotice = false;
    _next = res['next'] as String?;
    final user = res['user'];
    needsPhoneVerification = _next == 'PHONE_OTP' || (user is Map && user['phoneVerified'] == false);
    profile = null;
    if (needsPhoneVerification) {
      notifyListeners();
    } else {
      await reloadProfile(); // one notification, with the profile, so the screen does not jump
    }
  }

  /// After the one-time phone verification of a Google customer (`next`: C-16).
  Future<void> phoneVerified(String? next) async {
    needsPhoneVerification = false;
    _next = next;
    await reloadProfile();
  }

  Future<void> reloadProfile() async {
    try {
      profile = await api.me();
      unreachable = false;
      needsPhoneVerification = false;
    } on ApiException catch (e) {
      if (e.code == 'PHONE_VERIFICATION_REQUIRED') {
        needsPhoneVerification = true;
      } else if (e.endsSession) {
        await _clear(expired: true);
      } else if (e.code == 'UPDATE_REQUIRED') {
        updateRequired = true;
      } else {
        unreachable = true;
      }
    }
    notifyListeners();
  }

  /// Retry after [Destination.unreachable]: the profile decides the screen again.
  Future<void> retry() async {
    _next = null;
    await reloadProfile();
  }

  void replaceProfile(Profile p) {
    profile = p;
    notifyListeners();
  }

  Future<void> logout() async {
    try {
      await api.logout();
    } on ApiException {
      // Logged out locally in any case; the server session expires on its own (SD-01).
    }
    await _clear(expired: false);
  }

  /// The API client calls this when a refresh fails (revoked, expired or reused token).
  Future<void> sessionEnded() => _clear(expired: true);

  void markUpdateRequired() {
    updateRequired = true;
    notifyListeners();
  }

  Future<void> _clear({required bool expired}) async {
    await store.delete(StoreKeys.accessToken);
    await store.delete(StoreKeys.refreshToken);
    final wasSignedIn = status == SessionStatus.signedIn;
    status = SessionStatus.signedOut;
    profile = null;
    _next = null;
    needsPhoneVerification = false;
    unreachable = false;
    // The API client and the failed call both report an ended session; the second report must not
    // erase the notice set by the first.
    if (!expired) {
      sessionExpiredNotice = false;
    } else if (wasSignedIn) {
      sessionExpiredNotice = true;
    }
    notifyListeners();
  }
}
