# Fenak – Project Handoff

**State as of:** 2026-12-11, **with the update of 2026-12-12 below (read it first; it replaces older statements where they differ).**
**Written from:** inspection of the repository, both test suites re-run on 2026-12-11 (results in section I), and the
public GitHub Actions API. Planned work is labelled as planned; nothing below is reported as done unless the
repository or an executed test shows it.

Status words used throughout (same as `docs/PROGRESS.md`):
**Not Started** · **In Progress** · **Implemented** (code exists, not fully verified) · **Tested** (verified by executed
tests) · **Blocked**.

---

## Update of 2026-12-12 – read first

- **New deadlines:** Milestone 6 (design, PoC, work division) internal **17 Dec 2026**; Milestone 7 draft report
  **24 Dec**; Milestone 8 presentation and Part 1 defense **Mon 28 Dec**. Lab host by **2027-01-10**, S1A by
  **2027-01-31**. Until then everything runs locally in Docker; no Internet deployment; attack/load tests only in
  the lab. Plan: `docs/PROGRESS.md` "Re-plan of 2026-12-12".
- **Decisions:** every J.1 item is recorded as Confirmed with owners in `docs/DECISIONS.md` (IMP-01 – IMP-36 and
  the team-decision table). Only IMP-19 (vehicle list) waits for review: `docs/proposals/vehicle-catalogue-IMP-19.md`.
- **Android only, Google only:** Sign in with Apple is removed everywhere (IMP-34). The SRS / register PDF still
  says "Google or Apple" in US-054 and FR-AUTH-08: the team updates the PDF.
- **One-command stack (IMP-30):** `npm run up` at the repository root starts NGINX (the only published port,
  127.0.0.1:8080), API, BullMQ worker, document service, AI worker (FastAPI + OpenCV), PostgreSQL (TLS, API role
  `fenak_app`), Redis, Garage, garage-docs, ClamAV and OpenBao (persistent, unsealed automatically with the dev
  share). `npm test` runs all suites inside the stack; `npm run smoke` runs the five demo flows (47 checks). The
  old `infra/docker-compose.dev.yml`, the init scripts, host ports 55432 – 58200 / 53443 and the no-Docker fallback
  are **gone**. Diagrams: `docs/ARCHITECTURE.md`. Demo steps and accounts: `docs/DEMO.md`.
- **Node 24 everywhere** (IMP-31).
- **PoC backend built and smoke-tested:** S4 (documents through M11, admin queue/review/decision), S5/S6 (routine
  request, matching, offers, accept), S8 (emergency rounds with Socket.IO), S11 (parts filtered by car). B2
  additions IMP-08, 15, 24, 25, 27, 29 built and tested. SEC-14 role and SEC-48 TLS verified.
- **Owners:** prices – Shaimaa; Firebase – Aml (project ID, Web API key, test numbers needed **by 15 Dec** for the
  real-OTP demo); SEC-67 register – Sara; IMP-14 review by 2027-01-31 – Rana; lab custodians – Rana and Shaimaa.
- **Next steps** are in section K (rewritten).

---

## A. Project overview

**What Fenak is.** A platform for on-demand car repair, roadside assistance and spare parts in Greater Cairo and
Giza (graduation project, Zewail City, CSAI School, Group 06CSAI).

**Problem.** Drivers struggle to find a trustworthy, available mechanic quickly, especially when stranded;
mechanics have no channel to find nearby work; parts compatibility is guesswork. Fenak matches customers with
**verified** mechanics by location and expertise, supports GPS roadside emergencies, and links parts to vehicles
(`docs/spec/Implementation.md` §1.2).

**Users (roles).** Guest, Customer, Mechanic, Vendor (parts company, added in Revision 4), Admin (levels
Verifier and Super-admin). One role per account.

**Main capabilities (planned, `Implementation.md` §1.4, features F-01 – F-23):** registration and role-based
login; profiles; vehicles; mechanic onboarding with document verification (admin decides; AI assistant is
advisory only); routine requests and matching; mechanic selection and booking; roadside emergency; status
tracking, chat and push notifications; ratings, reports and service history; spare-parts marketplace with
vendors; in-app payments through Paymob **in test mode only** (Revision 5); admin dashboard. IT components
(MIT-01 – MIT-06): network segmentation and VPN, SIEM/IDS monitoring, roadside availability under DoS,
document file security, AI document verification, Red vs Blue testing.

**Current stage.** Early MVP construction, **backend only**.
- Tested: S1 (matching PoC), S2 backend (authentication), S3 backend (profiles, vehicles, photo storage),
  S3A document service (secure document intake, local/Docker form).
- Not started: every user interface (Flutter app, admin web, vendor portal), the network/monitoring lab (S1A),
  the AI PoC (S1B), and sprints S4 onward.

---

## B. Technology stack

