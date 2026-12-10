/**
 * S1 – Matching PoC unit tests. IDs from Test_scenarios.md 3.8 (TC-MAT-001 – 013, 018, 019)
 * and Revision 3 emergency cases (TC-RSA-015, TC-RSA-017 – selection part).
 */
import {
  getStrategy,
  haversineKm,
  NearestFirstStrategy,
  registerStrategy,
  WeightedScoreStrategy,
  type MatchCandidate,
  type MatchRequest,
} from '../../src/modules/matching';
import { CAIRO_POINTS, KM_PER_DEG_LAT, SERVICE, generateCairoMechanics, northOf } from '../../src/modules/matching/simulated-dataset';

const NOW = new Date('2026-12-10T10:00:00Z');
const ORIGIN = CAIRO_POINTS.tahrir;

function mech(id: string, km: number, over: Partial<MatchCandidate> = {}): MatchCandidate {
  return {
    id,
    verified: true,
    accountActive: true,
    available: true,
    serviceTypeIds: [SERVICE.battery, SERVICE.brakes],
    carMakes: ['Toyota'],
    location: northOf(ORIGIN, km),
    locationUpdatedAt: new Date(NOW.getTime() - 60_000),
    avgRating: 4,
    ratingsCount: 10,
    lastAssignedAt: null,
    roadsideOptIn: true,
    ...over,
  };
}

const battery = (over: Partial<MatchRequest> = {}): MatchRequest => ({
  location: ORIGIN,
  serviceTypeId: SERVICE.battery,
  vehicleMake: 'Toyota',
  now: NOW,
  ...over,
});

const ids = (r: { mechanicId: string }[]) => r.map((x) => x.mechanicId);
const weighted = new WeightedScoreStrategy();

describe('M5 eligibility filter', () => {
  test('TC-MAT-001 excludes Pending (K4) and Rejected (K5) mechanics', () => {
    const r = weighted.rank(battery(), [mech('K1', 1), mech('K4', 1, { verified: false }), mech('K5', 2, { verified: false })]);
    expect(ids(r)).toEqual(['K1']);
  });

  test('TC-MAT-002 excludes unavailable mechanic (K3)', () => {
    expect(ids(weighted.rank(battery(), [mech('K1', 1), mech('K3', 1, { available: false })]))).toEqual(['K1']);
  });

  test('TC-MAT-003 excludes wrong expertise (K2 oil change only)', () => {
    expect(ids(weighted.rank(battery(), [mech('K1', 1), mech('K2', 1, { serviceTypeIds: [SERVICE.oil] })]))).toEqual(['K1']);
  });

  test('TC-MAT-007 excludes mechanic with no location, or a location older than 30 min, without error', () => {
    const r = weighted.rank(battery(), [
      mech('K1', 1),
      mech('K7', 1, { location: null, locationUpdatedAt: null }),
      mech('STALE', 1, { locationUpdatedAt: new Date(NOW.getTime() - 31 * 60_000) }),
    ]);
    expect(ids(r)).toEqual(['K1']);
  });

  test('suspended account and balance-blocked mechanic are not eligible (BR-P6 eligibility, not score)', () => {
    const r = weighted.rank(battery(), [mech('K1', 1), mech('S', 1, { accountActive: false }), mech('B', 1, { blockedFromWork: true })]);
    expect(ids(r)).toEqual(['K1']);
  });
});

describe('Haversine (TC-MAT-004)', () => {
  test('one degree of latitude equals 2πR/360 km', () => {
    expect(haversineKm({ lat: 30, lng: 31 }, { lat: 31, lng: 31 })).toBeCloseTo(KM_PER_DEG_LAT, 6);
  });
  test('London – Paris reference distance ≈ 343.5 km within ±0.5 %', () => {
    const d = haversineKm({ lat: 51.5074, lng: -0.1278 }, { lat: 48.8566, lng: 2.3522 });
    expect(Math.abs(d - 343.5) / 343.5).toBeLessThan(0.005);
  });
  test('Tahrir Square – Nasr City is ~9 km and symmetric', () => {
    const d1 = haversineKm(CAIRO_POINTS.tahrir, CAIRO_POINTS.nasrCity);
    const d2 = haversineKm(CAIRO_POINTS.nasrCity, CAIRO_POINTS.tahrir);
    expect(d1).toBeCloseTo(d2, 9);
    expect(d1).toBeGreaterThan(8.5);
    expect(d1).toBeLessThan(9.8);
  });
});

