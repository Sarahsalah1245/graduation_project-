import { Router } from 'express';
import { z } from 'zod';
import { Prisma, type RequestStatus } from '@prisma/client';
import { business } from '../../config/business';
import { canonicalVehicle, VEHICLE_CATALOGUE } from '../../config/vehicle-catalogue';
import { AppError } from '../../shared/errors';
import { asyncHandler, parse } from '../../shared/http';
import { prisma } from '../../shared/prisma';
import { authenticate, requireRole } from '../auth/guards';

/**
 * Vehicles (F-03, US-008, US-009, FR-VEH-01/02). Decided values:
 *  - several vehicles per customer, up to 5 (RC-03 / INC-05); make and model from the fixed list (OQ-17);
 *    year from a valid range; no plate or mileage (INC-05).
 *  - a vehicle linked to an *open* request (every status except Completed, Cancelled, Expired – OQ-04)
 *    cannot be edited or removed (GAP-16, BR-11); removal is a soft delete, and every request keeps a
 *    snapshot of make, model and year, so the service history stays correct.
 *  - owner-only: another customer's vehicle id answers 404 (TC-VEH-010).
 *  - default vehicle (AL-07, owner decision 2026-12-12): exactly one live default per customer with
 *    vehicles. The first vehicle becomes the default; PUT /:id/default changes it (C-15); removing the
 *    default promotes the oldest remaining vehicle. A partial unique index backs the rule.
 * Request creation (S5) must lock the vehicle row the same way (SELECT ... FOR UPDATE) so a removal and a
 * new request cannot pass each other.
 */
const CLOSED: RequestStatus[] = ['COMPLETED', 'CANCELLED', 'EXPIRED'];

const maxYear = () => Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: business.timezone }).format(new Date())) + business.vehicles.maxYearAhead;

const text = z.string().trim().min(1).max(40);
const year = z.number().int();
const addSchema = z.object({ make: text, model: text, year }).strict();
const editSchema = z
  .object({ make: text.optional(), model: text.optional(), year: year.optional() })
  .strict()
  .refine((b) => Object.keys(b).length > 0, { message: 'nothing to update' });
const idSchema = z.string().uuid();

function checkVehicle(v: { make: string; model: string; year: number }) {
  const canonical = canonicalVehicle(v.make, v.model);
  const issues: { field: string; issue: string }[] = [];
  if (!canonical) issues.push({ field: 'model', issue: 'not_in_list' });
  if (v.year < business.vehicles.minYear || v.year > maxYear()) issues.push({ field: 'year', issue: 'out_of_range' });
  if (issues.length || !canonical) throw new AppError('VALIDATION_FAILED', issues);
  return { ...canonical, year: v.year };
}

const view = (v: { id: string; make: string; model: string; year: number; isDefault: boolean; createdAt: Date }) => ({
  id: v.id, make: v.make, model: v.model, year: v.year, isDefault: v.isDefault, createdAt: v.createdAt,
});

/** Serialises vehicle changes of one customer (limit of 5, one default). */
const lockOwner = (tx: Prisma.TransactionClient, ownerId: string) =>
  tx.$queryRaw`SELECT id FROM users WHERE id = ${ownerId}::uuid FOR UPDATE`;