| Area | Technology | Status | Evidence |
|---|---|---|---|
| Backend API | Node.js, TypeScript 5.9, Express 4.22 (modular monolith, PRO-01) | **Configured, Tested** | `backend/package.json`, `backend/src/` |
| Validation | Zod 4.6 (strict schemas) | Configured | `backend/src/shared/http.ts` |
| Database / ORM | PostgreSQL 16 + Prisma 6.19 | **Configured**; 2 migrations | `backend/prisma/` |
| Cache / rate limits / OTP replay store | Redis 7 (ioredis 6) | **Configured** | `backend/src/shared/redis.ts`, `rate-limit.ts` |
| Background jobs | – | **Not configured** (no job runner yet; retention jobs, dispatch timers are later sprints) | – |
| Authentication | JWT HS256 (separate mobile/admin audiences and secrets), bcrypt, TOTP MFA for admins (otplib), admin tokens in HttpOnly cookies + double-submit CSRF | **Tested** | `backend/src/modules/auth/` |
| Phone OTP / social sign-in | Firebase Auth ID-token verification (RS256) | **Implemented, tested only with locally signed tokens**; no Firebase project exists (open item 4) | `auth/otp.ts` |
| Push notifications | FCM | **Planned**; only device-token registration endpoint exists | `POST /v1/auth/device-tokens` |
| Object storage (photos) | S3 API via `@aws-sdk/client-s3`; **Garage** locally (MinIO image unavailable, IMP-23) | **Tested** | `backend/src/shared/storage.ts`, `infra/garage/` |
| Image processing | sharp 0.35 (decode limits, re-encode, metadata removal) | **Tested** | `backend/src/modules/files/photo-pipeline.ts` |
| Malware scanning | ClamAV (clamd INSTREAM), fail closed | **Tested** against real clamd | `backend/src/shared/scanner.ts`, `document-service/src/scanner.ts` |
| Document service (M11 part 1) | Separate Node.js/TypeScript service, mTLS, pg 8, AES-256-GCM | **Tested** (local/Docker) | `document-service/` |
| Key management | OpenBao 2.4 Transit (envelope encryption) | **Configured locally**, persistent, auto-unsealed with one dev share by the bootstrap container (IMP-28) | `infra/openbao/`, `infra/bootstrap/bootstrap.mjs` |
| Internal PKI | dev CA created by the `prepare` container; **step-ca planned** for the lab (TD-19) | Dev only | `infra/bootstrap/prepare.sh` |
| Logging / SIEM | pino structured logs and `securityEvent(...)` (MVP decision); **Wazuh planned** for the final product | pino configured; Wazuh **Not configured** | `backend/src/shared/logger.ts` |
| Metrics | prom-client on a separate port (`METRICS_PORT`, default 9464); Prometheus/Grafana **planned** (S1A/S8A) | Endpoint implemented | `backend/src/server.ts`, `shared/metrics.ts` |
| Local infrastructure | Docker Compose project `fenak-local`, one command (IMP-30) | **Running** | `compose.yaml`, `scripts/stack.mjs`, `infra/` |
| CI | GitHub Actions on Node 24: `npm run up`, `npm test`, `npm run smoke`, dependency gate | Rewritten 2026-12-12, **not yet run** | `.github/workflows/ci.yml` |
| Testing | Jest 29 + ts-jest, supertest | Configured | `backend/jest.config.js`, `document-service/jest.config.js` |
| Mobile app | Flutter (customer + mechanic) | **Not started** – no `mobile/` folder. Flutter 3.50.3 and the Android SDK are recorded as installed on the dev machine (`docs/PROGRESS.md` open item 2; not re-verified here) | – |
| Admin web / vendor portal | React + TypeScript | **Not started** – no folders | – |
| AI verification worker | Python FastAPI + OpenCV (IMP-32): blur, glare, exposure – advisory; OCR and perceptual hash later (S4A) | **PoC Tested** | `ai-worker/` |
| Payments | Paymob (Kashier fallback, Fawry top-ups), test mode only (SD-29, SD-30) | **Not started**; only the `PaymentMethod` enum and `ServiceRequest.paymentMethod` exist | `backend/prisma/schema.prisma` |
| Maps / geocoding | Planned (F-22) | **Not started** | – |
| Network lab | Proxmox host, firewall, VPN, NGINX edge, IDS, SIEM (S1A) | **Not started** | – |

Runtime versions: Node 24 everywhere (`node:24.24.0-alpine` images, CI, `.nvmrc`, `engines` `>=24 <25`).

---

## C. System architecture (current, verified)

