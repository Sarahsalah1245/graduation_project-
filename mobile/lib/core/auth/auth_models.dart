enum UserRole { customer, mechanic }

enum VerificationStatus { pending, verified, rejected }

/// Own profile from `GET /v1/me` (C-17 / M-10).
class Profile {
  const Profile({
    required this.id,
    required this.role,
    required this.firstName,
    required this.lastName,
    required this.phone,
    required this.language,
    this.photoUrl,
    this.vehicleCount,
    this.verificationStatus,
    this.rejectionReason,
  });

  factory Profile.fromJson(Map<String, dynamic> j) => Profile(
    id: j['id'] as String,
    role: j['role'] == 'mechanic' ? UserRole.mechanic : UserRole.customer,
    firstName: j['firstName'] as String? ?? '',
    lastName: j['lastName'] as String? ?? '',
    phone: j['phone'] as String?,
    language: j['language'] as String? ?? 'ar',
    photoUrl: j['photoUrl'] as String?,
    vehicleCount: j['vehicleCount'] as int?,
    verificationStatus: switch (j['verificationStatus']) {
      'verified' => VerificationStatus.verified,
      'rejected' => VerificationStatus.rejected,
      'pending' => VerificationStatus.pending,
      _ => null,
    },
    rejectionReason: j['rejectionReason'] as String?,
  );

  final String id;
  final UserRole role;
  final String firstName;
  final String lastName;
  final String? phone;
  final String language;

  /// Short-lived link that works only with this user's token (`GET /v1/files/:token`); null without a photo.
  final String? photoUrl;
  final int? vehicleCount;
  final VerificationStatus? verificationStatus;
  final String? rejectionReason;

  bool get isMechanic => role == UserRole.mechanic;
}

/// Accepted privacy notices (`GET /v1/me/privacy`).
class PrivacyInfo {
  const PrivacyInfo({required this.currentNoticeVersion, required this.reconsentRequired, required this.consents});

  factory PrivacyInfo.fromJson(Map<String, dynamic> j) => PrivacyInfo(
    currentNoticeVersion: j['currentNoticeVersion'] as String,
    reconsentRequired: j['reconsentRequired'] == true,
    consents: [
      for (final c in (j['consents'] as List? ?? const []))
        (version: (c as Map)['noticeVersion'] as String, acceptedAt: DateTime.parse(c['acceptedAt'] as String)),
    ],
  );

  final String currentNoticeVersion;
  final bool reconsentRequired;
  final List<({String version, DateTime acceptedAt})> consents;
}

/// Where the app goes. Mapped from the server's `next` hint (login, register, social, phone verify,
/// password reset) and, after a restart, from the profile.
enum Destination {
  language, // G-01
  welcome, // G-02
  login, // G-05
  phoneVerify, // SD-02: Google customer confirms a phone once
  addVehicle, // C-16 (built in S3; registration requires a vehicle, INC-09)
  customerHome, // C-01
  mechanicGate, // M-01 / M-02: pending or rejected mechanic, one gated screen (IA-01)
  mechanicHome, // M-03 and the verified-mechanic tabs
  updateRequired, // GAP-29
  unreachable, // signed in, but the profile could not be loaded
}

Destination? destinationForNext(String? next) => switch (next) {
  'C-01' => Destination.customerHome,
  'C-16' => Destination.addVehicle,
  'M-01' || 'M-02' => Destination.mechanicGate,
  'M-03' => Destination.mechanicHome,
  'PHONE_OTP' => Destination.phoneVerify,
  'G-05' => Destination.login,
  _ => null,
};

Destination destinationForProfile(Profile p) {
  if (p.isMechanic) {
    return p.verificationStatus == VerificationStatus.verified ? Destination.mechanicHome : Destination.mechanicGate;
  }
  return (p.vehicleCount ?? 0) == 0 ? Destination.addVehicle : Destination.customerHome;
}

/// Registration input for G-04 (`POST /v1/auth/register`).
class RegistrationData {
  const RegistrationData({
    required this.role,
    required this.firstName,
    required this.lastName,
    required this.phone,
    required this.password,
    required this.language,
    required this.noticeVersion,
  });

  final UserRole role;
  final String firstName;
  final String lastName;
  final String phone;
  final String password;
  final String language;
  final String noticeVersion;
}
