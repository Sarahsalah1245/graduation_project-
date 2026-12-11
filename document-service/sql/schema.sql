-- Document service database (S3A). Separate from the API database and from the files (ITR-DOC-03):
-- the API never connects here. Applied by an administrative role; the service runs as "fenak_docs",
-- which may only read and append (plus a status change on documents). Idempotent.

CREATE TABLE IF NOT EXISTS documents (
  id           uuid PRIMARY KEY,
  mechanic_id  uuid        NOT NULL,
  doc_type     varchar(20) NOT NULL CHECK (doc_type IN ('ID_FRONT','ID_BACK','DRIVING_LICENCE','SELFIE','EXPERIENCE_PROOF')),
  real_type    varchar(10) NOT NULL CHECK (real_type IN ('jpeg','pdf')),
  size_bytes   integer     NOT NULL,
  file_name    varchar(120),                -- as sent, for the audit trail only; never used to decide the type
  object_key   varchar(100) NOT NULL UNIQUE, -- opaque key in the Storage zone (no names, no ids of people)
  wrapped_key  text        NOT NULL,        -- per-document AES-256 key, wrapped by the OpenBao master key (TD-16)
  iv           varchar(24) NOT NULL,        -- base64, 12 bytes
  auth_tag     varchar(24) NOT NULL,        -- base64, 16 bytes (GCM)
  status       varchar(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','integrity_failed','deleted')),
  created_at   timestamptz NOT NULL DEFAULT now(),
  deleted_at   timestamptz
);
CREATE INDEX IF NOT EXISTS documents_mechanic_idx ON documents (mechanic_id);

-- Append-only hash store (ITR-DOC-03, PRO-15: SHA-256 of the file as received).
CREATE TABLE IF NOT EXISTS document_hashes (
  id           bigserial PRIMARY KEY,
  document_id  uuid      NOT NULL REFERENCES documents(id),
  sha256       char(64)  NOT NULL,
  recorded_at  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS document_hashes_doc_idx ON document_hashes (document_id);

-- Append-only access log (ITR-DOC-05): every upload, open, download, delete, rejection and integrity failure.
CREATE TABLE IF NOT EXISTS access_log (
  id           bigserial PRIMARY KEY,
  document_id  uuid,
  action       varchar(20) NOT NULL,
  outcome      varchar(20) NOT NULL,
  actor_id     uuid,
  actor_role   varchar(20),
  client_ip    varchar(45),
  at           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS access_log_actor_idx ON access_log (actor_id, action, at);

CREATE OR REPLACE FUNCTION refuse_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING ERRCODE = 'insufficient_privilege';
END $$;

DROP TRIGGER IF EXISTS document_hashes_append_only ON document_hashes;
CREATE TRIGGER document_hashes_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON document_hashes
  FOR EACH STATEMENT EXECUTE FUNCTION refuse_change();
DROP TRIGGER IF EXISTS access_log_append_only ON access_log;
CREATE TRIGGER access_log_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON access_log
  FOR EACH STATEMENT EXECUTE FUNCTION refuse_change();

-- Least privilege for the running service.
GRANT SELECT, INSERT ON documents, document_hashes, access_log TO fenak_docs;
GRANT UPDATE (status, deleted_at) ON documents TO fenak_docs;
GRANT USAGE ON SEQUENCE document_hashes_id_seq, access_log_id_seq TO fenak_docs;
