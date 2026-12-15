/**
 * S3 – profiles, vehicles and file storage (F-02, F-03, F-23), API level.
 * The main app uses the real Garage store and real clamd (as configured in tests/setup-env.ts);
 * `faultApp` injects an in-memory store and the dev scanner for fault injection (TC-PRF-004, TC-FILE-002).
 */
import request from 'supertest';
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../src/app';
import { business } from '../../src/config/business';
import { prisma } from '../../src/shared/prisma';
import { logger } from '../../src/shared/logger';
import { DevScanner } from '../../src/shared/scanner';
import { createStorage, MemoryStorage } from '../../src/shared/storage';
import { fileLink } from '../../src/modules/files/access';
import { adminLogin, api, closeAll, register, resetDb, resetRedis, uniquePhone, PASSWORD } from '../helpers/app';
import { comment, exifWithGps, jpeg, jpegOfSize, png, withSegments } from '../helpers/images';

beforeAll(resetDb);
beforeEach(resetRedis);
afterAll(closeAll);

const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });
const mem = new MemoryStorage();
const devScanner = new DevScanner();
const faultApp = createApp({ storage: mem, scanner: devScanner });
const fault = () => request(faultApp);

async function user(role: 'customer' | 'mechanic' = 'customer') {
  const { res, body } = await register({ role });
  expect(res.status).toBe(201);
  return { id: res.body.user.id as string, token: res.body.accessToken as string, phone: body.phone as string };
}

const upload = (agent: typeof api, token: string, body: Buffer, type = 'image/jpeg') =>
  agent().put('/v1/me/photo').set(bearer(token)).set('Content-Type', type).send(body);

const tokenOf = (url: string) => url.replace('/v1/files/', '');

let serviceTypeId: string;
beforeAll(async () => {
  const st = await prisma.serviceType.create({
    data: { code: `t-${randomUUID().slice(0, 8)}`, nameAr: 'بطارية', nameEn: 'Battery', priceMinEgp: 100, priceMaxEgp: 300 },
  });
  serviceTypeId = st.id;
});

async function requestFor(customerId: string, vehicleId: string, status: 'ON_THE_WAY' | 'COMPLETED' | 'SUBMITTED' = 'SUBMITTED', assignedMechanicId?: string) {
  const v = await prisma.vehicle.findUniqueOrThrow({ where: { id: vehicleId } });
  return prisma.serviceRequest.create({
    data: {
      customerId, vehicleId, serviceTypeId, type: 'ROUTINE', status, lat: 30.04, lng: 31.23, requestedTime: new Date(),
      vehicleSnapshot: { make: v.make, model: v.model, year: v.year }, idempotencyKey: randomUUID(), assignedMechanicId,
    },
  });
}

async function addVehicle(token: string, body: Record<string, unknown> = { make: 'Toyota', model: 'Corolla', year: 2015 }) {
  return api().post('/v1/vehicles').set(bearer(token)).send(body);
}

