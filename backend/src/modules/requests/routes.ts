import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, parse } from '../../shared/http';
import { authenticate, requireRole } from '../auth/guards';
import { acceptOffer, createEmergency, createRoutine, declineOffer, myOffers, rankFor, requestView, selectMechanic } from './service';
import { prisma } from '../../shared/prisma';
import { AppError } from '../../shared/errors';

const lat = z.number().min(-90).max(90);
const lng = z.number().min(-180).max(180);
const key = z.string().trim().min(8).max(64);
const routineSchema = z
  .object({
    vehicleId: z.string().uuid(),
    serviceTypeId: z.string().uuid(),
    lat,
    lng,
    address: z.string().trim().max(200).optional(),
    description: z.string().trim().max(500).optional(),
    requestedTime: z.coerce.date().optional(),
    idempotencyKey: key,
  })
  .strict();
const emergencySchema = z
  .object({ vehicleId: z.string().uuid(), lat, lng, address: z.string().trim().max(200).optional(), description: z.string().trim().max(500).optional(), idempotencyKey: key })
  .strict();
const selectSchema = z.object({ mechanicId: z.string().uuid() }).strict();
const id = z.string().uuid();

/** Customer side of M4 (C-02 → C-05 → C-07, C-12). */
export function requestsRouter(): Router {
  const r = Router();
  r.use(authenticate('fenak-mobile'), requireRole('CUSTOMER'));

  r.post(
    '/',
    asyncHandler(async (req, res) => {
      const out = await createRoutine(req.user!.id, parse(routineSchema, req.body));
      res.status(out.created ? 201 : 200).json({ request: await requestView(out.request.id, req.user!.id), results: out.results });
    }),
  );

  r.post(
    '/emergency',
    asyncHandler(async (req, res) => {
      const out = await createEmergency(req.user!.id, parse(emergencySchema, req.body));
      res.status(out.created ? 201 : 200).json({ request: await requestView(out.request.id, req.user!.id) });
    }),
  );

  r.get(
    '/:id',
    asyncHandler(async (req, res) => {
      res.json(await requestView(parse(id, req.params.id), req.user!.id));
    }),
  );

  /** C-05 again (after a decline or time-out): fresh ranking for an open routine request. */
  r.get(
    '/:id/matches',
    asyncHandler(async (req, res) => {
      const request = await prisma.serviceRequest.findFirst({ where: { id: parse(id, req.params.id), customerId: req.user!.id, type: 'ROUTINE' } });
      if (!request) throw new AppError('NOT_FOUND');
      res.json({ results: await rankFor(request) });
    }),
  );

  r.post(
    '/:id/select',
    asyncHandler(async (req, res) => {
      const { mechanicId } = parse(selectSchema, req.body);
      await selectMechanic(req.user!.id, parse(id, req.params.id), mechanicId);
      res.json(await requestView(parse(id, req.params.id), req.user!.id));
    }),
  );

  return r;
}

/** Mechanic side (M-03 / M-04): offers and alerts, accept / decline. */
export function jobsRouter(): Router {
  const r = Router();
  r.use(authenticate('fenak-mobile'), requireRole('MECHANIC'));

  r.get('/offers', asyncHandler(async (req, res) => res.json({ offers: await myOffers(req.user!.id) })));

  r.post(
    '/offers/:id/accept',
    asyncHandler(async (req, res) => {
      res.json(await acceptOffer(req.user!.id, parse(id, req.params.id)));
    }),
  );

  r.post(
    '/offers/:id/decline',
    asyncHandler(async (req, res) => {
      await declineOffer(req.user!.id, parse(id, req.params.id));
      res.status(204).end();
    }),
  );

  r.get('/:id', asyncHandler(async (req, res) => res.json(await requestView(parse(id, req.params.id), req.user!.id))));

  return r;
}
