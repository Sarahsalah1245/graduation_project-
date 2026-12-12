import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';
import { env } from './config/env';
import { logger } from './shared/logger';
import { errorHandler, notFound } from './shared/http';
import { AppError } from './shared/errors';
import { httpDuration, httpRequests } from './shared/metrics';
import { prisma } from './shared/prisma';
import { redis } from './shared/redis';
import { adminAuthRouter, authRouter } from './modules/auth/routes';
import { createOtpVerifier, type OtpVerifier } from './modules/auth/otp';
import { adminRouter } from './modules/admin/routes';
import { meRouter } from './modules/users/routes';
import { vehiclesRouter } from './modules/vehicles/routes';
import { filesRouter } from './modules/files/routes';
import { createStorage, type StorageAdapter } from './shared/storage';
import { createScanner, type MalwareScanner } from './shared/scanner';
import { createDocumentClient, type DocumentClient } from './shared/document-client';
import { mechanicRouter } from './modules/mechanic/routes';
import { jobsRouter, requestsRouter } from './modules/requests/routes';
import { partsRouter } from './modules/parts/routes';
import { serviceTypesRouter } from './modules/requests/service-types';

export interface AppDeps {
  otp?: OtpVerifier;
  storage?: StorageAdapter;
  scanner?: MalwareScanner;
  docs?: DocumentClient | null;
}

export function createApp(deps: AppDeps = {}): Express {
  const app = express();
  // PRO-18 / SEC-44: client IP from X-Forwarded-For only when a trusted edge is configured.
  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.disable('x-powered-by');

  app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } } }));
  const origins = env.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
  // Credentials only for allow-listed origins: the admin panel sends its HttpOnly session cookies (TD-13).
  app.use(cors({ origin: (o, cb) => cb(null, !o || origins.includes(o)), credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(
    pinoHttp({
      logger,
      autoLogging: env.NODE_ENV !== 'test',
      serializers: { req: (r) => ({ method: r.method, url: r.url?.split('?')[0], ip: r.remoteAddress }) },
    }),
  );
  app.use((req, res, next) => {
    const end = httpDuration.startTimer();
    res.on('finish', () => {
      const route = (req.route?.path as string | undefined) ? `${req.baseUrl}${req.route.path}` : 'unmatched';
      const labels = { method: req.method, route, status: String(res.statusCode) };
      httpRequests.inc(labels);
      end(labels);
    });
    next();
  });

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.get('/ready', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      await redis.get('ready-probe');
      res.json({ status: 'ready' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });

  // GAP-29: the mobile app sends X-App-Version; below the configured minimum it must update.
  app.use('/v1', (req, _res, next) => {
    const v = req.header('x-app-version');
    next(v && olderThan(v, env.MIN_APP_VERSION) ? new AppError('UPDATE_REQUIRED') : undefined);
  });

  const otp = deps.otp ?? createOtpVerifier();
  const storage = deps.storage ?? createStorage();
  const scanner = deps.scanner ?? createScanner();
  app.use('/v1/auth', authRouter(otp));
  app.use('/v1/me', meRouter(otp, storage, scanner));
  app.use('/v1/vehicles', vehiclesRouter());
  const docs = deps.docs === undefined ? createDocumentClient() : deps.docs;
  app.use('/v1/files', filesRouter(storage));
  app.use('/v1/mechanic', mechanicRouter(docs));
  app.use('/v1/requests', requestsRouter());
  app.use('/v1/jobs', jobsRouter());
  app.use('/v1/parts', partsRouter());
  app.use('/v1/service-types', serviceTypesRouter());
  app.use('/v1/admin/auth', adminAuthRouter());
  app.use('/v1/admin', adminRouter(docs));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

/** Semantic version compare (major.minor.patch); an unparsable version counts as too old. */
export function olderThan(version: string, minimum: string): boolean {
  const parse = (s: string) => (/^\d+\.\d+\.\d+$/.test(s) ? s.split('.').map(Number) : null);
  const a = parse(version);
  const b = parse(minimum)!;
  if (!a) return true;
  for (let i = 0; i < 3; i++) if (a[i]! !== b[i]!) return a[i]! < b[i]!;
  return false;
}
