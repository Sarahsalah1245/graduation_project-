import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../../shared/errors';
import { asyncHandler, parse } from '../../shared/http';
import { prisma } from '../../shared/prisma';
import { authenticate, requireRole } from '../auth/guards';

/**
 * C-13 parts list filtered by the customer's car (basic PoC of S11, IMP-35). Only active listings of
 * Verified vendors with stock are shown (BR-V2). Vendor offers never affect mechanic ranking (BR-V5);
 * ordering, payment and delivery are not part of the app (BR-V3, BR-V6, S11A).
 */
const query = z
  .object({ vehicleId: z.string().uuid(), q: z.string().trim().max(60).optional(), category: z.string().trim().max(60).optional() })
  .strict();

export function partsRouter(): Router {
  const r = Router();
  r.use(authenticate('fenak-mobile'), requireRole('CUSTOMER', 'MECHANIC'));

  r.get(
    '/',
    asyncHandler(async (req, res) => {
      const p = parse(query, req.query);
      // A mechanic may browse for the vehicle of a job assigned to them; a customer for their own vehicle.
      const vehicle = await prisma.vehicle.findFirst({
        where: {
          id: p.vehicleId,
          deletedAt: null,
          OR: [{ ownerId: req.user!.id }, { requests: { some: { assignedMechanicId: req.user!.id, status: { in: ['ACCEPTED', 'ON_THE_WAY', 'IN_PROGRESS'] } } } }],
        },
      });
      if (!vehicle) throw new AppError('NOT_FOUND');
      const parts = await prisma.part.findMany({
        where: {
          compatibility: { some: { make: vehicle.make, model: vehicle.model, yearFrom: { lte: vehicle.year }, yearTo: { gte: vehicle.year } } },
          ...(p.q ? { name: { contains: p.q, mode: 'insensitive' as const } } : {}),
          ...(p.category ? { category: p.category } : {}),
          listings: { some: { active: true, stock: { gt: 0 }, vendor: { status: 'VERIFIED' } } },
        },
        include: {
          listings: {
            where: { active: true, stock: { gt: 0 }, vendor: { status: 'VERIFIED' } },
            include: { vendor: { select: { id: true, legalName: true, district: true, avgRating: true } } },
            orderBy: { priceEgp: 'asc' },
          },
        },
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
      });
      res.json({
        vehicle: { id: vehicle.id, make: vehicle.make, model: vehicle.model, year: vehicle.year },
        sampleCatalogue: true, // ASM-07: curated sample catalogue, shown with an explanation in the empty state
        parts: parts.map((part) => ({
          id: part.id,
          name: part.name,
          category: part.category,
          offers: part.listings.map((l) => ({
            listingId: l.id,
            vendor: { id: l.vendor.id, name: l.vendor.legalName, district: l.vendor.district, rating: l.vendor.avgRating === null ? null : Number(l.vendor.avgRating) },
            brand: l.brand,
            partNumber: l.partNumber,
            condition: l.condition,
            priceEgp: l.priceEgp,
            inStock: l.stock > 0,
          })),
        })),
      });
    }),
  );

  return r;
}
