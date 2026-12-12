import type { Prisma, RequestStatus, ServiceRequest } from '@prisma/client';
import { business } from '../../config/business';
import { AppError } from '../../shared/errors';
import { prisma } from '../../shared/prisma';
import { publishEvent } from '../../shared/events';
import { dispatchQueue, offersQueue } from '../../shared/queues';
import { logger } from '../../shared/logger';
import {
  getStrategy,
  NearestFirstStrategy,
  strategyByRequestType,
  type MatchCandidate,
  type MatchRequest,
  type RankedMechanic,
} from '../matching';

/**
 * M4 request lifecycle up to Accepted (S6 / S8 scope of the 17 Dec demo, IMP-35).
 * PRO-05: every status change is one conditional UPDATE ("only if still in the expected status"), so
 * concurrent accepts, time-outs and rounds can race without producing two assigned mechanics.
 * PRO-03: every change is written to the append-only StatusHistory.
 */

const OPEN: RequestStatus[] = ['SUBMITTED', 'AWAITING_ACCEPTANCE'];
type Tx = Prisma.TransactionClient;

async function history(tx: Tx, requestId: string, from: RequestStatus | null, to: RequestStatus, actorId: string | null, reason?: string) {
  await tx.statusHistory.create({ data: { requestId, fromStatus: from, toStatus: to, actorId, reason } });
}

/** Conditional transition (PRO-05). Returns false when the request was no longer in `from`. */
async function transition(
  tx: Tx,
  id: string,
  from: RequestStatus[],
  to: RequestStatus,
  actorId: string | null,
  data: Prisma.ServiceRequestUncheckedUpdateManyInput = {},
  extraWhere: Prisma.ServiceRequestWhereInput = {},
): Promise<boolean> {
  const current = await tx.serviceRequest.findUnique({ where: { id }, select: { status: true } });
  if (!current || !from.includes(current.status)) return false;
  const { count } = await tx.serviceRequest.updateMany({ where: { id, status: current.status, ...extraWhere }, data: { ...data, status: to } });
  if (count !== 1) return false;
  if (current.status !== to) await history(tx, id, current.status, to, actorId);
  return true;
}

/** Candidate view of every verified mechanic (M5 is read-only over this data). */
export async function loadCandidates(): Promise<MatchCandidate[]> {
  const rows = await prisma.mechanicProfile.findMany({
    where: { verificationStatus: 'VERIFIED', user: { accountStatus: 'ACTIVE' } },
    include: { expertise: { select: { serviceTypeId: true } } },
  });
  return rows.map((m) => ({
    id: m.userId,
    verified: true,
    accountActive: true,
    available: m.isAvailable,
    serviceTypeIds: m.expertise.map((e) => e.serviceTypeId),
    carMakes: m.carMakes,
    location: m.currentLat !== null && m.currentLng !== null ? { lat: Number(m.currentLat), lng: Number(m.currentLng) } : null,
    locationUpdatedAt: m.locationUpdatedAt,
    avgRating: m.avgRating === null ? null : Number(m.avgRating),
    ratingsCount: m.ratingsCount,
    lastAssignedAt: m.lastAssignedAt,
    roadsideOptIn: m.roadsideOptIn,
  }));
}

function matchRequest(r: Pick<ServiceRequest, 'lat' | 'lng' | 'serviceTypeId' | 'vehicleSnapshot'>): MatchRequest {
  const v = r.vehicleSnapshot as { make?: string };
  return { location: { lat: Number(r.lat), lng: Number(r.lng) }, serviceTypeId: r.serviceTypeId, vehicleMake: v.make ?? '', now: new Date() };
}

/** Public card of a ranked mechanic (FR-MAT-05): never documents, phone or exact location. */
async function cards(ranked: RankedMechanic[]) {
  const users = await prisma.user.findMany({
    where: { id: { in: ranked.map((r) => r.mechanicId) } },
    select: { id: true, firstName: true, lastName: true, mechanicProfile: { select: { completedCount: true } } },
  });
  const byId = new Map(users.map((u) => [u.id, u]));
  return ranked.map((r) => {
    const u = byId.get(r.mechanicId);
    return {
      mechanicId: r.mechanicId,
      name: u ? `${u.firstName} ${u.lastName.charAt(0)}.` : '',
      verified: true,
      distanceKm: Math.round(r.distanceKm * 10) / 10,
      rating: r.displayRating,
      ratingsCount: r.ratingsCount,
      completedCount: u?.mechanicProfile?.completedCount ?? 0,
      score: r.score === null ? null : Math.round(r.score * 1000) / 1000,
      expertiseMatch: r.expertiseMatch,
    };
  });
}

