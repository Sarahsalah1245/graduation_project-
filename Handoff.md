# Fenak – Project Handoff

**State as of:** 2026-12-12, branch `main` (Proof of Concept commit `0ea1c50`, CI passed; this handoff and the
sprint re-order are in the commit after it).
**Written from:** the repository, the test runs of 2026-12-12 inside the Docker stack, and the CI result.
Nothing below is reported as done unless the code or an executed test shows it.

Status words (same as `docs/PROGRESS.md`): **Not Started** · **Started** · **Implemented** (code, not fully
verified) · **PoC (smoke)** (works end to end in the smoke test, formal test cases later) · **Tested**.

---

## 1. Project in one paragraph

Fenak is on-demand car repair, roadside assistance and spare parts for Greater Cairo and Giza (graduation
project, Zewail City, CSAI School, Group 06CSAI). Customers find **verified** mechanics by location and
expertise, call for roadside help with GPS, and see parts that fit their car. Roles: Guest, Customer,
Mechanic, Vendor, Admin (Verifier / Super-admin); one role per account. **Android only; Google sign-in only**
(no Apple). Payments: Paymob **test mode only**. Specs: `docs/spec/` (Decisions Register PDF first in the
source-of-truth order, then `Implementation.md`, `Security_issues.md`, `Test_scenarios.md`).

## 2. Deadlines and plan

| Date | Milestone |
|---|---|
| **17 Dec 2026** | Milestone 6 (internal): design, Proof of Concept demo, work division |
| 15 Dec | Firebase keys from Aml (for real phone OTP in the demo) |
| 18 – 23 Dec | Fixes and documentation only |
| **24 Dec** | Milestone 7: draft final report to the supervisor |
| **28 Dec (Mon)** | Milestone 8: presentation and Part 1 defense |
| 2027-01-10 | Lab host (Proxmox) ready |
| 2027-01-31 | S1A complete; IMP-14 review (Rana) |

Rules until the lab exists: everything runs locally in Docker; **no Internet deployment**; attack and load
tests only in the isolated lab; synthetic data only (SEC-67); no secrets in images or git.

## 3. Sprint status – in execution order

The sprints are those of `docs/spec/Implementation.md` §5.2. Only the order changed (re-plan of 2026-12-12):
the backend of several sprints was pulled forward as a Proof of Concept; the lab and every app screen move
after the defense. Full board: `docs/PROGRESS.md` → "Sprint board".

### Phase 1 – Proof of Concept (done)

| # | Sprint | Status | What exists | What is left (phase) |
|---|---|---|---|---|
| 1 | **S0** Foundations | **Done** | Register approved; decisions confirmed (`docs/DECISIONS.md`); ERD + 3 migrations; one-command Docker stack; Node 24; CI | Figma (team) |
| 2 | **S1** Matching PoC | **Tested** | WeightedScore / NearestFirst strategies (`modules/matching/`), used by requests | Supervisor review of tuning report |
| 3 | **S1B** AI PoC | **PoC Tested** | `ai-worker/` FastAPI + OpenCV: blur, glare, exposure; advisory only | Dataset evaluation → S4A (4) |
| 4 | **S2** Auth, roles, consent | **Backend Tested** | Register/login, Google + one-time phone OTP, reset, refresh rotation, admin TOTP + HttpOnly cookies + CSRF, rate limits, recovery codes, MFA reset | Real Firebase OTP (1, Aml); app screens (4); edge/VPN (3) |
| 5 | **S3** Profiles, vehicles, storage | **Backend Tested** | Profile, privacy, vehicles (≤ 5), photo pipeline, Garage, 5-min user-bound links | IMP-19 list review; screens (4) |
| 6 | **S3A** Document intake | **Service Tested** | Document service: mTLS (CN + SAN pin), ClamAV, SHA-256, AES-256-GCM via OpenBao, isolated store, integrity blocking, alerts, restore, AI step | Lab parts (3) |
| 7 | **S4** Mechanic onboarding & verification | **PoC (smoke)** | Upload ID front/back, licence, selfie → AI findings → submit → admin queue → review + viewer → approve (checklist) / reject (reason); audit | Resubmissions, push, US-043, screens (4) |
| 8 | **S5 / S6** Requests & booking | **PoC (smoke)** | Service types, routine request, ranked results, choice, offer with 3-min time-out, atomic accept/decline | Expertise/availability edit, scheduling, photos, maps, screens (4) |
| 9 | **S8** Roadside emergency | **PoC (smoke)** | 3 nearest opted-in mechanics alerted over Socket.IO; 90-s rounds 5/10/20 km; first accept wins; one open emergency per customer | Lifecycle, rate policy OQ-26 (4) |
| 10 | **S11** Parts marketplace | **PoC (smoke)** | Vendor + Listing tables, parts filtered by car, Verified vendors only | Vendor sign-up, portal, orders S11A (4) |
| 11 | **S7** Real-time | **Started** | Socket.IO hub, per-user rooms, events via Redis | Status steps after Accepted, FCM, chat (4) |

