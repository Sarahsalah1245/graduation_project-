// Test environment: runs INSIDE the compose stack (`npm test` at the repository root, IMP-30) against real
// PostgreSQL (over TLS), Redis (DB index 1), Garage, ClamAV and the document service. Connection values
// come from compose.yaml; the defaults below are test-only secrets, never used by the running stack.
const certs = process.env.CERT_DIR ?? '/certs';
process.env.NODE_ENV = 'test';
for (const name of ['DATABASE_URL', 'REDIS_URL', 'S3_ENDPOINT', 'S3_ACCESS_KEY', 'S3_SECRET_KEY', 'CLAMD_HOST', 'DOCUMENT_SERVICE_URL']) {
  if (!process.env[name]) throw new Error(`${name} is not set: run the tests with \`npm test\` from the repository root`);
}
process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-at-least-32-characters-long';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-at-least-32-characters-long';
process.env.ADMIN_JWT_SECRET ??= 'test-admin-secret-at-least-32-characters-long-x';
process.env.OTP_PROVIDER ??= 'dev';
process.env.ID_HMAC_KEY ??= 'test-hmac-key-at-least-32-characters-long-xxxx';
process.env.LOG_LEVEL ??= 'silent';
process.env.FILE_LINK_SECRET ??= 'test-file-link-secret-at-least-32-characters';
process.env.STORAGE_DRIVER ??= 's3';
process.env.S3_BUCKET ??= 'fenak-files-test';
process.env.MALWARE_SCANNER ??= 'clamd';
process.env.CLAMD_PORT ??= '3310';
process.env.DOCUMENT_SERVICE_CERT_FILE ??= `${certs}/api-client.crt`;
process.env.DOCUMENT_SERVICE_KEY_FILE ??= `${certs}/api-client.key`;
process.env.DOCUMENT_SERVICE_CA_FILE ??= `${certs}/ca.crt`;