// ---------------------------------------------------------------------------------------------
describe('F-02 profile (US-005)', () => {
  test('TC-PRF-001 edit name and language; phone change with OTP (GAP-31)', async () => {
    const u = await user();
    const r = await api().patch('/v1/me').set(bearer(u.token)).send({ firstName: ' Karim ', lastName: 'Adel', language: 'ar' });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ firstName: 'Karim', lastName: 'Adel', language: 'ar' });
    const newPhone = uniquePhone();
    const p = await api().post('/v1/me/phone').set(bearer(u.token)).send({ currentPassword: PASSWORD, otpToken: `dev-otp:${newPhone}` });
    expect(p.status).toBe(200);
    expect((await api().get('/v1/me').set(bearer(u.token))).body.phone).toBe(newPhone);
  });

  test('TC-PRF-002 invalid phone rejected; nothing saved', async () => {
    const u = await user();
    for (const bad of ['12ab', '0101', '010123456789012']) {
      const r = await api().post('/v1/me/phone').set(bearer(u.token)).send({ currentPassword: PASSWORD, otpToken: `dev-otp:${bad}` });
      expect(r.status).toBe(400);
      expect(r.body.error.code).toBe('PHONE_NOT_VERIFIED');
    }
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).phone).toBe(u.phone);
    const empty = await api().patch('/v1/me').set(bearer(u.token)).send({ firstName: '' });
    expect(empty.status).toBe(400);
  });

  test('TC-PRF-005 no way to edit another user: other id in path or body refused; B unchanged', async () => {
    const a = await user();
    const b = await user();
    expect((await api().patch(`/v1/users/${b.id}`).set(bearer(a.token)).send({ firstName: 'X' })).status).toBe(404);
    const r = await api().patch('/v1/me').set(bearer(a.token)).send({ id: b.id, firstName: 'X' });
    expect(r.status).toBe(400);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: b.id } })).firstName).toBe('Omar');
  });

  test('TC-PRF-006 role, status, rating, photo reference not editable', async () => {
    const m = await user('mechanic');
    for (const extra of [{ role: 'admin' }, { verificationStatus: 'VERIFIED' }, { avgRating: 5 }, { photoRef: 'profile/x.jpg' }, { phone: uniquePhone() }]) {
      const r = await api().patch('/v1/me').set(bearer(m.token)).send({ firstName: 'Hany', ...extra });
      expect(r.status).toBe(400);
    }
    const db = await prisma.user.findUniqueOrThrow({ where: { id: m.id }, include: { mechanicProfile: true } });
    expect(db).toMatchObject({ role: 'MECHANIC', firstName: 'Omar', photoRef: null });
    expect(db.mechanicProfile).toMatchObject({ verificationStatus: 'PENDING', avgRating: null });
  });

  test('S3 task 6 privacy section shows the accepted notice version', async () => {
    const u = await user();
    const r = await api().get('/v1/me/privacy').set(bearer(u.token));
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ currentNoticeVersion: business.auth.consentNoticeVersion, reconsentRequired: false });
    expect(r.body.consents).toEqual([expect.objectContaining({ purpose: 'registration', noticeVersion: business.auth.consentNoticeVersion })]);
  });
});