```mermaid
flowchart LR
  subgraph clients["Clients (NOT STARTED)"]
    app["Flutter app"]
    admin["Admin web"]
  end
  subgraph default["Docker network: default"]
    api["backend API\nExpress :3000\nmetrics :9464"]
    pg[("PostgreSQL 16\nfenak / fenak_test\nfenak_docs")]
    redis[("Redis 7")]
    garage[("Garage S3\nphotos bucket")]
    clamd["ClamAV clamd"]
  end
  subgraph mgmt["Docker network: management"]
    bao["OpenBao Transit\nmaster key"]
  end
  subgraph storage["Docker network: storage-zone (internal, no egress)"]
    gdocs[("garage-docs\nencrypted documents")]
  end
  ds["document-service\nHTTPS mTLS :8443\n(host 53443)"]

  app -. planned .-> api
  admin -. planned .-> api
  api --> pg
  api --> redis
  api --> garage
  api --> clamd
  api -- "mTLS, client cert CN=fenak-api" --> ds
  ds --> clamd
  ds --> pg
  ds -- "wrap/unwrap keys" --> bao
  ds --> gdocs
```

**Components and responsibilities**

| Component | Responsibility | Talks to |
|---|---|---|
| `backend` (API) | Auth, users/profiles, vehicles, photo pipeline and short-lived file links, admin auth, matching library; future home of all business modules | PostgreSQL (Prisma), Redis, Garage, clamd, document service |
| `document-service` | Only component that stores or reads mechanic documents: validation → ClamAV → SHA-256 → AES-256-GCM → isolated store; hash check and access logging on every open | clamd, own DB `fenak_docs`, OpenBao, `garage-docs` |
| `garage` | Private S3 bucket for profile/request photos | API only |
| `garage-docs` | Ciphertext of mechanic documents; **no published port**, attached only to `storage-zone` | document service only |
| `openbao` | Transit master key `fenak-documents`; service token can only encrypt/decrypt | document service |
| `clamav` | Virus scanning (compose profile `clamav`) | API, document service |

**Main data flows (implemented)**
1. **Photo upload** (`PUT /v1/me/photo`): size → magic bytes → ClamAV → decode limits → re-encode JPEG
   without EXIF/GPS → Garage; the previous photo stays on failure.
2. **Photo read**: API returns a 5-minute HMAC link bound to one user (`/v1/files/:token`); access is
   re-checked on use; every refusal is 404.
3. **Document upload** (service-level; the API route is S4): API → mTLS → service: size (10 MB) → real type
   → JPEG header dimensions → ClamAV → SHA-256 (append-only `document_hashes`) → per-document AES-256-GCM key,
   wrapped by OpenBao → ciphertext into `garage-docs` → `access_log`.
4. **Document open** (admin/system actor only): decrypt → recompute SHA-256 → on mismatch or missing file the
   document is marked `integrity_failed`, a high-priority event is logged and `409` is returned (SD-24).

**Security boundaries (current form)**
- Storage zone = Docker `internal` network reachable only by the document service (verified 2026-12-11).
- API ↔ document service: mutual TLS; certificates from the dev CA **and** CN on an allow-list.
- Mobile vs admin tokens: different audiences and secrets; admin endpoints refuse mobile tokens and vice versa.
- **Not yet present:** the lab zones (DMZ/Internal/Management/Monitoring/Storage/Verification), firewall,
  VPN, NGINX edge, IDS, Wazuh. All services currently bind to `127.0.0.1` on the developer machine.

**Database relationships (main ones, `backend/prisma/schema.prisma`, 17 models):** `User` 1–n `Consent`,
`DeviceToken`, `RefreshToken`, `Vehicle`; `User` 1–1 `MechanicProfile` 1–n `MechanicExpertise`,
`MechanicDocument`; `ServiceRequest` (customer, assigned mechanic, vehicle, `ServiceType`) 1–n `RequestPhoto`,
`RequestOffer`, `ChatMessage`, `StatusHistory`; `Part` 1–n `PartCompatibility`; `PartOrderRequest`, `Review`,
`Report`, `AuditLog`. The document service has its own database `fenak_docs` (tables `documents`,
`document_hashes`, `access_log`; `document-service/sql/schema.sql`).

---

## D. Repository structure

