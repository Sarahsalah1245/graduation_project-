// Test environment defaults. Integration tests use a separate database and Redis DB index.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://fenak:fenak_dev_only@127.0.0.1:55432/fenak_test';
process.env.REDIS_URL ??= 'memory://'; // CI sets a real Redis URL
process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-at-least-32-characters-long';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-at-least-32-characters-long';
process.env.ADMIN_JWT_SECRET ??= 'test-admin-secret-at-least-32-characters-long-x';
process.env.OTP_PROVIDER ??= 'dev';
process.env.ID_HMAC_KEY ??= 'test-hmac-key-at-least-32-characters-long-xxxx';
process.env.LOG_LEVEL ??= 'silent';
