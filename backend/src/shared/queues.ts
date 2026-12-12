import { Queue } from 'bullmq';
import Redis from 'ioredis';

/**
 * Background jobs (BullMQ, Implementation.md: expiry and dispatch jobs). Job data carries identifiers
 * only. The worker process (src/worker.ts) runs the handlers.
 *   dispatch – emergency rounds (RC-09: 3 nearest at once, 90-second rounds widening 5 / 10 / 20 km)
 *   offers   – routine offer time-out (RC-08, 3 minutes)
 */
export const QUEUE_PREFIX = 'fenak';

export function bullConnection(): Redis {
  // BullMQ needs blocking commands without a retry limit.
  return new Redis(process.env.REDIS_URL ?? '', { maxRetriesPerRequest: null });
}

export interface DispatchJob {
  requestId: string;
  round: number;
}
export interface OfferTimeoutJob {
  offerId: string;
}

let dispatch: Queue<DispatchJob> | null = null;
let offers: Queue<OfferTimeoutJob> | null = null;
let connection: Redis | null = null;

function conn(): Redis {
  connection ??= bullConnection();
  return connection;
}

export function dispatchQueue(): Queue<DispatchJob> {
  dispatch ??= new Queue<DispatchJob>('dispatch', { connection: conn(), prefix: QUEUE_PREFIX });
  return dispatch;
}

export function offersQueue(): Queue<OfferTimeoutJob> {
  offers ??= new Queue<OfferTimeoutJob>('offers', { connection: conn(), prefix: QUEUE_PREFIX });
  return offers;
}

export async function closeQueues(): Promise<void> {
  await Promise.all([dispatch?.close(), offers?.close()]);
  if (connection) await connection.quit();
  dispatch = offers = null;
  connection = null;
}
