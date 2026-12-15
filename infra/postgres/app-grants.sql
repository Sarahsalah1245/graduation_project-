-- Least privilege for the API's runtime role (SEC-14), applied after every migration by the owner
-- (`migrate` service). The API connects as fenak_app: it can read and write rows, but cannot change
-- the schema, truncate tables, or edit the append-only tables. Idempotent.
GRANT USAGE ON SCHEMA public TO fenak_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO fenak_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO fenak_app;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM fenak_app;

-- Append-only records: insert and read only (SEC-20, FR-TRK-01). The triggers also refuse changes.
REVOKE UPDATE, DELETE ON audit_logs, status_history, verification_reviews FROM fenak_app;

-- Prisma's own bookkeeping is not the application's business.
REVOKE ALL ON _prisma_migrations FROM fenak_app;