// ---------------------------------------------------------------------------------------------
describe('F-23 photos and file storage (real Garage + real clamd)', () => {
  test('TC-PRF-003 / TC-FILE-001 a 1 MB JPEG is stored; the database holds only a reference; the photo is served', async () => {
    const u = await user();
    const r = await upload(api, u.token, await jpegOfSize(1024 * 1024));
    expect(r.status).toBe(200);
    const db = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(db.photoRef).toMatch(new RegExp(`^profile/${u.id}/[0-9a-f-]{36}\\.jpg$`));
    expect((await createStorage().get(db.photoRef!))).not.toBeNull();

    const me = await api().get('/v1/me').set(bearer(u.token));
    expect(me.body.hasPhoto).toBe(true);
    const img = await api().get(me.body.photoUrl).set(bearer(u.token));
    expect(img.status).toBe(200);
    expect(img.headers['content-type']).toBe('image/jpeg');
    expect(img.headers['cache-control']).toBe('private, no-store');
    expect((await sharp(img.body).metadata()).format).toBe('jpeg');

    // no binary column anywhere in the schema (TC-FILE-001)
    const bytea = await prisma.$queryRaw<{ n: bigint }[]>`
      SELECT count(*)::bigint AS n FROM information_schema.columns WHERE table_schema = 'public' AND data_type = 'bytea'`;
    expect(Number(bytea[0]!.n)).toBe(0);
  });

  test('TC-FILE-005 / TC-SEC-019 photo with GPS EXIF is served without any EXIF', async () => {
    const u = await user();
    const input = withSegments(await jpeg(), exifWithGps());
    expect((await sharp(input).metadata()).exif).toBeDefined();
    const r = await upload(api, u.token, input);
    expect(r.status).toBe(200);
    const img = await api().get(r.body.photoUrl).set(bearer(u.token));
    expect((await sharp(img.body).metadata()).exif).toBeUndefined();
    expect(Buffer.from(img.body).includes(Buffer.from('Exif\0\0', 'latin1'))).toBe(false);
  });

  test('TC-FILE-006 size boundary: at the limit accepted, one byte over refused (413)', async () => {
    const u = await user();
    expect((await upload(api, u.token, await jpegOfSize(business.photos.maxBytes))).status).toBe(200);
    const over = await upload(api, u.token, await jpegOfSize(business.photos.maxBytes + 1));
    expect(over.status).toBe(413);
    expect(over.body.error.code).toBe('FILE_TOO_LARGE');
  });

  test('TC-SEC-018 malicious uploads rejected or neutralised; rejections logged as security events', async () => {
    const u = await user();
    const warn = jest.spyOn(logger, 'warn');
    try {
      const exe = await upload(api, u.token, Buffer.from('MZ\x90\x00\x03\x00\x00\x00 this program'), 'image/jpeg');
      expect(exe.status).toBe(415);
      const pdf = await upload(api, u.token, Buffer.from('%PDF-1.7\n1 0 obj << /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >>'), 'image/png');
      expect(pdf.status).toBe(415);
      const polyglot = await upload(api, u.token, Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('<script>alert(1)</script>'.repeat(30))]));
      expect(polyglot.status).toBe(422);
      const wrongExt = await upload(api, u.token, await png(), 'image/jpeg'); // PNG declared as JPEG
      expect(wrongExt.status).toBe(200);
      const served = await api().get(wrongExt.body.photoUrl).set(bearer(u.token));
      expect((await sharp(served.body).metadata()).format).toBe('jpeg'); // re-encoded, not stored as sent
      const events = warn.mock.calls.map((c) => c[0] as { event?: string; reason?: string }).filter((o) => o?.event === 'upload_rejected');
      expect(events.map((e) => e.reason)).toEqual(expect.arrayContaining(['type_not_allowed', 'undecodable']));
    } finally {
      warn.mockRestore();
    }
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).photoRef).not.toBeNull();
  });

  test('replacing a photo deletes the old object; removing the photo clears the reference', async () => {
    const u = await user();
    const s = createStorage();
    await upload(api, u.token, await jpeg());
    const first = (await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).photoRef!;
    await upload(api, u.token, await jpeg(500, 500));
    const second = (await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).photoRef!;
    expect(second).not.toBe(first);
    expect(await s.get(first)).toBeNull();
    expect((await api().delete('/v1/me/photo').set(bearer(u.token))).status).toBe(204);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).photoRef).toBeNull();
    expect(await s.get(second)).toBeNull();
  });
});

// ---------------------------------------------------------------------------------------------
describe('F-23 fault injection (in-memory store, dev scanner)', () => {
  test('TC-PRF-004 storage failure keeps the previous photo', async () => {
    const u = await user();
    expect((await upload(fault, u.token, await jpeg())).status).toBe(200);
    const before = (await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).photoRef!;
    mem.failNext = 'put';
    const r = await upload(fault, u.token, await jpeg(640, 480));
    expect(r.status).toBe(503);
    expect(r.body.error.code).toBe('UPLOAD_UNAVAILABLE');
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).photoRef).toBe(before);
    expect(mem.objects.has(before)).toBe(true);
    expect((await upload(fault, u.token, await jpeg(640, 480))).status).toBe(200); // retry works
  });

  test('TC-FILE-002 database failure after the object is stored leaves no broken reference', async () => {
    const u = await user();
    await upload(fault, u.token, await jpeg());
    const before = (await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).photoRef!;
    const keysBefore = new Set(mem.objects.keys());
    const spy = jest.spyOn(prisma, '$transaction').mockRejectedValueOnce(new Error('injected database failure'));
    try {
      const r = await upload(fault, u.token, await jpeg(700, 500));
      expect(r.status).toBe(500);
    } finally {
      spy.mockRestore();
    }
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).photoRef).toBe(before);
    expect(new Set(mem.objects.keys())).toEqual(keysBefore); // the new object was removed again
  });

  test('scanner down -> upload refused, previous photo kept (fail closed, PRO-19)', async () => {
    const u = await user();
    await upload(fault, u.token, await jpeg());
    const before = (await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).photoRef;
    devScanner.down = true;
    try {
      const r = await upload(fault, u.token, await jpeg(640, 480));
      expect(r.status).toBe(503);
    } finally {
      devScanner.down = false;
    }
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).photoRef).toBe(before);
  });

  test('malware found -> rejected (422), nothing stored', async () => {
    const u = await user();
    const n = mem.objects.size;
    const r = await upload(fault, u.token, withSegments(await jpeg(), comment(Buffer.from(DevScanner.EICAR))));
    expect(r.status).toBe(422);
    expect(mem.objects.size).toBe(n);
  });
});

