import type { LatLng } from './geo';

/**
 * Inputs to M5. M5 is read-only over mechanic data and has no side effects (Implementation.md 3.4 rule 2).
 * Only distance, rating and expertise influence the score (NFR-014, BR-15, BR-P9, BR-V5):
 * the candidate type deliberately carries no name, price, payment or vendor data.
 */
export interface MatchCandidate {
  id: string;
  verified: boolean;
  accountActive: boolean;
  available: boolean;
  /** Excluded from new work, e.g. balance below the limit (BR-P6) – an eligibility rule, never a score input. */
  blockedFromWork?: boolean;
  serviceTypeIds: readonly string[];
  carMakes: readonly string[];
  location: LatLng | null;
  locationUpdatedAt: Date | null;
  avgRating: number | null; // null = unrated
  ratingsCount: number;
  lastAssignedAt: Date | null;
  roadsideOptIn: boolean;
}

export interface MatchRequest {
  location: LatLng;
  serviceTypeId: string;
  vehicleMake: string;
  now: Date;
}

export interface RankedMechanic {
  mechanicId: string;
  distanceKm: number;
  score: number | null; // null for nearest-first (no weighted score for emergencies)
  expertiseMatch: number;
  displayRating: number;
  ratingsCount: number;
  radiusKm: number;
}

export interface MatchingStrategy {
  readonly name: string;
  rank(request: MatchRequest, candidates: readonly MatchCandidate[]): RankedMechanic[];
}