### Phase 2 – 13 – 28 Dec: no new features (Firebase, rehearsal, report, defense)

### Phase 3 – January 2027
S1A network & monitoring lab → lab parts of S2 / S3A (edge, firewall, Wazuh, step-ca, ClamAV mirror, backups)
→ Express 5 migration (IMP-10) → IMP-14 review.

### Phase 4 – February 2027 onward (dependency order)
App screens for S2 – S3 (Flutter G-01 – G-06, admin A-01) → S4 completion → S4A → S5/S6 completion → S7 →
S8 completion → S8A (lab DoS) → **S9 MVP + Red vs Blue 1** → S10 + S10A (payments, test mode) → S11 completion,
S11A, S11B → S12 → **S13 final + Red vs Blue 2**.

## 4. Test status (2026-12-12)

| Suite | Command | Result |
|---|---|---|
| API (Jest, 8 suites) | `npm test` | **143 / 143** |
| Document service (Jest) | `npm test` | **37 / 37** |
| AI worker (unittest) | `npm test` | **5 / 5** |
| Five demo flows through NGINX | `npm run smoke` | **47 / 47 checks** |
| Dependency gate | CI | passes (2 accepted advisories, IMP-14) |
| CI (GitHub Actions, Node 24, same stack) | push | **passed** on `0ea1c50` |

Not executed yet: formal TC-VER / TC-ADM / TC-REQ / TC-RSA runs for the PoC flows, every lab test (TC-NET,
TC-SIEM-002, TC-AVL, TC-RVB), app/UI tests, load tests (lab only).

## 5. How to run

Requirements: Docker Desktop (≈ 4 GB RAM for containers) and Node.js 24.

```bash
npm run up          # first run: creates .env with random secrets, builds, starts, migrates, seeds synthetic data
npm test            # all suites inside the stack
npm run smoke       # the five demo flows (clears local rate-limit counters first)
npm run demo:totp   # admin MFA code for the demo (-- super for the Super-admin)
npm run logs [svc]  # logs;  npm run down  (keep data)  /  npm run reset  (delete local data)
```

Only `http://127.0.0.1:8080` (NGINX) is published. Demo steps and test accounts: `docs/DEMO.md`. Real
Firebase OTP: set `OTP_PROVIDER=firebase`, `FIREBASE_PROJECT_ID`, `FIREBASE_WEB_API_KEY`,
`FIREBASE_TEST_NUMBERS` in `.env` (untested until Aml sends the keys).

## 6. Architecture (as it runs locally)

Diagrams: `docs/ARCHITECTURE.md`. Compose project `fenak-local`, file `compose.yaml`.

| Network | Services |
|---|---|
| edge | nginx (only published port) |
| app (internal) | api, worker (BullMQ), document-service, ai-worker |
| data (internal) | postgres 16 (TLS only), redis 7 (password), garage (photos), clamav |
| storage-zone (internal) | garage-docs (encrypted documents) – reachable only by document-service |
| management (internal) | openbao (Transit keys; persistent, auto-unsealed with the dev share locally) |
| updates | clamav signature downloads |

One-shot containers: `prepare` (dev CA and certificates), `bootstrap` (DB roles, buckets, OpenBao),
`migrate` (migrations, grants, seed). The API connects as `fenak_app` (no DDL, no TRUNCATE, audit tables
insert/read only). All containers run as non-root users except ClamAV's start-up step.

Key code: `backend/src/modules/` (`auth`, `users`, `vehicles`, `files`, `mechanic`, `admin`, `requests`,
`parts`, `matching`, `realtime`), `backend/src/worker.ts`, `document-service/src/`, `ai-worker/app/`,
`infra/`, `scripts/stack.mjs`, `backend/scripts/smoke.ts`.

### API endpoints (base `http://127.0.0.1:8080`)

