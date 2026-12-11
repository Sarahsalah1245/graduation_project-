import type { NextFunction, Request, Response } from 'express';
import { AppError } from './errors';
import { securityEvent } from './logger';
import { redis } from './redis';

/**
 * Fixed-window counter in Redis shared by all API replicas (SEC-08). Application limits complement
 * the per-IP edge limits in NGINX (SEC-49 – SEC-52); neither replaces the other.
 */
export async function hit(key: string, windowSec: number): Promise<number> {
  const bucket = Math.floor(Date.now() / 1000 / windowSec);
  const k = `rl:${key}:${bucket}`;
  const n = await redis.incr(k);
  if (n === 1) await redis.expire(k, windowSec);
  return n;
}

export function limitByIp(name: string, max: number, windowSec: number) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const n = await hit(`${name}:ip:${req.ip}`, windowSec);
      if (n > max) {
        securityEvent('rate_limited', { limiter: name, ip: req.ip });
        throw new AppError('RATE_LIMITED');
      }
      next();
    } catch (e) {
      next(e);
    }
  };
}

const DEVICE_ID = /^[A-Za-z0-9_-]{8,128}$/;

/**
 * Per-device limit (SD-06: registration 10 per device per day). The app sends a random install id in
 * X-Device-Id; requests without a valid one fall back to the per-IP limit that is always applied too.
 */
export function limitByDevice(name: string, max: number, windowSec: number) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.header('x-device-id');
      if (id && DEVICE_ID.test(id) && (await hit(`${name}:dev:${id}`, windowSec)) > max) {
        securityEvent('rate_limited', { limiter: name, ip: req.ip, by: 'device' });
        throw new AppError('RATE_LIMITED');
      }
      next();
    } catch (e) {
      next(e);
    }
  };
}

/** Per-key limit inside a handler, e.g. OTP-token uses per phone (SD-06). */
export async function limitKey(name: string, key: string, max: number, windowSec: number): Promise<void> {
  if ((await hit(`${name}:${key}`, windowSec)) > max) {
    securityEvent('rate_limited', { limiter: name });
    throw new AppError('RATE_LIMITED');
  }
}