// ---------------------------------------------------------------------------------------------
describe('F-23 access control (SEC-16)', () => {
  test('TC-FILE-003 request photos readable by the customer and the offered/assigned mechanic only', async () => {
    const owner = await user();
    const offered = await user('mechanic');
    const assigned = await user('mechanic');
    const stranger = await user('mechanic');
    const otherCustomer = await user();
    const v = await addVehicle(owner.token);
    const req = await requestFor(owner.id, v.body.id, 'SUBMITTED', assigned.id);
    await prisma.requestOffer.create({ data: { requestId: req.id, mechanicId: offered.id, distanceKm: 2, expiresAt: new Date(Date.now() + 60_000) } });
    const key = `request/${req.id}/${randomUUID()}.jpg`;
    await mem.put(key, await jpeg(), 'image/jpeg');
    await prisma.requestPhoto.create({ data: { requestId: req.id, objectRef: key } });

    const get = (u: { id: string; token: string }) => fault().get(fileLink(key, u.id)).set(bearer(u.token));
    expect((await get(owner)).status).toBe(200);
    expect((await get(offered)).status).toBe(200);
    expect((await get(assigned)).status).toBe(200);
    expect((await get(stranger)).status).toBe(404);
    expect((await get(otherCustomer)).status).toBe(404);

    // A declined offer no longer gives access.
    await prisma.requestOffer.updateMany({ where: { requestId: req.id, mechanicId: offered.id }, data: { status: 'DECLINED' } });
    expect((await get(offered)).status).toBe(404);
  });

  test('OQ-05 a mechanic photo is shown to the customer they are offered to; customer photos never to mechanics', async () => {
    const customer = await user();
    const mech = await user('mechanic');
    const other = await user();
    await upload(fault, mech.token, await jpeg());
    await upload(fault, customer.token, await jpeg());
    const v = await addVehicle(customer.token);
    const req = await requestFor(customer.id, v.body.id);
    await prisma.requestOffer.create({ data: { requestId: req.id, mechanicId: mech.id, distanceKm: 1, expiresAt: new Date(Date.now() + 60_000) } });
    const mechKey = (await prisma.user.findUniqueOrThrow({ where: { id: mech.id } })).photoRef!;
    const custKey = (await prisma.user.findUniqueOrThrow({ where: { id: customer.id } })).photoRef!;
    expect((await fault().get(fileLink(mechKey, customer.id)).set(bearer(customer.token))).status).toBe(200);
    expect((await fault().get(fileLink(mechKey, other.id)).set(bearer(other.token))).status).toBe(404);
    expect((await fault().get(fileLink(custKey, mech.id)).set(bearer(mech.token))).status).toBe(404);
  });

  test('TC-SEC-036 link refused after expiry, by another user, and without a token', async () => {
    const a = await user();
    const b = await user();
    const r = await upload(fault, a.token, await jpeg());
    expect((await fault().get(r.body.photoUrl).set(bearer(b.token))).status).toBe(404);
    expect((await fault().get(r.body.photoUrl)).status).toBe(401);
    const key = (await prisma.user.findUniqueOrThrow({ where: { id: a.id } })).photoRef!;
    const expired = fileLink(key, a.id, Date.now() - (business.photos.linkTtlSec + 1) * 1000);
    expect((await fault().get(expired).set(bearer(a.token))).status).toBe(404);
  });

  test('TC-SEC-014 / TC-FILE-004 (S3 part) no document path through the photo store; guessed or forged paths refused', async () => {
    const a = await user('mechanic');
    // A correctly signed link to anything that is not a current profile/request photo is refused.
    for (const k of [`documents/${a.id}/id-front.jpg`, `profile/${a.id}/${randomUUID()}.jpg`, '../../etc/passwd']) {
      expect((await fault().get(fileLink(k, a.id)).set(bearer(a.token))).status).toBe(404);
    }
    expect((await fault().get(`/v1/files/${Buffer.from(JSON.stringify({ k: 'x', u: a.id, e: 9e9 })).toString('base64url')}.forged`).set(bearer(a.token))).status).toBe(404);
    // Admin tokens are not accepted on the mobile file route (BR-29).
    const admin = await adminLogin();
    expect((await fault().get(fileLink(`profile/${a.id}/${randomUUID()}.jpg`, admin.user.id)).set('Cookie', admin.session.cookie)).status).toBe(401);
  });
});

