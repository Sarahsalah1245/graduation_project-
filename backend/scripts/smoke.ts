/**
 * End-to-end smoke test of the five Proof-of-Concept flows (IMP-35), through NGINX only, exactly as a
 * client would call the stack. Run with `npm run smoke` from the repository root (compose profile "smoke").
 * Uses only synthetic data (SEC-67): seeded demo accounts and freshly registered test accounts.
 *
 *   1. sign-up and login: customer (phone OTP), customer (Google), mechanic (phone OTP), admin (password + MFA)
 *   2. mechanic documents → ClamAV → AI quality check → encrypted store → admin approves
 *   3. routine request → matching (0.3 / 0.4 / 0.3, 5 / 10 / 20 km) → mechanic accepts
 *   4. roadside emergency → the 3 nearest get a Socket.IO alert at once (90-second rounds)
 *   5. parts listing filtered by the customer's car (Verified vendors only)
 */
import { randomBytes, randomUUID } from 'node:crypto';
import { authenticator } from 'otplib';
import sharp from 'sharp';
import { io, type Socket } from 'socket.io-client';
import { DEMO_CENTRE, DEMO_MECHANICS, demoLocation } from '../prisma/demo-data';

const BASE = process.env.BASE_URL ?? 'http://nginx:8080';
const PASSWORD = process.env.DEMO_PASSWORD ?? '';
const NOTICE = '2026-12-v1';
const CENTRE = DEMO_CENTRE; // demo map point (public landmark), shared with prisma/seed.ts
const DEVICE = `smoke-${randomBytes(6).toString('hex')}`;
const SEEDED = { karim: '+201000000101', mahmoud: '+201000000102', youssef: '+201000000103', hany: '+201000000104', tarek: '+201000000105' };

let failures = 0;
const results: string[] = [];
function check(cond: unknown, label: string): void {
  if (cond) results.push(`  ok   ${label}`);
  else {
    failures++;
    results.push(`  FAIL ${label}`);
  }
}

interface Reply {
  status: number;
  body: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  headers: Headers;
}
async function call(method: string, path: string, opts: { token?: string; body?: unknown; raw?: Buffer; headers?: Record<string, string> } = {}): Promise<Reply> {
  const headers: Record<string, string> = { 'x-device-id': DEVICE, 'x-lang': 'en', ...opts.headers };
  if (opts.token) headers.authorization = `Bearer ${opts.token}`;
  let body: Uint8Array | string | undefined;
  if (opts.raw) {
    headers['content-type'] = 'application/octet-stream';
    body = new Uint8Array(opts.raw);
  } else if (opts.body !== undefined) {
    headers['content-type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  const r = await fetch(BASE + path, { method, headers, body });
  const text = await r.text();
  let parsed: unknown = text;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    /* binary */
  }
  return { status: r.status, body: parsed, headers: r.headers };
}

// ---------------------------------------------------------------- phone OTP (dev tokens or Firebase test numbers)
const firebaseTestNumbers = (process.env.FIREBASE_TEST_NUMBERS ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => {
    const [phone, code] = s.split(':');
    return { phone: phone!, code: code! };
  });

/** A phone-ownership token: real Firebase (test number + fixed code, REST API) or the local dev token. */
async function otpToken(phone: string): Promise<string> {
  if (process.env.OTP_PROVIDER !== 'firebase') return `dev-otp:${phone}`;
  const key = process.env.FIREBASE_WEB_API_KEY;
  const test = firebaseTestNumbers.find((t) => t.phone === phone);
  if (!key || !test) throw new Error('OTP_PROVIDER=firebase needs FIREBASE_WEB_API_KEY and FIREBASE_TEST_NUMBERS in .env');
  const api = 'https://identitytoolkit.googleapis.com/v1/accounts';
  const send = await fetch(`${api}:sendVerificationCode?key=${key}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phoneNumber: phone }) });
  const { sessionInfo } = (await send.json()) as { sessionInfo?: string };
  if (!sessionInfo) throw new Error(`Firebase did not start phone sign-in for ${phone} (status ${send.status})`);
  const done = await fetch(`${api}:signInWithPhoneNumber?key=${key}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessionInfo, code: test.code }) });
  const { idToken } = (await done.json()) as { idToken?: string };
  if (!idToken) throw new Error(`Firebase did not confirm the test code for ${phone} (status ${done.status})`);
  return idToken;
}

