# Implementation progress and traceability record

Statuses: **Not Started** · **In Progress** · **Implemented** (code exists, not fully verified) · **Tested** (behaviour verified by executed tests listed below) · **Blocked**.
A feature is complete only when it is **Tested**. Test IDs are the original IDs from `docs/spec/Test_scenarios.md`.

Last updated: 2026-12-11. Traceability now also covers the Decisions Register IDs (RC, SD, TD, GAP, OQ) in `docs/spec/Decisions_Register.pdf`. Later on 2026-12-11: open items 2 and 6 closed, S3 backend tested, S3A document service tested (see the change records at the end).

## Open items (blocking or pending) – check this list first

| # | Item | Needed for | Owner | Status |
|---|---|---|---|---|
| 1 | CI status, checked 2026-12-11 through the public GitHub API. `9d2f343`: no CI run recorded. `3406050` (S2) and the two docs commits after it: the backend job hung at `npm test` (Jest never exited: the Redis-handle defect fixed in S3) and will be cancelled by GitHub's 6-hour limit. `21beb11` (S3): **passed**. `ed06468` (S3A, full compose stack incl. ClamAV, OpenBao and the document service): **passed** in about 2.5 minutes | Definition of Done, SEC-30 | – | Done |
| 2 | Android SDK for Flutter: **installed 2026-12-11** (command-line SDK: platform-tools 37.0.3, Android 36 platform, build-tools 36.1.0; Microsoft OpenJDK 17; `flutter doctor` Android toolchain passes). No emulator: the app is tested on a real Android phone over USB (USB debugging on); phone connected | S2 app screens (G-01 – G-06), all mobile sprints | Developer machine | Done |
| 3 | Replace the placeholder EGP price ranges of the 10 service types with the team's market research (`backend/prisma/seed.ts`, then `npm run db:seed`) | C-02 / C-04 estimates (RC-10, RC-14) | Team | Open |
| 4 | Create the Firebase project (phone auth with test numbers, Google and Apple sign-in, FCM); so far only locally signed test tokens were verified | Real sign-in, push notifications | Team | Open |
| 5 | Apple Developer account for Sign in with Apple on iOS | RC-01 on iOS | Team | Open |
| 6 | Docker Compose could not read the "%" in the local folder name `Baselines%.mdFiles`: folder renamed to `Baselines_mdFiles` (2026-12-11); the stdin workaround was removed from `README.md` | Local development | Developer machine | Done |
| 7 | Confirm the Proposed items in `docs/DECISIONS.md` (IMP-01, 02, 08, 10, 11, 13 – 18) | Decision log | Team / supervisor | Open |
| 8 | Supervisor approval of the register, legal checks L-01 – L-17, rules of engagement, synthetic dataset register (SEC-67) | S1A, S1B, S3A, any real user | Team / supervisor | Open |
| 9 | Review the proposed S3 values: vehicle make/model list, photo limits, minimum vehicle year, link lifetime (`docs/DECISIONS.md` IMP-19 – IMP-23) | S3 sign-off | Team | Open |
| 10 | Local Docker data moved: the Compose project is now `fenak-dev` (volume `fenak-dev_pgdata`, migrated and seeded on 2026-12-11). The old workaround project `fenak` (stopped containers `fenak-postgres-1`, `fenak-redis-1`, volume `fenak_pgdata`) still exists and can be removed once nothing in it is needed | Local development | Developer machine | Open |
| 11 | Review the proposed S3A choices (`docs/DECISIONS.md` IMP-24 – IMP-29): document service runtime and contract, dimension limits, document database, sticky integrity failure, local OpenBao, MVP alert rules | S3A sign-off | Team | Open |
| 12 | Lab parts of S3A: Storage-zone firewall rules and their alerts (TC-DOC-013, TC-NET-004, TC-SIEM-002), Wazuh rules for the document events, ClamAV signature mirror (TD-20), step-ca certificates instead of the dev CA, backup and restore tooling (GAP-39) | S3A lab completion | Team (needs S1A) | Open |

