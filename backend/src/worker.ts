import { writeFileSync } from 'node:fs';
import { Worker } from 'bullmq';
import { env } from './config/env';
import { logger } from './shared/logger';
import { bullConnection, QUEUE_PREFIX, type DispatchJob, type OfferTimeoutJob } from './shared/queues';
import { expireOffer, runDispatchRound } from './modules/requests/service';
import { closeEvents } from './shared/events';
import { prisma } from './shared/prisma';

/**
 * BullMQ worker process (IMP-30): emergency dispatch rounds and routine offer time-outs. Same image as
 * the API; handlers are idempotent and re-check the request status, so a retried or late job is harmless.
 */
void env; // validate configuration at start-up like the API
const opts = { connection: bullConnection(), prefix: QUEUE_PREFIX, concurrency: 5 };
const workers = [
  new Worker<DispatchJob>('dispatch', async (job) => runDispatchRound(job.data.requestId, job.data.round), opts),
  new Worker<OfferTimeoutJob>('offers', async (job) => expireOffer(job.data.offerId), opts),
];
for (const w of workers) {
  w.on('failed', (job, err) => logger.error({ queue: w.name, jobId: job?.id, err: err.message }, 'job failed'));
}

// Liveness for the container health check.
const beat = () => writeFileSync('/tmp/worker-alive', String(Date.now()));
beat();
const timer = setInterval(beat, 10_000);
logger.info('fenak worker started (dispatch, offers)');

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    clearInterval(timer);
    void Promise.all(workers.map((w) => w.close()))
      .then(() => Promise.all([closeEvents(), prisma.$disconnect()]))
      .finally(() => process.exit(0));
  });
}