interface CreateInput {
  vehicleId: string;
  serviceTypeId?: string;
  lat: number;
  lng: number;
  address?: string;
  description?: string;
  requestedTime?: Date;
  idempotencyKey: string;
}

async function vehicleSnapshot(customerId: string, vehicleId: string) {
  const v = await prisma.vehicle.findFirst({ where: { id: vehicleId, ownerId: customerId, deletedAt: null } });
  if (!v) throw new AppError('NOT_FOUND');
  return { make: v.make, model: v.model, year: v.year };
}

/** Idempotent create (PRO-06): a retried submission returns the request already created. */
async function createRequest(customerId: string, input: CreateInput, type: 'ROUTINE' | 'EMERGENCY', serviceTypeId: string, expiresAt: Date) {
  const existing = await prisma.serviceRequest.findUnique({ where: { customerId_idempotencyKey: { customerId, idempotencyKey: input.idempotencyKey } } });
  if (existing) return { request: existing, created: false };
  const snapshot = await vehicleSnapshot(customerId, input.vehicleId);
  const request = await prisma.$transaction(async (tx) => {
    const r = await tx.serviceRequest.create({
      data: {
        customerId,
        vehicleId: input.vehicleId,
        vehicleSnapshot: snapshot,
        serviceTypeId,
        type,
        lat: input.lat,
        lng: input.lng,
        address: input.address,
        description: input.description,
        requestedTime: input.requestedTime ?? new Date(),
        idempotencyKey: input.idempotencyKey,
        expiresAt,
      },
    });
    await history(tx, r.id, null, 'SUBMITTED', customerId);
    return r;
  });
  return { request, created: true };
}

// ---------------------------------------------------------------- routine (S5 / S6)

export async function createRoutine(customerId: string, input: CreateInput) {
  const st = await prisma.serviceType.findFirst({ where: { id: input.serviceTypeId, active: true, isEmergency: false } });
  if (!st) throw new AppError('VALIDATION_FAILED', [{ field: 'serviceTypeId', issue: 'invalid' }]);
  const { request, created } = await createRequest(customerId, input, 'ROUTINE', st.id, new Date(Date.now() + business.lifecycle.requestExpirySec * 1000));
  return { request, created, results: await rankFor(request) };
}

/** C-05: up to 5 ranked mechanics, weights 0.3 / 0.4 / 0.3, radius 5 → 10 → 20 km (RC-06). */
export async function rankFor(request: ServiceRequest) {
  const ranked = getStrategy(strategyByRequestType.ROUTINE).rank(matchRequest(request), await loadCandidates());
  return cards(ranked.slice(0, business.matching.maxResults));
}

export async function selectMechanic(customerId: string, requestId: string, mechanicId: string) {
  const request = await prisma.serviceRequest.findFirst({ where: { id: requestId, customerId, type: 'ROUTINE' } });
  if (!request) throw new AppError('NOT_FOUND');
  if (request.status !== 'SUBMITTED') throw new AppError('CONFLICT');
  // The choice must still be valid now (availability, radius, verification may have changed).
  const ranked = getStrategy(strategyByRequestType.ROUTINE).rank(matchRequest(request), await loadCandidates());
  const pick = ranked.slice(0, business.matching.maxResults).find((r) => r.mechanicId === mechanicId);
  if (!pick) throw new AppError('MECHANIC_NOT_AVAILABLE');
  const expiresAt = new Date(Date.now() + business.lifecycle.offerTimeoutSec * 1000);
  const offer = await prisma.$transaction(async (tx) => {
    if (!(await transition(tx, requestId, ['SUBMITTED'], 'AWAITING_ACCEPTANCE', customerId))) throw new AppError('CONFLICT');
    const round = (await tx.requestOffer.count({ where: { requestId } })) + 1;
    return tx.requestOffer.create({
      data: { requestId, mechanicId, round, distanceKm: pick.distanceKm, score: pick.score, expiresAt },
    });
  });
  await offersQueue().add('timeout', { offerId: offer.id }, { delay: business.lifecycle.offerTimeoutSec * 1000, jobId: `offer-${offer.id}`, removeOnComplete: true, removeOnFail: 100 });
  await publishEvent(mechanicId, 'offer:new', await offerView(offer.id));
  return offer;
}