## Sprint status

| Order | Sprint | Status | Notes |
|---|---|---|---|
| 1 | S0 Decision closure & foundations | In Progress | Repository, ERD (17 entities, `backend/prisma/schema.prisma`), migrations, CI, PR security checklist, env example, decision log done. Supervisor approvals, Figma, rules of engagement and dataset register are team activities. |
| 2 | S1 Matching PoC | **Tested** | WeightedScore + NearestFirst strategies, registry, simulated dataset, tuning report script. Tuning report not yet reviewed by the supervisor. |
| 2 | S1A Network & monitoring lab | Not Started | Needs the Proxmox lab host (decision 7). Lab configuration files (NGINX, compose profiles) will be added to `infra/`. |
| 2 | S1B AI PoC | Not Started | Python AI worker; synthetic dataset register required first (SEC-67). |
| 3 | S2 Authentication, roles, consent, shell | In Progress | **Backend Tested, aligned with the Decisions Register** (social sign-in, password reset, phone change, admin cookies + CSRF, SD-06 limits, minimum app version). Flutter shell (G-01 – G-05) and React admin login (A-01) not started. SIEM shipping is pino structured security events (MVP decision); Wazuh in the final product. |
| 4 | S3 Profiles, vehicles, file storage | In Progress | **Backend Tested** (2026-12-11): profile edit, privacy section, photo pipeline (size → magic bytes → ClamAV → decode limits → re-encode without metadata), S3-API storage adapter (Garage locally), short-lived user-bound photo links, per-category read access, vehicles (up to 5, fixed make/model list, open-request lock, soft delete). Flutter screens C-15, C-16, C-17, M-10 and the vehicle-gate redirects (task 5) wait for the S2 app shell. Proposed values in IMP-19 – IMP-23. |
| 5 | S3A Secure document intake & encrypted storage | In Progress | **Document service Tested** (2026-12-11): separate service behind mutual TLS; pipeline size → type → header dimensions → ClamAV → SHA-256 → encrypt (AES-256-GCM, keys wrapped by OpenBao) → isolated store; append-only hash store and access log; integrity check on every open with blocking and alert (SD-24); MVP alert rules; Storage zone as an isolated Docker network (verified). Written procedures in `docs/runbooks/document-security.md`. Lab parts wait for S1A (open item 12). |
| 6+ | S4 – S13, S4A, S8A, S10A, S11, S11A, S11B | Not Started | |

## Requirement status (implemented so far)

