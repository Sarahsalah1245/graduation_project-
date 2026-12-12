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
 * DEMO DATA (IMP-35, SEC-67): every person, company, phone number and location below is SYNTHETIC.
 * Phone numbers use the reserved demo range 0100000xxxx; names are invented; locations are public
 * landmarks in Greater Cairo used only as map points. Seeded only when SEED_DEMO_DATA is not "false".
 * Demo passwords and admin TOTP secrets come from the git-ignored .env (never from this file).
 *
 * The seed is idempotent: it upserts by code and deactivates (never deletes) codes not in the list,
 * so requests and expertise rows that reference an older type keep their history.
 */
import { authenticator } from 'otplib';
import { prisma } from '../src/shared/prisma';
import { business } from '../src/config/business';
import { hashPassword } from '../src/modules/auth/password';
import { generateRecoveryCodes } from '../src/modules/auth/mfa-recovery';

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


// ---------------------------------------------------------------- synthetic demo data

const DEMO_CENTRE = { lat: 30.0444, lng: 31.2357 }; // Tahrir Square (public landmark)
// Offsets in km (east, north) from the centre: a spread over 1 – 18 km so rounds 1 – 3 all have work.
const MECHANICS = [
  { phone: '+201000000101', first: 'Karim', last: 'Demo', km: [0.8, 0.6], makes: ['Hyundai', 'Kia'], roadside: true, rating: 4.8, ratings: 23, done: 40 },
  { phone: '+201000000102', first: 'Mahmoud', last: 'Demo', km: [-1.5, 1.2], makes: ['Toyota', 'Nissan'], roadside: true, rating: 4.5, ratings: 12, done: 18 },
  { phone: '+201000000103', first: 'Youssef', last: 'Demo', km: [2.4, -1.9], makes: ['Chery', 'MG', 'BYD'], roadside: true, rating: null, ratings: 0, done: 0 },
  { phone: '+201000000104', first: 'Hany', last: 'Demo', km: [-3.1, -2.2], makes: ['Hyundai', 'Toyota'], roadside: false, rating: 4.9, ratings: 51, done: 77 },
  { phone: '+201000000105', first: 'Tarek', last: 'Demo', km: [6.5, 3.0], makes: ['Kia', 'Chevrolet'], roadside: true, rating: 4.2, ratings: 9, done: 11 },
  { phone: '+201000000106', first: 'Sherif', last: 'Demo', km: [-7.0, 4.5], makes: ['Nissan', 'Renault'], roadside: true, rating: 4.6, ratings: 30, done: 35 },
  { phone: '+201000000107', first: 'Amr', last: 'Demo', km: [12.0, -6.0], makes: ['Hyundai'], roadside: true, rating: 4.0, ratings: 5, done: 6 },
  { phone: '+201000000108', first: 'Omar', last: 'Demo', km: [-14.0, -8.5], makes: ['Toyota', 'Mitsubishi'], roadside: true, rating: 4.7, ratings: 19, done: 22 },
];

const PARTS = [
  { name: 'Oil filter', category: 'Filters', fits: [['Hyundai', 'Elantra', 2011, 2023], ['Kia', 'Cerato', 2013, 2023], ['Hyundai', 'Accent', 2011, 2023]] },
  { name: 'Air filter', category: 'Filters', fits: [['Toyota', 'Corolla', 2014, 2024], ['Nissan', 'Sunny', 2012, 2024]] },
  { name: 'Front brake pads (set)', category: 'Brakes', fits: [['Hyundai', 'Elantra', 2016, 2023], ['Toyota', 'Corolla', 2014, 2024], ['Chery', 'Tiggo 7', 2020, 2026]] },
  { name: 'Battery 60 Ah', category: 'Electrical', fits: [['Hyundai', 'Elantra', 2011, 2026], ['Kia', 'Cerato', 2011, 2026], ['Nissan', 'Sunny', 2010, 2026], ['MG', 'ZS', 2018, 2026]] },
  { name: 'Spark plugs (set of 4)', category: 'Engine', fits: [['Nissan', 'Sunny', 2012, 2024], ['Hyundai', 'Accent', 2011, 2023]] },
  { name: 'Wiper blades (pair)', category: 'Body', fits: [['Chery', 'Tiggo 7', 2020, 2026], ['MG', 'ZS', 2018, 2026], ['Toyota', 'Corolla', 2014, 2024]] },
];

function offset(km: number[]) {
  const [east, north] = km as [number, number];
  return { lat: DEMO_CENTRE.lat + north / 110.574, lng: DEMO_CENTRE.lng + east / (111.32 * Math.cos((DEMO_CENTRE.lat * Math.PI) / 180)) };
}

async function demoUser(phone: string, data: { role: 'MECHANIC' | 'VENDOR' | 'ADMIN'; firstName: string; lastName: string; password: string }) {
  const passwordHash = await hashPassword(data.password);
  const u = await prisma.user.upsert({
    where: { phone },
    create: { phone, role: data.role, firstName: data.firstName, lastName: data.lastName, passwordHash, phoneVerifiedAt: new Date(), language: 'en' },
    update: { passwordHash, firstName: data.firstName, lastName: data.lastName, accountStatus: 'ACTIVE' },
  });
  if (!(await prisma.consent.findFirst({ where: { userId: u.id } }))) {
    await prisma.consent.create({ data: { userId: u.id, noticeVersion: business.auth.consentNoticeVersion, language: 'en' } });
  }
  return u;
}