// ---------------------------------------------------------------- emergency (S8, RC-09 / decision 1)

export async function createEmergency(customerId: string, input: Omit<CreateInput, 'serviceTypeId'>) {
  const st = await prisma.serviceType.findFirst({ where: { isEmergency: true, active: true } });
  if (!st) throw new AppError('INTERNAL');
  const prior = await prisma.serviceRequest.findUnique({ where: { customerId_idempotencyKey: { customerId, idempotencyKey: input.idempotencyKey } } });
  if (!prior) {
    const open = await prisma.serviceRequest.count({ where: { customerId, type: 'EMERGENCY', status: { in: [...OPEN, 'ACCEPTED', 'ON_THE_WAY', 'IN_PROGRESS'] } } });
    if (open >= business.emergency.maxOpenPerCustomer) throw new AppError('EMERGENCY_ALREADY_OPEN');
  }
  const total = business.emergency.roundRadiiKm.length * business.emergency.roundSeconds;
  const { request, created } = await createRequest(customerId, { ...input, serviceTypeId: st.id }, 'EMERGENCY', st.id, new Date(Date.now() + total * 1000));
  // Round 1 goes out at once; the worker schedules the next rounds.
  if (created) await dispatchQueue().add('round', { requestId: request.id, round: 1 }, { jobId: `dispatch-${request.id}-1`, removeOnComplete: true, removeOnFail: 100 });
  return { request, created };
}

/**
 * One emergency round (worker): alert the next 3 nearest opted-in mechanics within the round's radius,
 * then schedule the next round 90 s later. An empty round moves on at once. After the last round with
 * no acceptance the request expires and the customer is told (GAP-14).
 */
export async function runDispatchRound(requestId: string, round: number): Promise<void> {
  const request = await prisma.serviceRequest.findUnique({ where: { id: requestId }, include: { serviceType: true } });
  if (!request || request.type !== 'EMERGENCY' || !OPEN.includes(request.status)) return;
  const cfg = business.emergency;
  if (round > cfg.roundRadiiKm.length) {
    const expired = await prisma.$transaction(async (tx) => {
      const ok = await transition(tx, requestId, OPEN, 'EXPIRED', null);
      if (ok) await tx.requestOffer.updateMany({ where: { requestId, status: 'PENDING' }, data: { status: 'EXPIRED' } });
      return ok;
    });
    if (expired) {
      const offers = await prisma.requestOffer.findMany({ where: { requestId }, select: { mechanicId: true } });
      await publishEvent(request.customerId, 'request:no_mechanic', { requestId });
      for (const o of offers) await publishEvent(o.mechanicId, 'offer:closed', { requestId, reason: 'expired' });
    }
    return;
  }
  const alerted = new Set((await prisma.requestOffer.findMany({ where: { requestId }, select: { mechanicId: true } })).map((o) => o.mechanicId));
  const picks = new NearestFirstStrategy().selectRound(matchRequest(request), await loadCandidates(), round, alerted);
  const roundsLeft = cfg.roundRadiiKm.length - round + 1;
  const expiresAt = new Date(Date.now() + roundsLeft * cfg.roundSeconds * 1000);
  const offers = await prisma.$transaction(async (tx) => {
    if (!(await transition(tx, requestId, OPEN, picks.length ? 'AWAITING_ACCEPTANCE' : request.status, null, { dispatchRound: round }))) return null;
    const made = [];
    for (const p of picks) {
      made.push(await tx.requestOffer.create({ data: { requestId, mechanicId: p.mechanicId, round, distanceKm: p.distanceKm, expiresAt } }));
    }
    // Earlier rounds stay open until the request ends: the first valid acceptance wins.
    await tx.requestOffer.updateMany({ where: { requestId, status: 'PENDING' }, data: { expiresAt } });
    return made;
  });
  if (!offers) return;
  for (const o of offers) await publishEvent(o.mechanicId, 'emergency:alert', await offerView(o.id));
  await publishEvent(request.customerId, 'request:dispatch_round', { requestId, round, radiusKm: cfg.roundRadiiKm[round - 1], alerted: offers.length });
  logger.info({ requestId, round, alerted: offers.length }, 'emergency round dispatched');
  await dispatchQueue().add(
    'round',
    { requestId, round: round + 1 },
    { delay: offers.length ? cfg.roundSeconds * 1000 : 0, jobId: `dispatch-${requestId}-${round + 1}`, removeOnComplete: true, removeOnFail: 100 },
  );
}