| Requirement | Status | Implementation | Verified by |
|---|---|---|---|
| FR-AUTH-01, 02 (registration, server validation) | Tested (API) | `backend/src/modules/auth/routes.ts` | TC-AUTH-001 – 009, TC-SEC-013 |
| FR-AUTH-03 (bcrypt + JWT login, generic error) | Tested (API) | `auth/routes.ts`, `auth/tokens.ts`, `auth/password.ts` | TC-AUTH-011, 012, TC-SEC-002 – 005 |
| FR-AUTH-04 (role-based routing) | Tested (API hint) | `next` field in login/register responses | TC-AUTH-002, 009, 014 |
| FR-AUTH-06 (logout) | Tested (API) | `/v1/auth/logout` | TC-AUTH-018/019 (API part), TC-SEC-026 |
| RC-01 / SD-02 Google / Apple sign-in (customers only) + one-time phone OTP | Tested (API) | `/v1/auth/social`, `/v1/auth/phone/verify` | `register-decisions.test.ts` (7 tests) |
| RC-02 / SEC-38 password reset by phone OTP (G-06), sign-out everywhere | Tested (API) | `/v1/auth/password/reset` | `register-decisions.test.ts` (5 tests) |
| RC-02 / GAP-31 phone number change | Tested (API) | `/v1/me/phone` | `register-decisions.test.ts` (2 tests) |
| RC-14 service types (10, placeholder prices) | Implemented | `prisma/seed.ts` (idempotent, deactivates old codes) | Seed run twice: 10 active types |
| GAP-29 minimum app version | Tested (API) | `app.ts` (`X-App-Version`, `MIN_APP_VERSION`) | `register-decisions.test.ts` |
| FR-PRIV-01 (consent) | Tested (API) | Consent row with notice version in the registration transaction | TC-PRIV-001 |
| FR-ADM-01 (admin-only access, A-01) | Tested (API) | `/v1/admin/auth/*`, `/v1/admin/*`, TOTP MFA | TC-SEC-006, 007, 039, TC-ROLE-001 |
| FR-MAT-01 – 04 | Tested (unit) | `backend/src/modules/matching/*` | TC-MAT-001 – 013, 018, 019 (unrated part) |
| FR-RSA-02 (selection part) | Tested (unit) | `NearestFirstStrategy.selectRound` | TC-RSA-015, 017 (selection only; dispatch timing is S8) |
| NFR-002, NFR-003, NFR-004 | Tested (API) | guards, bcrypt, Zod strict schemas, Prisma parameterised queries | TC-AUTH-005, 015, TC-SEC-013 |
| NFR-010 (Arabic data) | Tested (API) | UTF-8 database, AR/EN error catalogue | Arabic-name test, localisation test |
| BR-01, 02, 03, 04, 29 | Tested (API) | | TC-AUTH-001, 004, consent test, TC-AUTH-012, TC-SEC-006/007 |
| FR-AUTH-05 / US-005 profile (name, language, photo; owner only; role/status/rating not editable) | Tested (API) | `backend/src/modules/users/routes.ts` (`PATCH /v1/me`, `PUT`/`DELETE /v1/me/photo`) | TC-PRF-001 – 006 |
| S3 task 6 privacy section (C-17 / M-10) | Tested (API) | `GET /v1/me/privacy` | `profile-vehicles.test.ts` |
| FR-VEH-01 / 02, US-008, US-009, RC-03, OQ-04, OQ-17, GAP-16, BR-11 | Tested (API) | `backend/src/modules/vehicles/routes.ts`, `config/vehicle-catalogue.ts` | TC-VEH-001 – 003, 007 – 010, 5-vehicle limit under concurrency |
| BR-10 vehicle gate | Implemented (API part) | `vehicleCount` in `GET /v1/me`; app redirects are Flutter work | TC-VEH-004 – 006 not executed (app); TC-VEH-006 also blocked by OQ-01 per the test plan |
| F-23 / NFR-013 file storage (photos only; documents go to S3A, INC-20) | Tested (API) | `shared/storage.ts`, `modules/files/*` | TC-FILE-001 – 003, 005, 006; TC-FILE-004 S3 part only (document store is S3A) |

## Security controls