| Area | Endpoints |
|---|---|
| Health | `GET /health`, `GET /ready` |
| Auth (S2) | `POST /v1/auth/register`, `/login`, `/social` (Google), `/phone/verify`, `/password/reset`, `/refresh`, `/logout`, `/device-tokens` |
| Profile, vehicles, files (S3) | `GET/PATCH /v1/me`, `POST /v1/me/phone`, `PUT/DELETE /v1/me/photo`, `GET /v1/me/privacy`; `GET /v1/vehicles/catalogue`, `GET/POST /v1/vehicles`, `PATCH/DELETE /v1/vehicles/:id`; `GET /v1/files/:token` |
| Mechanic (S4) | `GET /v1/mechanic/status`, `POST /v1/mechanic/documents?docType=`, `POST /v1/mechanic/verification/submit`, `PATCH /v1/mechanic/work` |
| Requests (S5/S6/S8) | `GET /v1/service-types`; `POST /v1/requests`, `POST /v1/requests/emergency`, `GET /v1/requests/:id`, `GET /v1/requests/:id/matches`, `POST /v1/requests/:id/select` |
| Mechanic jobs | `GET /v1/jobs/offers`, `POST /v1/jobs/offers/:id/accept`, `POST /v1/jobs/offers/:id/decline`, `GET /v1/jobs/:id` |
| Parts (S11) | `GET /v1/parts?vehicleId=` |
| Admin auth | `POST /v1/admin/auth/login` (password + TOTP or recovery code), `/refresh`, `/logout` |
| Admin (S4) | `GET /v1/admin/me`, `/dashboard`, `/verifications`, `/verifications/:mechanicId`, `/documents/:docId`; `POST /v1/admin/verifications/:mechanicId/approve`, `/reject`; Super-admin: `POST /v1/admin/documents/:docId/restore`, `/admins/:adminId/mfa-reset` |
| Real-time | Socket.IO at `/socket.io/` with the access token; events `emergency:alert`, `offer:new`, `offer:closed`, `offer:declined`, `offer:expired`, `request:accepted`, `request:dispatch_round`, `request:no_mechanic`, `verification:decided`, `document:reupload_required` |

Errors: `{ "error": { "code", "message" } }` in Arabic or English (`X-Lang`). Mobile clients send
`Authorization: Bearer` and `X-App-Version`; admin sessions use HttpOnly cookies + `x-csrf-token`.

## 7. Security status (short)

| Done (local stack) | Later |
|---|---|
| JWT + bcrypt + lockout + rate limits; admin TOTP, cookies, CSRF, recovery codes | Edge rate limits and DoS tests (S8A, lab) |
| Least-privileged DB role (SEC-14), TLS to PostgreSQL (SEC-48), mTLS to the document service | Firewall, VPN, IDS, Wazuh (S1A) |
| Photo pipeline with ClamAV, metadata removal, short user-bound links | step-ca instead of the dev CA |
| Documents: encryption, hash check on every open, access log, alerts, isolated network | Backups and real restore source (GAP-39) |
| AI findings advisory only; admin decides | Retention jobs, legal holds |
| Secrets only in git-ignored `.env`; dependency gate in CI | Payment security (S10A, test mode) |

## 8. Owners and open items

| Item | Owner | Due |
|---|---|---|
| Firebase project: test numbers, Egypt-only SMS, Google sign-in, App Check, budget alert; send project ID, Web API key, test numbers | **Aml** | **15 Dec** |
| Market prices for the 10 service types (placeholders now) | **Shaimaa** | before the report |
| Test-data register (SEC-67) entries for the synthetic images and demo seed | **Sara** | before 17 Dec |
| IMP-14 dependency-advisory review | **Rana** | 2027-01-31 |
| Lab key custodians (two-person OpenBao unseal) | **Rana, Shaimaa** | S1A |
| Review the expanded vehicle list `docs/proposals/vehicle-catalogue-IMP-19.md` (not merged) | Team | before 23 Dec |
| Update US-054 and FR-AUTH-08 in the SRS / register PDF to "Google only" | Team | before the report |
| Rehearse `docs/DEMO.md` from a fresh clone on a second laptop | Team | 16 – 17 Dec |
| Remove the old local Docker projects `fenak` and `fenak-dev` (volumes) when not needed | Developer machine | any time |

## 9. Known limitations

1. No user interface yet: the demo uses API calls and the smoke test (screens are phase 4).
2. Real Firebase phone OTP not yet tried (waiting for keys); the default demo uses dev tokens.
3. S1A was planned before S2 but follows the PoC (lab host in January); nothing is exposed beyond 127.0.0.1.
4. The document restore (IMP-27) has no backup copies to restore from until backups exist (GAP-39).
5. ClamAV's start-up step runs as root (official image); the scanner itself does not.
6. Placeholder service prices; vehicle list IMP-19 still the short one.
7. Schema lacks Revision 4 order statuses and all Revision 5 payment tables (S11A, S10A).

## 10. Rules for whoever continues

- Read this file, then `docs/PROGRESS.md` (open items, sprint board), `docs/DECISIONS.md`, and the specs.
- Source of truth: the Decisions Register PDF, then the newer document. If something is unclear or conflicts,
  **stop and ask** before changing code. No new technologies without a recorded decision.
- Modular monolith API + separate document service + AI worker; follow the sprint board order.
- Enforce roles and business rules server-side; AI never changes a verification status.
- Documents only through the document service. Synthetic data only. Payments in test mode only.
- Attack, DoS and load tests only in the isolated lab under the signed rules of engagement (SEC-68).
- Every change: tests (`npm test`, `npm run smoke`), update `docs/PROGRESS.md` and this file, PR security
  checklist. Never report results that were not actually produced.
