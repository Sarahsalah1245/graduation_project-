/**
 * Synthetic demo mechanics (IMP-35, SEC-67): invented names, reserved demo phone range, positions around a
 * public landmark. Shared by the seed (prisma/seed.ts) and the smoke test (scripts/smoke.ts) so both use the
 * same map points.
 */
export const DEMO_CENTRE = { lat: 30.0444, lng: 31.2357 }; // Tahrir Square (public landmark)
// Offsets in km (east, north) from the centre: a spread over 1 – 18 km so rounds 1 – 3 all have work.
export const DEMO_MECHANICS = [
  { phone: '+201000000101', first: 'Karim', last: 'Demo', km: [0.8, 0.6], makes: ['Hyundai', 'Kia'], roadside: true, rating: 4.8, ratings: 23, done: 40 },
  { phone: '+201000000102', first: 'Mahmoud', last: 'Demo', km: [-1.5, 1.2], makes: ['Toyota', 'Nissan'], roadside: true, rating: 4.5, ratings: 12, done: 18 },
  { phone: '+201000000103', first: 'Youssef', last: 'Demo', km: [2.4, -1.9], makes: ['Chery', 'MG', 'BYD'], roadside: true, rating: null, ratings: 0, done: 0 },
  { phone: '+201000000104', first: 'Hany', last: 'Demo', km: [-3.1, -2.2], makes: ['Hyundai', 'Toyota'], roadside: false, rating: 4.9, ratings: 51, done: 77 },
  { phone: '+201000000105', first: 'Tarek', last: 'Demo', km: [6.5, 3.0], makes: ['Kia', 'Chevrolet'], roadside: true, rating: 4.2, ratings: 9, done: 11 },
  { phone: '+201000000106', first: 'Sherif', last: 'Demo', km: [-7.0, 4.5], makes: ['Nissan', 'Renault'], roadside: true, rating: 4.6, ratings: 30, done: 35 },
  { phone: '+201000000107', first: 'Amr', last: 'Demo', km: [12.0, -6.0], makes: ['Hyundai'], roadside: true, rating: 4.0, ratings: 5, done: 6 },
  { phone: '+201000000108', first: 'Omar', last: 'Demo', km: [-14.0, -8.5], makes: ['Toyota', 'Mitsubishi'], roadside: true, rating: 4.7, ratings: 19, done: 22 },
];

/** Map point of a demo mechanic: offset in km (east, north) from the demo centre. */
export function demoLocation(km: readonly number[]): { lat: number; lng: number } {
  const [east, north] = km as [number, number];
  return { lat: DEMO_CENTRE.lat + north / 110.574, lng: DEMO_CENTRE.lng + east / (111.32 * Math.cos((DEMO_CENTRE.lat * Math.PI) / 180)) };
}