| Path | Purpose | Where to make changes |
|---|---|---|
| `backend/src/app.ts` | Express app: helmet, CORS, JSON limit 100 kb, logging, metrics, `/health`, `/ready`, `X-App-Version` gate, router mounting | Mount new module routers here |
| `backend/src/server.ts` | Starts the API and the separate metrics server | – |
| `backend/src/config/` | `env.ts` (Zod-validated environment, fails closed), `business.ts` (limits, TTLs, rate limits), `vehicle-catalogue.ts` | Add configuration here, never hard-code values |
| `backend/src/modules/auth/` | Registration, login, social sign-in, OTP, password reset, tokens, guards (`authenticate`, `requireRole`, `requireAdminLevel`), lockout | Auth changes |
| `backend/src/modules/users/` | `/v1/me` profile, phone change, photo, privacy | Profile features |
| `backend/src/modules/vehicles/` | `/v1/vehicles` | Vehicle features |
| `backend/src/modules/files/` | Photo pipeline, access policy, `/v1/files/:token` | Photo/file features |
| `backend/src/modules/admin/` | `/v1/admin/*`: dashboard, verification queue/review/decision, document viewer, restore (IMP-27), MFA reset (IMP-08) | Admin features |
| `backend/src/modules/mechanic/`, `requests/`, `parts/`, `realtime/` | Mechanic onboarding and work state; routine/emergency requests, offers, service types; parts list; Socket.IO hub | PoC flows (IMP-35) |
| `backend/src/worker.ts` | BullMQ worker: emergency rounds, offer time-outs | Background jobs |
| `backend/src/modules/matching/` | Matching strategies, used by `requests/service.ts` | – |
| `backend/src/shared/` | errors (AR/EN catalogue), http helpers, logger (redaction, `securityEvent`), audit, cookies/CSRF, rate limit, Redis, Prisma, storage, scanner, **`document-client.ts`** (mTLS client for S4) | Cross-cutting code |
| `backend/prisma/` | Schema, migrations, seed (10 service types with **placeholder** prices) | Schema changes via new migrations only |
| `backend/scripts/` | `create-admin.ts`, `audit-check.js` (dependency gate), `smoke.ts` (five-flow smoke test), `apply-grants.mjs`, `matching-tuning-report.ts` | – |
| `backend/tests/` | `unit/`, `integration/`, `helpers/`, `setup-env.ts` (test settings) | Add tests per sprint |
| `document-service/src/` | `app.ts` (routes, pipeline), `server.ts` (HTTPS mTLS), `inspect.ts`, `keys.ts`, `scanner.ts`, `storage.ts`, `repo.ts`, `alerts.ts`, `config.ts`, `logger.ts` | Document pipeline changes; AI checks (S4A) plug in after ClamAV |
| `document-service/sql/schema.sql` | Document DB schema, grants, append-only triggers | Applied by the bootstrap container |
| `compose.yaml`, `scripts/stack.mjs`, `.env.example` | The whole local stack and its commands | Local only; lab configs are S1A |
| `infra/bootstrap/`, `infra/nginx/`, `infra/postgres/`, `infra/garage/`, `infra/openbao/` | One-shot setup (certificates, roles, buckets, OpenBao), edge proxy, PostgreSQL TLS and grants, store and key configs | – |
| `ai-worker/` | FastAPI + OpenCV quality checks and tests | – |
| `.github/workflows/ci.yml`, `.github/pull_request_template.md` | CI; PR security checklist | – |
| `docs/spec/` | **Authoritative** specs: `Implementation.md`, `Security_issues.md`, `Test_scenarios.md`, `Decisions_Register.pdf` | Do not edit casually |
| `docs/PROGRESS.md` | Status, open items, test records, change records – **update after every step** | |
| `docs/DECISIONS.md` | Implementation choices IMP-01 – IMP-29 (Proposed / Confirmed) | Add IMP-30+ for new choices |
| `docs/runbooks/document-security.md` | SD-24 procedure, key handling, backups, alert rules | |
| `docs/ENGINEERING_ASSESSMENT.md` | Start-of-project assessment with a dated update section | |

Not in the repository (git-ignored, local only): the root `.env` (generated secrets, demo password, admin TOTP secrets). Certificates and the OpenBao init file and token live only in the Docker volumes `certs` and `dev-secrets`.

---

## E. Implementation progress

