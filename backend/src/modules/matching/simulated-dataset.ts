import type { LatLng } from './geo';
import type { MatchCandidate } from './types';

/**
 * Simulated Greater Cairo mechanic dataset (S1 task 6, MVR Risk T1). Deterministic (seeded PRNG)
 * so test expectations and the tuning report are reproducible. Synthetic data only.
 */
export const KM_PER_DEG_LAT = (2 * Math.PI * 6371) / 360; // 111.19492664 km

export const CAIRO_POINTS = {
  tahrir: { lat: 30.0444, lng: 31.2357 },
  nasrCity: { lat: 30.0561, lng: 31.3301 },
  newCairo: { lat: 30.0074, lng: 31.4913 },
  giza: { lat: 30.0131, lng: 31.2089 },
  maadi: { lat: 29.9602, lng: 31.2569 },
  heliopolis: { lat: 30.0911, lng: 31.3425 },
} satisfies Record<string, LatLng>;

/** Point `km` kilometres due north of `origin` (exact distance by construction). */
export function northOf(origin: LatLng, km: number): LatLng {
  return { lat: origin.lat + km / KM_PER_DEG_LAT, lng: origin.lng };
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SERVICE = { battery: 'svc-battery', brakes: 'svc-brakes', oil: 'svc-oil', tyre: 'svc-tyre' } as const;
const MAKES = ['Toyota', 'Hyundai', 'Kia', 'Nissan', 'Chevrolet'];

export function generateCairoMechanics(count: number, seed = 42, now = new Date('2026-12-10T10:00:00Z')): MatchCandidate[] {
  const rnd = mulberry32(seed);
  const services = Object.values(SERVICE);
  const out: MatchCandidate[] = [];
  for (let i = 0; i < count; i++) {
    const center = CAIRO_POINTS.tahrir;
    const location = { lat: center.lat + (rnd() - 0.5) * 0.3, lng: center.lng + (rnd() - 0.5) * 0.3 };
    const rated = rnd() > 0.2;
    out.push({
      id: `sim-${String(i).padStart(3, '0')}`,
      verified: rnd() > 0.15,
      accountActive: true,
      available: rnd() > 0.25,
      serviceTypeIds: services.filter(() => rnd() > 0.5),
      carMakes: MAKES.filter(() => rnd() > 0.6),
      location,
      locationUpdatedAt: new Date(now.getTime() - Math.floor(rnd() * 45) * 60_000),
      avgRating: rated ? Math.round((2.5 + rnd() * 2.5) * 100) / 100 : null,
      ratingsCount: rated ? 1 + Math.floor(rnd() * 120) : 0,
      lastAssignedAt: rnd() > 0.3 ? new Date(now.getTime() - Math.floor(rnd() * 72) * 3600_000) : null,
      roadsideOptIn: rnd() > 0.5,
    });
  }
  return out;
}
