// Test environment: runs INSIDE the compose stack (`npm test` at the repository root, IMP-30) against real
// PostgreSQL (fenak_docs_test as the runtime role fenak_docs, over TLS), real clamd, real OpenBao and real
// Garage. The service's own Storage-zone instance is not reachable from the test container, so the
// tests use a test bucket on the general Garage instance. Connection values come from compose.yaml.
const certs = process.env.CERT_DIR ?? '/certs';
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL ??= 'silent';
process.env.PORT = '0';
process.env.TLS_CERT_FILE ??= `${certs}/document-service.crt`;
process.env.TLS_KEY_FILE ??= `${certs}/document-service.key`;
process.env.TLS_CA_FILE ??= `${certs}/ca.crt`;
process.env.S3_BUCKET ??= 'fenak-docs-test';
process.env.MALWARE_SCANNER ??= 'clamd';
process.env.CLAMD_PORT ??= '3310';
process.env.KEY_PROVIDER ??= 'openbao';
for (const name of ['DOCS_DATABASE_URL', 'DOCS_ADMIN_DATABASE_URL', 'S3_ENDPOINT', 'S3_ACCESS_KEY', 'S3_SECRET_KEY', 'CLAMD_HOST', 'OPENBAO_ADDR', 'OPENBAO_TOKEN_FILE']) {
  if (!process.env[name]) throw new Error(`${name} is not set: run the tests with \`npm test\` from the repository root`);
}