// ---------------------------------------------------------------- mechanic side (M-03 / M-04)

/** Offer as the mechanic sees it before acceptance: distance only, never the exact location (US-037 AC1). */
export async function offerView(offerId: string) {
  const o = await prisma.requestOffer.findUniqueOrThrow({
    where: { id: offerId },
    include: { request: { include: { serviceType: true } } },
  });
  const v = o.request.vehicleSnapshot as { make: string; model: string; year: number };
  return {
    offerId: o.id,
    requestId: o.requestId,
    type: o.request.type.toLowerCase(),
    emergency: o.request.type === 'EMERGENCY',
    round: o.round,
    status: o.status.toLowerCase(),
    distanceKm: Number(o.distanceKm),
    serviceType: { code: o.request.serviceType.code, nameEn: o.request.serviceType.nameEn, nameAr: o.request.serviceType.nameAr },
    vehicle: { make: v.make, model: v.model, year: v.year },
    description: o.request.description,
    expiresAt: o.expiresAt.toISOString(),
  };
}

export async function myOffers(mechanicId: string) {
  const offers = await prisma.requestOffer.findMany({
    where: { mechanicId, status: 'PENDING', expiresAt: { gt: new Date() } },
    orderBy: [{ sentAt: 'desc' }],
    select: { id: true },
  });
  return Promise.all(offers.map((o) => offerView(o.id)));
}

async function requireWorkingMechanic(mechanicId: string) {
  const p = await prisma.mechanicProfile.findUnique({ where: { userId: mechanicId } });
  if (!p || p.verificationStatus !== 'VERIFIED') throw new AppError('NOT_VERIFIED');
  if (!p.isAvailable) throw new AppError('MECHANIC_NOT_AVAILABLE');
}

/** First valid acceptance wins atomically (GAP-05, PRO-05, TC-SEC-020 – 022). */
export async function acceptOffer(mechanicId: string, offerId: string) {
  await requireWorkingMechanic(mechanicId);
  const offer = await prisma.requestOffer.findFirst({ where: { id: offerId, mechanicId } });
  if (!offer) throw new AppError('NOT_FOUND');
  const result = await prisma.$transaction(async (tx) => {
    const fresh = await tx.requestOffer.findUniqueOrThrow({ where: { id: offerId } });
    if (fresh.status === 'TAKEN') return 'taken' as const;
    if (fresh.status !== 'PENDING' || fresh.expiresAt <= new Date()) return 'expired' as const;
    const won = await transition(tx, offer.requestId, ['AWAITING_ACCEPTANCE'], 'ACCEPTED', mechanicId, { assignedMechanicId: mechanicId, acceptedAt: new Date() }, { assignedMechanicId: null });
    if (!won) {
      await tx.requestOffer.update({ where: { id: offerId }, data: { status: 'TAKEN', respondedAt: new Date() } });
      return 'taken' as const;
    }
    await tx.requestOffer.update({ where: { id: offerId }, data: { status: 'ACCEPTED', respondedAt: new Date() } });
    await tx.requestOffer.updateMany({ where: { requestId: offer.requestId, status: 'PENDING' }, data: { status: 'TAKEN' } });
    await tx.mechanicProfile.update({ where: { userId: mechanicId }, data: { lastAssignedAt: new Date() } });
    return 'won' as const;
  });
  if (result === 'taken') throw new AppError('OFFER_TAKEN');
  if (result === 'expired') throw new AppError('OFFER_EXPIRED');
  const request = await prisma.serviceRequest.findUniqueOrThrow({ where: { id: offer.requestId } });
  const others = await prisma.requestOffer.findMany({ where: { requestId: offer.requestId, status: 'TAKEN' }, select: { mechanicId: true } });
  const m = await prisma.user.findUniqueOrThrow({ where: { id: mechanicId }, select: { firstName: true, lastName: true } });
  await publishEvent(request.customerId, 'request:accepted', { requestId: request.id, mechanic: { id: mechanicId, name: `${m.firstName} ${m.lastName.charAt(0)}.` } });
  for (const o of others) await publishEvent(o.mechanicId, 'offer:closed', { requestId: request.id, reason: 'taken' });
  if (request.type === 'EMERGENCY') await dispatchQueue().remove(`dispatch-${request.id}-${request.dispatchRound + 1}`).catch(() => undefined);
  return requestView(request.id, mechanicId);
}

