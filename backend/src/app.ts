import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';
import { env } from './config/env';
import { logger } from './shared/logger';
import { errorHandler, notFound } from './shared/http';
import { httpDuration, httpRequests } from './shared/metrics';
import { prisma } from './shared/prisma';
import { redis } from './shared/redis';
import { adminAuthRouter, authRouter } from './modules/auth/routes';
import type { OtpVerifier } from './modules/auth/otp';
import { adminRouter } from './modules/admin/routes';
import { meRouter } from './modules/users/routes';

export interface AppDeps {
  otp?: OtpVerifier;
}

export function createApp(deps: AppDeps = {}): Express {
  const app = express();
  // PRO-18 / SEC-44: client IP from X-Forwarded-For only when a trusted edge is configured.
  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.disable('x-powered-by');

  app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } } }));
  const origins = env.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
  app.use(cors({ origin: (o, cb) => cb(null, !o || origins.includes(o)), credentials: false }));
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

  app.use('/v1/auth', authRouter(deps.otp));
  app.use('/v1/me', meRouter());
  app.use('/v1/admin/auth', adminAuthRouter());
  app.use('/v1/admin', adminRouter());

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
