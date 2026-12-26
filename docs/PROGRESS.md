# Implementation progress and traceability record

Statuses: **Not Started** · **In Progress** · **Implemented** (code exists, not fully verified) · **Tested** (behaviour verified by executed tests listed below) · **Blocked**.
A feature is complete only when it is **Tested**. Test IDs are the original IDs from `docs/spec/Test_scenarios.md`.

Last updated: 2026-12-12 (team decisions, local Docker stack, Proof-of-Concept flows, re-plan – see the sprint board below and the change record at the end). Earlier: 2026-12-11 (S3, S3A).

## Open items (blocking or pending) – check this list first

| # | Item | Needed for | Owner | Status |
|---|---|---|---|---|
| 1 | CI on the new stack (Node 24, `npm run up` / `npm test` / `npm run smoke` in GitHub Actions): **passed** on `0ea1c50` (2026-12-12) | Definition of Done, SEC-30 | – | Done |
| 2 | Android SDK for Flutter installed 2026-12-11; real phone over USB | Mobile sprints | Developer machine | Done |
| 3 | Replace the placeholder EGP price ranges of the 10 service types (`backend/prisma/seed.ts`) | C-02 / C-04 estimates (RC-10, RC-14) | **Shaimaa** | Open (placeholders until then) |
| 4 | Firebase project: phone auth with **test numbers**, SMS region **Egypt only**, Google sign-in, **App Check**, **budget alert**, FCM. For the demo: project ID, Web API key and two test numbers with their codes into `.env` (see `docs/DEMO.md`) – **needed by 15 Dec** | Real phone OTP in the 17 Dec demo (IMP-33), IMP-18 | **Aml** | Open |
| 5 | ~~Apple Developer account~~ – not needed: Android only, no Sign in with Apple (IMP-34). The team updates US-054 and FR-AUTH-08 in the SRS / register PDF to "Google only" | Register consistency | Team | Open (PDF edit) |
| 6 | Docker Compose and the "%" folder name | Local development | – | Done |
| 7 | Proposed items in `docs/DECISIONS.md`: all confirmed on 2026-12-12 except IMP-19 | Decision log | Team | Done |
| 8 | Supervisor approval of the register (final, 11 Dec 2026), legal checks L-01 – L-22, rules of engagement (SEC-68) signed. Restrictive defaults stay until the written legal answers are shared | S1A, S1B, any real user | Team | Done |
| 9 | Review the expanded vehicle list `docs/proposals/vehicle-catalogue-IMP-19.md` (not merged yet) | IMP-19 | Team | Open |
| 10 | Old local Docker data: projects `fenak` (volume `fenak_pgdata`, 11 Dec) and `fenak-dev` (containers and volumes) are replaced by the new project `fenak-local`. Remove them when nothing in them is needed (`docker compose -p fenak-dev down -v`, `docker volume rm fenak_pgdata …`) | Local development | Developer machine | Open |
| 11 | S3A choices IMP-24 – IMP-29 | S3A sign-off | Team | Done (confirmed, additions built) |
| 12 | Lab parts of S3A: Storage-zone firewall rules and alerts (TC-DOC-013, TC-NET-004, TC-SIEM-002), Wazuh rules, ClamAV signature mirror (TD-20), step-ca, backup tooling (GAP-39) | S3A lab completion | Team | Open (after S1A, Jan 2027) |
| 13 | Test-data register (SEC-67): add the synthetic images used by the AI worker tests and the demo seed (`ai-worker/tests`, `backend/prisma/seed.ts`, `backend/scripts/smoke.ts`) | SEC-67 | **Sara** | Open |
| 14 | Dependency advisories accepted (IMP-14) – review by **2027-01-31** | SEC-30 | **Rana** | Open |
| 15 | Lab host (Proxmox) ready by **2027-01-10**; S1A complete by **2027-01-31**. Key custodians: Rana and Shaimaa (IMP-28) | S1A | Whole team | Open |
| 16 | Alignment with the Master Prompt (`docs/ALIGNMENT_AUDIT.md`): owner accepts the report | Start of app work | Owner | Done (accepted 2026-12-12) |
| 17 | AL-07 default vehicle for C-12 (INC-09): **decided** – schema flag by a new migration in S3 | S3 / S8 | Owner | Decided (build in S3) |
| 18 | AL-11 app work in parallel with the Milestone 7 / 8 report (demo stays on tag `milestone-6-demo`) | Phase 4 timing | Team | Open |
| 19 | IMP-37 (Flutter libraries) and IMP-39 (React web stack) accepted by the owner 2026-12-13; IMP-38 Withdrawn | S2 | Owner | Done |
| 20 | `gh auth login` (pull requests); Android phone (Galaxy A17) visible to `adb` – done 2026-12-12 | Quality gate | Owner | Done |
| 21 | Look approval of the design system (style guide, G-01, G-05, C-01 in Arabic and English; `mobile/docs/screenshots/design-approval/`), green launcher icon and splash | Before S2 | Owner | Done (2026-12-12, PR #2) |
| 22 | Server refusal of a selfie upload without the separate selfie consent (RC-04, IMP-40) | S4 | Owner | Done (owner decision 2026-12-15) |
| 23 | Optional experience proof (RC-04) is **PDF only** (IMP-25), so the app needs a file picker (e.g. `file_picker`), a library not in IMP-37. Until approved, M-02 offers ID / licence / selfie only; the API and A-04 already handle the PDF | S4 | Owner | Closed 2026-12-26: `file_picker` approved by the owner; M-02 offers "Choose PDF file" (PDF only, refused on the phone over 10 MB or when not a PDF; the server checks again) |

## Sprint board – work in execution order (re-ordered 2026-12-12)

Deadlines: Milestone 6 (initial design, Proof of Concept, work division) internal **17 Dec 2026**; Milestone 7
(draft final report) **24 Dec**; Milestone 8 (presentation and Part 1 defense) **Mon 28 Dec**. Lab host by
**2027-01-10**, S1A complete by **2027-01-31**. Until the lab exists everything runs locally in Docker; no
Internet deployment; attack and load tests only in the isolated lab. Sprint IDs and contents are those of
`docs/spec/Implementation.md` §5.2; only the order of execution changed: the backend part of several sprints
was pulled forward as a Proof of Concept, and the lab and all app screens move after the defense.

### Phase 1 – Proof of Concept, done by 17 Dec 2026

| # | Sprint | Status | Done (evidence) | Left in this sprint → phase |
|---|---|---|---|---|
| 1 | **S0** Decision closure & foundations | **Done** | Register approved; decisions confirmed 2026-12-12 (`docs/DECISIONS.md`); ERD and migrations; one-command Docker stack (IMP-30); Node 24 (IMP-31); CI on the same containers (passed on `0ea1c50`); PR checklist | Figma screens (team) → 4 |
| 2 | **S1** Matching PoC | **Tested** | WeightedScore / NearestFirst strategies, tuning report script; reused by S6 | Supervisor review of the tuning report |
| 3 | **S1B** AI PoC | **PoC Tested** | `ai-worker/` FastAPI + OpenCV: blur, glare, exposure on synthetic images, advisory (IMP-32); 5 tests | Evaluation on a registered dataset (GAP-32) → S4A |
| 4 | **S2** Authentication, roles, consent | **Backend Tested** | Register, login, Google sign-in + one-time phone OTP, reset, refresh rotation, admin TOTP + cookies + CSRF, SD-06 limits; Apple removed (IMP-34); recovery codes and MFA reset (IMP-08); duplicate-cookie refusal (IMP-15) | Real Firebase OTP (Aml's keys, by 15 Dec) → 1; edge/VPN → 3. **App screens (2026-12-13, branch `phase-01-s2-auth-shell`):** Flutter G-01 – G-06, role gate, C-17 / M-10 with DEV OTP; React A-01 (password + TOTP / recovery code) and A-02 shell |
| 5 | **S3** Profiles, vehicles, file storage | **Tested (backend + app screens, 2026-12-15)** | Profile, privacy section, vehicles, photo pipeline, Garage storage, user-bound links | IMP-19 vehicle list review. **App (2026-12-15, branch `phase-02-s3-vehicles`):** C-15, C-16 (+ gate), photo and phone change on C-17 / M-10; default vehicle (AL-07) |
| 6 | **S3A** Secure document intake | **Service Tested (Docker form)** | Document service: mTLS, ClamAV, SHA-256, AES-256-GCM with OpenBao, isolated store, integrity blocking, alerts; + IMP-24, 25, 27, 29 and the AI step; 37 tests | Lab parts (firewall rules, Wazuh, ClamAV mirror, step-ca, backups) → 3 |
| 7 | **S4** Mechanic onboarding & admin verification | **PoC backend (smoke)** | Document upload through M11 with AI findings, submit for review, A-03 queue, A-04 review, admin document viewer, approve (checklist) / reject (reason), audit, real-time notice | Resubmission limits, push, user list/search (US-043), screens M-01/M-02, A-02 – A-04 → 4 |
| 8 | **S5 / S6** Requests, matching, booking | **PoC backend (smoke)** | Service types, routine request, ranked results (0.3/0.4/0.3; 5 → 10 → 20 km), customer choice, offer with 3-min time-out (BullMQ), atomic accept, decline | Expertise/availability editing, scheduled requests, request photos, maps (F-22), C-06 profile, cancellation → 4 |
| 9 | **S8** Roadside emergency | **PoC backend (smoke)** | 3 nearest opted-in mechanics alerted over Socket.IO, 90-s rounds 5/10/20 km, first accept wins, one open emergency per customer | Lifecycle after acceptance (with S7), emergency rate policy (OQ-26) → 4 |
| 10 | **S11** Spare-parts marketplace | **PoC backend (smoke)** | Vendor and Listing entities, seeded catalogue, parts filtered by the customer's car, Verified vendors only | Vendor sign-up, documents, A-08, vendor portal V-01 – V-07 → 4 |
| 11 | **S7** Status tracking & real-time | **Started** | Socket.IO hub, authenticated per-user rooms, events through Redis (replica-safe, OQ-27) | Status steps after Accepted, FCM, location rules, history → 4 |

Test evidence for phase 1 (2026-12-12): `npm test` API 143/143, document service 37/37, AI worker 5/5;
`npm run smoke` 47/47; CI passed on `0ea1c50`.

### Phase 2 – 13 – 28 Dec 2026: no new features

| Dates | Work |
|---|---|
| 13 – 17 Dec | Real Firebase OTP once Aml's keys arrive (15 Dec); team rehearsal of `docs/DEMO.md` from a fresh clone; Milestone 6 package (demo, `docs/ARCHITECTURE.md`, work division) |
| 18 – 23 Dec | Fixes from the rehearsal and documentation only; draft report; IMP-19 merge if approved |
| 24 Dec | Milestone 7: draft final report to the supervisor |
| 24 – 27 Dec | Presentation and rehearsals, fixes only |
| 28 Dec | Milestone 8: final presentation and Part 1 defense |

### Phase 3 – January 2027: lab and platform

| # | Sprint / task | Depends on | Notes |
|---|---|---|---|
| 12 | **S1A** Network & monitoring lab | Lab host (10 Jan) | Zones, firewall, VPN-only management, NGINX edge, IDS, Wazuh, Prometheus/Grafana; done by 31 Jan. Key custodians Rana and Shaimaa |
| 13 | S2 / S3A **lab parts** | S1A | API behind the edge, Storage-zone firewall and alerts, step-ca, ClamAV mirror (TD-20), backups (GAP-39) |
| 14 | **Express 5 migration** (IMP-10) | – | January, before new feature work |
| 15 | IMP-14 dependency-advisory review | – | Rana, by 31 Jan |

### Phase 4 – February 2027 onward: remaining sprints, in dependency order

> **2026-12-12:** the owner asked to start the client apps now, in the Master Prompt §13 sprint order (`docs/ALIGNMENT_AUDIT.md` §H). Team confirmation is open item 18 (AL-11). The demo stays on tag `milestone-6-demo`.

| # | Sprint | What remains |
|---|---|---|
| 16 | S2 / S3 app screens | Flutter shell G-01 – G-06 (RTL, secure storage, FCM), C-15 – C-17, M-10; React admin A-01 |
| 17 | S4 completion | **Done 2026-12-15** (`phase-03-s4-verification`): M-01, M-02, A-02 – A-04, RC-04 resubmission / lock / history, US-043. Open: item 23; push on a decision with FCM (S7) |
| 18 | **S4A** AI verification integration | Evaluation on a registered dataset, OCR and perceptual hash, findings on A-04 (advisory) |
| 19 | S5 / S6 completion | Expertise and availability, scheduled requests, request photos, maps (F-22), booking screens |
| 20 | **S7** completion | Status lifecycle after Accepted, FCM push, location rules, service record |
| 21 | S8 completion | Emergency lifecycle, emergency rate policy (OQ-26) |
| 22 | **S8A** availability under DoS (lab) | Three replicas, NGINX limits, experiments; login p95 for IMP-02 |
| 23 | **S9** MVP hardening + Red vs Blue round 1 | MVP sign-off |
| 24 | **S10** chat, ratings, history; **S10A** payments core | Paymob **test mode only** |
| 25 | **S11** completion, **S11A** vendor orders and ratings, **S11B** payouts and refunds | Revision 4 order statuses |
| 26 | **S12** reporting and admin user management | |
| 27 | **S13** final hardening, UAT, Red vs Blue round 2 | Final product |

**No longer fits before the defense** (moved to phases 3 – 4): every app screen (Flutter apps, React admin
web, vendor portal) – the demo uses API calls and the smoke test; S1A and every lab-only test (firewall, IDS,
Wazuh rules, TC-NET, TC-SIEM-002, availability); S4A evaluation; S7 lifecycle after Accepted, FCM and chat;
S8A; S9; S10/S10A payments; S11 vendor sign-up and portal, S11A orders; S12; S13; Express 5.

## Requirement status (implemented so far)

| Requirement | Status | Implementation | Verified by |
|---|---|---|---|
| FR-AUTH-01, 02 (registration, server validation) | Tested (API) | `backend/src/modules/auth/routes.ts` | TC-AUTH-001 – 009, TC-SEC-013 |
| FR-AUTH-03 (bcrypt + JWT login, generic error) | Tested (API) | `auth/routes.ts`, `auth/tokens.ts`, `auth/password.ts` | TC-AUTH-011, 012, TC-SEC-002 – 005 |
| FR-AUTH-04 (role-based routing) | Tested (API hint) | `next` field in login/register responses | TC-AUTH-002, 009, 014 |
| FR-AUTH-06 (logout) | Tested (API) | `/v1/auth/logout` | TC-AUTH-018/019 (API part), TC-SEC-026 |
| RC-01 / SD-02 Google sign-in (customers only; Apple removed, IMP-34) + one-time phone OTP | Tested (API) | `/v1/auth/social`, `/v1/auth/phone/verify` | `register-decisions.test.ts` (7 tests) |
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
| **S4 PoC:** F-04, F-05, F-19 (A-03, A-04), RC-04 (required documents, checklist, rejection reason), BR-31 / SEC-55 (AI advisory) | Smoke-tested (API) | `modules/mechanic/routes.ts`, `modules/admin/routes.ts`, `shared/document-client.ts` | `npm run smoke` section 2 (upload, EICAR refused, submit, queue, viewer, approve, non-admin refused); TC-VER-* / TC-ADM-* formal runs after the defense |
| **S4 completion:** RC-04 (licence or ID pair + selfie, 7-item checklist, fixed reasons, failed documents, 3 resubmissions, tampering / duplicate lock + unlock), GAP-10 history, selfie consent, US-043 | Tested (API, app, web) | `modules/mechanic/routes.ts`, `modules/admin/routes.ts`, migration `20261216120000_verification_rc04`; `mobile/lib/features/mechanic/`, `features/gates/`; `web/admin/src/pages/` | `s4-verification.test.ts` (13), smoke section 7 (12 checks), `verification_s4_test.dart` (7), `Verification.test.tsx` (9), `e2e/verification.spec.ts`; TC-VER-001, 003, 007, 009 (app part) |
| **S5 / S6 PoC:** F-07 request creation, F-08 matching (0.3/0.4/0.3, 5/10/20 km, top 5), F-09 selection, offer time-out 3 min, atomic accept | Smoke-tested (API) | `modules/requests/service.ts`, `routes.ts`, `service-types.ts`, `worker.ts` | `npm run smoke` section 3 (ranked list without phone/documents, idempotency, accept, exact location only after accept) |
| **S8 PoC:** F-10 emergency, RC-09 (3 nearest opted-in, 90-s rounds 5/10/20 km), one open emergency per customer, first accept wins | Smoke-tested (API) | `modules/requests/service.ts` (`createEmergency`, `runDispatchRound`), `modules/realtime/hub.ts` | `npm run smoke` section 4 (alerts over Socket.IO, non-opted-in and far mechanics not alerted, concurrent accept → exactly one winner) |
| **S11 PoC:** F-11 parts filtered by vehicle, BR-V2 (Verified vendors only) | Smoke-tested (API) | `modules/parts/routes.ts`, migration `20261212120000_…` | `npm run smoke` section 5 |
| IMP-08 recovery codes, Super-admin MFA reset; IMP-15 malformed / duplicate cookies | Tested (API) | `auth/mfa-recovery.ts`, `admin/routes.ts`, `shared/cookies.ts` | `team-decisions-2026-12-12.test.ts` (6 tests) |
| IMP-34 Google only (Apple refused) | Tested (API) | `auth/otp.ts`, enum migration | `register-decisions.test.ts`, `otp-and-logging.test.ts` |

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
| SEC-14 parameterised queries + least-privileged role | **Tested (local stack)** | Prisma only; API runs as `fenak_app` (no DDL, no TRUNCATE, append-only tables insert/read only; `infra/postgres/app-grants.sql`) | Verified 2026-12-12: DDL, TRUNCATE, audit DELETE and history UPDATE refused |
| SEC-48 TLS to PostgreSQL | **Tested (local stack)** | `ssl=on` with the dev CA, `hostnossl … reject`, clients verify the server certificate | Verified 2026-12-12: API session TLS 1.3, plain-text connection refused |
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

Environment: Windows 11, Node 24.19. Runs on 2026-12-10: PostgreSQL 16 (embedded binaries, UTF-8) + in-memory Redis stand-in (IMP-01). Runs from 2026-12-11: **Docker PostgreSQL 16 + Redis 7** (old `infra/docker-compose.dev.yml`). Runs from 2026-12-12: **inside the one-command stack** (`compose.yaml`, Node 24 containers, PostgreSQL over TLS as `fenak_app`); CI runs the same.

| Date | Suite | Result | Test IDs |
|---|---|---|---|
| 2026-12-10 | `tests/unit/matching.test.ts` | 23 / 23 pass | TC-MAT-001 – 013, 018, 019 (scoring part); TC-RSA-015, 017 (selection) |
| 2026-12-12 | `npm test` in the stack: API (8 suites) | **143 / 143 pass** | all earlier IDs + IMP-08, IMP-15, IMP-34 tests |
| 2026-12-12 | `npm test` in the stack: document service | **37 / 37 pass** | TC-DOC-*, TC-SIEM-* as before + IMP-24, 25, 27, 29, AI step |
| 2026-12-12 | `npm test` after the AI-worker start-up fix: API / document service / AI worker | **143 / 143, 38 / 38, 5 / 5**; smoke **48 / 48**; document service restarted healthy with the AI worker stopped | conflict 3, SEC-55, IMP-32, TC-DOC-014 |
| 2026-12-12 | `npm test` in the stack: AI worker (unittest) | **5 / 5 pass** | IMP-32 checks on synthetic images |
| 2026-12-12 | `npm run smoke` (five flows through NGINX) | **47 / 47 checks pass** (run several times) | S2, S4, S5/S6, S8, S11 PoC |
| 2026-12-12 | Database hardening checks | `fenak_app` refused DDL, TRUNCATE, audit DELETE, history UPDATE; TLS 1.3 session; plain-text connection refused | SEC-14, SEC-48 |
| 2026-12-12 | CI (GitHub Actions, `0ea1c50`) | **passed** | same commands as above |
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
- Real Firebase project (phone OTP with test numbers, Google) – verifier tested with locally signed tokens only; real phone OTP waits for Aml's project keys (open item 4). Apple is not used (IMP-34).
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


## Change record of 2026-12-12 (team decisions, Docker stack, PoC flows)

| Area | Change | Evidence |
|---|---|---|
| Decisions | All J.1 items recorded as Confirmed with owners; new IMP-30 – IMP-36; team-decision table (deadlines, lab dates, register approval, legal checks, SEC-68, owners, Group 6) | `docs/DECISIONS.md` |
| Docker (IMP-01, IMP-30) | No-Docker fallback removed (`scripts/local-postgres.ts`, `embedded-postgres`, `memory://` Redis and `ioredis-mock`). One `compose.yaml`: NGINX (only published port, 127.0.0.1), API, BullMQ worker, document service, AI worker, PostgreSQL (TLS), Redis (password), Garage, garage-docs, ClamAV, OpenBao (persistent, auto-unsealed with the dev share); networks edge / app / data / storage-zone / management / updates; non-root, read-only where possible, health checks, pinned versions, named volumes; one-shot `prepare` / `bootstrap` / `migrate`; `.env` generated from `.env.example`; root scripts `up`, `down`, `reset`, `test`, `smoke`, `logs`, `demo:totp` | `npm run up` from empty volumes: all 11 services healthy |
| Node 24 (IMP-31) | Dockerfiles `node:24.24.0-alpine`, `.nvmrc`, `engines`, CI, `@types/node` 24 | images built |
| Apple removed (IMP-34) | `AuthProvider` enum without APPLE (migration refuses if any APPLE account exists), verifier, messages and tests; Apple tokens are refused | tests + smoke |
| PoC flows (IMP-35) | Mechanic documents and verification, admin queue/review/viewer/decision, routine requests + matching + offers, emergency rounds (BullMQ) + Socket.IO hub, parts listing (Vendor, Listing), service-types endpoint, synthetic demo seed | `npm run smoke`: 47/47 checks passed |
| B2 additions | IMP-24 SAN pin, IMP-25 retake warning, IMP-27 Super-admin restore + audit + re-upload notice, IMP-29 hourly alert, IMP-08 recovery codes + MFA reset, IMP-15 malformed/duplicate cookies (duplicates now fail closed) | document-service and backend tests |
| AI worker (IMP-32) | `ai-worker/` FastAPI + OpenCV, synthetic test images | 5/5 unittest |
| Tests in the stack | `npm test` on 2026-12-12: **API 143/143** (8 suites, incl. 6 new IMP-08 / IMP-15 tests), **document service 37/37** (incl. IMP-24/25/27/29 and AI tests), **AI worker 5/5**. One flaky test fixed (fixed-window rate limit crossing a minute boundary). `npm run smoke`: **47/47** | `npm test`, `npm run smoke` |
| Docs | `README.md` "Run locally", `docs/DEMO.md`, `docs/ARCHITECTURE.md`, IMP-19 proposal, TD-02 = Garage in every doc (IMP-23) | – |

## Change record of 2026-12-12 (alignment with the Master Prompt)

| Field | Value |
|---|---|
| Sprint | – (planning; before S2 client work) |
| Requirement IDs | TD-03, TD-04, IA-01, IA-02, RC-02, INC-09 / OQ-01, M12, NFR-010 |
| What | Audit of the repository and the Step 0 app plan against `FENAK — MASTER IMPLEMENTATION PROMPT`: 21 findings (AL-01 – AL-21) with resolutions. Owner decisions: the new Figma file is the visual reference; Provider + Drift per TD-04; React Vendor Portal (IMP-38 Withdrawn); customer tabs per IA-01 |
| Files | new `docs/ALIGNMENT_AUDIT.md`, new `web/docs/screen-map.md`, `mobile/docs/step0-plan.md`, `mobile/docs/screen-map.md`, `docs/DECISIONS.md` (IMP-37 – 39, references), `Handoff.md`, `docs/ARCHITECTURE.md`, `README.md`, this file |
| Code / API / screens | none (documentation only) |
| Tests run | none needed (no code changed). `milestone-6-demo` still → `c8b2237`; routes checked against `backend/src` |
| Limitations | No client code yet: every screen is Not Started. Open items 16 – 20 |

## Change record of 2026-12-12 (design system for the look approval)

- New Flutter app in `mobile/` (Android, Provider MVVM per TD-04, Arabic default and RTL).
- Tokens from Figma `8LRJr1CFforcN0jiD9GtHL`; Cairo and Inter bundled (OFL, real weights 400 / 600 / 700).
- Shared widgets in `mobile/lib/core/widgets/`; style guide, G-01, G-05 (client validation only) and C-01 (IA-01 tabs, labelled not-live map, emergency confirmation) in both languages.
- Tests: 18 unit and widget tests (RTL / LTR, emergency confirm and cancel, 48 px tap targets, 1.5x text, dialog labels never cut off at 1.0 / 1.3 / 1.6x), 8 golden images (Windows only, tag `golden`). CI job `mobile`: format, analyze, tests.
- Phone run (Galaxy A17) found and fixed: English letter spacing (now 0, also protects Arabic joins), cut-off service-tile titles, cut-off emergency-dialog button, Arabic distance unit.
- Android build: Gradle wrapper uses the `bin` distribution; Gradle heap capped at 2 GB for 16 GB laptops; NDK 28.2 installed on the developer machine.
- No backend change. Waiting for the owner's look approval before S2.

## Change record of 2026-12-13 (S2 app screens)

- Owner decisions: IMP-37 and IMP-39 accepted; design-system look, green launcher icon and splash approved (PR #2 merged as `db8d8e5`).
- **Flutter** (`mobile/`): API client (dio; `x-lang`, `x-app-version`, `x-device-id`; single-flight refresh with rotated tokens; server error codes and localised messages; 426 update screen), tokens and language in secure storage (TD-04), session and go_router role gate (IA-01: customer C-01 or the C-16 gate without a car, INC-09; pending or rejected mechanic one gated screen; verified mechanic three tabs). G-02 welcome, G-03 consent + G-04 registration (customer / mechanic, 18+, notice `2026-12-v1`), G-05 login, G-06 reset (IA-02), one-time phone OTP for Google customers (SD-02), C-17 / M-10 (profile, name, language, privacy notices, logout).
- DEV OTP only (fixed code `123456`, no SMS) and a simulated Google identity; real Firebase stays on hold. App version set to 1.0.0 so the server's `MIN_APP_VERSION` accepts it. C-16 (S3) and M-01 / M-02 uploads (S4) are gated placeholders.
- **React** (`web/`): npm workspaces; `packages/ui` (Emerald tokens, MUI theme with RTL, fonts, admin API client with HttpOnly cookies + CSRF header + single renewal); `admin` A-01 login (password, then authenticator code or recovery code) and A-02 dashboard shell (IA-01 sidebar, counts from the server). CI job `web`.
- Tests: Flutter 48 unit / widget tests (API client, role gate, end-to-end flows on a fake API with the server's contracts) + 8 goldens; opt-in live check against the stack 5 / 5 (`flutter test --tags live --dart-define=LIVE_API=http://127.0.0.1:8080`). Web: Vitest 12 (7 API client, 5 screens), Playwright 2 (Arabic RTL, English LTR). Manual real-stack check of A-01 / A-02 with the real TOTP: cookies HttpOnly + Secure + SameSite=Strict, nothing in `localStorage`, session restored after reload, logout clears the cookies (`web/docs/screenshots/s2/`).
- No backend change. Smoke unchanged.


## Change record of 2026-12-13 (lab hardware request)

- New `docs/LAB_HARDWARE_REQUEST.md` for University IT: three options (one 32 GB Proxmox host, VMs on the university platform, or two isolated 16 GB PCs), the slim lab budget of decision 7 updated to the repository (Garage instead of MinIO, two Kali, combined Management and Monitoring machines; ≈ 28 GB all on), staging, SEC-68 isolation rules and questions for IT. No code change.

## Change record of 2026-12-15 (S2 phone check)

- S2 screens run on the Galaxy A17 against the local stack (DEV OTP): G-01, G-02, G-04 role / details / errors, G-03 consent, code step (wrong and right code), C-16 gate, logout, G-05 error, verified mechanic tabs, M-10 account (edit name, language AR ↔ EN, privacy, logout confirmation), G-06 reset to the end. Screenshots in `mobile/docs/screenshots/s2/`.
- Found and fixed: (1) a failed login wiped the phone and password fields on screen while the app kept the old values, because the error banner was inserted above the form; the banner now keeps its place on every form (login, phone check, registration, reset, edit name), with a regression test. (2) The privacy-notice version showed reversed in Arabic ("v1-12-2026") on the consent step and the account screen; now isolated left-to-right, tests updated to check it. (3) The password rule was cut off as a hint inside the field; now shown in full under it.
- Tests: 48 + 8 goldens pass; analyze clean. No backend change.

## Change record of 2026-12-15 (S3 vehicles, photo, phone change)

- **Backend:** default vehicle (AL-07, owner decision 2026-12-12). New migration `20261215120000_default_vehicle`: column `isDefault`, the oldest live car of each customer set as default, and a partial unique index (`vehicles_one_default_per_owner`) so the database itself allows only one default per customer. The first car is the default; `PUT /v1/vehicles/:id/default` switches it (allowed while a request is open, since the car itself does not change); removing the default promotes the oldest remaining car. Changes for one customer are serialised with a row lock on the user. Existing endpoints unchanged apart from the extra `isDefault` field; `fenak_app` grants unchanged. 7 new Jest tests (150/150), smoke section 6 (51/51).
- **Flutter:** C-16 car form (make → model → year from the server list; a new make clears the model) used both as the gate after registration and for add / edit (edit sends only changed fields). C-15 My cars: default badge, make default, edit, remove with confirmation (the server's VEHICLE_IN_USE message when a request is open), add disabled at 5; removing the last car returns to the gate. C-17 / M-10: profile photo from camera or gallery (`image_picker`, IMP-37; shrunk to 1024 px before upload; shown through the user-bound link with the bearer token; remove), phone change with the current password and a DEV code to the new number.
- Found and fixed while building: the router listened to every session change, so reloading the profile (new name, photo or car) rebuilt the open pages and the phone-change page could not close; it now listens only to the role-gate state, with a test.
- Tests: Flutter 63 + 8 goldens, analyze clean; live check against the stack 7 / 7 (new: cars, phone change).

## Change record of 2026-12-15 (S3 phone check)

- S3 screens on the Galaxy A17 against the local stack (DEV OTP), with a synthetic customer: C-16 gate (required-field errors, make → model → year from the server list), C-01 after the gate, C-15 (first car default, second car, make default, edit, remove the default → the oldest remaining car becomes default, limit of 5 with add disabled, removing the last car → back to the gate), C-17 photo (Android photo picker; the camera opens and cancelling keeps the photo; the photo loads again after an app restart; remove), phone change (wrong password refused, right password + code: the old number no longer logs in, the new one does). Screenshots in `mobile/docs/screenshots/s3/` (bars cropped, test numbers blurred; no screenshot of the phone's own gallery).
- Found and fixed: after a refused phone change (wrong password, number taken) the first step came back with empty fields while the app still held the old number and password, so a second try would have used a number the screen no longer showed. The fields now keep their text; the test checks the shown text and the body of the second try.
- Tests: Flutter 64 + 8 goldens, analyze clean. No backend change.

## Change record of 2026-12-15 (S4 completion)

- **Owner decision:** RC-04 is added beside the PoC rules (IMP-40, "additive"); old request shapes keep working and the new screens send only the RC-04 shapes.
- **Backend:** new migration `20261216120000_verification_rc04` (enum `RejectionCode`; `rejectionCode`, `failedDocTypes`, `resubmissionLocked` on `mechanic_profiles`; append-only `verification_reviews` with a no-update trigger; `fenak_app` gets no UPDATE / DELETE on it). Required set: ID front + back **or** licence, plus selfie. Reject with a fixed reason and the documents to upload again; a resubmission needs new copies of exactly those (`REUPLOAD_REQUIRED`); tampering / duplicate lock uploads and resubmission (`RESUBMISSION_LOCKED`) until `POST /v1/admin/verifications/:id/unlock` (reason, audit, security event). 7-item approval checklist; "experience proof not provided" refused when one was uploaded. Selfie consent `POST /v1/mechanic/consents/selfie`. A-04 detail returns the history. US-043 `GET /v1/admin/users` (name or local / international mobile, role, account and verification filters, 20 per page). Every decision is written in one transaction with its review row and audit entry. New error codes in `shared/errors.ts`, values in `config/business.ts`. `prisma migrate diff` against the test database: no difference.
- **Found and fixed:** the test helper never closed the real-time Redis publisher, so Jest waited after the last test ("did not exit"); `closeAll()` now closes it. CI then showed a random admin-login failure in the existing TC-SEC-039 test: the helper took the TOTP code before bcrypt ran, so near the end of a 30-s step the code expired in transit (the new S4 tests log in more often, which made it likelier). The helper now waits for the next step when under 3 s remain; the assertion and the server are unchanged.
- **Flutter:** M-01 states from the server (not sent → upload; under review; rejected with reason, note, documents to upload again and attempts left; locked; none left), reloaded when the app returns to the front. M-02: ID card or licence, camera only (front camera for the selfie, no re-encoding), a separate consent dialog before the selfie, per-document progress, failure with retry (TC-VER-003), retake hint (IMP-25), only the marked documents when resubmitting, submit behind a confirmation.
- **React admin:** sidebar layout; A-02 with the locked count; A-03 queue (oldest first, resubmission and assistant-warning marks); A-04 review (documents opened only through the document service in a viewer, advisory findings per document that never pre-select a decision, 7-item checklist, fixed-reason rejection with failed documents and the lock warning, confirmations, unlock, history); US-043 users page (search, filters, paging; a mechanic opens A-04). Account actions (A-06) stay in S9.
- **Tests:** API 163 / 163 (13 new), document service 38 / 38, AI worker 5 / 5; smoke **63 / 63** (section 7 new, sections 1 – 6 unchanged); Flutter 79 + goldens, analyze clean, live check 8 / 8 (1 new); web Vitest 8 + 14 (9 new), Playwright 3 / 3 (1 new), typecheck and build pass.
- **Open:** items 22 (server enforcement of the selfie consent) and 23 (PDF experience proof in the app needs a file-picker library).
  - 2026-12-26: item 23 closed – the app picks the experience proof as a PDF with `file_picker` (approved by the owner).

## Change record of 2026-12-15 (selfie consent enforced by the server)

- **Owner decision:** the server refuses a selfie upload without the separate selfie consent (item 22). `POST /v1/mechanic/documents?docType=SELFIE` answers 409 `SELFIE_CONSENT_REQUIRED` and stores nothing until the mechanic has agreed to the **current** notice version; consent to an older notice does not count, and `selfieConsent` in the status follows the same rule, so the app asks again. Other document types are unchanged. No migration.
- The app already asks before opening the camera, so it needed no change; its fake test server now applies the same rule.
- Tests: 1 new API test; the S4 test helpers give consent first. Smoke section 2 gives consent before its four uploads (the approved change to an existing section; its checks are unchanged), and section 7 checks the refusal.

## Change record of 2026-12-16 (Milestone 6 diagrams)

- Documentation only: no code, schema or test change.
- `docs/design/`: the ERD now covers all 23 tables (six figures, generated by `gen_erd.py`); new domain class diagrams 5c / 5d; SD-03 and the mobile class diagram include S4; the Gantt chart marks S4 as done; Figure 1 says that TLS and rate limits at the edge come with the lab.