/** Locks the owner's live vehicle row; 404 if it is not theirs or already removed. */
async function lockOwned(tx: Prisma.TransactionClient, id: string, ownerId: string) {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM vehicles WHERE id = ${id}::uuid AND "ownerId" = ${ownerId}::uuid AND "deletedAt" IS NULL FOR UPDATE`;
  if (!rows.length) throw new AppError('NOT_FOUND');
  const open = await tx.serviceRequest.count({ where: { vehicleId: id, status: { notIn: CLOSED } } });
  if (open > 0) throw new AppError('VEHICLE_IN_USE');
}

export function vehiclesRouter(): Router {
  const r = Router();
  r.use(authenticate('fenak-mobile'));

  /** The fixed list and year range for C-16 (also used by mechanics for car makes on M-08). */
  r.get('/catalogue', (_req, res) => {
    res.json({
      makes: Object.entries(VEHICLE_CATALOGUE).map(([make, models]) => ({ make, models })),
      yearMin: business.vehicles.minYear,
      yearMax: maxYear(),
      maxVehicles: business.vehicles.maxPerCustomer,
    });
  });

  r.use(requireRole('CUSTOMER'));

  r.get(
    '/',
    asyncHandler(async (req, res) => {
      const list = await prisma.vehicle.findMany({ where: { ownerId: req.user!.id, deletedAt: null }, orderBy: { createdAt: 'asc' } });
      res.json({ vehicles: list.map(view), maxVehicles: business.vehicles.maxPerCustomer });
    }),
  );

  r.post(
    '/',
    asyncHandler(async (req, res) => {
      const data = checkVehicle(parse(addSchema, req.body));
      const ownerId = req.user!.id;
      const v = await prisma.$transaction(async (tx) => {
        // Serialises concurrent adds by the same customer so the limit of 5 and the single default hold.
        await lockOwner(tx, ownerId);
        const n = await tx.vehicle.count({ where: { ownerId, deletedAt: null } });
        if (n >= business.vehicles.maxPerCustomer) throw new AppError('VEHICLE_LIMIT');
        return tx.vehicle.create({ data: { ...data, ownerId, isDefault: n === 0 } });
      });
      res.status(201).json(view(v));
    }),
  );

  r.patch(
    '/:id',
    asyncHandler(async (req, res) => {
      const id = idOrNotFound(req.params.id);
      const body = parse(editSchema, req.body);
      const ownerId = req.user!.id;
      const v = await prisma.$transaction(async (tx) => {
        await lockOwned(tx, id, ownerId);
        const cur = await tx.vehicle.findUniqueOrThrow({ where: { id } });
        const data = checkVehicle({ make: body.make ?? cur.make, model: body.model ?? cur.model, year: body.year ?? cur.year });
        return tx.vehicle.update({ where: { id }, data });
      });
      res.json(view(v));
    }),
  );

  r.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      const id = idOrNotFound(req.params.id);
      const ownerId = req.user!.id;
      await prisma.$transaction(async (tx) => {
        await lockOwner(tx, ownerId);
        await lockOwned(tx, id, ownerId);
        const { isDefault } = await tx.vehicle.findUniqueOrThrow({ where: { id }, select: { isDefault: true } });
        await tx.vehicle.update({ where: { id }, data: { deletedAt: new Date(), isDefault: false } });
        if (!isDefault) return;
        const next = await tx.vehicle.findFirst({ where: { ownerId, deletedAt: null }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
        if (next) await tx.vehicle.update({ where: { id: next.id }, data: { isDefault: true } });
      });
      res.status(204).end();
    }),
  );

  /** C-15 "make default" (AL-07). Allowed while a request is open: the default only affects new requests. */
  r.put(
    '/:id/default',
    asyncHandler(async (req, res) => {
      const id = idOrNotFound(req.params.id);
      const ownerId = req.user!.id;
      const v = await prisma.$transaction(async (tx) => {
        await lockOwner(tx, ownerId);
        const target = await tx.vehicle.findFirst({ where: { id, ownerId, deletedAt: null } });
        if (!target) throw new AppError('NOT_FOUND');
        await tx.vehicle.updateMany({ where: { ownerId, isDefault: true, NOT: { id } }, data: { isDefault: false } });
        return tx.vehicle.update({ where: { id }, data: { isDefault: true } });
      });
      res.json(view(v));
    }),
  );
  return r;
}

function idOrNotFound(raw: unknown): string {
  const r = idSchema.safeParse(raw);
  if (!r.success) throw new AppError('NOT_FOUND');
  return r.data;
}