| Control | Status | Where | Verified by |
|---|---|---|---|
| SEC-02 JWT (HS256 only, iss/aud/exp, separate admin audience and secret) | Tested | `auth/tokens.ts` | TC-SEC-003, 004, 005, 006, 007 |
| SEC-03 deny-by-default RBAC | Tested (auth framework) | `auth/guards.ts` | TC-SEC-006, 007, TC-ROLE-002 |
| SEC-05 bcrypt | Tested | `auth/password.ts` | TC-AUTH-005 |
| SEC-06 password policy (GAP-01: ≥ 8 chars, no complexity rules, 10,000 common refused) | Tested | `auth/password.ts` | TC-SEC-040, passphrase test |
| SEC-07 anti-enumeration (message + timing) | Tested | dummy-hash compare, identical lockout for unknown phones | TC-AUTH-012, TC-SEC-002 |
| SEC-08 lockout / rate limits (auth) | Tested | `auth/lockout.ts`, `shared/rate-limit.ts` | TC-SEC-001, admin lockout test |
| SEC-09 session revocation (+ SD-05 revoked-user list) | Tested | `auth/tokens.ts` | TC-SEC-026, refresh-reuse test, revoked-user test |
| SEC-11 admin hardening (no self-registration, MFA, 15-min idle, 30-min lockout) | Tested (API) | `scripts/create-admin.ts`, `adminAuthRouter` | TC-SEC-039, admin lockout test |
| TD-13 admin tokens in HttpOnly/Secure/SameSite=Strict cookies + double-submit CSRF | Tested (API) | `shared/cookies.ts`, `auth/guards.ts` | `register-decisions.test.ts` (4 tests) |
| SD-06 limits (login 20/min/IP, registration 10/device/day, 5 OTP-token uses/phone/10 min) | Tested (API) | `shared/rate-limit.ts`, `config/business.ts` | `register-decisions.test.ts` (3 tests) |
| RC-02 single-use, ≤ 10-min Firebase tokens | Tested (unit) | `auth/otp.ts` | replay test, social verifier tests |
| SEC-13 strict input validation | Tested | `shared/http.ts` `parse()` | TC-AUTH-007, TC-SEC-013 |
| SEC-14 parameterised queries | Implemented | Prisma only; least-privileged DB role still to be created | Review |
| SEC-19 log redaction | Tested | `shared/logger.ts` | TC-SEC-024 (logger unit test) |
| SEC-20 append-only audit log | Tested | migration trigger, `shared/audit.ts` | TC-SEC-031 |
| SEC-23 secrets not in repo, validated at start | Implemented | `config/env.ts`, `.gitignore`, `.env.example` | Review |
| SEC-30 dependency scan in CI | Tested (locally) | `npm audit` + `scripts/audit-check.js` gate in CI; Zod upgraded to 4 to clear a High advisory; 2 build-time exceptions (IMP-14) | TC-SEC-035 (local run: no blocking advisories) |
| SEC-33 API hardening (CORS, headers, no stack traces, body limit) | Tested | `app.ts`, `shared/http.ts` | TC-SEC-034, malformed-JSON test |
| SEC-15 upload validation (OQ-31 / PRO-15 order, GAP-11: size, magic bytes, ClamAV, decode limits, re-encode, EXIF/GPS removed) | Tested | `modules/files/photo-pipeline.ts`, `shared/scanner.ts` | TC-SEC-018, 019, TC-FILE-005, 006 |
| TD-14 / PRO-19 ClamAV, fail closed | Tested | clamd INSTREAM client against the real `clamav/clamav` container; uploads refused when it is down | `files.test.ts` (real clamd: clean JPEG OK, EICAR found; unreachable → refused), scanner-down API test |
| SEC-16 file access control (private bucket, 5-min links bound to one user, access re-checked on use, 404 on every refusal) | Tested | `modules/files/access.ts`, `modules/files/routes.ts` | TC-FILE-003, TC-SEC-036, TC-SEC-014 (S3 part), OQ-05 photo visibility |
| S3 task 10 rejected uploads to the SIEM | Tested | `upload_rejected`, `upload_refused_scanner_down`, `file_link_rejected`, `file_access_denied` security events (pino, MVP) | TC-SEC-018 test checks the events |
| ITR-DOC-01 ClamAV on every document, fail closed | Tested | `document-service/src/app.ts`, real clamd | TC-DOC-001, 002 (EICAR in a PDF stream detected by real ClamAV), scanner-down test |
| ITR-DOC-02 size, magic bytes, dimensions before any decoding | Tested | `document-service/src/inspect.ts` | TC-DOC-003 – 006 |
| ITR-DOC-03 SHA-256 as received in an append-only store; verified on every open | Tested | `document_hashes` (grants + trigger), `hashMatches` | TC-DOC-008 – 010 |
| ITR-DOC-04 AES-256 at rest, keys away from the files (TD-16) | Tested | AES-256-GCM per document, wrapped by OpenBao Transit | TC-DOC-011; TC-DOC-012 unit part (full restore test: S9) |
| ITR-DOC-05 every open, download and delete logged | Tested | `access_log` + security events | TC-DOC-014 |
| ITR-DOC-06 alert rules (MVP: pino) | Tested | `document-service/src/alerts.ts` | TC-SIEM-001, 003, 004, 005 (limitation recorded), 007 |
| ITR-NET-06 only the document service reaches the Storage zone | Tested (MVP Docker form) | `storage-zone` internal network, no published port | Manual check 2026-12-11 (below); lab firewall form: TC-DOC-013, TC-NET-004 (S1A) |
| PRO-14 mutual TLS API → document service | Tested | `document-service/src/server.ts`, `backend/src/shared/document-client.ts` | no / foreign-CA certificate refused at handshake; same-CA non-API name refused (403) |
| SEC-44 client IP only via trusted edge | Implemented | `trust proxy` = `TRUST_PROXY_HOPS` | Lab test in S1A (TC-NET-015) |

