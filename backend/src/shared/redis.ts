import Redis from 'ioredis';

/**
 * Redis is used for rate-limit and lockout counters and session revocation (decided architecture, v3).
 * Only simple commands are used (INCR, EXPIRE, SET, GET, DEL, TTL) so the replicas share state.
 * REDIS_URL=memory:// selects an in-process stand-in for unit/integration tests on machines without
 * Redis; CI and every deployed environment use a real Redis server.
 */
export type RedisLike = Pick<Redis, 'incr' | 'expire' | 'set' | 'get' | 'del' | 'ttl' | 'quit' | 'flushdb'>;

function create(): RedisLike {
  const url = process.env.REDIS_URL ?? '';
  if (url.startsWith('memory://')) {
    if (process.env.NODE_ENV === 'production') throw new Error('memory:// Redis is not allowed in production');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const RedisMock = require('ioredis-mock');
    return new RedisMock() as RedisLike;
  }
  return new Redis(url, { maxRetriesPerRequest: 2, enableOfflineQueue: true, lazyConnect: false });
}

export const redis: RedisLike = create();