export async function declineOffer(mechanicId: string, offerId: string) {
  const offer = await prisma.requestOffer.findFirst({ where: { id: offerId, mechanicId, status: 'PENDING' }, include: { request: true } });
  if (!offer) throw new AppError('NOT_FOUND');
  await prisma.$transaction(async (tx) => {
    await tx.requestOffer.update({ where: { id: offerId }, data: { status: 'DECLINED', respondedAt: new Date() } });
    // Routine: the customer returns to the remaining list (S6 task 5).
    if (offer.request.type === 'ROUTINE') await transition(tx, offer.requestId, ['AWAITING_ACCEPTANCE'], 'SUBMITTED', mechanicId);
  });
  if (offer.request.type === 'ROUTINE') await publishEvent(offer.request.customerId, 'offer:declined', { requestId: offer.requestId });
}

/** Routine offer time-out (worker, RC-08): back to the list so the customer can choose again. */
export async function expireOffer(offerId: string): Promise<void> {
  const offer = await prisma.requestOffer.findUnique({ where: { id: offerId }, include: { request: true } });
  if (!offer || offer.status !== 'PENDING') return;
  const changed = await prisma.$transaction(async (tx) => {
    const { count } = await tx.requestOffer.updateMany({ where: { id: offerId, status: 'PENDING' }, data: { status: 'EXPIRED' } });
    if (count !== 1) return false;
    await transition(tx, offer.requestId, ['AWAITING_ACCEPTANCE'], 'SUBMITTED', null);
    return true;
  });
  if (changed) {
    await publishEvent(offer.request.customerId, 'offer:expired', { requestId: offer.requestId });
    await publishEvent(offer.mechanicId, 'offer:closed', { requestId: offer.requestId, reason: 'expired' });
  }
}

// ---------------------------------------------------------------- views

/** Customer or assigned mechanic only. Exact location only to the assigned mechanic after acceptance. */
export async function requestView(requestId: string, viewerId: string) {
  const r = await prisma.serviceRequest.findUnique({
    where: { id: requestId },
    include: { serviceType: true, assignedMechanic: { select: { id: true, firstName: true, lastName: true } }, history: { orderBy: { createdAt: 'asc' } } },
  });
  if (!r || (r.customerId !== viewerId && r.assignedMechanicId !== viewerId)) throw new AppError('NOT_FOUND');
  const isMechanic = r.assignedMechanicId === viewerId;
  const showLocation = !isMechanic || ['ACCEPTED', 'ON_THE_WAY', 'IN_PROGRESS'].includes(r.status);
  return {
    id: r.id,
    type: r.type.toLowerCase(),
    status: r.status.toLowerCase(),
    serviceType: { code: r.serviceType.code, nameEn: r.serviceType.nameEn, nameAr: r.serviceType.nameAr, priceMinEgp: r.serviceType.priceMinEgp, priceMaxEgp: r.serviceType.priceMaxEgp },
    vehicle: r.vehicleSnapshot,
    location: showLocation ? { lat: Number(r.lat), lng: Number(r.lng), address: r.address } : null,
    dispatchRound: r.type === 'EMERGENCY' ? r.dispatchRound : undefined,
    mechanic: r.assignedMechanic ? { id: r.assignedMechanic.id, name: `${r.assignedMechanic.firstName} ${r.assignedMechanic.lastName.charAt(0)}.` } : null,
    acceptedAt: r.acceptedAt,
    history: r.history.map((h) => ({ from: h.fromStatus?.toLowerCase() ?? null, to: h.toStatus.toLowerCase(), at: h.createdAt })),
  };
}
