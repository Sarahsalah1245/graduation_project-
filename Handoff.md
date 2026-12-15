# Fenak – Project Handoff

| Item | Value |
|---|---|
| State as of | **2026-12-12** |
| Git state (checked 2026-12-12) | Branch `main`. HEAD is the commit "AI worker no longer blocks document-service start-up", tagged **`milestone-6-demo`** (run the 17 Dec demo from this tag: `git checkout milestone-6-demo`). Before it: `76436da` (freshness fix + audit), `9e3ffa1`, `8dd5099`, `0ea1c50`; CI **success** on all of them |
| Audit | `docs/HANDOFF_AUDIT.md` (2026-12-12): Firebase cost, AI-down behaviour, retention and backups, Git state, readiness, with evidence |
| Written from | Inspection of the repository; all test suites and the smoke test run inside the Docker stack on 2026-12-12; the CI result of `0ea1c50` |
| Authoritative documents | `docs/spec/Implementation.md`, `docs/spec/Security_issues.md`, `docs/spec/Test_scenarios.md`, and the Decisions Register (`docs/spec/Decisions_Register.pdf`, first in the source-of-truth order) |
| Controlling references (2026-12-12) | Owner decisions → Decisions Register → `docs/spec/` → the repository (current state) → **`FENAK — MASTER IMPLEMENTATION PROMPT`** (implementation reference, kept outside the repo). Visual reference: Figma [`8LRJr1CFforcN0jiD9GtHL`](https://www.figma.com/design/8LRJr1CFforcN0jiD9GtHL) (the older file `36Ewl2bhMWk23bcA8cIpmt` is empty). Alignment report: `docs/ALIGNMENT_AUDIT.md` (branch `alignment/master-prompt`) |

**Status words.** **Not Started** · **In Progress** · **Implemented** (code exists, not formally verified) ·
**Implemented (smoke-verified)** (works end to end in `npm run smoke`, formal test cases from
`Test_scenarios.md` not yet run) · **Tested** (verified by executed automated tests) · **Blocked**.
Planned work is labelled as planned. Anything that could not be checked is marked **Not Verified** or **Pending**.

### Audit of 2026-12-12 – read first (details in `docs/HANDOFF_AUDIT.md`)

1. **Demo data went stale after 30 minutes – fixed (commit `76436da`).** Matching ignores mechanic locations older than 30 min, and the seed stamps them at `npm run up`. A smoke run 3 hours after start-up failed 13 checks. **Fix:** `npm run smoke` now first lets the 8 seeded mechanics report their location through `PATCH /v1/mechanic/work`. The positions come from the new shared `backend/prisma/demo-data.ts`, used by both the seed and the smoke test. With locations deliberately aged 3 h, the new smoke test passed **48/48**. After the change, `npm run up` re-seeded correctly, `npm test` passed (143 + 37 + 5) and a second smoke run passed 48/48. A manual curl demo still needs the location step in `docs/DEMO.md` Flow 3.
2. **Firebase:** dev OTP (simulated, no SMS) works. The Firebase **test-number** path is **not ready**: `FIREBASE_TEST_NUMBERS` is not passed to the smoke container, and `smoke.ts` registers random phones and hard-codes one `dev-otp:` token. Real SMS is billed (Blaze) and the register allows it only for the "final demo", with a capped budget approved by the supervisor (**Pending** what counts as final demo).
3. **AI worker down – fixed (tag `milestone-6-demo`).** `compose.yaml` now waits only for the AI worker to *start* (`service_started`), not to be healthy (register conflict 3, SEC-55). New test "AI worker unreachable" in `document-service/tests/service.test.ts`: with the AI URL pointing at a closed port, an upload returns 201 with findings `unavailable`, and an admin lists and opens both documents with the original bytes. Manual check: with the AI worker stopped, `docker compose restart document-service` came back **healthy**.
4. **Retention, legal holds, backups:** only documented. `retentionDays` and the `deleteAfter` columns are unused; there are no retention jobs, no legal-hold representation and no backups. Restore has never worked from a real backup.

---

## A. Project overview

**What Fenak is.** A mobile platform for on-demand car repair, roadside assistance and spare parts in
Greater Cairo and Giza. Graduation project of Zewail City, CSAI School, Group 06CSAI.

**Problem.** Drivers struggle to find a trustworthy, available mechanic quickly, especially when stranded.
Mechanics have no channel for nearby work, and parts compatibility is guesswork. Fenak matches customers
with **verified** mechanics by location and expertise, alerts nearby mechanics in roadside emergencies, and
links parts to the customer's vehicle (`Implementation.md` §1.2).

**Users (one role per account).** Guest, Customer, Mechanic, Vendor (parts companies, Revision 4), Admin
(levels Verifier and Super-admin). **Android only; customer social sign-in is Google only** (Apple removed
on 2026-12-12, IMP-34).

**Main capabilities (planned, features F-01 – F-23):**
- registration and role-based login; profiles; vehicles
- mechanic onboarding with document verification (the admin decides; AI is advisory only)
- routine requests, matching, booking; roadside emergency
- status tracking, chat, push notifications; ratings, reports, history
- spare-parts marketplace with vendors; admin dashboard
- in-app payments through Paymob, **test mode only** (Revision 5)
- IT components MIT-01 – MIT-06: network zones and VPN, IDS/SIEM monitoring, Roadside availability under DoS, document file security, AI document verification, Red vs Blue testing.

**Current stage (verified).** A **backend Proof of Concept** running in a local one-command Docker stack.
- **Tested:** authentication (S2 backend), profiles, vehicles and photo storage (S3 backend), the document service (S3A), matching (S1) and the AI photo-quality worker PoC (S1B).
- **Implemented (smoke-verified):** the five demo flows. These are sign-up and login, mechanic documents and admin verification (S4), routine request to accept (S5/S6), roadside emergency dispatch (S8), and parts filtered by vehicle (S11).
- **Not started:** every user interface (Flutter app, React admin web, vendor portal), the network and monitoring lab (S1A), payments, retention/backups.

| Maturity level | State |
|---|---|
| Backend Proof of Concept | **Reached.** Five flows end to end through NGINX, all backend-only and driven by HTTP/Socket.IO calls |
| Functional MVP (S9) | **Not reached:** no screens, no lifecycle after Accepted, no chat, ratings, push or payments, no lab controls |
| Frontend | **Not Started:** no app code. Planned: Flutter customer + mechanic app in `mobile/` (plans in `mobile/docs/`), React admin and vendor apps in `web/admin/`, `web/vendor/` with shared `web/packages/` (plan in `web/docs/`) |
| Infrastructure / network security lab | **Not Started** (host 10 Jan 2027); Docker networks only imitate the zones |
| Final product | **Not Started** |

**Deadlines that drive the plan**

| Date | Milestone |
|---|---|
| 15 Dec 2026 | Firebase project ID, Web API key and test numbers from Aml (real phone OTP in the demo) |
| **17 Dec 2026** | Milestone 6 (internal): initial design, Proof of Concept demo, work division |
| 18 – 23 Dec | Fixes and documentation only |
| **24 Dec 2026** | Milestone 7: draft final report to the supervisor |
| **28 Dec 2026 (Mon)** | Milestone 8: final presentation and Part 1 defense |
| 10 Jan 2027 | Lab host (Proxmox) ready |
| 31 Jan 2027 | S1A complete; IMP-14 dependency review (Rana) |

---

## B. Technology stack

| Area | Technology | Status | Evidence |
|---|---|---|---|
| Backend API | Node.js **24** (`node:24.24.0-alpine`), TypeScript 5.9, Express 4.22, modular monolith (PRO-01) | **Configured, Tested** | `backend/`, `backend/Dockerfile`, `.nvmrc`, `engines >=24 <25` |
| Validation | Zod 4 (strict schemas) | Configured | `backend/src/shared/http.ts` |
| Database / ORM | PostgreSQL 16.15 over **TLS only**, Prisma 6.19; API role `fenak_app` (least privilege) | **Configured, Tested** | `backend/prisma/`, `infra/postgres/` |
| Cache / rate limits / pub-sub | Redis 7.4 (password), ioredis | **Configured** | `backend/src/shared/redis.ts`, `rate-limit.ts` |
| Background jobs | BullMQ (queues `dispatch`, `offers`) in a separate `worker` container | **Configured, smoke-verified** | `backend/src/worker.ts`, `shared/queues.ts` |
| Real-time | Socket.IO 4.8, events fanned out through Redis channel `fenak:events` | **Configured, smoke-verified** | `backend/src/modules/realtime/hub.ts`, `shared/events.ts` |
| Authentication | JWT HS256 (separate mobile/admin audiences and secrets), bcrypt, admin TOTP MFA + recovery codes, admin HttpOnly cookies + CSRF | **Tested** | `backend/src/modules/auth/` |
| Phone OTP / Google sign-in | Three different modes: (1) simulated `dev-otp:` / `dev-google:` tokens (default, no SMS); (2) Firebase **test phone numbers** (fixed codes, no SMS); (3) real SMS (billed on Blaze, not used). The server verifies Firebase ID tokens (`FirebaseOtpVerifier`) | (1) **Tested**. Verifier **Tested** with locally signed tokens. (2) **Not Verified** (no project; smoke path incomplete, see audit). (3) **Not used** | `auth/otp.ts`, `config/env.ts`, `scripts/smoke.ts` |
| Object storage | S3 API (`@aws-sdk/client-s3`) on **Garage** v2.1 (photos), separate `garage-docs` (documents) | **Configured, Tested** | `shared/storage.ts`, `infra/garage/` |
| Image processing | sharp (decode limits, re-encode, metadata removal) | **Tested** | `modules/files/photo-pipeline.ts` |
| Malware scanning | ClamAV 1.5 (clamd INSTREAM), fail closed | **Tested** | `shared/scanner.ts`, `document-service/src/scanner.ts` |
| Document service (M11 part 1) | Separate Node.js/TypeScript service, mutual TLS, AES-256-GCM | **Tested** (Docker form) | `document-service/` |
| AI worker (M11 part 2) | Python 3.12, FastAPI, OpenCV headless: blur, glare, exposure; advisory only | **Tested (PoC)** | `ai-worker/` |
| Key management | OpenBao 2.4 Transit (envelope encryption); persistent; auto-unsealed locally with one dev share | **Configured** | `infra/openbao/`, `infra/bootstrap/bootstrap.mjs` |
| Internal PKI | Dev CA made by the `prepare` container | Dev only; **step-ca planned** (TD-19) | `infra/bootstrap/prepare.sh` |
| Edge proxy | NGINX (unprivileged 1.28), only published port `127.0.0.1:8080` | **Configured** | `infra/nginx/nginx.conf` |
| Local infrastructure | Docker Compose project `fenak-local`, one command (IMP-30) | **Running** | `compose.yaml`, `scripts/stack.mjs` |
| CI | GitHub Actions, Node 24: `npm run up`, `npm test`, `npm run smoke`, dependency gate | **Passed** on `0ea1c50` | `.github/workflows/ci.yml` |
| Testing | Jest 29 + supertest (Node); unittest (Python) | Configured | `backend/jest.config.js`, `document-service/jest.config.js`, `ai-worker/tests/` |
| Logging / SIEM | pino structured logs with `securityEvent(...)` (MVP decision) | pino **Configured**; Wazuh **Planned** | `backend/src/shared/logger.ts` |
| Metrics | prom-client on a separate port; Prometheus/Grafana | Endpoint implemented; dashboards **Planned** (S1A/S8A) | `shared/metrics.ts` |
| Mobile app | Flutter (customer + mechanic, Android), MVVM with Provider + ChangeNotifier and a Drift offline queue (register TD-04); other libraries IMP-37 Proposed | **Not Started** – only plans in `mobile/docs/` | `mobile/docs/step0-plan.md`, `mobile/docs/screen-map.md` |
| Admin web / vendor portal | React + TypeScript (Vite, RTL component library, register TD-03); libraries IMP-39 Proposed. IMP-38 (vendor in Flutter web) Withdrawn | **Not Started** – only a plan in `web/docs/` | `web/docs/screen-map.md` |
| UI design | Figma `8LRJr1CFforcN0jiD9GtHL`: Emerald tokens, component library, 27 Arabic-RTL frames | **Reference** (no code yet) | `docs/ALIGNMENT_AUDIT.md` §C – D |
| Push notifications | FCM | **Planned**; only the device-token endpoint exists | `POST /v1/auth/device-tokens` |
| Payments | Paymob (test mode only) | **Not Started**; only the `PaymentMethod` enum exists | `schema.prisma` |
| Maps / geocoding | F-22 | **Not Started** | – |
| Network lab | Proxmox, OPNsense + Suricata, VPN, Wazuh, Kali | **Not Started** (host 10 Jan 2027) | – |

---

## C. System architecture (current, verified on 2026-12-12)

More diagrams and the differences from the lab are in `docs/ARCHITECTURE.md`.

```mermaid
flowchart TB
  HOST(["Developer machine<br/>127.0.0.1:8080 – only published port"])
  subgraph edge["network: edge"]
    nginx["nginx"]
  end
  subgraph app["network: app (internal)"]
    ai["ai-worker (FastAPI + OpenCV)"]
  end
  subgraph data["network: data (internal)"]
    postgres[("postgres 16 – TLS only")]
    redis[("redis 7")]
    garage[("garage – photos")]
    clamav["clamav"]
  end
  subgraph storage["network: storage-zone (internal)"]
    gdocs[("garage-docs – encrypted documents")]
  end
  subgraph mgmt["network: management (internal)"]
    openbao["openbao – Transit keys"]
  end
  api["api (Express + Socket.IO)<br/>edge + app + data"]
  worker["worker (BullMQ)<br/>app + data"]
  docsvc["document-service (mTLS)<br/>app + data + storage-zone + management"]
  HOST --> nginx --> api
  api --> postgres & redis & garage & clamav
  api -- "mTLS, client identity fenak-api" --> docsvc
  worker --> postgres & redis
  docsvc --> ai
  docsvc --> postgres & clamav
  docsvc --> gdocs
  docsvc --> openbao
```

One-shot containers run before the services:
- `prepare` (root, no network): dev CA and certificates, file ownership.
- `bootstrap`: DB roles and databases, Garage keys and buckets, OpenBao init/unseal/Transit key/policy/token.
- `migrate`: Prisma migrations, `fenak_app` grants, synthetic seed.

**Components**

| Component | Responsibility | Talks to |
|---|---|---|
| `nginx` | Edge proxy, WebSocket upgrade, body limit 21 MB, X-Forwarded-For | api |
| `api` | All business modules (auth, users, vehicles, files, mechanic, admin, requests, parts, matching), Socket.IO hub | postgres, redis, garage, clamav, document-service |
| `worker` | BullMQ jobs: emergency dispatch rounds, offer time-outs; publishes events to Redis | postgres, redis |
| `document-service` | The only component that stores or reads mechanic documents: validate → ClamAV → AI check (advisory) → SHA-256 → AES-256-GCM → isolated store; hash check and access log on every open; restore | own DB `fenak_docs`, clamav, ai-worker, openbao, garage-docs |
| `ai-worker` | Photo-quality checks (blur, glare, exposure), bearer token, JPEG ≤ 10 MB | called by document-service only |
| `garage` / `garage-docs` | Private S3 buckets: photos / document ciphertext (no published port) | api / document-service |
| `openbao` | Transit key `fenak-documents`; the service token can only encrypt/decrypt | document-service |

**Main data flows (implemented)**
1. **Photo upload** (`PUT /v1/me/photo`): size → magic bytes → ClamAV → decode limits → JPEG re-encode without EXIF/GPS → Garage.
2. **Photo read:** a 5-minute HMAC link bound to one user (`/v1/files/:token`); access is re-checked on use; every refusal returns 404.
3. **Mechanic document** (`POST /v1/mechanic/documents`): API → mTLS → document service. The service runs size → type → dimensions (ID photos under 1,000 px get a retake warning, IMP-25) → ClamAV → AI findings → SHA-256 → encrypt → `garage-docs` → access log. The API stores the AI findings.
4. **Admin review:** queue → detail with AI findings → document viewer (decrypt + hash check; a mismatch blocks the document and raises an alert, SD-24) → approve with checklist / reject with reason → audit log → `verification:decided` event.
5. **Routine request:** customer creates it → matching (0.3 distance / 0.4 expertise / 0.3 rating, `backend/src/config/business.ts`; 5 → 10 → 20 km; top 5) → customer selects → offer to that mechanic with a 3-minute BullMQ time-out → atomic accept. The exact location is shown to the mechanic only after acceptance.
6. **Emergency:** BullMQ round 1 alerts the 3 nearest opted-in mechanics within 5 km over Socket.IO. Rounds 2 and 3 follow at 10 km and 20 km after 90 s each. The first conditional accept wins; otherwise the request expires with `request:no_mechanic`.
7. **Real-time path:** `publishEvent` → Redis channel `fenak:events` → API → Socket.IO room `user:<id>`. This works with several API replicas (OQ-27).
8. **Parts:** `GET /v1/parts?vehicleId=` returns active, in-stock listings of **Verified** vendors for compatible parts (BR-V2).

**Database relationships (main):**
- `User` 1–n `Consent`, `DeviceToken`, `RefreshToken`, `Vehicle`.
- `User` 1–1 `MechanicProfile` 1–n `MechanicExpertise`, `MechanicDocument`.
- `ServiceRequest` (customer, assigned mechanic, vehicle, `ServiceType`) 1–n `RequestOffer`, `RequestPhoto`, `StatusHistory`, `ChatMessage`.
- `Part` 1–n `PartCompatibility`, `Listing`; `Vendor` 1–n `Listing`.
- Plus `PartOrderRequest`, `Review`, `Report`, `AuditLog`.
- The document service has its own database `fenak_docs` (`documents`, `document_hashes`, `access_log`).

**Security boundaries (current, local)**
- Only NGINX is reachable from the host, on 127.0.0.1. Other service names do not resolve from NGINX.
- `storage-zone` and `management` are internal networks that only the document service (and bootstrap) joins.
- API ↔ document service: mutual TLS, with a certificate from the dev CA **and** CN + SAN = `fenak-api` (IMP-24).
- API ↔ PostgreSQL: TLS 1.3; plain connections are refused (`pg_hba.conf`).
- Mobile vs admin tokens: different audiences and secrets.
- **Not present yet (lab, S1A):** firewall, VPN, DMZ/zones on real hosts, IDS, Wazuh, step-ca.

**External integrations:** Firebase Auth is optional and **Pending** real keys. The Firebase REST call uses the
edge network. ClamAV signature downloads use the `updates` network. Nothing else calls out.

---

## D. Repository structure

| Path | Purpose | Change here when … |
|---|---|---|
| `compose.yaml` | Whole local stack, networks, profiles `test` and `smoke` | adding or changing a service |
| `scripts/stack.mjs`, `package.json` (root) | `npm run up/down/reset/test/smoke/logs/demo:totp`; creates `.env` | changing developer commands |
| `.env.example` | Variable names and safe defaults; empty secrets are generated | adding configuration |
| `backend/src/app.ts`, `server.ts`, `worker.ts` | Express app and router mounting; HTTP + Socket.IO start; BullMQ worker | mounting modules, jobs |
| `backend/src/config/` | `env.ts` (validated, fails closed), `business.ts` (limits, timers), `vehicle-catalogue.ts` | business values (never hard-code) |
| `backend/src/modules/auth/` | Register, login, Google, OTP, reset, tokens, guards, lockout, MFA recovery | authentication |
| `backend/src/modules/users/`, `vehicles/`, `files/` | Profile, privacy, vehicles, photo pipeline and links | S3 features |
| `backend/src/modules/mechanic/` | Mechanic status, document upload, submit, work availability | S4 mechanic side |
| `backend/src/modules/admin/` | Dashboard, verification queue/review/decision, document viewer, restore, MFA reset | admin features |
| `backend/src/modules/requests/` | Service types, routine and emergency requests, offers, dispatch | S5/S6/S7/S8 |
| `backend/src/modules/matching/` | Ranking strategies (S1) | matching rules |
| `backend/src/modules/parts/` | Parts by vehicle | S11 |
| `backend/src/modules/realtime/` | Socket.IO hub | real-time |
| `backend/src/shared/` | errors (AR/EN), http, logger, audit, cookies/CSRF, rate limit, Redis, Prisma, storage, scanner, `document-client.ts`, `events.ts`, `queues.ts` | cross-cutting code |
| `backend/prisma/` | `schema.prisma`, 3 migrations, `seed.ts` (synthetic demo data) | schema changes, through new migrations only |
| `backend/scripts/` | `create-admin.ts`, `smoke.ts`, `apply-grants.mjs`, `audit-check.js`, `matching-tuning-report.ts` | tooling |
| `backend/tests/` | `unit/`, `integration/`, `helpers/`, `setup-env.ts` | tests per sprint |
| `document-service/` | `src/` (app, server, inspect, keys, scanner, storage, repo, alerts, ai, config), `sql/schema.sql`, `tests/` | document pipeline |
| `ai-worker/` | `app/main.py`, `app/checks.py`, `tests/` | AI checks (S4A) |
| `infra/bootstrap/`, `nginx/`, `postgres/`, `garage/`, `openbao/` | One-shot setup, edge config, PostgreSQL TLS/HBA/grants, store and key configs | infrastructure |
| `.github/workflows/ci.yml`, `.github/pull_request_template.md` | CI; PR security checklist | – |
| `docs/spec/` | Authoritative specs + register PDF | not without a team decision |
| `docs/PROGRESS.md` | Open items, **sprint board**, requirement/control/test records, change records | **after every step** |
| `docs/DECISIONS.md` | IMP-01 – IMP-39 and the team-decision table | new choices (IMP-40+) |
| `docs/ALIGNMENT_AUDIT.md` | Alignment with the Master Prompt: conflict register, screen audit, API-to-screen map, corrected phase plan | when a conflict is resolved |
| `mobile/docs/`, `web/docs/` | Step 0 plan, screen maps (screen → Figma frame → spec → sprint → status), design system, screenshots | **with every screen** |
| `docs/DEMO.md`, `docs/ARCHITECTURE.md`, `docs/HANDOFF_AUDIT.md`, `docs/runbooks/`, `docs/proposals/` | Demo script, diagrams, evidence-based audit of this handoff, document-security runbook, IMP-19 proposal | – |

Git-ignored, local only: the root `.env` (generated secrets, demo password, admin TOTP secrets). Certificates,
the OpenBao init file and token live only in Docker volumes. Old folders `infra/dev-certs/out/` and
`infra/document-service/out/` may exist locally from before 2026-12-12; they are ignored and unused.

---

## E. Implementation progress (by sprint, in execution order)

The sprint IDs and contents are those of `Implementation.md` §5.2. The **order** was re-planned on
2026-12-12 to meet the deadlines: backend PoC first, the lab and all screens after the defense. The full board
is in `docs/PROGRESS.md` → "Sprint board".

### Phase 1 – Proof of Concept (to 17 Dec 2026)

| Sprint | Status | What exists | What remains | Paths | Requirement IDs | Tests / evidence |
|---|---|---|---|---|---|---|
| **S0** Foundations | **Implemented** (team parts done) | Register approved; decisions confirmed; ERD (22 models); 3 migrations; one-command stack; Node 24; CI; PR checklist | Figma (team) | `backend/prisma/`, `compose.yaml`, `.github/` | IMP-30, IMP-31 | CI passed `0ea1c50` |
| **S1** Matching PoC | **Tested** | WeightedScore, NearestFirst, registry, tuning report script | Supervisor review of the tuning report | `modules/matching/` | FR-MAT-01 – 04, FR-RSA-02 | TC-MAT-001 – 013, 018, 019; TC-RSA-015, 017 (23 unit tests) |
| **S1B** AI PoC | **Tested (PoC)** | Blur, glare, exposure checks with bilingual reasons; synthetic images only | Evaluation on a registered dataset (GAP-32), OCR, perceptual hash → S4A | `ai-worker/` | MIT-05, IMP-32, SEC-55 | 5 unittest cases |
| **S2** Auth, roles, consent | **In Progress** – backend **Tested**; app screens **Tested** with DEV OTP (2026-12-13) | Register (customer/mechanic + consent), login, Google + one-time phone OTP, reset, phone change, refresh rotation with reuse detection, logout, device tokens, admin TOTP + cookies + CSRF + recovery codes + Super-admin MFA reset, lockout, SD-06 limits, min app version, Apple refused | **Real Firebase OTP (Pending keys)**; edge/VPN (S1A). Done 2026-12-13: Flutter G-01 – G-06, C-17, M-10, role gate; React A-01 + A-02 shell | `modules/auth/` | FR-AUTH-01 – 06, FR-PRIV-01, FR-ADM-01, RC-01, RC-02, SD-02, SD-05, SD-06, TD-13, GAP-01, GAP-29, GAP-31, IMP-08, IMP-15, IMP-34 | TC-AUTH-001 – 009, 011, 012, 014 – 016, 018 (API), 019, 020; TC-PRIV-001; TC-SEC-001 – 007, 013, 026, 031, 034, 039, 040; TC-ROLE-001, 002; `team-decisions-2026-12-12.test.ts` |
| **S3** Profiles, vehicles, storage | **In Progress** – backend **Tested** | Profile edit/photo/privacy, vehicles (≤ 5, fixed list, open-request lock, soft delete), photo pipeline, user-bound links | IMP-19 vehicle list review; screens C-15 – C-17, M-10 | `modules/users/`, `vehicles/`, `files/` | FR-AUTH-05, FR-VEH-01/02, F-23, NFR-013, RC-03, OQ-04, OQ-17, OQ-31, BR-10, BR-11 | TC-PRF-001 – 006; TC-VEH-001 – 003, 007 – 010; TC-FILE-001 – 003, 005, 006; TC-SEC-014, 018, 019, 036 |
| **S3A** Document intake | **In Progress** – service **Tested** (Docker form) | mTLS (CN + SAN pin), pipeline, OpenBao envelope encryption, append-only hashes and access log, integrity blocking, alerts incl. hourly volume, Super-admin restore, AI step, retake warning | Lab parts: firewall rules + alerts, Wazuh rules, ClamAV mirror (TD-20), step-ca, backups (GAP-39) | `document-service/`, `shared/document-client.ts` | ITR-DOC-01 – 07, ITR-NET-06, PRO-14, PRO-15, TD-16, SD-24, GAP-35, GAP-36, IMP-24 – 29 | TC-DOC-001 – 011, 014; TC-SIEM-001, 003, 004, 005, 007; 38 tests |
| **S4** Mechanic onboarding & verification | **Tested** (2026-12-15) | RC-04: ID pair **or** licence + selfie (separate consent), uploads through M11 with AI findings; A-03 queue; A-04 review (viewer, advisory findings, 7-item checklist, fixed reasons + failed documents, unlock, history); 3 resubmissions, tampering / duplicate lock; US-043 user list; screens M-01, M-02, A-02 – A-04 | Server refusal of a selfie without consent (PROGRESS item 22); PDF experience proof in the app (item 23); push on a decision (S7); formal TC-VER / TC-ADM runs | `modules/mechanic/`, `modules/admin/`, `mobile/lib/features/mechanic/`, `web/admin/src/pages/` | F-04, F-05, F-19, RC-04, GAP-10, US-043, BR-31, SEC-55, IMP-40 | `s4-verification.test.ts`, smoke §2 + §7, `verification_s4_test.dart`, `Verification.test.tsx`, `e2e/verification.spec.ts` |
| **S5 / S6** Requests & booking | **Implemented (smoke-verified)** | Service types; routine request with idempotency; ranked results; select; offer + 3-min time-out; atomic accept; decline | Expertise/availability editing, scheduled requests, request photos, maps (F-22), C-06 profile, cancellation; formal tests | `modules/requests/`, `worker.ts` | F-06, F-07, F-08, F-09, RC-06, PRO-05 | `npm run smoke` §3 |
| **S8** Roadside emergency | **Implemented (smoke-verified)** | Nearest-first rounds 5/10/20 km every 90 s, 3 mechanics per round, opt-in only, one open emergency per customer, first accept wins | Lifecycle after acceptance (with S7), rate policy OQ-26; formal TC-RSA runs | `modules/requests/service.ts`, `modules/realtime/` | F-10, RC-09, FR-RSA-02 | `npm run smoke` §4 (concurrent accept → exactly one winner) |
| **S11** Parts marketplace | **Implemented (smoke-verified)**, partial | Vendor + Listing tables, seeded catalogue, list by vehicle, Verified vendors only | Vendor sign-up, documents, A-08, portal V-01 – V-07, S11A orders | `modules/parts/` | F-11, BR-V2 | `npm run smoke` §5 |
| **S7** Status & real-time | **In Progress** | Socket.IO hub, per-user rooms, Redis fan-out | Status steps after Accepted, FCM, location rules, history | `modules/realtime/`, `shared/events.ts` | F-12, F-14, OQ-27 | smoke §4 uses it |

### Phase 2 – 13 – 28 Dec 2026: no new features
Real Firebase OTP (after 15 Dec), demo rehearsal, Milestone 6 (17 Dec), report (24 Dec), defense (28 Dec).

### Phase 3 – January 2027 (**Blocked** on the lab host until 10 Jan)
S1A network & monitoring lab (MIT-01, MIT-02, SEC-39 – 47); lab parts of S2 and S3A; Express 5 migration
(IMP-10); IMP-14 review.

### Phase 4 – February 2027 onward: **Not Started**
App screens for S2 – S3 → S4 completion → S4A → S5/S6 completion → S7 → S8 completion → S8A (lab) → **S9 MVP
+ Red vs Blue 1** → S10, S10A (payments, test mode) → S11 completion, S11A, S11B → S12 → **S13 final**.

---

## F. Database and API status

### Database (`backend/prisma/schema.prisma`)
- **Models (23):** User, Consent, DeviceToken, RefreshToken, Vehicle, MechanicProfile, MechanicExpertise, MechanicDocument, ServiceType, ServiceRequest, RequestPhoto, RequestOffer, ChatMessage, Part, PartCompatibility, PartOrderRequest, Review, Report, StatusHistory, AuditLog, **Vendor**, **Listing**, **VerificationReview**.
- **Enums:** RejectionCode, Role, AdminLevel, AccountStatus, AuthProvider (PHONE, GOOGLE), Language, VerificationStatus, DocumentType, RequestType, RequestStatus, OfferStatus, PaymentMethod, PartOrderStatus, ReportTargetType, ReportStatus, ConsentPurpose, VendorStatus.
- **Migrations** (applied by the `migrate` container on every `npm run up`, and in CI):
  1. `20261210212336_init`: all base models; append-only trigger on `audit_logs`; no-update on `status_history`.
  2. `20261211120000_social_sign_in`: `firebaseUid`, nullable phone with a CHECK constraint.
  3. `20261212120000_google_only_and_vendor_listings`: refuses to run if Apple accounts exist; removes APPLE from the enum; adds `mfaRecoveryCodes`, `VendorStatus`, `vendors`, `listings` (price > 0, stock ≥ 0).
  4. `20261215120000_default_vehicle`: `isDefault` with one default per customer.
  5. `20261216120000_verification_rc04`: `RejectionCode`, RC-04 columns on `mechanic_profiles`, append-only `verification_reviews` (GAP-10).
- **Grants:** `infra/postgres/app-grants.sql`. `fenak_app` gets DML only; no TRUNCATE/REFERENCES/TRIGGER; no UPDATE/DELETE on `audit_logs`, `status_history` and `verification_reviews`.
- **Seed** (`backend/prisma/seed.ts`, synthetic only, SEC-67):
  - 10 service types with **placeholder** prices
  - 2 admins (Verifier, Super-admin)
  - 8 verified mechanics around a demo point
  - 6 parts; 3 vendors (2 Verified, 1 Pending)

  The password and TOTP secrets come from `.env`.
- **Document DB** `fenak_docs` (`document-service/sql/schema.sql`): `documents`, `document_hashes`, `access_log`. Role `fenak_docs` has SELECT/INSERT, plus UPDATE of status columns only.
- **Gaps vs specs:** no vendor profile/verification flow (only Vendor + Listing); `PartOrderStatus` does not match Revision 4; no payment, invoice, ledger, payout or webhook tables (Revision 5).

### API (base `http://127.0.0.1:8080`; verified in `backend/src/`)

| Area | Method & path | Auth |
|---|---|---|
| Health | `GET /health`, `GET /ready` | none |
| Auth | `POST /v1/auth/register`, `/login`, `/social`, `/phone/verify`, `/password/reset`, `/refresh`, `/logout`, `/device-tokens` | none or mobile token; rate-limited |
| Profile | `GET/PATCH /v1/me`, `POST /v1/me/phone`, `PUT/DELETE /v1/me/photo`, `GET /v1/me/privacy` | mobile token |
| Vehicles | `GET /v1/vehicles/catalogue`, `GET/POST /v1/vehicles`, `PATCH/DELETE /v1/vehicles/:id`, `PUT /v1/vehicles/:id/default` (AL-07; every vehicle carries `isDefault`, exactly one per customer) | mobile token; customer |
| Files | `GET /v1/files/:token` | bound user |
| Mechanic | `GET /v1/mechanic/status`, `POST /v1/mechanic/documents?docType=`, `POST /v1/mechanic/consents/selfie`, `POST /v1/mechanic/verification/submit`, `PATCH /v1/mechanic/work` | mechanic |
| Service types | `GET /v1/service-types` | mobile token |
| Requests | `POST /v1/requests`, `POST /v1/requests/emergency`, `GET /v1/requests/:id`, `GET /v1/requests/:id/matches`, `POST /v1/requests/:id/select` | customer |
| Jobs | `GET /v1/jobs/offers`, `POST /v1/jobs/offers/:id/accept`, `POST /v1/jobs/offers/:id/decline`, `GET /v1/jobs/:id` | verified mechanic |
| Parts | `GET /v1/parts?vehicleId=` | vehicle owner or assigned mechanic |
| Admin auth | `POST /v1/admin/auth/login` (password + TOTP or recovery code), `/refresh` (CSRF), `/logout` | admin cookies |
| Admin | `GET /v1/admin/me`, `/dashboard`, `/verifications`, `/verifications/:mechanicId`, `/documents/:docId`; `POST /v1/admin/verifications/:mechanicId/approve`, `/reject`, `/unlock`; `GET /v1/admin/users` (US-043) | admin (Verifier+) |
| Super-admin | `POST /v1/admin/documents/:docId/restore`, `POST /v1/admin/admins/:adminId/mfa-reset` | SUPER_ADMIN |
| Metrics | `GET /metrics` on the separate metrics port (not published) | internal |

**Socket.IO** (`/socket.io/`, `auth.token` = access token; one room per user). Events:
`emergency:alert`, `offer:new`, `offer:closed`, `offer:declined`, `offer:expired`, `request:accepted`,
`request:dispatch_round`, `request:no_mechanic`, `verification:decided`, `verification:unlocked`, `document:reupload_required`.

**Document service API** (internal, mTLS only, `document-service/src/app.ts`):
- `POST /v1/documents`
- `GET /v1/documents`
- `GET /v1/documents/:id`
- `POST /v1/documents/:id/restore`
- `DELETE /v1/documents/:id`
- `GET /health`

Actor headers are trusted only because the caller is authenticated by mTLS (IMP-24).

**Conventions:**
- Strict Zod bodies: unknown fields get 400.
- Errors: `{ "error": { "code", "message" } }` in Arabic or English (`X-Lang`, then `Accept-Language`, default Arabic).
- Mobile requests send `Authorization: Bearer` and `X-App-Version`; a version below the minimum gets `UPDATE_REQUIRED`.
- Admin requests use `__Host-` HttpOnly cookies + `x-csrf-token`.
- Access tokens live 15 minutes.

**Missing endpoints (planned):**
- request status steps after Accepted, cancellation, scheduling, request photos
- chat, ratings, reports, history
- expertise/availability editing
- vendor sign-up and portal, orders
- payments
- push (FCM)

---

## G. Security implementation status (IDs from `Security_issues.md`)

| Area | Status | IDs | Evidence / notes |
|---|---|---|---|
| Authentication (JWT, bcrypt, password policy, anti-enumeration, lockout, session revocation) | **Tested** | SEC-02, 05, 06, 07, 08, 09, GAP-01 | `auth/` tests |
| RBAC deny-by-default; mobile vs admin separation | **Tested** | SEC-03, BR-29 | TC-SEC-006/007, TC-ROLE-001/002 |
| Admin hardening (no self-registration, TOTP, recovery codes, idle timeout, lockout, cookies + CSRF, malformed/duplicate cookies refused) | **Tested (API)** | SEC-11, TD-13, SD-04, IMP-08, IMP-15 | `auth.test.ts`, `team-decisions-2026-12-12.test.ts` |
| Input validation, API hardening | **Tested** | SEC-13, SEC-33 | |
| Parameterised queries + least-privileged DB role | **Tested (local stack)** | SEC-14 | DDL/TRUNCATE/audit DELETE refused, 2026-12-12 |
| Internal traffic encryption | **Tested (local)** | SEC-48 | API ↔ PostgreSQL TLS 1.3; API ↔ document service mTLS |
| Application rate limits | **Tested** | SEC-08, SD-06 | Redis fixed windows |
| Edge rate and connection limits | **Not Started** | SEC-49 – 52 | S8A (lab) |
| Network segmentation, firewall, VPN-only admin access | **Not Started** (Docker networks only) | SEC-39 – 47 | S1A; SEC-44 trust-proxy setting exists |
| Secure photo uploads, malware scanning (fail closed) | **Tested** | SEC-15, SEC-16, TD-14, OQ-31 | |
| Document pipeline, encryption, integrity, access audit, alerts | **Tested (Docker form)** | SEC-57 – 65, ITR-DOC-01 – 06, PRO-14, TD-16, SD-24 | firewall form and Wazuh rules: lab |
| AI advisory only | **Implemented** (PoC) | SEC-55, 56, BR-31 | AI findings never change status; the admin decides |
| Audit log (append-only) | **Tested** | SEC-20 | admin decisions, restores, MFA resets and recovery-code logins are audited |
| SIEM | **In Progress** | SEC-19 (redaction **Tested**), SEC-64, 65 | pino security events; Wazuh **Not Started** |
| Secrets management | **Implemented** | SEC-23 | git-ignored `.env` generated from `.env.example`; images hold no secrets; the start-up validator fails closed; OpenBao for document keys |
| Dependency scanning | **Tested** (CI gate) | SEC-30 | `audit-check.js`; accepted GHSA-ggr8-5vv4-36mx, GHSA-7589-6fvf-x4pw (IMP-14, review by 31 Jan) |
| Document backups and restore | **Not Started** | SEC-70, GAP-39, IMP-27 | Procedure in `docs/runbooks/document-security.md` §5. No backup job; restore is tested only with a backup planted by the test |
| Payment security | **Not Started** | SEC-74 – 83, SD-29 – 32 | no payment code |
| Data retention and deletion | **Not Started** (documented only) | SEC-32, RC-15, SD-12, SD-32, conflict 4 | `retentionDays` in `config/business.ts` and `deleteAfter` on `MechanicDocument`, `RequestPhoto`, `ChatMessage` are **unused**; no jobs. The document-service `DELETE` exists (TC-DOC-014) but nothing calls it |
| Dispute / open-report legal holds | **Not Started** | SD-12, conflict 4 | No hold field or table, no link from `Report` to chats or documents; no chat endpoints yet (S10) |
| Red vs Blue, DoS experiments | **Not Started** | SEC-68 (rules signed), MIT-03, MIT-06 | lab only |

No secrets, keys or personal data appear in this document.

---

## H. Setup and execution (commands run on 2026-12-12, Windows 11 + Git Bash + Docker Desktop)

**Prerequisites:** Docker with Compose v2 (≈ 4 GB RAM for the containers), Node.js 24 (`.nvmrc`) to run the
root scripts, Git. ClamAV downloads signatures on the first start (2 – 5 min).

```bash
npm run up          # first run: creates .env from .env.example with random secrets; builds; starts all
                    # services; runs prepare/bootstrap/migrate (DB roles, buckets, OpenBao, migrations,
                    # grants, synthetic seed). App: http://127.0.0.1:8080 (only published port)
npm test            # AI worker, document service and API suites inside the stack (serial)
npm run smoke       # five demo flows through NGINX (clears local rate-limit counters first)
npm run demo:totp   # current admin MFA code for the demo (npm run demo:totp -- super)
npm run logs [svc]  # follow logs
npm run down        # stop, keep data
npm run reset       # stop and DELETE local data, then start fresh
```

- **Dependencies** are installed inside the images; no `npm ci` on the host is needed to run the stack.
- **Environment variables** (names only, see `.env.example`):
  - `FENAK_HTTP_PORT`, `LOG_LEVEL`, `OTP_PROVIDER`, `DEV_GOOGLE_SIGN_IN`, `FIREBASE_PROJECT_ID`, `FIREBASE_WEB_API_KEY`, `CORS_ORIGINS`
  - generated secrets: `POSTGRES_PASSWORD`, `APP_DB_PASSWORD`, `DOCS_DB_PASSWORD`, `REDIS_PASSWORD`, the Garage RPC secrets and admin tokens, S3 keys, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ADMIN_JWT_SECRET`, `ID_HMAC_KEY`, `FILE_LINK_SECRET`, `AI_WORKER_TOKEN`, `DEMO_PASSWORD`, `DEMO_ADMIN_TOTP_SECRET`, `DEMO_SUPER_ADMIN_TOTP_SECRET`

  `compose.yaml` passes each service only what it needs.
- **Freshness rule:** matching uses only mechanic locations younger than **30 minutes**. `npm run smoke` refreshes the seeded mechanics' locations itself. For a manual demo, run `npm run smoke` just before, or use the location step in `docs/DEMO.md` Flow 3.
- **Firebase test-number mode:** the API side works with `OTP_PROVIDER=firebase` and `FIREBASE_PROJECT_ID`. **The smoke test cannot run in this mode yet** (audit §1). `FIREBASE_TEST_NUMBERS` is read by `smoke.ts` but is not in `.env.example` or the smoke container. Do **not** enable real SMS or billing.
- **Database setup and migrations:** automatic in `npm run up` (`migrate` container). New migration: `cd backend && npx prisma migrate dev` against the stack. **Not Verified** after 2026-12-12; prefer adding a migration folder and running `npm run up`.
- **Admin accounts outside the demo seed:** `npm run admin:create` inside `backend/`. It prints the password, TOTP URI and 10 recovery codes once. Last verified before 2026-12-12 (**Not Verified** in the new stack).
- **Demo walkthrough and test accounts:** `docs/DEMO.md`.
- **Frontend, admin web, vendor portal, mobile app:** **Not Started** – nothing to run.

---

## I. Testing status

| Suite | Command | Latest result (2026-12-12) | Covers |
|---|---|---|---|
| API (Jest, 8 suites: auth 37, register-decisions 23, profile-vehicles 27, document-service 4, team-decisions 6, files 16, matching 23, otp-and-logging 7) | `npm test` | **143 / 143 pass** | S1, S2, S3, IMP-08/15/34 |
| Document service (Jest: unit 11, service 27) | `npm test` | **38 / 38 pass** | TC-DOC-001 – 012 (012 unit part), 014; TC-SIEM-001, 003, 004, 005, 007; IMP-24/25/27/29; AI step; AI worker unreachable |
| AI worker (unittest) | `npm test` | **5 / 5 pass** | IMP-32 checks |
| Flutter app (unit, widget, flows on a fake API) | `cd mobile && flutter test --exclude-tags golden` | **48 / 48 pass** (2026-12-13) + 8 goldens (`--tags golden`, Windows) | S2 app: TC-AUTH (app parts), TC-PRF-001/002, TC-PRIV-001, TC-LOC, TC-ROLE |
| Flutter live check against the stack | `flutter test --tags live --dart-define=LIVE_API=http://127.0.0.1:8080` | **5 / 5 pass** (2026-12-13) | app ↔ API contracts |
| Web (Vitest + Playwright) | `cd web && npm test && npm run e2e` | **12 / 12** and **2 / 2 pass** (2026-12-13) | A-01, A-02, TD-13 client side |
| Smoke test, five flows through NGINX | `npm run smoke` | **48 / 48 checks pass** after the freshness fix (47 / 47 before it) | S2, S4, S5/S6, S8, S11 PoC |
| Dependency gate | CI step | **pass** (2 accepted advisories) | TC-SEC-035 |
| Database hardening | manual SQL checks | **pass** | SEC-14, SEC-48 |
| CI | push to `main` | **passed** on `0ea1c50`, `8dd5099`, `9e3ffa1`, `76436da` | all of the above |
| AI worker stopped (manual, audit 2026-12-12) | `docker compose stop ai-worker` + smoke with `--no-deps` | Document upload, admin review, admin open, approve: **ok**; only the AI-check assertion failed (expected) | conflict 3, IMP-32, SEC-55 |
| Smoke 3 h after start-up (audit) | `npm run smoke` | Before the fix: **13 failed** (locations older than 30 min). After the fix, with locations aged 3 h in the dev DB: **48 / 48** | demo freshness |

**Failed tests:** none at present. During the 2026-12-12 runs, the login rate-limit test failed once when its
21 attempts crossed a minute boundary. The test was fixed to start in a fresh window.

**Not yet executed:**
- TC-VER-*, TC-ADM-*, TC-REQ/TC-RSA (formal runs of the PoC flows)
- TC-AUTH-010, 013, 017
- TC-LOC-*, TC-VEH-004 – 006 (app)
- TC-DOC-013, 015 – 018
- TC-NET-*, TC-SIEM-002, 006, TC-AVL-*, TC-RVB-* (lab)
- TC-AIV-* (S4A)
- all later-sprint IDs

**Limitations:**
- Suites run serially because of the shared Redis test DB.
- ClamAV detects EICAR only at the start of a file, so tests use raw EICAR or EICAR in a PDF stream.
- Firebase is verified only with simulated / locally signed tokens.
- No UI, E2E-UI, real-device or load tests; load tests are lab only.

---

## J. Known issues and technical debt

**Confirmed**
1. No user interface exists. The demo uses API calls (`docs/DEMO.md`) and the smoke test.
2. Real Firebase phone OTP is untested; waiting for Aml's project keys (due 15 Dec).
3. **Sprint-order deviation:** S1A was planned before S2 but follows the PoC (lab host 10 Jan). Nothing is exposed beyond 127.0.0.1.
4. The document restore (IMP-27) has no backup copies to restore from until backups exist (GAP-39). Outside the tests it answers `no_backup`.
5. ClamAV's start-up step runs as root (official image); clamd and freshclam run as `clamav`.
6. Placeholder service prices (Shaimaa); the short vehicle list (IMP-19 proposal not merged).
7. The schema lacks the Revision 4 order statuses and all Revision 5 payment tables.
8. `DocumentClient` maps unknown document-service errors (e.g. a refused certificate) to `INTERNAL`.
9. Wazuh, IDS and Prometheus/Grafana are not set up; security events exist only in pino logs.
10. Retention jobs, legal holds and backups do not exist.
11. The Decisions Register PDF / SRS still says "Google or Apple" in US-054 and FR-AUTH-08. The team must update the PDF.
12. Old local Docker projects `fenak` and `fenak-dev` (volumes) still exist on the development machine.
13. ~~Demo freshness~~ **fixed** (`76436da`): smoke refreshes the seeded locations. Manual curl demos must still send a location (`docs/DEMO.md` Flow 3); `locationMaxAgeSec` = 1800 is unchanged.
14. **Firebase test-number smoke path incomplete:** `FIREBASE_TEST_NUMBERS` is missing from `.env.example` and `compose.yaml` (smoke); `smoke.ts` uses random phones and one hard-coded `dev-otp:` token. `README.md` and `docs/DEMO.md` overstate readiness.
15. ~~Start-up coupling~~ **fixed** (`milestone-6-demo`): `depends_on: ai-worker` is now `service_started`.
16. ~~No automated AI-down admin-view test~~ **fixed**: test "AI worker unreachable" (document service).
17. Retention values, `deleteAfter` columns and the document `DELETE` are unused; no legal-hold model; no backups.
18. `docs/DECISIONS.md` IMP-33 says "locally signed test tokens" for Google; the demo uses `dev-google:` strings.

**Unresolved business decisions (Pending):**
- IMP-19 (vehicle list).
- IMP-37 (Flutter libraries the register leaves open) and IMP-39 (React web libraries): **accepted by the owner 2026-12-13**. Flutter state management is fixed by register TD-04 (Provider + ChangeNotifier, Drift offline queue). IMP-38 (vendor in Flutter web) is **Withdrawn**: the Vendor Portal stays React (owner decision 2026-12-12).
- AL-07 **decided** (owner, 2026-12-12): the default vehicle C-12 shows (INC-09) gets a schema flag through a new migration in S3.
- AL-11: the team confirms app work runs in parallel with the Milestone 7 / 8 report (the demo stays on tag `milestone-6-demo`).
- Figma gaps: no frames for G-01 – G-06 and several C/M/A/V screens; C-12 frame still "decision-gated" and the customer tab bar differs from register IA-01 (list in `mobile/docs/screen-map.md`).
- GitHub CLI is signed in (pull requests per phase). The Android phone (Galaxy A17, Android 17) is connected and seen by `adb`.
- Design system approved and merged (PR #2, `db8d8e5`), with the green launcher icon and splash. S2 app screens on branch `phase-01-s2-auth-shell`: Flutter G-01 – G-06, C-17, M-10, role gate (`mobile/README.md`); React admin A-01 + A-02 shell (`web/README.md`).
- Whether the 28 Dec defense is the "final demo" that may use paid SMS, and the supervisor's approval of the capped SMS budget (register TD-12 / conflict 6).
- Final retention values: RC-15 is "pending L-05/L-08" in the register; the written legal answers are not in the repository.
- Whether the fixes in section K (smoke Firebase path, freshness, start-up coupling) may go in before 17 Dec.

**Potential risks (not confirmed problems):**
- The demo depends on the Firebase keys arriving in time; the fallback is the dev sign-in mode.
- The actor headers to the document service are trusted on the strength of mTLS alone (IMP-24).
- The bulk-access alert's fixed threshold misses slow scraping (TC-SIEM-005 limitation).
- Jest 29 brings moderate dev-only advisories.
- Express 4 → 5 migration is pending (IMP-10, January).

---

## K. Immediate next steps

Order: deadlines first (Milestone 6 on 17 Dec, then 24 and 28 Dec), then `Implementation.md` §5.2 in the
re-planned order. From 18 to 28 Dec only fixes and documentation. The items below are **fixes** to the
existing Proof of Concept and its demo tooling, not new features. Items 1, 3 and 4 change code or
configuration, so **ask the team before starting** (rule L).

| # | Priority | Task | Sprint | IDs | Prerequisites | Files | Expected result | Acceptance criteria | Tests |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **Done** (`76436da`) | Demo independent of start-up time | S5/S6, S8 (demo fix) | FR-MAT-*, RC-06, RC-09, `locationMaxAgeSec` | – | `backend/prisma/demo-data.ts` (new), `backend/prisma/seed.ts`, `backend/scripts/smoke.ts`, `docs/DEMO.md` | Smoke passes at any time after `npm run up` | 48/48 with locations aged 3 h | `npm run smoke`, `npm test` |
| 2 | **Done** | Commit the fix, then let CI run | – | – | Team OK to commit | – | CI green on the new commit | CI success | CI |
| 3 | **P0 (15 – 17 Dec)** | Firebase **test numbers**, no SMS | S2 | FR-AUTH-01, RC-01, SD-02, TD-12, conflict 6, IMP-18, IMP-33 | Aml: project, test numbers (Egypt-only region, App Check, budget alert), project ID + Web API key. Confirm that test numbers work **without enabling billing** | `.env` (local), `.env.example` + `compose.yaml` smoke env (`FIREBASE_TEST_NUMBERS`), `backend/scripts/smoke.ts` (test numbers for the phone sign-ups, no hard-coded `dev-otp:` in Firebase mode) | OTP verified by Firebase with no SMS sent | Smoke passes with `OTP_PROVIDER=firebase`; a wrong code is refused; Firebase console shows no SMS sent; no billing change | `npm run smoke` (both modes), `npm test` |
| 4 | **Done** (`milestone-6-demo`) | Admin review independent of the AI worker at start-up + proof test | S3A / S4 | register conflict 3, IMP-32, SEC-55, BR-31, TC-DOC-014 | Team OK | `compose.yaml` (document-service `depends_on: ai-worker` → `service_started`), `document-service/tests/service.test.ts` (new test) | The document service starts and opens documents with the AI worker down | New test: unreachable AI URL → upload 201 with `ai:unavailable`, admin open 200, access-log row written | `npm test` |
| 5 | P0 (16 – 17 Dec) | Team rehearsal from a fresh clone on a second laptop | – | Milestone 6 | Items 1 – 3 or the workaround | `docs/DEMO.md` | Reproducible demo on Windows | `npm run up`, `npm test`, `npm run smoke` pass on a fresh clone | all |
| 6 | P1 (before 17 Dec) | Data and documentation owners | – | SEC-67, RC-10/RC-14 | – | test-data register (Sara), `backend/prisma/seed.ts` prices (Shaimaa) | Registered synthetic data; real price ranges | Entries recorded; seed updated | `npm run up` |
| 7 | P1 (18 – 23 Dec) | Correct `README.md`, `docs/DEMO.md` (Firebase readiness, freshness) and `docs/DECISIONS.md` IMP-33 | – | IMP-33 | – | those files | Docs match the code | Audit §5.3 items closed | – |
| 8 | P1 (24 / 28 Dec) | Milestone 7 report, Milestone 8 defense | – | – | – | report (outside the repo) | – | – | – |
| 9 | P2 (January 2027) | **S1A** lab, then S2/S3A lab parts, Express 5 (IMP-10), IMP-14 review | S1A | MIT-01, MIT-02, SEC-39 – 47, TC-NET-* | Lab host 10 Jan | new `infra/lab-*` | Zones, firewall, VPN, edge, IDS, Wazuh | S1A acceptance list (`Implementation.md` §5.3) | TC-NET-*, TC-SIEM-* |
| 10 | P2 (S3A lab / before any real user) | Retention jobs, legal holds, backups and a real restore test | S3A lab, S10, S12 | SEC-32, SEC-70, RC-15, SD-12, GAP-39, conflict 4 | Final retention values (Pending L-05/L-08) | BullMQ retention queue, schema for holds, backup tooling, runbook | Rules of audit §3 enforced | Expired data deleted except under hold; restore from a real backup works | TC-DOC-015 – 018 and new retention tests |
| 11 | **Next** (owner instruction 2026-12-12, AL-11) | Design-system approval (style guide + G-01, G-05, C-01 on the phone), then S2: Flutter G-01 – G-06, C-17, M-10; React A-01, A-02 shell – then the Master Prompt §13 sprint order (`docs/ALIGNMENT_AUDIT.md` §H) | S2 | `Implementation.md` §5.3 S2, IA-01, IA-02 | Done 2026-12-13 (S2 PR); next S3 | new `mobile/`, `web/` | First screens | S2 screen acceptance | TC-LOC-*, app parts of TC-AUTH |

---

## L. Important development rules

- Follow the approved architecture: a **modular monolith** API (PRO-01), plus the separate document service and AI worker (conflict 3). No new services or major technologies without a recorded decision. **Ask the team first.**
- **Source of truth:** the Decisions Register, then the newer document. If anything is unclear or conflicts, **stop and ask before changing code.**
- Follow the sprint order (`Implementation.md` §5.2 and the board in `docs/PROGRESS.md`). Keep MVP and final-product scope separate.
- **Payments:** Paymob test mode only (SD-30). No real money.
- Enforce role permissions and business rules server-side, deny by default.
- **AI verification is advisory:** it never changes a verification status (BR-31, SEC-55).
- Documents go only through the document service. Never re-encode a document. Keep hashing, encryption, access logging and retention rules.
- Security, attack and DoS experiments run only in the isolated lab under the signed rules of engagement (SEC-68, `Security_issues.md` §9.4). No Internet deployment before S1A.
- Synthetic or consented data only (SEC-67). Never commit secrets, certificates, keys, `.env` or real documents. Images contain no secrets.
- Keep requirement, security and test IDs unchanged, and cite them in code, tests and records.
- **Every change:**
  - run `npm test` and `npm run smoke`
  - update `docs/PROGRESS.md`, `docs/DECISIONS.md` and this file
  - fill in the PR security checklist
  - pin dependency versions exactly
- Commit or push only when the team asks.

---

## M. Handoff checklist for the next AI agent or developer

1. Read this `Handoff.md` and `docs/HANDOFF_AUDIT.md` (verified findings and evidence).
2. Read `docs/spec/Implementation.md`, `docs/spec/Security_issues.md` and `docs/spec/Test_scenarios.md`, plus the register PDF for decided values. Then read `docs/PROGRESS.md` (open items, sprint board) and `docs/DECISIONS.md`.
3. Inspect the repository yourself; this file may be out of date.
4. Check `git status`, `git log`, the current branch and the latest CI run before editing.
5. Run `npm run up`, `npm test` and `npm run smoke`, and confirm they pass before changing anything.
6. Continue from the exact unfinished task in section K. Do not redo completed sprints or skip their dependencies.
7. Preserve working functionality; work in small increments.
8. Run the relevant tests after every change, and the full suites before committing.
9. Update `docs/PROGRESS.md`, `docs/DECISIONS.md` and this file accurately.
10. Never report implementation or test results that were not actually produced.