## Test execution record

Environment: Windows 11, Node 24.19. Runs on 2026-12-10: PostgreSQL 16 (embedded binaries, UTF-8) + in-memory Redis stand-in (IMP-01). Runs from 2026-12-11: **Docker PostgreSQL 16 + Redis 7** (`infra/docker-compose.dev.yml`). CI uses real PostgreSQL 16 + Redis 7.

| Date | Suite | Result | Test IDs |
|---|---|---|---|
| 2026-12-10 | `tests/unit/matching.test.ts` | 23 / 23 pass | TC-MAT-001 – 013, 018, 019 (scoring part); TC-RSA-015, 017 (selection) |
| 2026-12-10 | `tests/unit/otp-and-logging.test.ts` | 3 / 3 pass | TC-AUTH-020 (Firebase token verification), TC-SEC-024 (redaction) |
| 2026-12-10 | `tests/integration/auth.test.ts` (re-run after Zod 4 upgrade) | 36 / 36 pass | TC-AUTH-001 – 009, 011, 012, 014 – 016, 018 (API), 019, 020; TC-PRIV-001; TC-SEC-001 – 007, 013, 026, 031, 034, 039, 040; TC-ROLE-001, 002 |

| 2026-12-11 | All 3 earlier suites, re-run on Docker PostgreSQL + real Redis (before the register changes) | 62 / 62 pass | as above |
| 2026-12-11 | `npm test` (serial), after the register changes | 88 / 89; the 1 failure was a test-order defect (fixed below) | – |
| 2026-12-11 | `tests/integration/register-decisions.test.ts` re-run after the fix | 23 / 23 pass | RC-01, RC-02, SD-02, SD-05, SD-06, TD-13, GAP-29, SEC-38 |
| 2026-12-11 | `tests/unit/otp-and-logging.test.ts` | 6 / 6 pass | TC-AUTH-020, RC-02 single use, social verification, TC-SEC-024 |
| 2026-12-11 | Dependency gate (`scripts/audit-check.js`) | No blocking advisories | TC-SEC-035 |

| 2026-12-11 | `tests/unit/files.test.ts` (real clamd + real Garage) | 16 / 16 pass | TC-SEC-018, 019, TC-FILE-005, 006, TC-SEC-036 (link unit), OQ-17 list |
| 2026-12-11 | `tests/integration/profile-vehicles.test.ts` | 27 / 27 pass | TC-PRF-001 – 006; TC-VEH-001 – 003, 007 – 010; TC-FILE-001 – 003, 004 (S3 part), 005, 006; TC-SEC-014 (S3 part), 018, 019, 036 |
| 2026-12-11 | `npm test` (serial, all 6 suites) | **132 / 132 pass** | as above |
| 2026-12-11 | Build, typecheck, dependency gate (new: `sharp`, `@aws-sdk/client-s3`) | Pass; no new blocking advisories | TC-SEC-035 |
| 2026-12-11 | Server smoke run (`dist/server.js` with the dev `.env`, real Garage + clamd): register → add vehicle → upload photo → fetch link | 201 / 201 / 200 / 200 (image/jpeg); no server errors | – |

