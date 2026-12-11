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
process.env.FILE_LINK_SECRET ??= 'test-file-link-secret-at-least-32-characters';
// Storage: Garage from infra/docker-compose.dev.yml, test bucket (sh infra/garage/init.sh).
process.env.STORAGE_DRIVER ??= 's3';
process.env.S3_ENDPOINT ??= 'http://127.0.0.1:53900';
process.env.S3_BUCKET ??= 'fenak-files-test';
process.env.S3_ACCESS_KEY ??= 'GK0123456789abcdef01234567';
process.env.S3_SECRET_KEY ??= '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
// Malware scanner: clamd from the compose "clamav" profile. Tests that need it skip with a message if it is down.
process.env.MALWARE_SCANNER ??= 'clamd';
process.env.CLAMD_PORT ??= '53310';
// Document service container (compose profile "docs"), reached with the API's mTLS client certificate.
process.env.DOCUMENT_SERVICE_URL ??= 'https://localhost:53443';
process.env.DOCUMENT_SERVICE_CERT_FILE ??= `${__dirname}/../../infra/dev-certs/out/api-client.crt`;
process.env.DOCUMENT_SERVICE_KEY_FILE ??= `${__dirname}/../../infra/dev-certs/out/api-client.key`;
process.env.DOCUMENT_SERVICE_CA_FILE ??= `${__dirname}/../../infra/dev-certs/out/ca.crt`;
