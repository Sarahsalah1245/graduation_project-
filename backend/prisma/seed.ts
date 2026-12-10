/**
 * Development seed data (clearly identified as such – SRS 3.7, Implementation.md 8 rule 19).
 * Service-type catalogue with price ranges (RC-14 list: the decided list was not included in the
 * three specification files, so this is a PROTOTYPE list – docs/DECISIONS.md IMP-04).
 */
import { prisma } from '../src/shared/prisma';

const SERVICE_TYPES = [
  { code: 'battery', nameEn: 'Battery check / jump start / replacement', nameAr: 'فحص البطارية / تشغيل / تغيير', isEmergency: false, priceMinEgp: 150, priceMaxEgp: 600 },
  { code: 'oil_change', nameEn: 'Oil and filter change', nameAr: 'تغيير الزيت والفلتر', isEmergency: false, priceMinEgp: 200, priceMaxEgp: 500 },
  { code: 'brakes', nameEn: 'Brakes', nameAr: 'الفرامل', isEmergency: false, priceMinEgp: 250, priceMaxEgp: 1200 },
  { code: 'tyres', nameEn: 'Tyres and wheels', nameAr: 'الإطارات والعجلات', isEmergency: false, priceMinEgp: 100, priceMaxEgp: 500 },
  { code: 'electrical', nameEn: 'Electrical diagnostics', nameAr: 'تشخيص كهرباء', isEmergency: false, priceMinEgp: 200, priceMaxEgp: 900 },
  { code: 'ac', nameEn: 'Air conditioning', nameAr: 'التكييف', isEmergency: false, priceMinEgp: 250, priceMaxEgp: 1000 },
  { code: 'general_maintenance', nameEn: 'General maintenance', nameAr: 'صيانة عامة', isEmergency: false, priceMinEgp: 300, priceMaxEgp: 1500 },
  { code: 'roadside_emergency', nameEn: 'Roadside emergency', nameAr: 'طوارئ على الطريق', isEmergency: true, priceMinEgp: 200, priceMaxEgp: 400 },
];

async function main(): Promise<void> {
  for (const s of SERVICE_TYPES) {
    await prisma.serviceType.upsert({ where: { code: s.code }, create: s, update: s });
  }
  console.log(`Seeded ${SERVICE_TYPES.length} service types (prototype list).`);
}

main().finally(() => prisma.$disconnect());
