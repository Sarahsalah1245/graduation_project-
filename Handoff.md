# Fenak – Project Handoff

**State as of:** 2026-12-11 · branch `main` at `439a8c4` (in sync with `origin/main`; working tree clean before this file was added).
**Written from:** inspection of the repository, both test suites re-run on 2026-12-11 (results in section I), and the
public GitHub Actions API. Planned work is labelled as planned; nothing below is reported as done unless the
repository or an executed test shows it.

Status words used throughout (same as `docs/PROGRESS.md`):
**Not Started** · **In Progress** · **Implemented** (code exists, not fully verified) · **Tested** (verified by executed
tests) · **Blocked**.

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
| Key management | OpenBao 2.4 Transit (envelope encryption) | **Configured locally**, single dev unseal share (IMP-28) | `infra/openbao/`, `infra/document-service/init.sh` |
| Internal PKI | openssl dev CA script; **step-ca planned** for the lab (TD-19) | Dev only | `infra/dev-certs/make-certs.sh` |
| Logging / SIEM | pino structured logs and `securityEvent(...)` (MVP decision); **Wazuh planned** for the final product | pino configured; Wazuh **Not configured** | `backend/src/shared/logger.ts` |
| Metrics | prom-client on a separate port (`METRICS_PORT`, default 9464); Prometheus/Grafana **planned** (S1A/S8A) | Endpoint implemented | `backend/src/server.ts`, `shared/metrics.ts` |
| Local infrastructure | Docker Compose project `fenak-dev` | **Configured, used daily** | `infra/docker-compose.dev.yml` |
| CI | GitHub Actions: one job running the compose stack, both test suites, typecheck, dependency gate | **Passing** (runs #5 – #7) | `.github/workflows/ci.yml` |
| Testing | Jest 29 + ts-jest, supertest | Configured | `backend/jest.config.js`, `document-service/jest.config.js` |
| Mobile app | Flutter (customer + mechanic) | **Not started** – no `mobile/` folder. Flutter 3.50.3 and the Android SDK are recorded as installed on the dev machine (`docs/PROGRESS.md` open item 2; not re-verified here) | – |
| Admin web / vendor portal | React + TypeScript | **Not started** – no folders | – |
| AI verification worker | Python (TD-18): OCR, image quality, perceptual hash | **Not started** (S1B / S4A) | – |
| Payments | Paymob (Kashier fallback, Fawry top-ups), test mode only (SD-29, SD-30) | **Not started**; only the `PaymentMethod` enum and `ServiceRequest.paymentMethod` exist | `backend/prisma/schema.prisma` |
| Maps / geocoding | Planned (F-22) | **Not started** | – |
| Network lab | Proxmox host, firewall, VPN, NGINX edge, IDS, SIEM (S1A) | **Not started** | – |

Runtime versions: local runs used Node 24.19; CI and the document-service image use Node 22 (`node:22-alpine`);
`backend/package.json` requires Node ≥ 20.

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
| `backend/src/modules/admin/` | `/v1/admin/me`, `/v1/admin/dashboard` (skeleton) | S4 admin review endpoints go here |
| `backend/src/modules/matching/` | Matching strategies (library only, no routes yet) | S6 integration |
| `backend/src/shared/` | errors (AR/EN catalogue), http helpers, logger (redaction, `securityEvent`), audit, cookies/CSRF, rate limit, Redis, Prisma, storage, scanner, **`document-client.ts`** (mTLS client for S4) | Cross-cutting code |
| `backend/prisma/` | Schema, migrations, seed (10 service types with **placeholder** prices) | Schema changes via new migrations only |
| `backend/scripts/` | `create-admin.ts`, `audit-check.js` (dependency gate), `local-postgres.ts` (no-Docker fallback), `matching-tuning-report.ts` | – |
| `backend/tests/` | `unit/`, `integration/`, `helpers/`, `setup-env.ts` (test settings) | Add tests per sprint |
| `document-service/src/` | `app.ts` (routes, pipeline), `server.ts` (HTTPS mTLS), `inspect.ts`, `keys.ts`, `scanner.ts`, `storage.ts`, `repo.ts`, `alerts.ts`, `config.ts`, `logger.ts` | Document pipeline changes; AI checks (S4A) plug in after ClamAV |
| `document-service/sql/schema.sql` | Document DB schema, grants, append-only triggers | Applied by `infra/document-service/init.sh` |
| `infra/docker-compose.dev.yml` | Local stack (postgres, redis, garage, clamav, garage-docs, openbao, document-service) and networks | Local infrastructure only; lab configs are S1A |
| `infra/garage/`, `infra/openbao/`, `infra/document-service/`, `infra/dev-certs/` | Dev configs and idempotent init scripts | – |
| `.github/workflows/ci.yml`, `.github/pull_request_template.md` | CI; PR security checklist | – |
| `docs/spec/` | **Authoritative** specs: `Implementation.md`, `Security_issues.md`, `Test_scenarios.md`, `Decisions_Register.pdf` | Do not edit casually |
| `docs/PROGRESS.md` | Status, open items, test records, change records – **update after every step** | |
| `docs/DECISIONS.md` | Implementation choices IMP-01 – IMP-29 (Proposed / Confirmed) | Add IMP-30+ for new choices |
| `docs/runbooks/document-security.md` | SD-24 procedure, key handling, backups, alert rules | |
| `docs/ENGINEERING_ASSESSMENT.md` | Start-of-project assessment with a dated update section | |

Not in the repository (git-ignored, local only): `backend/.env`, `backend/.local-pg/`,
`infra/dev-certs/out/`, `infra/document-service/out/` (OpenBao init file and service token).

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
- Document service DB `fenak_docs`: created by `infra/document-service/init.sh`; role `fenak_docs` has only
  SELECT/INSERT (+ UPDATE of `status`, `deleted_at` on `documents`).

### API (all under the API's base URL; verified in `backend/src/`)

| Method & path | Auth | Purpose |
|---|---|---|
| `GET /health`, `GET /ready` | none | Liveness; readiness (DB + Redis) |
| `POST /v1/auth/register` | none; rate-limited per IP and device | Customer/mechanic registration + consent |
| `POST /v1/auth/login` | none; 20/min/IP + lockout | Phone + password login |
| `POST /v1/auth/social` | none; rate-limited | Google/Apple sign-in (customers) |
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
dev-only values in `infra/` configs and `backend/.env.example`.

---

## H. Setup and execution

Commands below were run on 2026-12-11 on Windows 11 with Git Bash and Docker Desktop, unless marked otherwise.

**Prerequisites:** Node.js ≥ 20 (22 LTS recommended), Docker with Compose v2, Git Bash or another POSIX shell
for the `.sh` scripts, ~2 GB RAM free for ClamAV.

```bash
# 1. Infrastructure (repository root)
docker compose -f infra/docker-compose.dev.yml --profile clamav up -d
sh infra/garage/init.sh                       # first start: Garage layout, dev key, photo buckets
docker compose -f infra/docker-compose.dev.yml exec postgres createdb -U fenak fenak_test   # first start
sh infra/dev-certs/make-certs.sh              # first time: dev CA + mTLS certificates (git-ignored)
sh infra/document-service/init.sh             # document DB/schema, document bucket, OpenBao
                                              # re-run after EVERY Docker restart (OpenBao starts sealed)
docker compose -f infra/docker-compose.dev.yml --profile clamav --profile docs up -d --build document-service

# 2. Backend
cd backend
npm ci
cp .env.example .env                          # then review values; never commit .env
npx prisma migrate deploy                     # dev database
DATABASE_URL=<test database URL from tests/setup-env.ts / README> npx prisma migrate deploy
npm run db:seed
npm run admin:create -- --phone 010XXXXXXXX --first Name --last Admin --level SUPER_ADMIN   # (not re-run on 2026-12-11)
npm test                                      # serial; needs all services above incl. document service
npm run typecheck && npm run build
npm run dev                                   # API :3000, metrics :9464 (verified earlier via dist/server.js smoke run)

# 3. Document service tests
cd ../document-service && npm ci && npm test
```

- Required environment variables (names only; see `backend/.env.example`): `NODE_ENV, PORT, DATABASE_URL,
  REDIS_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, ADMIN_JWT_SECRET, OTP_PROVIDER, FIREBASE_PROJECT_ID,
  CORS_ORIGINS, TRUST_PROXY_HOPS, ID_HMAC_KEY, MIN_APP_VERSION, STORAGE_DRIVER, S3_*, FILE_LINK_SECRET,
  MALWARE_SCANNER, CLAMD_HOST, CLAMD_PORT, DOCUMENT_SERVICE_URL, DOCUMENT_SERVICE_{CERT,KEY,CA}_FILE`
  (optional: `LOG_LEVEL`, `METRICS_PORT`). The document service container reads
  `infra/document-service/docker.env`; its tests read `document-service/tests/setup-env.ts`.
- Host ports (all bound to 127.0.0.1): PostgreSQL 55432, Redis 56379, Garage 53900, clamd 53310, OpenBao 58200,
  document service 53443. `garage-docs` has no host port by design.
- No-Docker fallback (`npx tsx scripts/local-postgres.ts`, `REDIS_URL=memory://`, `STORAGE_DRIVER=memory`,
  `MALWARE_SCANNER=dev`) runs the API for development only; the test suites need the real services.
- **Frontend, admin web, mobile app:** nothing to run – not started.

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
4. API database role is not least-privileged (SEC-14); API ↔ PostgreSQL not encrypted (SEC-48).
5. Wazuh/IDS/Prometheus/Grafana not set up; security events exist only in pino logs.
6. OpenBao in development uses one unseal share and must be unsealed (re-run `init.sh`) after every restart.
7. Placeholder service prices; no Firebase project; no Apple Developer account (open items 3 – 5).
8. Retention jobs, legal holds, backups and the restore test do not exist.
9. `DocumentClient` maps unknown service errors (e.g. a refused client certificate) to `INTERNAL`.
10. Old local Docker project `fenak` (stopped containers, volume `fenak_pgdata`) still on the dev machine
    (open item 10).

**Unresolved decisions:** IMP-01, 02, 08, 10, 11, 13 – 29 are **Proposed** (`docs/DECISIONS.md`); supervisor
approval of the register, legal checks L-01 – L-22, rules of engagement, SEC-67 dataset register (open item 8);
OQ-23 (admin panel exposure), OQ-24 (selfie/face match) per the register.

**Potential risks (not confirmed problems):** Node 24 locally vs Node 22 in CI/containers; actor headers to the
document service are trusted on the strength of mTLS alone (IMP-24); bulk-access alert's fixed threshold misses
slower scraping (TC-SIEM-005 limitation); the Jest 29 dependency chain carries moderate advisories.

---

## K. Immediate next steps

**1. Next task: S4 – Mechanic onboarding & admin verification, backend first** (same backend-first pattern
used for S2 and S3). All its backend dependencies are Tested (S2 auth, S3 storage patterns, S3A document
service). RC-04 is decided in the register (ID front/back or licence, selfie, optional proof; 10 MB; 6 files;
checklist and fixed reasons; 3 resubmissions).

- **Requirements:** F-04, F-05, F-19 (A-02 – A-04), US-002, US-011, US-013, US-014, US-015, US-043 (moved to S4
  by register v3), NFR-013, SEC-63, PRO-03; S4 IT tasks 8 – 11 (`Implementation.md` §5.3 S4).
- **Prerequisites to check first:** document service container running; read RC-04 values in
  `docs/spec/Decisions_Register.pdf`; OQ-23 for how A-04 is exposed; consent text for selfies (OQ-24).
- **Expected files:** new `backend/src/modules/verification/` (mechanic upload proxy via
  `shared/document-client.ts`, verification status), `backend/src/modules/admin/routes.ts` (queue oldest first,
  review, document view through the document service, approve/reject with required reason, user list/search),
  writes to `MechanicDocument` and `AuditLog`, `config/business.ts` (RC-04 values), `shared/errors.ts`, `app.ts`;
  possibly a migration for resubmission counters/rejection reasons; tests in `backend/tests/integration/`.
- **Acceptance criteria:** mechanics upload only their own documents through the API → document service; a
  document is visible only to admins via the API (never a direct link); Pending/Rejected mechanics are refused
  on job APIs; approve/reject changes status, records reason and audit entry; integrity failure shows
  `DOCUMENT_INTEGRITY_FAILED`; S4 acceptance list in `Implementation.md`.
- **Tests that must pass:** TC-VER-001 – 017 (API parts), TC-ADM-001 – 004, TC-FILE-004, TC-DOC-015/016 where
  applicable, plus the existing 136 + 32 tests and CI.

**2. Parallel / still-open dependencies (do not skip):**
- S2 app shell (Flutter G-01 – G-06, RTL, secure token storage, FCM) and React admin A-01 – needed before any
  S3/S4 screen can be finished.
- Team reviews: IMP-19 – 29 (open items 9, 11), placeholder prices, Firebase project.
- S1A lab when the Proxmox host is available; then S3A lab parts (open item 12).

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
