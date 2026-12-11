import { Router } from 'express';
import { AppError } from '../../shared/errors';
import { asyncHandler } from '../../shared/http';
import { securityEvent } from '../../shared/logger';
import type { StorageAdapter } from '../../shared/storage';
import { StorageUnavailableError } from '../../shared/storage';
import { authenticate } from '../auth/guards';
import { canRead, checkLink } from './access';

/**
 * GET /v1/files/:token – serves a photo through a short-lived link that works only with the
 * access token of the user it was issued to (SEC-16, TC-SEC-036). The bucket is never public.
 * Every refusal answers 404 (nothing is revealed about whether the object exists) and is logged.
 */
export function filesRouter(storage: StorageAdapter): Router {
  const r = Router();
  r.use(authenticate('fenak-mobile'));
  r.get(
    '/:token',
    asyncHandler(async (req, res) => {
      const user = req.user!;
      const link = checkLink(String(req.params.token), user.id);
      if (!link.ok) {
        securityEvent('file_link_rejected', { userId: user.id, reason: link.reason, ip: req.ip });
        throw new AppError('NOT_FOUND');
      }
      if (!(await canRead(user, link.key))) {
        securityEvent('file_access_denied', { userId: user.id, ip: req.ip });
        throw new AppError('NOT_FOUND');
      }
      let body;
      try {
        body = await storage.get(link.key);
      } catch (e) {
        if (e instanceof StorageUnavailableError) throw new AppError('UPLOAD_UNAVAILABLE');
        throw e;
      }
      if (!body) throw new AppError('NOT_FOUND');
      res.set({
        'Content-Type': 'image/jpeg', // every stored photo was re-encoded to JPEG by the pipeline
        'Cache-Control': 'private, no-store',
        'Content-Disposition': 'inline; filename="photo.jpg"',
      });
      res.send(body);
    }),
  );
  return r;
}
