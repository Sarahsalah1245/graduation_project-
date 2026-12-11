/**
 * Development seed data (clearly identified as such – SRS 3.7, Implementation.md 8 rule 19).
 *
 * Service types: the 10 types decided in the Decisions Register, RC-14 (required on C-02;
 * "Roadside emergency" is the emergency type, INC-09). Mechanics tick them as expertise on M-08.
 *
 * PRICE RANGES ARE PLACEHOLDERS awaiting the team's market research (INC-03 / RC-10): they are
 * shown to customers only as "estimate – the final price is agreed with the mechanic" and never
 * affect ranking. Replace the numbers here and re-run the seed; no code change is needed.
 * (docs/DECISIONS.md IMP-04)
 *
 * The seed is idempotent: it upserts by code and deactivates (never deletes) codes not in the list,
 * so requests and expertise rows that reference an older type keep their history.
 */
import { prisma } from '../src/shared/prisma';

const SERVICE_TYPES = [
  { code: 'battery', nameEn: 'Battery', nameAr: 'البطارية', isEmergency: false, priceMinEgp: 150, priceMaxEgp: 600 },
  { code: 'tyres', nameEn: 'Flat tyre / tyres', nameAr: 'إطار مثقوب / الإطارات', isEmergency: false, priceMinEgp: 100, priceMaxEgp: 500 },
  { code: 'brakes', nameEn: 'Brakes', nameAr: 'الفرامل', isEmergency: false, priceMinEgp: 250, priceMaxEgp: 1200 },
  { code: 'oil_fluids', nameEn: 'Oil and fluids change', nameAr: 'تغيير الزيت والسوائل', isEmergency: false, priceMinEgp: 200, priceMaxEgp: 600 },
  { code: 'wont_start', nameEn: "Car won't start", nameAr: 'العربية مش بتدور', isEmergency: false, priceMinEgp: 150, priceMaxEgp: 800 },
  { code: 'overheating', nameEn: 'Overheating', nameAr: 'سخونية الموتور', isEmergency: false, priceMinEgp: 200, priceMaxEgp: 1000 },
  { code: 'electrical_lights', nameEn: 'Electrical and lights', nameAr: 'الكهرباء والإضاءة', isEmergency: false, priceMinEgp: 150, priceMaxEgp: 900 },
  { code: 'air_conditioning', nameEn: 'Air conditioning', nameAr: 'التكييف', isEmergency: false, priceMinEgp: 250, priceMaxEgp: 1000 },
  { code: 'diagnosis', nameEn: 'Not sure, needs diagnosis', nameAr: 'مش متأكد، محتاج تشخيص', isEmergency: false, priceMinEgp: 150, priceMaxEgp: 400 },
  // INC-09: the emergency fee is included inside this range.
  { code: 'roadside_emergency', nameEn: 'Roadside emergency', nameAr: 'طوارئ على الطريق', isEmergency: true, priceMinEgp: 200, priceMaxEgp: 500 },
];

async function main(): Promise<void> {
  for (const s of SERVICE_TYPES) {
    await prisma.serviceType.upsert({ where: { code: s.code }, create: { ...s, active: true }, update: { ...s, active: true } });
  }
  const { count } = await prisma.serviceType.updateMany({
    where: { code: { notIn: SERVICE_TYPES.map((s) => s.code) }, active: true },
    data: { active: false },
  });
  console.log(`Seeded ${SERVICE_TYPES.length} service types (RC-14; price ranges are placeholders). Deactivated ${count} old type(s).`);
}

main().finally(() => prisma.$disconnect());