async function seedDemo(): Promise<void> {
  const need = (name: string) => {
    const v = process.env[name];
    if (!v) throw new Error(`${name} is required for the demo seed (set it in .env)`);
    return v;
  };
  const mechanicPassword = need('DEMO_PASSWORD'); // one demo password for every synthetic account (from .env)

  // Admins: a Verifier and a Super-admin, TOTP secrets from .env so the demo and smoke test can log in.
  for (const a of [
    { phone: '+201000000901', first: 'Vera', level: 'VERIFIER' as const, secret: need('DEMO_ADMIN_TOTP_SECRET') },
    { phone: '+201000000902', first: 'Samir', level: 'SUPER_ADMIN' as const, secret: need('DEMO_SUPER_ADMIN_TOTP_SECRET') },
  ]) {
    if (!/^[A-Z2-7]{16,}$/.test(a.secret)) throw new Error('demo TOTP secrets must be base32 (A-Z, 2-7), at least 16 characters');
    const u = await demoUser(a.phone, { role: 'ADMIN', firstName: a.first, lastName: 'Demo-Admin', password: need('DEMO_PASSWORD') });
    const fresh = u.mfaRecoveryCodes.length === 0;
    await prisma.user.update({
      where: { id: u.id },
      data: { adminLevel: a.level, mfaSecret: a.secret, ...(fresh ? { mfaRecoveryCodes: generateRecoveryCodes().hashes } : {}) },
    });
  }
  void authenticator;

  const types = await prisma.serviceType.findMany({ where: { active: true } });
  for (const m of MECHANICS) {
    const u = await demoUser(m.phone, { role: 'MECHANIC', firstName: m.first, lastName: m.last, password: mechanicPassword });
    const loc = offset(m.km);
    const profile = {
      verificationStatus: 'VERIFIED' as const, decidedAt: new Date(), submittedAt: new Date(), carMakes: m.makes, roadsideOptIn: m.roadside,
      isAvailable: true, currentLat: loc.lat, currentLng: loc.lng, locationUpdatedAt: new Date(),
      avgRating: m.rating, ratingsCount: m.ratings, completedCount: m.done,
    };
    await prisma.mechanicProfile.upsert({ where: { userId: u.id }, create: { userId: u.id, ...profile }, update: profile });
    await prisma.mechanicExpertise.deleteMany({ where: { mechanicId: u.id } });
    await prisma.mechanicExpertise.createMany({ data: types.map((t) => ({ mechanicId: u.id, serviceTypeId: t.id })) });
  }

  // Parts catalogue (ASM-07 curated sample) and two vendors: one Verified (visible), one Pending (hidden, BR-V2).
  const parts = [];
  for (const p of PARTS) {
    let part = await prisma.part.findFirst({ where: { name: p.name } });
    part ??= await prisma.part.create({ data: { name: p.name, category: p.category } });
    await prisma.partCompatibility.deleteMany({ where: { partId: part.id } });
    await prisma.partCompatibility.createMany({ data: p.fits.map(([make, model, yearFrom, yearTo]) => ({ partId: part!.id, make: make as string, model: model as string, yearFrom: yearFrom as number, yearTo: yearTo as number })) });
    parts.push(part);
  }
  const vendors = [
    { phone: '+201000000501', name: 'Nile Demo Parts (synthetic)', district: 'Downtown', status: 'VERIFIED' as const, factor: 1 },
    { phone: '+201000000502', name: 'Delta Demo Spares (synthetic)', district: 'Nasr City', status: 'VERIFIED' as const, factor: 1.08 },
    { phone: '+201000000503', name: 'Pending Demo Co. (synthetic)', district: 'Giza', status: 'PENDING' as const, factor: 0.9 },
  ];
  const basePrice: Record<string, number> = { 'Oil filter': 180, 'Air filter': 220, 'Front brake pads (set)': 950, 'Battery 60 Ah': 3400, 'Spark plugs (set of 4)': 600, 'Wiper blades (pair)': 350 };
  for (const v of vendors) {
    const u = await demoUser(v.phone, { role: 'VENDOR', firstName: 'Demo', lastName: 'Vendor', password: mechanicPassword });
    const vendor = await prisma.vendor.upsert({
      where: { userId: u.id },
      create: { userId: u.id, legalName: v.name, district: v.district, status: v.status },
      update: { legalName: v.name, district: v.district, status: v.status },
    });
    await prisma.listing.deleteMany({ where: { vendorId: vendor.id } });
    await prisma.listing.createMany({
      data: parts.map((p, i) => ({ vendorId: vendor.id, partId: p.id, brand: ['Bosch', 'Valeo', 'NGK', 'Varta', 'Mann', 'Denso'][i % 6], condition: 'new', priceEgp: Math.round((basePrice[p.name] ?? 300) * v.factor), stock: 5 + i })),
    });
  }
  console.log(`Seeded synthetic demo data: 2 admins, ${MECHANICS.length} verified mechanics, ${PARTS.length} parts, ${vendors.length} vendors.`);
}

async function main(): Promise<void> {
  for (const s of SERVICE_TYPES) {
    await prisma.serviceType.upsert({ where: { code: s.code }, create: { ...s, active: true }, update: { ...s, active: true } });
  }
  const { count } = await prisma.serviceType.updateMany({
    where: { code: { notIn: SERVICE_TYPES.map((s) => s.code) }, active: true },
    data: { active: false },
  });
  console.log(`Seeded ${SERVICE_TYPES.length} service types (RC-14; price ranges are placeholders). Deactivated ${count} old type(s).`);
  if (process.env.SEED_DEMO_DATA !== 'false') await seedDemo();
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
