// Test environment: real PostgreSQL (fenak_docs_test, runtime role fenak_docs), real clamd, real OpenBao,
// real Garage (test bucket on the general instance, because tests run on the host – the isolated
// Storage-zone instance is reached only from the service container). Prepare with
// sh infra/dev-certs/make-certs.sh && sh infra/document-service/init.sh
import path from 'node:path';

const infra = path.resolve(__dirname, '../../infra');
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL ??= 'silent';
process.env.PORT = '0';
process.env.TLS_CERT_FILE ??= `${infra}/dev-certs/out/document-service.crt`;
process.env.TLS_KEY_FILE ??= `${infra}/dev-certs/out/document-service.key`;
process.env.TLS_CA_FILE ??= `${infra}/dev-certs/out/ca.crt`;
process.env.DOCS_DATABASE_URL ??= 'postgresql://fenak_docs:fenak_docs_dev_only@127.0.0.1:55432/fenak_docs_test';
process.env.S3_ENDPOINT ??= 'http://127.0.0.1:53900';
process.env.S3_BUCKET ??= 'fenak-docs-test';
process.env.S3_ACCESS_KEY ??= 'GK0123456789abcdef01234567';
process.env.S3_SECRET_KEY ??= '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.MALWARE_SCANNER ??= 'clamd';
process.env.CLAMD_PORT ??= '53310';
process.env.KEY_PROVIDER ??= 'openbao';
process.env.OPENBAO_ADDR ??= 'http://127.0.0.1:58200';
process.env.OPENBAO_TOKEN_FILE ??= `${infra}/document-service/out/openbao-token`;
// Admin credentials for checks that must run as the table owner (append-only trigger test).
process.env.DOCS_ADMIN_DATABASE_URL ??= 'postgresql://fenak:fenak_dev_only@127.0.0.1:55432/fenak_docs_test';
