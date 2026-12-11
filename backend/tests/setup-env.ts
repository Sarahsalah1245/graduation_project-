// Test environment defaults. Integration tests use a separate database and Redis DB index.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://fenak:fenak_dev_only@127.0.0.1:55432/fenak_test';
// Real Redis from infra/docker-compose.dev.yml (DB index 1 for tests). Without Docker: REDIS_URL=memory:// (IMP-01).
process.env.REDIS_URL ??= 'redis://127.0.0.1:56379/1';
process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-at-least-32-characters-long';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-at-least-32-characters-long';
process.env.ADMIN_JWT_SECRET ??= 'test-admin-secret-at-least-32-characters-long-x';
process.env.OTP_PROVIDER ??= 'dev';
process.env.ID_HMAC_KEY ??= 'test-hmac-key-at-least-32-characters-long-xxxx';
process.env.LOG_LEVEL ??= 'silent';