describe('Radius and widening (TC-MAT-005, RC-06)', () => {
  test('exactly-at-radius is inside; just outside excluded when enough candidates exist at 5 km', () => {
    const r = weighted.rank(battery(), [mech('A', 1), mech('B', 2), mech('AT', 5 - 1e-9), mech('OUT', 5.01)]);
    expect(ids(r).sort()).toEqual(['A', 'AT', 'B']);
    expect(r[0]?.radiusKm).toBe(5);
  });

  test('widens 5 -> 10 km when fewer than 3 found, and 10 -> 20 km', () => {
    expect(weighted.rank(battery(), [mech('A', 1), mech('B', 7), mech('C', 9)])[0]?.radiusKm).toBe(10);
    const wide = weighted.rank(battery(), [mech('A', 1), mech('B', 15)]);
    expect(wide[0]?.radiusKm).toBe(20);
    expect(ids(wide).sort()).toEqual(['A', 'B']);
  });

  test('TC-MAT-006 no eligible mechanic -> empty list', () => {
    expect(weighted.rank(battery(), [mech('FAR', 25), mech('K4', 1, { verified: false })])).toEqual([]);
  });
});

describe('Weighted score (TC-MAT-008 – 013, 018, 019)', () => {
  test('TC-MAT-008 combined filters on 50 simulated mechanics match the expected list', () => {
    const cands: MatchCandidate[] = [];
    const expected: string[] = [];
    for (let i = 0; i < 50; i++) {
      const verified = i % 5 !== 0;
      const available = i % 7 !== 0;
      const hasExpertise = i % 3 !== 0;
      const km = (i % 25) + 0.5; // 0.5 .. 24.5 km
      cands.push(mech(`M${i}`, km, { verified, available, serviceTypeIds: hasExpertise ? [SERVICE.battery] : [SERVICE.oil] }));
      if (verified && available && hasExpertise && km <= 5) expected.push(`M${i}`);
    }
    expect(expected.length).toBeGreaterThanOrEqual(3); // radius stays 5 km
    const all = new WeightedScoreStrategy({ ...weighted['cfg'], maxResults: 100 }).rank(battery(), cands);
    expect(ids(all).sort()).toEqual(expected.sort());
  });

  test('TC-MAT-009 scores equal hand-computed values and are in descending order', () => {
    // radius 5 km. A: 1 km, rating 4.0, make match  -> 0.3*(1-1/5) + 0.4*1   + 0.3*(4/5)   = 0.24+0.4+0.24 = 0.88
    //              B: 2 km, rating 5.0, no make     -> 0.3*(1-2/5) + 0.4*0.5 + 0.3*1       = 0.18+0.2+0.3  = 0.68
    //              C: 4 km, rating 3.0, make match  -> 0.3*(1-4/5) + 0.4*1   + 0.3*(3/5)   = 0.06+0.4+0.18 = 0.64
    const r = weighted.rank(battery(), [
      mech('C', 4, { avgRating: 3 }),
      mech('B', 2, { avgRating: 5, carMakes: ['Kia'] }),
      mech('A', 1, { avgRating: 4 }),
    ]);
    expect(ids(r)).toEqual(['A', 'B', 'C']);
    expect(r.map((x) => x.score)).toEqual([0.88, 0.68, 0.64]);
  });

  test('returns at most 5 results (N_RESULTS)', () => {
    const many = Array.from({ length: 9 }, (_, i) => mech(`M${i}`, 0.5 + i * 0.4));
    expect(weighted.rank(battery(), many)).toHaveLength(5);
  });

  test('TC-MAT-010 / TC-MAT-019 unrated mechanic scored and shown as 5.0', () => {
    const [k6] = weighted.rank(battery(), [mech('K6', 1, { avgRating: null, ratingsCount: 0 })]);
    expect(k6?.displayRating).toBe(5);
    expect(k6?.radiusKm).toBe(20); // single candidate -> widened to 20 km
    expect(k6?.score).toBeCloseTo(0.3 * (1 - 1 / 20) + 0.4 + 0.3, 6);
  });

  test('TC-MAT-011 strategy is swappable through the registry only', () => {
    registerStrategy('reverse-distance', () => ({
      name: 'reverse-distance',
      rank: (req, c) => new NearestFirstStrategy().rank(req, c).reverse(),
    }));
    const cands = [mech('A', 1), mech('B', 2)];
    expect(ids(getStrategy('nearest-first').rank(battery(), cands))).toEqual(['A', 'B']);
    expect(ids(getStrategy('reverse-distance').rank(battery(), cands))).toEqual(['B', 'A']);
  });

  test('TC-MAT-012 identical distance/rating/expertise -> equal score; documented tie-break decides', () => {
    const base = { avgRating: 4, ratingsCount: 10, lastAssignedAt: null };
    const r = weighted.rank(battery(), [mech('b-id', 2, base), mech('a-id', 2, base), mech('more-ratings', 2, { ...base, ratingsCount: 50 })]);
    expect(r[0]?.score).toBe(r[1]?.score);
    expect(ids(r)).toEqual(['more-ratings', 'a-id', 'b-id']);
    const t = weighted.rank(battery(), [
      mech('recent', 2, { ...base, lastAssignedAt: new Date(NOW.getTime() - 3600_000) }),
      mech('long-ago', 2, { ...base, lastAssignedAt: new Date(NOW.getTime() - 48 * 3600_000) }),
    ]);
    expect(ids(t)).toEqual(['long-ago', 'recent']);
  });

  test('TC-MAT-013 strategy inputs contain only distance, rating and expertise data', () => {
    const k = mech('X', 1) as MatchCandidate & Record<string, unknown>;
    const withExtras = { ...k, name: 'Zed', joinedAt: new Date(0), paymentMethod: 'card', vendorOrders: 9 };
    expect(weighted.rank(battery(), [withExtras])).toEqual(weighted.rank(battery(), [k]));
  });

  test('TC-MAT-018 identical scores for "now" and scheduled requests', () => {
    const cands = generateCairoMechanics(60);
    const now = weighted.rank(battery(), cands);
    const scheduledSameInputs = weighted.rank({ ...battery() }, cands);
    expect(now).toEqual(scheduledSameInputs);
  });

  test('deterministic for equal inputs (S1 acceptance)', () => {
    const cands = generateCairoMechanics(80, 7);
    expect(weighted.rank(battery(), cands)).toEqual(weighted.rank(battery(), [...cands].reverse()));
  });
});