function randomPhone(): string {
  return `+2010${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
}

/** Registers a fresh account (dev) or a Firebase test number (logs in if it already exists). */
async function signUp(role: 'customer' | 'mechanic', first: string, phoneHint?: string) {
  const phone = phoneHint ?? randomPhone();
  const r = await call('POST', '/v1/auth/register', {
    body: { role, firstName: first, lastName: 'Smoke', phone, password: PASSWORD, otpToken: await otpToken(phone), language: 'en', ageConfirmed: true, consent: { accepted: true, noticeVersion: NOTICE } },
  });
  if (r.status === 409 && phoneHint) return { phone, ...(await login(phone)) };
  if (r.status !== 201) throw new Error(`register ${role}: ${r.status} ${JSON.stringify(r.body)}`);
  return { phone, token: r.body.accessToken as string, userId: r.body.user.id as string };
}

async function login(phone: string) {
  const r = await call('POST', '/v1/auth/login', { body: { phone, password: PASSWORD } });
  if (r.status !== 200) throw new Error(`login ${phone}: ${r.status} ${JSON.stringify(r.body)}`);
  return { token: r.body.accessToken as string, userId: r.body.user.id as string };
}

/** Admin session: password + TOTP, tokens only in cookies; CSRF double submit on state changes. */
async function adminLogin(phone: string, secret: string) {
  const r = await call('POST', '/v1/admin/auth/login', { body: { phone, password: PASSWORD, mfaCode: authenticator.generate(secret) } });
  const cookies = (r.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]!);
  const csrf = cookies.find((c) => c.startsWith('__Host-fenak_csrf='))?.split('=')[1] ?? '';
  return { status: r.status, body: r.body, headers: { cookie: cookies.join('; '), 'x-csrf-token': csrf } };
}

function socketFor(token: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const s = io(BASE, { path: '/socket.io/', auth: { token }, transports: ['websocket'], reconnection: false, timeout: 5000 });
    s.on('ready', () => resolve(s));
    s.on('connect_error', reject);
  });
}

async function testImage(width: number, height: number): Promise<Buffer> {
  // Synthetic "document": random texture, no real person or document (SEC-67).
  return sharp({ create: { width, height, channels: 3, background: '#808080', noise: { type: 'gaussian', mean: 128, sigma: 40 } } }).jpeg({ quality: 90 }).toBuffer();
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main(): Promise<void> {
  if (!PASSWORD) throw new Error('DEMO_PASSWORD is not set');
  check((await call('GET', '/health')).status === 200, 'NGINX → API health');

  // ------------------------------------------------------------ 1. sign-up and login
  console.log('1. sign-up and login');
  const customer = await signUp('customer', 'Mona', firebaseTestNumbers[0]?.phone);
  check(customer.token, 'customer signs up with phone OTP');
  const gid = `smoke${randomBytes(6).toString('hex')}`;
  const g1 = await call('POST', '/v1/auth/social', { body: { idToken: `dev-google:${gid}:${gid}@example.com`, profile: { firstName: 'Ola', lastName: 'Smoke', language: 'en', ageConfirmed: true, consent: { accepted: true, noticeVersion: NOTICE } } } });
  check(g1.status === 201 && g1.body.next === 'PHONE_OTP', 'customer signs up with Google (simulated token) and is asked for a phone OTP');
  const gPhone = randomPhone();
  const gv = await call('POST', '/v1/auth/phone/verify', { token: g1.body.accessToken, body: { otpToken: `dev-otp:${gPhone}` } });
  check(gv.status === 200, 'Google customer verifies a phone once');
  check((await call('POST', '/v1/auth/social', { body: { idToken: 'dev-apple:abcdef123' } })).status === 401, 'Sign in with Apple is refused (Android only)');
  const mech = await signUp('mechanic', 'Adel', firebaseTestNumbers[1]?.phone);
  check(mech.token, 'mechanic signs up with phone OTP');
  const relogin = await login(customer.phone);
  check(relogin.token, 'customer logs in with phone + password');
  const verifier = await adminLogin('+201000000901', process.env.DEMO_ADMIN_TOTP_SECRET ?? '');
  check(verifier.status === 200, 'admin logs in with password + authenticator code (MFA)');
  check(!JSON.stringify(verifier.body).includes('eyJ'), 'admin tokens are only in HttpOnly cookies, never in the body');
  const noMfa = await call('POST', '/v1/admin/auth/login', { body: { phone: '+201000000901', password: PASSWORD } });
  check(noMfa.status === 401 && noMfa.body.error.code === 'MFA_REQUIRED', 'admin login without the MFA code is refused');

  // ------------------------------------------------------------ 2. documents → admin decision
  console.log('2. mechanic documents and admin verification');
  const docs: Record<string, Reply> = {};
  // The server refuses a selfie without the separate consent (owner decision 2026-12-15, IMP-40).
  await call('POST', '/v1/mechanic/consents/selfie', { token: mech.token, body: { noticeVersion: '2026-12-selfie-v1' } });
  for (const [docType, w, h] of [['ID_FRONT', 1600, 1000], ['ID_BACK', 900, 640], ['DRIVING_LICENCE', 1400, 900], ['SELFIE', 1080, 1080]] as const) {
    docs[docType] = await call('POST', `/v1/mechanic/documents?docType=${docType}&fileName=${docType.toLowerCase()}.jpg`, { token: mech.token, raw: await testImage(w, h) });
  }
  check(Object.values(docs).every((d) => d.status === 201), 'four documents pass size, type, ClamAV, hashing and encryption');
  check(Object.values(docs).every((d) => d.body.aiFindings?.advisory === true && ['ok', 'warning'].includes(d.body.aiFindings.status)), 'the AI worker checked photo quality (advisory findings stored)');
  check(docs.ID_BACK!.body.warnings?.includes('retake_clearer_photo'), 'ID photo below 1,000 px: accepted with a "retake" warning (IMP-25)');
  const eicar = Buffer.from('X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*');
  // EICAR test string inside a PDF page stream (the same construction as the document-service tests).
  const text = eicar.toString('latin1');
  const pdf = Buffer.from(`%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>\nendobj\n4 0 obj\n<< /Length ${text.length} >>\nstream\n${text}\nendstream\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`, 'latin1');
  const infected = await call('POST', '/v1/mechanic/documents?docType=EXPERIENCE_PROOF&fileName=proof.pdf', { token: mech.token, raw: pdf });
  check(infected.status === 422, 'EICAR test file is rejected by ClamAV');
  const submit = await call('POST', '/v1/mechanic/verification/submit', { token: mech.token });
  check(submit.status === 200 && submit.body.verificationStatus === 'pending', 'mechanic submits for review');
  const blocked = await call('PATCH', '/v1/mechanic/work', { token: mech.token, body: { isAvailable: true } });
  check(blocked.status === 403, 'an unverified mechanic cannot go available');
  const queue = await call('GET', '/v1/admin/verifications', { headers: verifier.headers });
  check(queue.body.queue?.some((q: { mechanicId: string }) => q.mechanicId === mech.userId), 'the mechanic appears in the admin queue');
  const detail = await call('GET', `/v1/admin/verifications/${mech.userId}`, { headers: verifier.headers });
  check(detail.body.documents?.length === 4 && detail.body.documents.every((d: { aiFindings: unknown }) => d.aiFindings), 'admin review shows the documents and the advisory findings');
  const view = await call('GET', `/v1/admin/documents/${detail.body.documents[0].id}`, { headers: verifier.headers });
  check(view.status === 200 && view.headers.get('content-type') === 'image/jpeg', 'admin opens a document through the document service (decrypted, hash-checked)');
  check((await call('GET', `/v1/admin/documents/${detail.body.documents[0].id}`, { token: mech.token })).status === 403, 'a mechanic cannot open documents (wrong audience: refused)');
  const approve = await call('POST', `/v1/admin/verifications/${mech.userId}/approve`, {
    headers: verifier.headers,
    body: { checklist: { idMatchesSelfie: true, idReadable: true, licenceValid: true, detailsMatchProfile: true } },
  });
  check(approve.status === 200 && approve.body.verificationStatus === 'verified', 'admin approves (final decision by the admin)');
  const noCsrf = await call('POST', `/v1/admin/verifications/${mech.userId}/reject`, { headers: { cookie: verifier.headers.cookie }, body: { reason: 'missing csrf header' } });
  check(noCsrf.status === 403, 'admin state change without the CSRF header is refused');

  // ------------------------------------------------------------ 3. routine request → matching → accept
  console.log('3. routine request, matching and acceptance');
  // Matching only uses locations younger than 30 minutes (business.matching.locationMaxAgeSec). The seed stamps
  // them at `npm run up`, so the seeded mechanics first report where they are, as the mechanic app would
  // (PATCH /v1/mechanic/work). One login per mechanic, reused below (keeps the run under the login limit).
  const mechanics: Record<string, { token: string; userId: string }> = {};
  let located = 0;
  for (const m of DEMO_MECHANICS) {
    const s = await login(m.phone);
    mechanics[m.phone] = s;
    const w = await call('PATCH', '/v1/mechanic/work', { token: s.token, body: { isAvailable: true, ...demoLocation(m.km) } });
    if (w.status === 200) located++;
  }
  check(located === DEMO_MECHANICS.length, `the ${DEMO_MECHANICS.length} seeded mechanics report their current location`);
  const types = await call('GET', '/v1/vehicles/catalogue', { token: customer.token });
  check(types.status === 200, 'vehicle list available');
  const vehicle = await call('POST', '/v1/vehicles', { token: customer.token, body: { make: 'Hyundai', model: 'Elantra', year: 2018 } });
  check(vehicle.status === 201, 'customer adds a car (Hyundai Elantra 2018)');
  const st = await call('GET', '/v1/service-types', { token: customer.token });
  const serviceTypes: { id: string; code: string }[] = st.status === 200 ? st.body.serviceTypes : [];
  const brakes = serviceTypes.find((s) => s.code === 'brakes');
  check(brakes, 'service types are listed');
  const hany = mechanics[SEEDED.hany]!;
  const routine = await call('POST', '/v1/requests', {
    token: customer.token,
    body: { vehicleId: vehicle.body.id, serviceTypeId: brakes?.id, lat: CENTRE.lat, lng: CENTRE.lng, address: 'Demo point, Downtown Cairo', description: 'Squeaking brakes (smoke test)', idempotencyKey: randomUUID() },
  });
  const ranked: { mechanicId: string; distanceKm: number; score: number }[] = routine.body.results ?? [];
  check(routine.status === 201 && ranked.length > 0 && ranked.length <= 5, `matching returns 1 – 5 ranked mechanics (got ${ranked.length})`);
  check(ranked.every((r, i) => i === 0 || ranked[i - 1]!.score >= r.score), 'results are ordered by weighted score');
  check(ranked.every((r) => r.distanceKm <= 5), 'first radius is 5 km (enough mechanics nearby)');
  check(routine.body.request.location !== null && !('phone' in (ranked[0] ?? {})), 'no phone or documents in the results');
  const pick = ranked.find((r) => r.mechanicId === hany.userId);
  check(pick, 'the seeded mechanic Hany is in the results');
  const sel = await call('POST', `/v1/requests/${routine.body.request.id}/select`, { token: customer.token, body: { mechanicId: hany.userId } });
  check(sel.status === 200 && sel.body.status === 'awaiting_acceptance', 'customer chooses a mechanic: awaiting acceptance');
  const offers = await call('GET', '/v1/jobs/offers', { token: hany.token });
  const offer = (offers.body.offers ?? []).find((o: { requestId: string }) => o.requestId === routine.body.request.id);
  check(offer && offer.distanceKm > 0 && !('location' in offer), 'mechanic sees the offer with distance only (no exact location before acceptance)');
  const acc = await call('POST', `/v1/jobs/offers/${offer?.offerId}/accept`, { token: hany.token });
  check(acc.status === 200 && acc.body.status === 'accepted' && acc.body.location?.lat, 'mechanic accepts; exact location now visible to them');
  const mine = await call('GET', `/v1/requests/${routine.body.request.id}`, { token: customer.token });
  check(mine.body.status === 'accepted' && mine.body.mechanic?.id === hany.userId, 'customer sees Accepted and the mechanic');

  // ------------------------------------------------------------ 4. roadside emergency
  console.log('4. roadside emergency');
  const crew = { karim: mechanics[SEEDED.karim]!, mahmoud: mechanics[SEEDED.mahmoud]!, youssef: mechanics[SEEDED.youssef]!, tarek: mechanics[SEEDED.tarek]! };
  const sockets: Record<string, Socket> = {};
  const alerts: Record<string, { offerId: string; requestId: string; round: number }[]> = {};
  const closed: Record<string, unknown[]> = {};
  for (const [name, s] of Object.entries(crew)) {
    sockets[name] = await socketFor(s.token);
    alerts[name] = [];
    closed[name] = [];
    sockets[name].on('emergency:alert', (a) => alerts[name]!.push(a));
    sockets[name].on('offer:closed', (c) => closed[name]!.push(c));
  }
  const custSocket = await socketFor(customer.token);
  const custEvents: string[] = [];
  custSocket.onAny((e) => custEvents.push(e));
  const refused = await new Promise<boolean>((resolve) => {
    const s = io(BASE, { path: '/socket.io/', auth: { token: 'not-a-token' }, transports: ['websocket'], reconnection: false });
    s.on('connect_error', () => resolve(true));
    s.on('ready', () => resolve(false));
  });
  check(refused, 'Socket.IO refuses an unauthenticated connection');

  const t0 = Date.now();
  const em = await call('POST', '/v1/requests/emergency', { token: customer.token, body: { vehicleId: vehicle.body.id, lat: CENTRE.lat, lng: CENTRE.lng, description: 'Car stopped (smoke test)', idempotencyKey: randomUUID() } });
  check(em.status === 201 && em.body.request.type === 'emergency', 'customer raises a roadside emergency');
  const reqId = em.body.request.id as string;
  const forThis = (name: string) => alerts[name]!.filter((a) => a.requestId === reqId);
  for (let i = 0; i < 50 && ['karim', 'mahmoud', 'youssef'].some((n) => forThis(n).length === 0); i++) await sleep(200);
  const elapsed = Date.now() - t0;
  check(['karim', 'mahmoud', 'youssef'].every((n) => forThis(n).length === 1), `the 3 nearest opted-in mechanics get a Socket.IO alert at once (${elapsed} ms)`);
  check(forThis('tarek').length === 0, 'the 4th nearest (7 km, outside round 1) is not alerted in round 1');
  check(forThis('karim')[0]?.round === 1, 'alerts are round 1 (5 km); next rounds follow every 90 s');
  const dup = await call('POST', '/v1/requests/emergency', { token: customer.token, body: { vehicleId: vehicle.body.id, lat: CENTRE.lat, lng: CENTRE.lng, idempotencyKey: randomUUID() } });
  check(dup.status === 409 && dup.body.error.code === 'EMERGENCY_ALREADY_OPEN', 'only one open emergency per customer');
  // Two mechanics accept at the same moment: exactly one wins (PRO-05).
  const [a1, a2] = await Promise.all([
    call('POST', `/v1/jobs/offers/${forThis('mahmoud')[0]?.offerId}/accept`, { token: crew.mahmoud.token }),
    call('POST', `/v1/jobs/offers/${forThis('youssef')[0]?.offerId}/accept`, { token: crew.youssef.token }),
  ]);
  const wins = [a1, a2].filter((r) => r.status === 200).length;
  check(wins === 1 && [a1, a2].some((r) => r.body?.error?.code === 'OFFER_TAKEN'), 'two simultaneous accepts: exactly one mechanic is assigned');
  await sleep(1000);
  check(closed.karim!.some((c) => (c as { requestId: string }).requestId === reqId), 'the other alerted mechanics are told the job is taken');
  check(custEvents.includes('request:accepted'), 'the customer gets the acceptance in real time');
  for (const s of [...Object.values(sockets), custSocket]) s.close();

  // ------------------------------------------------------------ 5. parts filtered by the car
  console.log('5. parts listing');
  const parts = await call('GET', `/v1/parts?vehicleId=${vehicle.body.id}`, { token: customer.token });
  const names: string[] = (parts.body.parts ?? []).map((p: { name: string }) => p.name);
  check(parts.status === 200 && names.includes('Oil filter') && names.includes('Front brake pads (set)') && names.includes('Battery 60 Ah'), `parts compatible with the Elantra 2018 are listed (${names.length})`);
  check(!names.includes('Spark plugs (set of 4)'), 'parts for other cars are not listed');
  const vendorNames = new Set((parts.body.parts ?? []).flatMap((p: { offers: { vendor: { name: string } }[] }) => p.offers.map((o) => o.vendor.name)));
  check(vendorNames.size === 2 && ![...vendorNames].some((n) => String(n).startsWith('Pending')), 'only Verified vendors’ offers are shown');
  const otherCustomer = await signUp('customer', 'Nour');
  check((await call('GET', `/v1/parts?vehicleId=${vehicle.body.id}`, { token: otherCustomer.token })).status === 404, "another customer cannot browse with someone else's car");

  // ------------------------------------------------------------ 6. default vehicle (S3, AL-07)
  console.log('6. default vehicle');
  const car1 = await call('POST', '/v1/vehicles', { token: otherCustomer.token, body: { make: 'Toyota', model: 'Corolla', year: 2015 } });
  const car2 = await call('POST', '/v1/vehicles', { token: otherCustomer.token, body: { make: 'Kia', model: 'Rio', year: 2019 } });
  check(car1.body.isDefault === true && car2.body.isDefault === false, 'the first car becomes the default car');
  const switched = await call('PUT', `/v1/vehicles/${car2.body.id}/default`, { token: otherCustomer.token });
  const afterSwitch = (await call('GET', '/v1/vehicles', { token: otherCustomer.token })).body.vehicles as { id: string; isDefault: boolean }[];
  check(switched.status === 200 && afterSwitch.filter((v) => v.isDefault).map((v) => v.id).join() === car2.body.id, 'the customer changes the default car; exactly one default');
  await call('DELETE', `/v1/vehicles/${car2.body.id}`, { token: otherCustomer.token });
  const afterRemove = (await call('GET', '/v1/vehicles', { token: otherCustomer.token })).body.vehicles as { id: string; isDefault: boolean }[];
  check(afterRemove.length === 1 && afterRemove[0]!.id === car1.body.id && afterRemove[0]!.isDefault, 'removing the default car makes the remaining car the default');

  // ------------------------------------------------------------ 7. RC-04 rejection, resubmission and lock (S4)
  console.log('7. RC-04 rejection, resubmission and lock');
  const mech2 = await signUp('mechanic', 'Samir');
  const noConsent = await call('POST', '/v1/mechanic/documents?docType=SELFIE', { token: mech2.token, raw: await testImage(1100, 1100) });
  check(noConsent.status === 409 && noConsent.body.error?.code === 'SELFIE_CONSENT_REQUIRED', 'a selfie without the separate consent is refused');
  const consent = await call('POST', '/v1/mechanic/consents/selfie', { token: mech2.token, body: { noticeVersion: '2026-12-selfie-v1' } });
  check(consent.status === 201, 'the mechanic gives the separate selfie consent');
  const up2 = async (docType: string, w: number, h: number) =>
    (await call('POST', `/v1/mechanic/documents?docType=${docType}`, { token: mech2.token, raw: await testImage(w, h) })).status;
  check((await up2('DRIVING_LICENCE', 1500, 950)) === 201 && (await up2('SELFIE', 1100, 1100)) === 201, 'a driving licence and a live selfie are uploaded (no ID card)');
  const sent2 = await call('POST', '/v1/mechanic/verification/submit', { token: mech2.token });
  check(sent2.status === 200 && sent2.body.identityOption === 'licence', 'licence + selfie is a complete set (RC-04)');
  const rej1 = await call('POST', `/v1/admin/verifications/${mech2.userId}/reject`, { headers: verifier.headers, body: { reasonCode: 'face_mismatch', failedDocTypes: ['SELFIE'] } });
  check(rej1.status === 200 && rej1.body.resubmissionLocked === false, 'admin rejects with a fixed reason and marks the selfie');
  const st2 = await call('GET', '/v1/mechanic/status', { token: mech2.token });
  check(st2.body.rejectionCode === 'face_mismatch' && st2.body.reuploadNeeded?.join() === 'SELFIE', 'the mechanic sees the reason and what to upload again');
  const early2 = await call('POST', '/v1/mechanic/verification/submit', { token: mech2.token });
  check(early2.status === 409 && early2.body.error.code === 'REUPLOAD_REQUIRED', 'resubmitting without a new selfie is refused');
  check((await up2('SELFIE', 1120, 1120)) === 201 && (await call('POST', '/v1/mechanic/verification/submit', { token: mech2.token })).status === 200, 'a new selfie, then the resubmission is accepted');
  const rej2 = await call('POST', `/v1/admin/verifications/${mech2.userId}/reject`, { headers: verifier.headers, body: { reasonCode: 'suspected_tampering', failedDocTypes: ['DRIVING_LICENCE'] } });
  check(rej2.body.resubmissionLocked === true, 'suspected tampering locks resubmission');
  check((await call('POST', '/v1/mechanic/documents?docType=DRIVING_LICENCE', { token: mech2.token, raw: await testImage(1500, 960) })).body.error?.code === 'RESUBMISSION_LOCKED', 'a locked mechanic cannot upload');
  const unlock = await call('POST', `/v1/admin/verifications/${mech2.userId}/unlock`, { headers: verifier.headers, body: { reason: 'Original licence checked in person' } });
  check(unlock.status === 200 && unlock.body.resubmissionLocked === false, 'an admin unlocks with a reason');
  const hist = await call('GET', `/v1/admin/verifications/${mech2.userId}`, { headers: verifier.headers });
  check(hist.body.history?.length === 2 && hist.body.history[0].rejectionCode === 'suspected_tampering', 'A-04 shows the decision history (GAP-10)');
  const found = await call('GET', `/v1/admin/users?q=0${mech2.phone.slice(3)}`, { headers: verifier.headers });
  check(found.body.users?.length === 1 && found.body.users[0].id === mech2.userId && found.body.users[0].verificationStatus === 'rejected', 'admin finds the mechanic by phone in the user list (US-043)');

  console.log(results.join('\n'));
  console.log(failures ? `\nSMOKE TEST FAILED: ${failures} check(s)` : `\nSMOKE TEST PASSED: ${results.length} checks`);
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.log(results.join('\n'));
  console.error(`\nSMOKE TEST ERROR: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
