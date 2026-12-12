# Runbook – mechanic document security (S3A)

Procedures that S3A's Definition of Done requires in writing: the approved pipeline order, the hash-mismatch
procedure, key handling, backups and signature updates. Decided values come from the *Conflicts & Team
Decisions Register* (`docs/spec/Decisions_Register.pdf`); values chosen in implementation are in
`docs/DECISIONS.md` (IMP-24 – IMP-29).

## 1. Where things live

| Item | Location | Who can reach it |
|---|---|---|
| Document files (ciphertext only) | Storage zone: `garage-docs`, bucket `fenak-documents` (lab: Garage instance in the Storage segment, TD-02 / IMP-23) | Document service only (MVP: isolated Docker network `storage-zone`, no published port, no route out) |
| Per-document keys (wrapped) | Document database `fenak_docs`, table `documents.wrapped_key` | Document service (role `fenak_docs`) |
| Master key | OpenBao Transit key `fenak-documents` (Management zone) | Document service token: encrypt/decrypt only; cannot read or export the key |
| SHA-256 of each file as received | `fenak_docs.document_hashes` (append-only) | Document service: read + insert only |
| Access log | `fenak_docs.access_log` (append-only) and security events in the log | Document service: read + insert only |
| Metadata the API keeps | Main database (S4): document id, type, status, SHA-256 | API |

The API never reads files, keys or the document database. It reaches the document service only over mutual
TLS with the `fenak-api` client certificate (PRO-14).

## 2. Approved pipeline order (PRO-15, INC-18, INC-19)

1. **Size** – counted while receiving; at most 10 MB (RC-04). Nothing past the limit is kept.
2. **Real type** from magic bytes: JPEG for ID front/back, driving licence and selfie; PDF for the experience
   proof. The file name and the declared type are ignored (TC-DOC-004).
3. **Dimensions** from the JPEG frame header, without decoding (IMP-25), plus a completeness check.
4. **ClamAV** (clamd). If clamd cannot answer, the upload is refused (fail closed, PRO-19).
5. **SHA-256 of the file exactly as received**, written to the append-only hash store.
6. **AI checks** (S4A): through the document service only; the AI worker never reaches storage.
7. **Encrypt** with a new AES-256-GCM key, wrap the key with OpenBao, store the ciphertext.

Mechanic documents are never decoded, re-encoded or stripped: that would change the file after hashing.
Each stored document logs its steps in order (`document_stored` event, `steps` field: TC-DOC-007).

## 3. Hash mismatch / integrity failure (SD-24, GAP-35)

**Detection.** Every open and download decrypts the file and recomputes SHA-256. If the ciphertext was changed,
replaced or removed, or the hash differs, the service:
- refuses the request (`409 INTEGRITY_FAILED`; the admin sees "Document integrity check failed"),
- marks the document `integrity_failed`; every later attempt is refused,
- writes `integrity_failed` to the access log and raises the high-priority event `document_integrity_failed`.

**Response** (on-call IT member; high priority: at once during lab sessions, otherwise within 24 hours):
1. Do not delete anything. Note the document id, time and actor from the alert.
2. Find the backup copy of the ciphertext taken before the failure (section 5). Restore it to a scratch bucket
   and verify: decrypt with the stored wrapped key and compare SHA-256 with the hash store.
3. **Backup matches:** put the verified ciphertext back under the same object key; a team member with database
   admin rights sets `documents.status` back to `active` and records the action in the AuditLog with the reason.
4. **No matching backup:** ask the mechanic to upload the document again. If the document was part of an
   approval, the account goes back to Pending (S4 admin action, logged).
5. Investigate who changed it: Storage zone access logs and firewall logs (lab), the access log, and the
   document service's logs around the time of the last successful open.
6. Record the incident and the outcome in the team's incident log.

## 4. Key handling (TD-16)

- **Envelope encryption.** One random 256-bit key per document (AES-256-GCM, 96-bit IV, 128-bit tag). The key is
  wrapped by the OpenBao Transit master key; only the wrapped form is stored, in the document database.
  Plain keys exist only in the service's memory while a file is encrypted or decrypted, and are zeroed after use.
- **Master key** never leaves OpenBao, which runs on a different machine from the Storage zone (lab:
  Management zone).
- **Service token**: policy `document-service`, `update` on `transit/encrypt/fenak-documents` and
  `transit/decrypt/fenak-documents` only; periodic (renewed while in use).
- **Unseal keys**: lab: two custodians (team members), each holding one share; OpenBao starts sealed after every
  restart and needs both. Local development uses a single dev share in the git-ignored
  `infra/document-service/out/openbao-init.json` (IMP-28).
- **Rotation**: master key each semester (`bao write -f transit/keys/fenak-documents/rotate`), then rewrap stored
  keys (`transit/rewrap`). File hashes are unaffected. After rotation, set `min_decryption_version` only once every
  wrapped key has been rewrapped.
- **Suspected leak** of the service token: revoke it, issue a new one, restart the service; rotate the master key
  and rewrap if the token may have been used to decrypt.

## 5. Backups (GAP-39)

- **What:** (a) the `fenak-documents` bucket (ciphertext), (b) the `fenak_docs` database (wrapped keys, hashes,
  access log), (c) the OpenBao storage (master key, sealed).
- **Separation:** (a) + (b) go to the document backup location; (c) goes to a different location held by the key
  custodians. A copy of the documents alone cannot be read (TC-DOC-012).
- **Rhythm:** rolling 30 days (RC-15 backups).
- **Restore test:** at least once per semester and before the final demo, restore (a), (b) and (c) together on a
  scratch environment, unseal OpenBao with the custodians' shares, open sample documents through the document
  service and confirm that every hash still verifies (SEC-70).
- Tooling for the lab (S1A) and the restore test (S9) is still to be built; this section is the approach.

## 6. ClamAV signature updates (TD-20)

Lab: a private signature mirror (`cvdupdate`) in the Management zone is the only machine allowed to reach the
Internet for updates; clamd in the AI/Verification zone points to it (`DatabaseMirror`). Local development:
the `clamav` container updates itself from the Internet. Built in S1A.

## 7. Alert rules (ITR-DOC-06)

| Rule | Condition | Event | Status |
|---|---|---|---|
| Bulk access | One actor opens or downloads 50 documents within 5 minutes; raised once, at the 50th | `bulk_document_access` (high) | Implemented, tested (TC-SIEM-001, 004) |
| Unusual time | Any open or download between 00:00 and 06:00 Cairo time | `unusual_time_document_access` (high) | Implemented, tested (TC-SIEM-003) |
| Storage access not from the document service | Firewall deny logs and storage access logs | Wazuh rule | Lab (S1A); MVP isolation verified by Docker networking |
| Integrity failure | Hash or authentication mismatch on open | `document_integrity_failed` (high) | Implemented, tested (TC-DOC-009) |
| Client refused | mTLS client not on the allow-list | `document_service_client_refused` (high) | Implemented, tested |

Known limitation (TC-SIEM-005): the fixed threshold does not catch slower bulk access (for example 45 per
5 minutes). A per-admin baseline (REC-15) and "outside an admin's normal hours" come with the final product.
MVP: these events go to the structured log (pino); Wazuh rules follow in the final product.