// ---------------------------------------------------------------------------------------------
describe('F-03 vehicles (US-008, US-009)', () => {
  test('TC-VEH-001 add a vehicle; listed; vehicle gate count (BR-10)', async () => {
    const u = await user();
    expect((await api().get('/v1/me').set(bearer(u.token))).body.vehicleCount).toBe(0); // gate -> C-16
    const r = await addVehicle(u.token, { make: 'toyota', model: 'corolla', year: 2015 });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ make: 'Toyota', model: 'Corolla', year: 2015 }); // canonical spelling
    const list = await api().get('/v1/vehicles').set(bearer(u.token));
    expect(list.body.vehicles).toHaveLength(1);
    expect((await api().get('/v1/me').set(bearer(u.token))).body.vehicleCount).toBe(1);
  });

  test('TC-VEH-002 missing make, model or year blocks saving', async () => {
    const u = await user();
    for (const body of [{ model: 'Corolla', year: 2015 }, { make: 'Toyota', year: 2015 }, { make: 'Toyota', model: 'Corolla' }]) {
      const r = await addVehicle(u.token, body);
      expect(r.status).toBe(400);
      expect(r.body.error.code).toBe('VALIDATION_FAILED');
    }
    expect(await prisma.vehicle.count({ where: { ownerId: u.id } })).toBe(0);
  });

  test('TC-VEH-003 year boundaries; make/model must be on the fixed list (OQ-17)', async () => {
    const u = await user();
    const cat = (await api().get('/v1/vehicles/catalogue').set(bearer(u.token))).body;
    expect(cat.yearMin).toBe(business.vehicles.minYear);
    const status = async (year: number) => (await addVehicle(u.token, { make: 'Kia', model: 'Rio', year })).status;
    expect(await status(cat.yearMin - 1)).toBe(400);
    expect(await status(cat.yearMax + 1)).toBe(400);
    expect(await status(cat.yearMin)).toBe(201);
    expect(await status(cat.yearMax)).toBe(201);
    expect((await addVehicle(u.token, { make: 'Toyota', model: 'Elantra', year: 2015 })).status).toBe(400);
    expect((await addVehicle(u.token, { make: 'Toyota', model: 'Corolla', year: 2015.5 })).status).toBe(400);
    expect((await addVehicle(u.token, { make: 'Toyota', model: 'Corolla', year: 2015, plate: 'ABC' })).status).toBe(400); // no extra fields (INC-05)
  });

  test('RC-03 up to 5 vehicles, also under concurrent adds', async () => {
    const u = await user();
    const results = await Promise.all(Array.from({ length: 7 }, () => addVehicle(u.token)));
    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409).every((r) => r.body.error.code === 'VEHICLE_LIMIT')).toBe(true);
    expect(await prisma.vehicle.count({ where: { ownerId: u.id, deletedAt: null } })).toBe(5);
  });

  test('TC-VEH-007 edit a vehicle', async () => {
    const u = await user();
    const v = await addVehicle(u.token);
    const r = await api().patch(`/v1/vehicles/${v.body.id}`).set(bearer(u.token)).send({ make: 'Hyundai', model: 'Elantra' });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ make: 'Hyundai', model: 'Elantra', year: 2015 });
    const bad = await api().patch(`/v1/vehicles/${v.body.id}`).set(bearer(u.token)).send({ model: 'Corolla' }); // Hyundai Corolla
    expect(bad.status).toBe(400);
  });

  test('TC-VEH-008 remove a vehicle without requests (soft delete)', async () => {
    const u = await user();
    const v = await addVehicle(u.token);
    expect((await api().delete(`/v1/vehicles/${v.body.id}`).set(bearer(u.token))).status).toBe(204);
    expect((await api().get('/v1/vehicles').set(bearer(u.token))).body.vehicles).toHaveLength(0);
    expect((await prisma.vehicle.findUniqueOrThrow({ where: { id: v.body.id } })).deletedAt).not.toBeNull();
    expect((await api().delete(`/v1/vehicles/${v.body.id}`).set(bearer(u.token))).status).toBe(404);
  });

  test('TC-VEH-009 open request blocks edit and removal (OQ-04); history keeps its snapshot', async () => {
    const u = await user();
    const v = await addVehicle(u.token);
    const req = await requestFor(u.id, v.body.id, 'ON_THE_WAY');
    const del = await api().delete(`/v1/vehicles/${v.body.id}`).set(bearer(u.token));
    expect(del.status).toBe(409);
    expect(del.body.error.code).toBe('VEHICLE_IN_USE');
    expect((await api().patch(`/v1/vehicles/${v.body.id}`).set(bearer(u.token)).send({ year: 2016 })).status).toBe(409);
    expect((await prisma.vehicle.findUniqueOrThrow({ where: { id: v.body.id } })).deletedAt).toBeNull();

    await prisma.serviceRequest.update({ where: { id: req.id }, data: { status: 'COMPLETED' } });
    expect((await api().delete(`/v1/vehicles/${v.body.id}`).set(bearer(u.token))).status).toBe(204);
    const history = await prisma.serviceRequest.findUniqueOrThrow({ where: { id: req.id } });
    expect(history.vehicleSnapshot).toEqual({ make: 'Toyota', model: 'Corolla', year: 2015 });
  });

  test('TC-VEH-010 another customer’s vehicle cannot be edited or removed', async () => {
    const a = await user();
    const b = await user();
    const v = await addVehicle(a.token);
    expect((await api().patch(`/v1/vehicles/${v.body.id}`).set(bearer(b.token)).send({ year: 2020 })).status).toBe(404);
    expect((await api().delete(`/v1/vehicles/${v.body.id}`).set(bearer(b.token))).status).toBe(404);
    expect((await api().delete('/v1/vehicles/not-a-uuid').set(bearer(b.token))).status).toBe(404);
    expect(await prisma.vehicle.findUniqueOrThrow({ where: { id: v.body.id } })).toMatchObject({ year: 2015, deletedAt: null });
  });

  test('mechanics have no vehicles but can read the make list (M-08)', async () => {
    const m = await user('mechanic');
    expect((await api().get('/v1/vehicles').set(bearer(m.token))).status).toBe(403);
    expect((await addVehicle(m.token)).status).toBe(403);
    const cat = await api().get('/v1/vehicles/catalogue').set(bearer(m.token));
    expect(cat.status).toBe(200);
    expect(cat.body.makes.length).toBeGreaterThan(20);
  });
});