| Sprint | Status | What exists | What remains | Key paths | Requirement IDs | Test IDs / evidence |
|---|---|---|---|---|---|---|
| **S0** Foundations | In Progress | Repo, ERD (17 entities), migrations, CI, PR checklist, env example, decision log | Supervisor approvals, Figma, rules of engagement, dataset register (team activities) | `backend/prisma/`, `.github/` | – | – |
| **S1** Matching PoC | **Tested** | WeightedScore and NearestFirst strategies, registry, simulated dataset, tuning report script | Supervisor review of tuning report; integration in S6 | `backend/src/modules/matching/` | FR-MAT-01 – 04, FR-RSA-02 (selection) | TC-MAT-001 – 013, 018, 019; TC-RSA-015, 017 (unit, 23 tests) |
| **S1A** Network & monitoring lab | **Not Started** (Blocked on lab host) | – | Zones, firewall, VPN, NGINX edge, IDS, SIEM, Prometheus/Grafana | – | MIT-01, MIT-02, SEC-39 – 47 | – |
| **S1B** AI PoC | **Not Started** (Blocked on SEC-67 dataset register) | – | Python checks on synthetic data | – | MIT-05 | – |
| **S2** Auth, roles, consent, shell | In Progress – **backend Tested** | Register (customer/mechanic, consent in same transaction, MechanicProfile Pending), login, social sign-in + one-time phone OTP, password reset, phone change, refresh rotation with reuse detection, logout, device tokens, admin login with TOTP + cookies + CSRF, lockout and SD-06 limits, minimum app version | Flutter G-01 – G-06 shell, RTL, FCM; React admin A-01; edge/VPN deployment (S1A); Wazuh | `backend/src/modules/auth/` | FR-AUTH-01 – 06, FR-PRIV-01, FR-ADM-01, RC-01, RC-02, SD-02, SD-05, SD-06, TD-13, GAP-01, GAP-29, GAP-31 | TC-AUTH-001 – 009, 011, 012, 014 – 016, 018 (API), 019, 020; TC-PRIV-001; TC-SEC-001 – 007, 013, 026, 031, 034, 039, 040; TC-ROLE-001, 002 |
| **S3** Profiles, vehicles, storage | In Progress – **backend Tested** | Profile edit/photo/privacy, vehicles (≤ 5, fixed list, open-request lock, soft delete), photo pipeline, storage adapter, user-bound links | Flutter C-15, C-16, C-17, M-10 and vehicle-gate redirects; team review IMP-19 – 23 | `users/`, `vehicles/`, `files/`, `shared/storage.ts` | FR-AUTH-05, FR-VEH-01/02, F-23, NFR-013, RC-03, OQ-04, OQ-17, OQ-31, BR-10, BR-11 | TC-PRF-001 – 006; TC-VEH-001 – 003, 007 – 010; TC-FILE-001 – 003, 005, 006; TC-SEC-014, 018, 019, 036 |
| **S3A** Document intake | In Progress – **service Tested (Docker form)** | Document service, mTLS, pipeline, OpenBao envelope encryption, append-only hash store and access log, integrity blocking, alert rules, isolated storage network, API mTLS client, runbook | Lab parts: firewall rules + alerts, Wazuh rules, ClamAV mirror (TD-20), step-ca, backup/restore tooling (GAP-39); team review IMP-24 – 29 | `document-service/`, `infra/`, `backend/src/shared/document-client.ts` | ITR-DOC-01 – 07, ITR-NET-06, PRO-14, PRO-15, TD-16, SD-24, GAP-35, GAP-36 | TC-DOC-001 – 011, 014; TC-SIEM-001, 003, 004, 005, 007; isolation check 2026-12-11 |
| **S4** Mechanic onboarding & verification | **Not Started** | `MechanicProfile`, `MechanicDocument` models; `DocumentClient`; `DOCUMENT_INTEGRITY_FAILED` error | Everything (see K) | – | F-04, F-05, F-19 (A-02 – A-04), US-043 | TC-VER-001 – 017, TC-ADM-001 – 004 |
| S4A, S5 – S13, S8A, S10A, S11, S11A, S11B | **Not Started** | Schema placeholders only for some entities | All | – | – | – |

