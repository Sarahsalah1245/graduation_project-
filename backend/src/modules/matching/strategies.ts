import { business } from '../../config/business';
import { haversineKm } from './geo';
import type { MatchCandidate, MatchRequest, MatchingStrategy, RankedMechanic } from './types';

export interface MatchingConfig {
  radiiKm: readonly number[];
  minCandidatesBeforeWidening: number;
  weights: { distance: number; expertise: number; rating: number };
  expertiseCategoryAndMake: number;
  expertiseCategoryOnly: number;
  maxResults: number;
  unratedDisplayRating: number;
  locationMaxAgeSec: number;
}
export interface EmergencyConfig {
  mechanicsPerRound: number;
  roundRadiiKm: readonly number[];
}

interface Eligible {
  c: MatchCandidate;
  distanceKm: number;
}

/**
 * Eligibility filter (FR-MAT-01, BR-13, RC-06): Verified, active, online/available, category match,
 * location known and fresher than the configured maximum age. Radius is applied by the caller.
 */
export function eligible(
  request: MatchRequest,
  candidates: readonly MatchCandidate[],
  cfg: Pick<MatchingConfig, 'locationMaxAgeSec'>,
): Eligible[] {
  const out: Eligible[] = [];
  for (const c of candidates) {
    if (!c.verified || !c.accountActive || !c.available || c.blockedFromWork) continue;
    if (!c.serviceTypeIds.includes(request.serviceTypeId)) continue;
    if (!c.location || !c.locationUpdatedAt) continue; // TC-MAT-007: no location -> excluded
    const ageSec = (request.now.getTime() - c.locationUpdatedAt.getTime()) / 1000;
    if (ageSec > cfg.locationMaxAgeSec || ageSec < -60) continue;
    out.push({ c, distanceKm: haversineKm(request.location, c.location) });
  }
  return out;
}

function makeMatches(c: MatchCandidate, make: string): boolean {
  const m = make.trim().toLowerCase();
  return c.carMakes.some((x) => x.trim().toLowerCase() === m);
}

/** Deterministic tie-break (OQ-18): distance, ratings count, longest since assignment, ID. */
function tieBreak(a: RankedMechanic & { lastAssignedAt: number }, b: RankedMechanic & { lastAssignedAt: number }): number {
  if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
  if (a.ratingsCount !== b.ratingsCount) return b.ratingsCount - a.ratingsCount;
  if (a.lastAssignedAt !== b.lastAssignedAt) return a.lastAssignedAt - b.lastAssignedAt;
  return a.mechanicId < b.mechanicId ? -1 : a.mechanicId > b.mechanicId ? 1 : 0;
}

/**
 * Routine requests ("now" and scheduled alike, decision 1):
 * radius 5 -> 10 -> 20 km while fewer than 3 are found; Score = 0.3·D + 0.4·E + 0.3·Rn; top 5.
 *   D  = 1 − distance / radius in use (closer is better), in [0, 1]
 *   E  = 1 (category + car make) or 0.5 (category only)
 *   Rn = rating / 5, where an unrated mechanic uses the displayed 5.0 (decision 2)
 */
export class WeightedScoreStrategy implements MatchingStrategy {
  readonly name = 'weighted-score';
  constructor(private readonly cfg: MatchingConfig = business.matching) {}

  rank(request: MatchRequest, candidates: readonly MatchCandidate[]): RankedMechanic[] {
    const pool = eligible(request, candidates, this.cfg);
    let radius = this.cfg.radiiKm[this.cfg.radiiKm.length - 1] ?? 20;
    let inRadius: Eligible[] = [];
    for (const r of this.cfg.radiiKm) {
      radius = r;
      inRadius = pool.filter((e) => e.distanceKm <= r); // exactly-at-radius is inside (TC-MAT-005)
      if (inRadius.length >= this.cfg.minCandidatesBeforeWidening) break;
    }
    const { weights } = this.cfg;
    const ranked = inRadius.map(({ c, distanceKm }) => {
      const expertiseMatch = makeMatches(c, request.vehicleMake)
        ? this.cfg.expertiseCategoryAndMake
        : this.cfg.expertiseCategoryOnly;
      const displayRating = c.avgRating ?? this.cfg.unratedDisplayRating;
      const d = radius > 0 ? Math.max(0, 1 - distanceKm / radius) : 0;
      const score = weights.distance * d + weights.expertise * expertiseMatch + weights.rating * (displayRating / 5);
      return {
        mechanicId: c.id,
        distanceKm,
        score: Math.round(score * 1e6) / 1e6,
        expertiseMatch,
        displayRating,
        ratingsCount: c.ratingsCount,
        radiusKm: radius,
        lastAssignedAt: c.lastAssignedAt ? c.lastAssignedAt.getTime() : 0,
      };
    });
    ranked.sort((a, b) => (b.score !== a.score ? (b.score ?? 0) - (a.score ?? 0) : tieBreak(a, b)));
    return ranked.slice(0, this.cfg.maxResults).map(({ lastAssignedAt: _l, ...r }) => r);
  }
}

/**
 * Emergencies: nearest-first only (decision 1). Only mechanics who opted in to Roadside emergency.
 * `rank` returns every eligible opted-in mechanic within the widest radius, nearest first;
 * `selectRound` picks the 3 nearest not yet alerted within the round's radius.
 */
export class NearestFirstStrategy implements MatchingStrategy {
  readonly name = 'nearest-first';
  constructor(
    private readonly cfg: MatchingConfig = business.matching,
    private readonly ecfg: EmergencyConfig = business.emergency,
  ) {}

  rank(request: MatchRequest, candidates: readonly MatchCandidate[]): RankedMechanic[] {
    const maxRadius = this.ecfg.roundRadiiKm[this.ecfg.roundRadiiKm.length - 1] ?? 20;
    return eligible(
      request,
      candidates.filter((c) => c.roadsideOptIn),
      this.cfg,
    )
      .filter((e) => e.distanceKm <= maxRadius)
      .map(({ c, distanceKm }) => ({
        mechanicId: c.id,
        distanceKm,
        score: null,
        expertiseMatch: makeMatches(c, request.vehicleMake) ? 1 : 0.5,
        displayRating: c.avgRating ?? this.cfg.unratedDisplayRating,
        ratingsCount: c.ratingsCount,
        radiusKm: maxRadius,
        lastAssignedAt: c.lastAssignedAt ? c.lastAssignedAt.getTime() : 0,
      }))
      .sort(tieBreak)
      .map(({ lastAssignedAt: _l, ...r }) => r);
  }

  /** Round n (1-based): the next `mechanicsPerRound` nearest within that round's radius, excluding those already alerted. */
  selectRound(
    request: MatchRequest,
    candidates: readonly MatchCandidate[],
    round: number,
    alreadyAlerted: ReadonlySet<string>,
  ): RankedMechanic[] {
    const radius = this.ecfg.roundRadiiKm[round - 1];
    if (radius === undefined) return [];
    return this.rank(request, candidates)
      .filter((r) => r.distanceKm <= radius && !alreadyAlerted.has(r.mechanicId))
      .slice(0, this.ecfg.mechanicsPerRound)
      .map((r) => ({ ...r, radiusKm: radius }));
  }
}