| 2026-12-11 | `document-service` `tests/unit.test.ts` | 11 / 11 pass | TC-DOC-004 – 006 (inspection), TC-DOC-012 (unit), GAP-36 time rule |
| 2026-12-11 | `document-service` `tests/service.test.ts` (real mTLS, PostgreSQL, clamd, OpenBao, Garage) | 21 / 21 pass | TC-DOC-001 – 011, 014; TC-SIEM-001, 003, 004, 005, 007; fail-closed cases |
| 2026-12-11 | `backend` `tests/integration/document-service.test.ts` against the document service **container** | 4 / 4 pass | API client end to end; error mapping; fail closed; non-API certificate refused |
| 2026-12-11 | `npm test` backend (serial, 7 suites) | **136 / 136 pass** | as above |
| 2026-12-11 | Storage-zone isolation check (Docker): reach `garage-docs:3900` from the document service, the API's network, the management network; outbound from the Storage zone | Only the document service reaches it (HTTP 403 from Garage); others: name not resolvable; no published port; Storage zone has no route out | ITR-NET-06 (MVP form of TC-DOC-013 / TC-NET-004) |
| 2026-12-11 | Dependency gate, document service | No blocking advisories (19 moderate, dev-only via Jest 29, as in the backend) | TC-SEC-035 |

Services from 2026-12-11 also include **Garage** (S3 API) and **ClamAV** (`clamav` profile) from `infra/docker-compose.dev.yml`. CI starts both before the tests (`.github/workflows/ci.yml`); CI passed on `21beb11` and `ed06468`.

Known limit of the real-scanner test: ClamAV matches the EICAR test string only at the start of a file, so a JPEG carrying EICAR inside it is reported clean. The real clamd is therefore tested on the raw EICAR file, and the API's "malware found → 422, nothing stored" path is tested with the dev scanner. Testing with real malware samples is lab work (S3A, TC-DOC-*).

Note: two suites run in parallel share one Redis test database and flush each other's state. Always run with `npm test` (serial).

### Defects found and fixed during the runs

| Found by | Defect | Fix | Retest |
|---|---|---|---|
| Seed run (Arabic service names) | Local embedded PostgreSQL cluster initialised with WIN1252 encoding, so Arabic text failed to store | Cluster initialised with `--encoding=UTF8`; Arabic-name registration test added (NFR-010) | Pass |
| Server smoke run | `npm run dev` did not load `.env`; the start-up validator refused to start (correct fail-closed behaviour) | Scripts use `--env-file` | Pass (health, ready, metrics port, login) |
| TC-AUTH-003 first run | Test counted all users after deleting `phone` from the payload (test defect, not product) | Test keeps the phone before deleting the field | Pass |
| TC-MAT-010 first run | Expected value assumed radius 5 km; a single candidate correctly widens to 20 km (test defect) | Expected value recomputed for 20 km | Pass |

| register-decisions test (first run) | Google / Apple emails were stored in the case the verifier returned, so one address could exist twice | Route lower-cases every social email before the uniqueness check | Pass |
| register-decisions test (first run) | Test expected a new admin access JWT to differ; within the same second it is byte-identical (test defect) | Test compares the rotated refresh cookie and CSRF token | Pass |
| TC-FILE-006 first run | An oversized upload got 413 before the client finished sending, so the client saw a connection reset instead of the 413 (a real app would too) | Bodies up to 2 × the limit are drained (not kept) before answering; beyond that the connection is closed | Pass |
| Full serial run (S3) | `otp-and-logging.test.ts` passed but Jest never exited: the shared Redis client connects on import and the unit test never closed it (showed up once tests used Docker Redis instead of the in-memory stand-in) | `afterAll(redis.quit)` in that test | Pass; full run exits |
| S3A first service run | Status update returned 500: PostgreSQL could not infer one type for a parameter used both as a value and in a comparison | Explicit `::varchar` casts | Pass |
| Full serial run | Test replayed the spent refresh cookie, then expected the new session to work; replay correctly revokes the whole session (SEC-09) – test defect | Test now asserts both: new session works, replay revokes it | Pass |