describe('Emergency nearest-first (decision 1, RC-09)', () => {
  const nf = new NearestFirstStrategy();
  const req = battery();

  test('TC-RSA-015 only the 3 nearest opted-in mechanics are selected; non-opted-in ignored', () => {
    const cands = [
      mech('not-opted', 0.5, { roadsideOptIn: false }),
      mech('m1', 1),
      mech('m2', 2),
      mech('m3', 3),
      mech('m4', 4),
      mech('m5', 5),
    ];
    expect(ids(nf.selectRound(req, cands, 1, new Set()))).toEqual(['m1', 'm2', 'm3']);
  });

  test('TC-RSA-017 round 2 within 10 km, round 3 within 20 km, excluding already alerted', () => {
    const cands = [mech('a3', 3), mech('b8', 8), mech('c15', 15), mech('d25', 25)];
    const r1 = nf.selectRound(req, cands, 1, new Set());
    expect(ids(r1)).toEqual(['a3']);
    const r2 = nf.selectRound(req, cands, 2, new Set(ids(r1)));
    expect(ids(r2)).toEqual(['b8']);
    const r3 = nf.selectRound(req, cands, 3, new Set([...ids(r1), ...ids(r2)]));
    expect(ids(r3)).toEqual(['c15']);
    expect(nf.selectRound(req, cands, 4, new Set())).toEqual([]);
  });

  test('no weighted score is used for emergencies', () => {
    expect(nf.rank(req, [mech('a', 1)])[0]?.score).toBeNull();
  });
});
