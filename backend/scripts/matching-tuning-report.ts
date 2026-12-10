/**
 * S1 task 8 – tuning report. Runs the decided weights (0.3 / 0.4 / 0.3) and two candidate
 * alternatives over the simulated Greater Cairo dataset and prints how the top-5 changes,
 * for supervisor review. Synthetic data only. Usage: npx tsx scripts/matching-tuning-report.ts
 */
import { business } from '../src/config/business';
import { WeightedScoreStrategy } from '../src/modules/matching';
import { CAIRO_POINTS, SERVICE, generateCairoMechanics } from '../src/modules/matching/simulated-dataset';

const now = new Date('2026-12-10T10:00:00Z');
const mechanics = generateCairoMechanics(300, 2026, now);
const variants = {
  'decided 0.3/0.4/0.3': business.matching.weights,
  'distance-heavy 0.5/0.3/0.2': { distance: 0.5, expertise: 0.3, rating: 0.2 },
  'rating-heavy 0.2/0.3/0.5': { distance: 0.2, expertise: 0.3, rating: 0.5 },
};

for (const [place, location] of Object.entries(CAIRO_POINTS)) {
  console.log(`\n## ${place} – battery, Toyota`);
  for (const [label, weights] of Object.entries(variants)) {
    const s = new WeightedScoreStrategy({ ...business.matching, weights });
    const r = s.rank({ location, serviceTypeId: SERVICE.battery, vehicleMake: 'Toyota', now }, mechanics);
    const row = r.map((x) => `${x.mechanicId}(${x.distanceKm.toFixed(1)}km,★${x.displayRating.toFixed(1)},E${x.expertiseMatch},${x.score?.toFixed(3)})`);
    console.log(`- ${label} [radius ${r[0]?.radiusKm ?? '-'} km]: ${row.join(' ') || 'no results'}`);
  }
}