### Not yet executed (needs later sprints or the lab)

- TC-AUTH-010 (Pending mechanic never matched end to end) – S6 wiring; the filter itself is covered by TC-MAT-001.
- TC-VEH-004 – 006 (vehicle gate redirects), photo display on C-17 / M-10 – Flutter app (S3 app part).
- TC-FILE-004 at the storage level: covered by the document service (only it reaches the store; mechanics never receive content). The A-04 path itself is S4.
- TC-DOC-013, TC-NET-004, TC-SIEM-002 (firewall form), TC-SIEM-006 (log source silent) – lab (S1A). TC-DOC-015 – 016 – S4 / S4A; TC-DOC-017 – 018 – retention jobs.
- TC-AUTH-013, 017, TC-LOC-* – Flutter app (not started). Flutter 3.50.3 and the Android SDK are installed; the app runs on a real Android phone over USB.
- Real Firebase project (phone, Google, Apple) – verifier tested with locally signed tokens only; Apple sign-in on iOS needs an Apple Developer account.
- TC-NET-*, TC-SIEM-*, TC-RVB-*, TC-AVL-*, TC-DOC-*, TC-AIV-* – lab and M11 sprints.

## Change record of 2026-12-11 (S3)

Every file added or changed in this step (not yet committed).

| File | Change | Why |
|---|---|---|
| `docs/PROGRESS.md` | Open items 2 and 6 closed; items 9 and 10 added; S3 rows in the sprint, requirement, control and test tables; this record | Progress tracking |
| `docs/DECISIONS.md` | IMP-19 – IMP-23 added (Proposed); team open items updated | Choices the register does not fix |
| `docs/ENGINEERING_ASSESSMENT.md` | Dated update section added; the 10 Dec text is kept as written | Several start-of-project statements are no longer true |
| `README.md` | Docker "%" workaround removed; Garage, ClamAV and test-database first-start steps; S3 status | Folder renamed; new services |
| `infra/docker-compose.dev.yml` | Garage (S3 API) and ClamAV (`clamav` profile) services and volumes | TD-02, TD-14 |
| `infra/garage/garage.toml`, `infra/garage/init.sh` | **New.** Dev-only Garage configuration; one-time layout, key and bucket setup | IMP-23 |
| `.github/workflows/ci.yml` | Starts Garage and ClamAV and waits for clamd before the tests; `FILE_LINK_SECRET` | Tests use the real services (CI passed on `21beb11`) |
| `backend/package.json`, `package-lock.json` | `sharp` 0.35.6, `@aws-sdk/client-s3` 3.1189.0 (exact versions) | Re-encoding photos; S3 API |
| `backend/.env.example` (and the local, uncommitted `.env`) | Storage, file-link and scanner settings | New configuration |
| `backend/src/config/env.ts` | `STORAGE_DRIVER`, `S3_*`, `FILE_LINK_SECRET`, `MALWARE_SCANNER`, `CLAMD_*`; memory store and dev scanner refused in production | Fail-safe configuration (SEC-23) |
| `backend/src/config/business.ts` | `vehicles` and `photos` values | RC-03, IMP-20, IMP-21 |
| `backend/src/config/vehicle-catalogue.ts` | **New.** Fixed make/model list | OQ-17, IMP-19 |
| `backend/src/shared/errors.ts` | Codes `FILE_TOO_LARGE`, `UNSUPPORTED_FILE_TYPE`, `UPLOAD_REJECTED`, `UPLOAD_UNAVAILABLE`, `VEHICLE_LIMIT`, `VEHICLE_IN_USE` (AR/EN) | New error cases |
| `backend/src/shared/storage.ts` | **New.** Storage adapter (S3 API; in-memory for dev/tests) | S3 task 1, TD-02 |
| `backend/src/shared/scanner.ts` | **New.** clamd client; dev scanner | TD-14, OQ-31 |
| `backend/src/modules/files/photo-pipeline.ts`, `access.ts`, `routes.ts` | **New.** Photo pipeline, access policy and user-bound links, `GET /v1/files/:token` | S3 tasks 1, 2, 8 – 10 |
| `backend/src/modules/vehicles/routes.ts` | **New.** `/v1/vehicles` (catalogue, list, add, edit, remove) | F-03 |
| `backend/src/modules/users/routes.ts` | `PATCH /v1/me`, `PUT`/`DELETE /v1/me/photo`, `GET /v1/me/privacy`; `GET /v1/me` adds `photoUrl`, `vehicleCount` | F-02, S3 task 6, BR-10 |
| `backend/src/app.ts` | Wires the new routers; storage and scanner can be injected | Tests |
| `backend/tests/setup-env.ts` | Test settings for Garage, clamd and file links | Tests |
| `backend/tests/unit/otp-and-logging.test.ts` | Closes Redis after the suite | Defect: Jest did not exit |
| `backend/tests/helpers/images.ts`, `tests/unit/files.test.ts`, `tests/integration/profile-vehicles.test.ts` | **New.** Synthetic images and the S3 tests (16 + 27) | S3 test cases |

