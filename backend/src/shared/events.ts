import Redis from 'ioredis';

/**
 * Real-time events between processes (S7 / S8, OQ-27): the API and the BullMQ worker publish on one
 * Redis channel; every API replica forwards them to its Socket.IO clients (rooms "user:<id>").
 * Payloads carry identifiers and display data only – never the exact location before acceptance
 * (US-037 AC1) and never document data.
 */
export const EVENTS_CHANNEL = 'fenak:events';

export interface RealtimeEvent {
  userId: string;
  event: string;
  payload: Record<string, unknown>;
}

let publisher: Redis | null = null;

export async function publishEvent(userId: string, event: string, payload: Record<string, unknown>): Promise<void> {
  publisher ??= new Redis(process.env.REDIS_URL ?? '', { maxRetriesPerRequest: 2 });
  await publisher.publish(EVENTS_CHANNEL, JSON.stringify({ userId, event, payload } satisfies RealtimeEvent));
}

export async function closeEvents(): Promise<void> {
  if (publisher) await publisher.quit();
  publisher = null;
}
