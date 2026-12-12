import Redis from 'ioredis';

/**
 * Redis is used for rate-limit and lockout counters, session revocation and short-lived caches
 * (decided architecture, v3). Docker is required for development (IMP-01): every environment,
 * tests included, uses a real Redis server.
 */
export const redis = new Redis(process.env.REDIS_URL ?? '', { maxRetriesPerRequest: 2, enableOfflineQueue: true, lazyConnect: false });
export type RedisLike = Redis;
