import '../auth/auth_models.dart';
import '../auth/session_controller.dart';

/// Route paths, and the role gate that decides which ones a user may see (IA-01).
abstract final class Routes {
  static const starting = '/starting';
  static const language = '/language'; // G-01
  static const welcome = '/welcome'; // G-02
  static const login = '/login'; // G-05
  static const register = '/register'; // G-03 + G-04
  static const reset = '/reset'; // G-06
  static const phoneVerify = '/phone-verify'; // SD-02
  static const addVehicle = '/add-vehicle'; // C-16 gate
  static const customer = '/customer'; // C-01 tabs + C-17
  static const vehicles = '/customer/vehicles'; // C-15
  static const vehicleForm = '/customer/vehicles/form'; // C-16 from C-15 (extra: the car to edit)
  static const customerPhone = '/customer/phone'; // phone change from C-17
  static const mechanicGate = '/mechanic-gate'; // M-01 verification status (gate)
  static const mechanicDocuments = '/mechanic-gate/documents'; // M-02 document upload
  static const mechanic = '/mechanic'; // verified mechanic tabs + M-10
  static const mechanicPhone = '/mechanic/phone'; // phone change from M-10
  static const update = '/update'; // GAP-29
  static const unreachable = '/unreachable';
  static const designPreview = '/design-preview'; // debug builds only

  /// Screens a signed-out user may open.
  static const guest = {language, welcome, login, register, reset};

  static String forDestination(Destination d) => switch (d) {
    Destination.language => language,
    Destination.welcome => welcome,
    Destination.login => login,
    Destination.phoneVerify => phoneVerify,
    Destination.addVehicle => addVehicle,
    Destination.customerHome => customer,
    Destination.mechanicGate => mechanicGate,
    Destination.mechanicHome => mechanic,
    Destination.updateRequired => update,
    Destination.unreachable => unreachable,
  };

  /// The redirect for [location], or null to stay. Pure, so it is unit-tested for every role.
  ///
  /// - Signed out: only guest screens (G-01 first, once).
  /// - Signed in: the screen of the session's destination and the pages under it (C-15 under C-01).
  ///   A customer cannot open mechanic screens and the reverse, a pending mechanic cannot open the job
  ///   tabs, a customer without a car cannot get past C-16, and nobody signed in sees the guest screens.
  static String? redirect(SessionController s, String location, {bool allowDesignPreview = false}) {
    if (allowDesignPreview && location == designPreview) return null;
    if (s.status == SessionStatus.starting) return location == starting ? null : starting;
    final d = s.destination;
    if (d == Destination.updateRequired) return location == update ? null : update;
    if (s.status == SessionStatus.signedOut) {
      if (!s.languageChosen) return location == language ? null : language;
      if (guest.contains(location)) return null;
      return s.sessionExpiredNotice ? login : welcome;
    }
    final target = forDestination(d);
    return location == target || location.startsWith('$target/') ? null : target;
  }
}
