import { Router } from 'express';
import { asyncHandler } from '../../shared/http';
import { prisma } from '../../shared/prisma';
import { authenticate } from '../auth/guards';

/** C-02 / M-08: the decided service types (RC-14) with their estimate ranges (placeholders, IMP-04). */
export function serviceTypesRouter(): Router {
  const r = Router();
  r.use(authenticate('fenak-mobile'));
  r.get(
    '/',
    asyncHandler(async (_req, res) => {
      const types = await prisma.serviceType.findMany({ where: { active: true }, orderBy: [{ isEmergency: 'asc' }, { nameEn: 'asc' }] });
      res.json({
        serviceTypes: types.map((t) => ({
          id: t.id, code: t.code, nameEn: t.nameEn, nameAr: t.nameAr, emergency: t.isEmergency,
          estimateEgp: { min: t.priceMinEgp, max: t.priceMaxEgp, note: 'estimate – the final price is agreed with the mechanic' },
        })),
      });
    }),
  );
  return r;
}