Local environment (not in the repository): Compose project now `fenak-dev`; `fenak_test` database created; both databases migrated; dev database seeded (open item 10).

## Change record of 2026-12-11 (S3A)

| File | Change | Why |
|---|---|---|
| `document-service/` | **New** service: `src/` (config, inspect, keys, scanner, storage, repo, alerts, app, server), `sql/schema.sql`, tests (32), `Dockerfile`, `package.json` (exact versions) | S3A tasks 1 – 8 |
| `backend/src/shared/document-client.ts` | **New.** mTLS client used by S4 and retention jobs | PRO-14 |
| `backend/src/config/env.ts` | `DOCUMENT_SERVICE_URL` and certificate paths; https and certificates required together | Fail-safe configuration |
| `backend/.env.example` (and the local `.env`) | Document service URL and certificate paths | New configuration |
| `backend/src/shared/errors.ts` | `DOCUMENT_INTEGRITY_FAILED` (AR/EN) | SD-24 message on A-04 |
| `backend/tests/setup-env.ts`, `tests/integration/document-service.test.ts` | Settings and 4 tests against the container | End to end |
| `infra/docker-compose.dev.yml` | `garage-docs` on the internal `storage-zone` network, `openbao`, `document-service` (profile `docs`), networks | MVP Storage zone, TD-16 |
| `infra/garage/garage-docs.toml`, `infra/openbao/config.hcl` | **New** dev configurations | Same |
| `infra/document-service/init.sh`, `docker.env` | **New.** One-time setup (database role and schema, document bucket, OpenBao init/unseal/key/policy/token); container settings | Same |
| `infra/dev-certs/make-certs.sh` | **New.** Dev CA and certificates (server, API client, two negative-test clients) | PRO-14 locally; step-ca in the lab |
| `.gitignore` | Generated certificates and dev secrets ignored | SEC-23 |
| `.github/workflows/ci.yml` | One job running the compose stack and both test suites and dependency gates | Same stack as developers (CI passed on `ed06468`) |
| `docs/runbooks/document-security.md` | **New.** Pipeline order, SD-24 procedure, key handling, backups, signature updates, alert rules | S3A Definition of Done |
| `docs/DECISIONS.md` | IMP-24 – IMP-29 | Choices the register does not fix |
| `docs/PROGRESS.md`, `README.md` | S3A status, evidence and setup | Tracking |