describe('AL-07 default vehicle (owner decision 2026-12-12)', () => {
  const list = async (token: string) => (await api().get('/v1/vehicles').set(bearer(token))).body.vehicles as { id: string; isDefault: boolean }[];
  const defaults = (ownerId: string) => prisma.vehicle.count({ where: { ownerId, deletedAt: null, isDefault: true } });
  const makeDefault = (token: string, id: string) => api().put(`/v1/vehicles/${id}/default`).set(bearer(token));

  test('the first vehicle becomes the default; later ones do not', async () => {
    const u = await user();
    const first = await addVehicle(u.token);
    expect(first.body.isDefault).toBe(true);
    const second = await addVehicle(u.token, { make: 'Kia', model: 'Rio', year: 2018 });
    expect(second.body.isDefault).toBe(false);
    expect((await list(u.token)).map((v) => v.isDefault)).toEqual([true, false]);
  });

  test('C-15 make default: exactly one default afterwards', async () => {
    const u = await user();
    const a = await addVehicle(u.token);
    const b = await addVehicle(u.token, { make: 'Kia', model: 'Rio', year: 2018 });
    const r = await makeDefault(u.token, b.body.id);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ id: b.body.id, isDefault: true });
    expect(await list(u.token)).toEqual([
      expect.objectContaining({ id: a.body.id, isDefault: false }),
      expect.objectContaining({ id: b.body.id, isDefault: true }),
    ]);
    expect((await makeDefault(u.token, b.body.id)).status).toBe(200); // already the default: no change
    expect(await defaults(u.id)).toBe(1);
  });

  test('removing the default promotes the oldest remaining vehicle; removing another keeps it', async () => {
    const u = await user();
    const a = await addVehicle(u.token);
    const b = await addVehicle(u.token, { make: 'Kia', model: 'Rio', year: 2018 });
    const c = await addVehicle(u.token, { make: 'Fiat', model: 'Tipo', year: 2020 });
    expect((await api().delete(`/v1/vehicles/${c.body.id}`).set(bearer(u.token))).status).toBe(204);
    expect((await list(u.token)).find((v) => v.isDefault)?.id).toBe(a.body.id);
    expect((await api().delete(`/v1/vehicles/${a.body.id}`).set(bearer(u.token))).status).toBe(204);
    expect(await list(u.token)).toEqual([expect.objectContaining({ id: b.body.id, isDefault: true })]);
    expect((await api().delete(`/v1/vehicles/${b.body.id}`).set(bearer(u.token))).status).toBe(204);
    expect(await defaults(u.id)).toBe(0);
    expect((await addVehicle(u.token)).body.isDefault).toBe(true); // a new first vehicle is the default again
  });

  test('the default may change while the vehicle has an open request (only new requests use it)', async () => {
    const u = await user();
    await addVehicle(u.token);
    const b = await addVehicle(u.token, { make: 'Kia', model: 'Rio', year: 2018 });
    await requestFor(u.id, b.body.id, 'ON_THE_WAY');
    expect((await makeDefault(u.token, b.body.id)).status).toBe(200);
  });

  test('owner only: another customer, a removed vehicle, a bad id and a mechanic are refused', async () => {
    const a = await user();
    const b = await user();
    const va = await addVehicle(a.token);
    const vb = await addVehicle(b.token);
    const vb2 = await addVehicle(b.token, { make: 'Kia', model: 'Rio', year: 2018 });
    expect((await makeDefault(b.token, va.body.id)).status).toBe(404);
    await api().delete(`/v1/vehicles/${vb2.body.id}`).set(bearer(b.token));
    expect((await makeDefault(b.token, vb2.body.id)).status).toBe(404);
    expect((await makeDefault(b.token, 'not-a-uuid')).status).toBe(404);
    const m = await user('mechanic');
    expect((await makeDefault(m.token, va.body.id)).status).toBe(403);
    expect(await prisma.vehicle.findUniqueOrThrow({ where: { id: va.body.id } })).toMatchObject({ isDefault: true });
    expect(await prisma.vehicle.findUniqueOrThrow({ where: { id: vb.body.id } })).toMatchObject({ isDefault: true });
  });

  test('concurrent adds and concurrent default changes still leave exactly one default', async () => {
    const u = await user();
    const added = await Promise.all(Array.from({ length: 4 }, () => addVehicle(u.token)));
    expect(added.filter((r) => r.body.isDefault)).toHaveLength(1);
    const results = await Promise.all(added.map((r) => makeDefault(u.token, r.body.id)));
    expect(results.every((r) => r.status === 200)).toBe(true);
    expect(await defaults(u.id)).toBe(1);
  });

  test('the database itself refuses a second live default (partial unique index)', async () => {
    const u = await user();
    await addVehicle(u.token);
    const b = await addVehicle(u.token, { make: 'Kia', model: 'Rio', year: 2018 });
    await expect(prisma.vehicle.update({ where: { id: b.body.id }, data: { isDefault: true } })).rejects.toMatchObject({ code: 'P2002' });
  });
});
