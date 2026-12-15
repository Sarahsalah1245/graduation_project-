/**
 * Business configuration – every value here is a decided value from Revision 3
 * (Implementation.md "Key values now fixed", Security_issues.md Revision 3 key values,
 * Test_scenarios.md Revision 3 placeholders). They live in configuration, not in code,
 * so a later decision changes one value here (Implementation.md 3.7 item 11, rule 23).
 */
export const business = {
  timezone: 'Africa/Cairo', // PRO-11

  auth: {
    accessTokenTtlSec: 15 * 60, // SD-01: access token 15 min
    refreshTokenTtlSec: 30 * 24 * 3600, // SD-01: refresh 30 days, rotated
    adminAccessTokenTtlSec: 15 * 60, // admin idle timeout 15 min (refresh extends while active)
    adminMaxSessionSec: 8 * 3600, // admin absolute session 8 h
    minAgeYears: 18, // RC-01: 18+
    consentNoticeVersion: '2026-12-v1', // RC-15: current consent notice version
    bcryptCost: 12, // SEC-05 (reviewed over time)
    // SD-06: 5 failures in 15 min -> 15-min lock, doubling on repeat; admins 30 min + alert
    lockout: {
      maxFailures: 5,
      windowSec: 15 * 60,
      baseLockSec: 15 * 60,
      adminBaseLockSec: 30 * 60,
      maxLockSec: 24 * 3600,
      escalationMemorySec: 24 * 3600,
    },
    // GAP-01 (register): at least 8 characters, no forced complexity rules, 10,000 most common refused.
    // maxLength 72 = bcrypt input limit.
    password: { minLength: 8, maxLength: 72 },
    // RC-02: a Firebase phone token proves ownership only if the sign-in happened in the last 10 minutes.
    otpTokenMaxAgeSec: 10 * 60,
  },

  rateLimits: {
    // SD-06 starting values (register) – application limits; edge limits live in NGINX (SEC-49)
    registerPerIpPerHour: 20,
    registerPerDevicePerDay: 10, // SD-06: registration 10 per device per day
    loginPerIpPerMin: 20, // SD-06: 20 attempts per minute per IP
    otpUsesPerPhonePer10Min: 5, // SD-06: OTP checking 5 tries (Firebase also enforces per code)
    passwordResetPerIpPerHour: 20,
    adminLoginPerIpPerMin: 10,
    routineRequestsPerAccountPerHour: 10, // decision 5 ("10 requests/hour/account")
  },

  matching: {
    // RC-06 / OQ-18 / decision 1
    radiiKm: [5, 10, 20],
    minCandidatesBeforeWidening: 3,
    weights: { distance: 0.3, expertise: 0.4, rating: 0.3 },
    expertiseCategoryAndMake: 1,
    expertiseCategoryOnly: 0.5,
    maxResults: 5,
    unratedDisplayRating: 5.0, // decision 2: shown as 5.0, never counted in the average
    ratingWindow: 100, // average over the last 100 ratings
    locationMaxAgeSec: 30 * 60, // location < 30 min old
  },

  emergency: {
    // RC-09 / decision 1 / SD-16
    mechanicsPerRound: 3,
    roundSeconds: 90,
    roundRadiiKm: [5, 10, 20],
    maxOpenPerCustomer: 1,
    maxDistanceOutsideAreaKm: 20,
  },

  lifecycle: {
    // RC-08 / OQ-06
    offerTimeoutSec: 3 * 60,
    futureOfferTimeoutSec: 30 * 60,
    requestExpirySec: 30 * 60,
    autoConfirmAfterSec: 24 * 3600,
  },

  rating: { min: 1, max: 5, editableDays: 7 }, // RC-11

  retentionDays: {
    // RC-15 / SD-12 / decision 4
    locations: 30,
    chat: 30,
    requestPhotos: 90,
    selfiesAfterDecision: 30,
    rejectedDocuments: 30,
    logs: 180,
    audit: 365,
    backups: 30,
  },

  vehicles: {
    maxPerCustomer: 5, // RC-03 / INC-05: several vehicles, up to 5
    minYear: 1970, // IMP-21 (proposed): older cars are common in Egypt; max = current year + 1
    maxYearAhead: 1,
  },

  photos: {
    // Profile and request photos (S3, OQ-31). Values not fixed by the register: IMP-20 (proposed).
    maxBytes: 5 * 1024 * 1024, // received file; the app compresses before upload
    minEdgePx: 200, // shorter side
    maxInputPixels: 40_000_000, // decompression-bomb guard
    maxOutputEdgePx: { profile: 1024, request: 1600 },
    jpegQuality: 85,
    linkTtlSec: 5 * 60, // short-lived, user-bound links (SEC-16, TC-SEC-036)
    uploadsPerUserPerHour: 20,
  },

  verification: {
    // RC-04
    maxFileBytes: 10 * 1024 * 1024,
    maxFiles: 6,
    maxResubmissions: 3,
    // RC-04: these reasons block resubmission until an admin unlocks it.
    lockingReasons: ['SUSPECTED_TAMPERING', 'DUPLICATE_DOCUMENT'],
    selfieNoticeVersion: '2026-12-selfie-v1', // separate selfie consent (INC-22, RC-15)
  },
  adminUsers: {
    // US-043 list / search (A-05 subset)
    pageSize: 20,
  },
} as const;

export type BusinessConfig = typeof business;