Requirement-level detail and every executed run: `docs/PROGRESS.md` ("Requirement status", "Security
controls", "Test execution record").

---

## F. Database and API status

### Database
- **Migrations (both applied to the local dev and test databases and in CI):**
  `20261210212336_init` (all 17 models; append-only triggers on `audit_logs` and no-update on
  `status_history`), `20261211120000_social_sign_in` (`users.firebaseUid`, nullable phone with a CHECK that
  phone accounts must have a phone).
- **Models:** User, Consent, DeviceToken, RefreshToken, Vehicle, MechanicProfile, MechanicExpertise,
  MechanicDocument, ServiceType, ServiceRequest, RequestPhoto, RequestOffer, ChatMessage, Part,
  PartCompatibility, PartOrderRequest, Review, Report, StatusHistory, AuditLog. Only User, Consent,
  DeviceToken, RefreshToken, Vehicle, MechanicProfile (created at mechanic registration), ServiceType (seed)
  and AuditLog are written by code today.
- **Seed:** `npm run db:seed` – 10 service types, **placeholder EGP prices** (open item 3).
- **Schema gaps vs. the specs (confirmed by inspection):** `Role.VENDOR` exists but there is no vendor
  profile/verification/listing model; `PartOrderStatus` (`REQUESTED/ACKNOWLEDGED/CANCELLED`) does not match
  Revision 4 (Requested → Confirmed → Ready → Delivered, Declined, Cancelled, Expired); no payment, invoice,
  ledger, payout or webhook tables (Revision 5, SEC-74 – 83).
- Document service DB `fenak_docs`: created by the bootstrap container; role `fenak_docs` has only
  SELECT/INSERT (+ UPDATE of `status`, `deleted_at` on `documents`).

### API (all under the API's base URL; verified in `backend/src/`)

| Method & path | Auth | Purpose |
|---|---|---|
| `GET /health`, `GET /ready` | none | Liveness; readiness (DB + Redis) |
| `POST /v1/auth/register` | none; rate-limited per IP and device | Customer/mechanic registration + consent |
| `POST /v1/auth/login` | none; 20/min/IP + lockout | Phone + password login |
| `POST /v1/auth/social` | none; rate-limited | Google sign-in (customers; Apple refused, IMP-34) |
| `POST /v1/auth/phone/verify` | mobile token (unverified phone allowed) | One-time phone OTP for social accounts |
| `POST /v1/auth/password/reset` | none; rate-limited | Reset via phone OTP; revokes all sessions |
| `POST /v1/auth/refresh`, `POST /v1/auth/logout` | refresh token / mobile token | Rotation with reuse detection; logout |
| `POST /v1/auth/device-tokens` | mobile token | Register FCM token |
| `GET/PATCH /v1/me`, `POST /v1/me/phone`, `PUT/DELETE /v1/me/photo`, `GET /v1/me/privacy` | mobile token | Profile, phone change, photo, privacy section |
| `GET /v1/vehicles/catalogue`, `GET/POST /v1/vehicles`, `PATCH/DELETE /v1/vehicles/:id` | mobile token, role CUSTOMER (catalogue: any mobile user) | Vehicles |
| `GET /v1/files/:token` | mobile token of the bound user | Serve a photo |
| `POST /v1/admin/auth/login`, `/refresh` (CSRF), `/logout` | admin cookies | Admin login with TOTP |
| `GET /v1/admin/me`, `GET /v1/admin/dashboard` | admin token, role ADMIN | Admin skeleton |

Metrics: `GET /metrics` on `METRICS_PORT` (default 9464), separate listener.

**Document service API** (internal, mTLS only, `document-service/src/app.ts`): `POST /v1/documents?mechanicId&docType&fileName`
(raw body; actor must be that mechanic), `GET /v1/documents?mechanicId` (metadata), `GET /v1/documents/:id?action=open|download`
(admin/system only), `DELETE /v1/documents/:id` (admin/system). Actor headers: `x-actor-id`, `x-actor-role`
(`mechanic|admin|system`), `x-client-ip` – trusted only because the caller is authenticated by mTLS (IMP-24).

**Conventions.** JSON bodies validated with strict Zod schemas (unknown fields → 400). Errors:
`{ "error": { "code", "message", "details?" } }`, message in Arabic or English from `X-Lang`, then `Accept-Language`, default Arabic
(`backend/src/shared/http.ts`, catalogue in `shared/errors.ts`). Mobile clients send `Authorization: Bearer <access>` and `X-App-Version`
(below `MIN_APP_VERSION` → `UPDATE_REQUIRED`). Access tokens live 15 minutes. Auth responses include a `next`
screen hint (e.g. `G-05`, `C-16`).

**Missing endpoints (planned, not present):** mechanic document upload and verification status (S4), admin
queue/review/decision and user list/search (S4), expertise/availability and requests (S5), matching/booking
(S6), tracking/chat/notifications (S7), emergency (S8), ratings/reports/history, marketplace, vendor,
payments (S10+). No real-time (Socket.IO) server yet.

---

## G. Security implementation status

| Area | Status | IDs | Notes / evidence |
|---|---|---|---|
| Authentication (JWT, bcrypt, password policy, anti-enumeration, lockout) | **Tested** | SEC-02, 05, 06, 07, 08, 09, GAP-01 | `auth/` tests |
| RBAC, deny by default; mobile vs admin separation | **Tested** | SEC-03, BR-29 | TC-SEC-006/007, TC-ROLE-001/002 |
| Admin hardening (no self-registration, TOTP MFA, idle timeout, lockout, cookies + CSRF) | **Tested (API)** | SEC-11, TD-13, SD-04 | Admin created only by `npm run admin:create` |
| Input validation, API hardening (headers, CORS, no stack traces, body limit) | **Tested** | SEC-13, SEC-33 | |
| Parameterised queries | Implemented | SEC-14 | Prisma only; **least-privileged DB role for the API not created** |
| API rate limits (application level) | **Tested** | SEC-08, SD-06 | Redis-based; edge limits (SEC-49, 50, 52) **Not Started** (S8A) |
| Network segmentation, firewall, VPN-only management, edge | **Not Started** | SEC-39 – 47, SEC-44 (trust-proxy setting exists, `TRUST_PROXY_HOPS`) | Needs S1A lab |
| Secure photo uploads, malware scanning (fail closed) | **Tested** | SEC-15, SEC-16, TD-14, PRO-19, OQ-31 | |
| Document pipeline, integrity, encryption, access audit, alerts | **Tested (Docker form)** | SEC-57 (partial), 58 (Docker form), 60 – 65, ITR-DOC-01 – 06, PRO-14, TD-16, SD-24 | Firewall form, Wazuh rules: lab |
| Internal traffic encryption | Partial | SEC-48 | API ↔ document service mTLS **done**; API ↔ PostgreSQL TLS **not configured** |
| Document backups | **Not Started** (approach written) | SEC-70, GAP-39 | `docs/runbooks/document-security.md` §5 |
| Audit log (append-only) | **Tested** | SEC-20 | DB trigger; few actions write to it yet |
| SIEM | Partial | SEC-19 (redaction **Tested**), SEC-64, 65 | pino security events only; Wazuh **Not configured** |
| Secrets management | Implemented | SEC-23 | `.env` git-ignored, validated at start; production refuses dev scanner/memory storage/local keys. OpenBao used only for document keys so far |
| Dependency scanning | **Tested** (CI gate) | SEC-30 | `scripts/audit-check.js`; accepted exceptions GHSA-ggr8-5vv4-36mx, GHSA-7589-6fvf-x4pw (IMP-14) |
| Payment security | **Not Started** | SEC-74 – 83, SD-29 – 32 | No payment code exists |
| Data retention and deletion | **Not Started** | SEC-32, RC-15, SD-12, SD-32 | `MechanicDocument.deleteAfter` field only; no jobs |
| Dispute / open-report legal hold | **Not Started** | SD-12 | Depends on reports (S12) and retention jobs |
| AI advisory-only | Not applicable yet | SEC-55, 56 | S4A |

No secrets appear in this document. Development credentials exist only in git-ignored files or as labelled
dev-only values in `infra/` configs. Every secret is generated into the git-ignored root `.env` from `.env.example`.

---

## H. Setup and execution

Updated 2026-12-12. Run on Windows 11 with Git Bash and Docker Desktop. Full guide: `README.md` "Run locally".

**Prerequisites:** Docker with Compose v2 (about 4 GB RAM for the containers), Node.js 24 to run the commands.

```bash
npm run up       # first run creates .env (random secrets), builds, starts, migrates, seeds synthetic data
npm test         # API, document service and AI worker tests inside the stack
npm run smoke    # five demo flows through NGINX (47 checks)
npm run logs     # logs;  npm run down / npm run reset (deletes local data)
npm run demo:totp            # admin MFA code for the demo (see docs/DEMO.md)
```

- Environment: names and comments in `.env.example`; `compose.yaml` passes each service only what it needs.
- Only NGINX has a host port (127.0.0.1:8080). Databases, storage, OpenBao and ClamAV are reachable only on the
  internal Docker networks.
- Admin accounts in other environments: `npm run admin:create` inside `backend/` (prints the password, TOTP URI
  and 10 recovery codes once).
- **Frontend, admin web, mobile app:** nothing to run – after the defense.

---

## I. Testing status

| Suite | Command | Latest result (2026-12-11, re-run for this handoff) | Covers |
|---|---|---|---|
| Backend, all 7 suites | `cd backend && npm test` | **136 / 136 pass** | `auth.test.ts`, `register-decisions.test.ts`, `profile-vehicles.test.ts`, `document-service.test.ts` (against the container), `files.test.ts`, `otp-and-logging.test.ts`, `matching.test.ts` |
| Document service | `cd document-service && npm test` | **32 / 32 pass** (unit 11, service 21) | TC-DOC-001 – 012 (012 unit part), 014; TC-SIEM-001, 003, 004, 005, 007 |
| CI | push to `main` | Runs #5 (`21beb11`), #6 (`ed06468`), #7 (`439a8c4`) **passed**; #2 – #4 cancelled (hung on a since-fixed Redis-handle bug) | Same commands in the compose stack |
| Storage-zone isolation | manual Docker check | Only the document service reaches `garage-docs` | ITR-NET-06 (Docker form) |

**Failed tests:** none at present. Defects found and fixed are listed in `docs/PROGRESS.md`.

**Not yet executed:** TC-AUTH-010 (S6), 013, 017; TC-LOC-* and TC-VEH-004 – 006 (Flutter); TC-VER-*, TC-ADM-*
(S4); TC-DOC-013, TC-NET-*, TC-SIEM-002, 006, TC-RVB-*, TC-AVL-* (lab); TC-DOC-015 – 018, TC-AIV-* (S4/S4A,
retention); all later-sprint IDs.

**Limitations:** suites must run serially (shared Redis test DB); ClamAV only detects EICAR at file start for
JPEG (tests use raw EICAR / EICAR in a PDF stream); Firebase verified only with locally signed tokens; no
load, E2E-UI or real-device tests; 19 moderate dev-only advisories (via Jest 29) in each package.

---

## J. Known issues and technical debt

**Confirmed**
1. No user interface exists (Flutter, admin web, vendor portal) – S2/S3 app tasks are open.
2. **Sprint-order deviation:** `Implementation.md` puts S1A (edge, VPN, zones) before S2; S2 – S3A were built
   locally without it. Nothing is exposed publicly; lab parts of S2/S3A remain open (open item 12).
3. Schema does not yet reflect Revision 4 (vendors) or Revision 5 (payments) – see F.
4. ~~SEC-14 / SEC-48~~ done 2026-12-12 in the local stack (role `fenak_app`, TLS required).
5. Wazuh/IDS/Prometheus/Grafana not set up; security events exist only in pino logs.
6. Local OpenBao uses one dev unseal share, applied automatically by the bootstrap container (lab: two custodians).
7. Placeholder service prices (Shaimaa); Firebase project keys not yet received (Aml); Apple no longer needed.
8. Retention jobs, legal holds, backups and the restore test do not exist.
9. `DocumentClient` maps unknown service errors (e.g. a refused client certificate) to `INTERNAL`.
10. Old local Docker projects `fenak` (volume `fenak_pgdata`) and `fenak-dev` still on the dev machine
    (open item 10); the stack now uses `fenak-local`.
11. The integrity restore (IMP-27) looks for `backup/<key>` copies in the Storage zone; no backup job writes them
    yet (GAP-39, lab), so today it always answers `no_backup` outside the tests.

**Unresolved decisions:** only IMP-19 (vehicle list review). Register, legal checks and rules of engagement are
done; the SEC-67 register entries for the synthetic images are with Sara.

**Potential risks (not confirmed problems):** actor headers to the
document service are trusted on the strength of mTLS alone (IMP-24); bulk-access alert's fixed threshold misses
slower scraping (TC-SIEM-005 limitation); the Jest 29 dependency chain carries moderate advisories.

---

## K. Immediate next steps

Updated 2026-12-12. Until 17 Dec: demo first; 18 – 23 Dec: fixes and documentation only.

1. **Firebase (Aml, by 15 Dec):** project ID, Web API key, two Egyptian test numbers with codes → `.env`
   (`OTP_PROVIDER=firebase`, see `docs/DEMO.md`); run `npm run smoke` once against the real project.
2. **Push and check CI** on the new workflow (Node 24, compose stack).
3. **Team rehearsal** of `docs/DEMO.md` on a second laptop from a fresh clone (`npm run up`, `npm run smoke`).
4. **Reviews:** IMP-19 vehicle list; SEC-67 entries (Sara); placeholder prices (Shaimaa).
5. **Report (Milestone 7, 24 Dec):** use `docs/ARCHITECTURE.md`, the test records in `docs/PROGRESS.md` and the
   smoke output as evidence.
6. **After 28 Dec:** S1A lab (host 10 Jan, done 31 Jan), Express 5 migration, then the app screens and the
   remaining sprints in the order of the re-plan.

---

## L. Development rules

- Follow the approved architecture: **modular monolith** API (PRO-01) plus the separate document service
  (conflict 3); no new services or major technologies without a recorded decision (`docs/DECISIONS.md`).
- Follow the sprint order in `Implementation.md` §5.2; keep MVP and final-product scope separate.
- Source of truth when documents disagree: the Decisions Register, then the newer document.
- Payments: provider **test mode only**, no real money (SD-30).
- Enforce role permissions and business rules server-side; deny by default.
- AI verification is **advisory**: it never changes verification status (BR-31, SEC-55).
- Documents go only through the document service; never re-encode a document; keep hashing, encryption,
  access logging and retention rules.
- Security, attack and DoS experiments only in the isolated lab under signed rules of engagement (SEC-68,
  `Security_issues.md` §9.4).
- Only synthetic or consented data (SEC-67); never commit secrets, certificates, keys or real documents.
- Keep requirement, security and test IDs unchanged; cite them in code comments, tests and progress records.
- Every change: tests, typecheck, dependency gate; update `docs/PROGRESS.md`; fill the PR security checklist.
- Pin dependency versions exactly; run `npm test` serially.

---

## M. Checklist for the next AI agent or developer

1. Read this `Handoff.md`.
2. Read `docs/spec/Implementation.md`, `docs/spec/Security_issues.md`, `docs/spec/Test_scenarios.md` (and the
   register PDF for decided values), then `docs/PROGRESS.md` open items and `docs/DECISIONS.md`.
3. Inspect the repository yourself; this file may be out of date.
4. Check `git status`, `git log`, the current branch and the latest CI run before editing.
5. Start the local stack (section H) and confirm `npm test` passes in both packages before changing anything.
6. Continue from the exact unfinished task (section K); do not redo completed sprints.
7. Preserve working functionality; work in small increments.
8. Run the relevant tests after every change, and the full suites before committing.
9. Update `docs/PROGRESS.md` (status, test records, change record), `docs/DECISIONS.md` and this file.
10. Never report implementation or test results that were not actually produced.
