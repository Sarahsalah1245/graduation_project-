import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError, type ZodTypeAny, type z } from 'zod';
import { AppError, localise, type Lang } from './errors';
import { logger } from './logger';

/** Caller's language: explicit header, then Accept-Language, default Arabic (G-01 default). */
export function langOf(req: Request): Lang {
  const h = (req.header('x-lang') ?? req.header('accept-language') ?? '').toLowerCase();
  return h.startsWith('en') ? 'en' : 'ar';
}

export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

/**
 * Parse a request part with a strict schema (SEC-13): wrong types, over-long strings and unknown
 * fields (mass assignment, TC-SEC-013) are rejected with 400 before any business logic runs.
 */
export function parse<S extends ZodTypeAny>(schema: S, data: unknown): z.infer<S> {
  const r = schema.safeParse(data);
  if (!r.success) {
    throw new AppError(
      'VALIDATION_FAILED',
      r.error.issues.map((i) => ({ field: i.path.join('.'), issue: i.code })),
    );
  }
  return r.data;
}

/** Final error handler: stable code + localised message; never a stack trace (SEC-33, TC-SEC-034). */
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const lang = langOf(req);
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: localise(err.code, lang), details: err.details } });
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({ error: { code: 'VALIDATION_FAILED', message: localise('VALIDATION_FAILED', lang) } });
    return;
  }
  const e = err as { type?: string; status?: number };
  if (e?.type === 'entity.parse.failed' || e?.type === 'entity.too.large') {
    res.status(e.status ?? 400).json({ error: { code: 'VALIDATION_FAILED', message: localise('VALIDATION_FAILED', lang) } });
    return;
  }
  logger.error({ err: err instanceof Error ? { name: err.name, message: err.message, stack: err.stack } : String(err) }, 'unhandled error');
  res.status(500).json({ error: { code: 'INTERNAL', message: localise('INTERNAL', lang) } });
}

export function notFound(req: Request, res: Response): void {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: localise('NOT_FOUND', langOf(req)) } });
}
