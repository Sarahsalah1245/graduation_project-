# Implementation progress and traceability record

Statuses: **Not Started** · **In Progress** · **Implemented** (code exists, not fully verified) · **Tested** (behaviour verified by executed tests listed below) · **Blocked**.
A feature is complete only when it is **Tested**. Test IDs are the original IDs from `docs/spec/Test_scenarios.md`.

Last updated: 2026-12-10.

## Sprint status

| Order | Sprint | Status | Notes |
|---|---|---|---|
| 1 | S0 Decision closure & foundations | In Progress | Repository, ERD (17 entities, `backend/prisma/schema.prisma`), migrations, CI, PR security checklist, env example, decision log done. Supervisor approvals, Figma, rules of engagement and dataset register are team activities. |
| 2 | S1 Matching PoC | **Tested** | WeightedScore + NearestFirst strategies, registry, simulated dataset, tuning report script. Tuning report not yet reviewed by the supervisor. |
| 2 | S1A Network & monitoring lab | Not Started | Needs the Proxmox lab host (decision 7). Lab configuration files (NGINX, compose profiles) will be added to `infra/`. |
| 2 | S1B AI PoC | Not Started | Python AI worker; synthetic dataset register required first (SEC-67). |
| 3 | S2 Authentication, roles, consent, shell | In Progress | **Backend Tested.** Flutter shell (G-01 – G-05) and React admin login (A-01) not started. SIEM shipping is pino structured security events (MVP decision); Wazuh in the final product. |
| 4+ | S3 – S13, S10A, S11, S11A, S11B | Not Started | |

## Requirement status (implemented so far)

| Requirement | Status | Implementation | Verified by |
|---|---|---|---|
| FR-AUTH-01, 02 (registration, server validation) | Tested (API) | `backend/src/modules/auth/routes.ts` | TC-AUTH-001 – 009, TC-SEC-013 |
| FR-AUTH-03 (bcrypt + JWT login, generic error) | Tested (API) | `auth/routes.ts`, `auth/tokens.ts`, `auth/password.ts` | TC-AUTH-011, 012, TC-SEC-002 – 005 |
| FR-AUTH-04 (role-based routing) | Tested (API hint) | `next` field in login/register responses | TC-AUTH-002, 009, 014 |
| FR-AUTH-06 (logout) | Tested (API) | `/v1/auth/logout` | TC-AUTH-018/019 (API part), TC-SEC-026 |
| FR-PRIV-01 (consent) | Tested (API) | Consent row with notice version in the registration transaction | TC-PRIV-001 |
| FR-ADM-01 (admin-only access, A-01) | Tested (API) | `/v1/admin/auth/*`, `/v1/admin/*`, TOTP MFA | TC-SEC-006, 007, 039, TC-ROLE-001 |
| FR-MAT-01 – 04 | Tested (unit) | `backend/src/modules/matching/*` | TC-MAT-001 – 013, 018, 019 (unrated part) |
| FR-RSA-02 (selection part) | Tested (unit) | `NearestFirstStrategy.selectRound` | TC-RSA-015, 017 (selection only; dispatch timing is S8) |
| NFR-002, NFR-003, NFR-004 | Tested (API) | guards, bcrypt, Zod strict schemas, Prisma parameterised queries | TC-AUTH-005, 015, TC-SEC-013 |
| NFR-010 (Arabic data) | Tested (API) | UTF-8 database, AR/EN error catalogue | Arabic-name test, localisation test |
| BR-01, 02, 03, 04, 29 | Tested (API) | | TC-AUTH-001, 004, consent test, TC-AUTH-012, TC-SEC-006/007 |

## Security controls

| Control | Status | Where | Verified by |
|---|---|---|---|
| SEC-02 JWT (HS256 only, iss/aud/exp, separate admin audience and secret) | Tested | `auth/tokens.ts` | TC-SEC-003, 004, 005, 006, 007 |
| SEC-03 deny-by-default RBAC | Tested (auth framework) | `auth/guards.ts` | TC-SEC-006, 007, TC-ROLE-002 |
| SEC-05 bcrypt | Tested | `auth/password.ts` | TC-AUTH-005 |
| SEC-06 password policy (values IMP-03) | Tested | `auth/password.ts` | TC-SEC-040 |
| SEC-07 anti-enumeration (message + timing) | Tested | dummy-hash compare, identical lockout for unknown phones | TC-AUTH-012, TC-SEC-002 |
| SEC-08 lockout / rate limits (auth) | Tested | `auth/lockout.ts`, `shared/rate-limit.ts` | TC-SEC-001, admin lockout test |
| SEC-09 session revocation | Tested | `auth/tokens.ts` | TC-SEC-026, refresh-reuse test |
| SEC-11 admin hardening (no self-registration, MFA, 15-min idle, 30-min lockout) | Tested (API) | `scripts/create-admin.ts`, `adminAuthRouter` | TC-SEC-039, admin lockout test |
| SEC-13 strict input validation | Tested | `shared/http.ts` `parse()` | TC-AUTH-007, TC-SEC-013 |
| SEC-14 parameterised queries | Implemented | Prisma only; least-privileged DB role still to be created | Review |
| SEC-19 log redaction | Tested | `shared/logger.ts` | TC-SEC-024 (logger unit test) |
| SEC-20 append-only audit log | Tested | migration trigger, `shared/audit.ts` | TC-SEC-031 |
| SEC-23 secrets not in repo, validated at start | Implemented | `config/env.ts`, `.gitignore`, `.env.example` | Review |
| SEC-30 dependency scan in CI | Tested (locally) | `npm audit` + `scripts/audit-check.js` gate in CI; Zod upgraded to 4 to clear a High advisory; 2 build-time exceptions (IMP-14) | TC-SEC-035 (local run: no blocking advisories) |
| SEC-33 API hardening (CORS, headers, no stack traces, body limit) | Tested | `app.ts`, `shared/http.ts` | TC-SEC-034, malformed-JSON test |
| SEC-44 client IP only via trusted edge | Implemented | `trust proxy` = `TRUST_PROXY_HOPS` | Lab test in S1A (TC-NET-015) |

## Test execution record

Environment for the runs below: Windows 11, Node 24.19, PostgreSQL 16 (embedded binaries, UTF-8, IMP-01), Redis in-memory stand-in (IMP-01). CI repeats them on real PostgreSQL 16 + Redis 7.

| Date | Suite | Result | Test IDs |
|---|---|---|---|
| 2026-12-10 | `tests/unit/matching.test.ts` | 23 / 23 pass | TC-MAT-001 – 013, 018, 019 (scoring part); TC-RSA-015, 017 (selection) |
| 2026-12-10 | `tests/unit/otp-and-logging.test.ts` | 3 / 3 pass | TC-AUTH-020 (Firebase token verification), TC-SEC-024 (redaction) |
| 2026-12-10 | `tests/integration/auth.test.ts` (re-run after Zod 4 upgrade) | 36 / 36 pass | TC-AUTH-001 – 009, 011, 012, 014 – 016, 018 (API), 019, 020; TC-PRIV-001; TC-SEC-001 – 007, 013, 026, 031, 034, 039, 040; TC-ROLE-001, 002 |

### Defects found and fixed during the runs

| Found by | Defect | Fix | Retest |
|---|---|---|---|
| Seed run (Arabic service names) | Local embedded PostgreSQL cluster initialised with WIN1252 encoding, so Arabic text failed to store | Cluster initialised with `--encoding=UTF8`; Arabic-name registration test added (NFR-010) | Pass |
| Server smoke run | `npm run dev` did not load `.env`; the start-up validator refused to start (correct fail-closed behaviour) | Scripts use `--env-file` | Pass (health, ready, metrics port, login) |
| TC-AUTH-003 first run | Test counted all users after deleting `phone` from the payload (test defect, not product) | Test keeps the phone before deleting the field | Pass |
| TC-MAT-010 first run | Expected value assumed radius 5 km; a single candidate correctly widens to 20 km (test defect) | Expected value recomputed for 20 km | Pass |

### Not yet executed (needs later sprints or the lab)

- TC-AUTH-010 (Pending mechanic never matched end to end) – S6 wiring; the filter itself is covered by TC-MAT-001.
- TC-AUTH-013, 017, TC-LOC-* – Flutter app (not started).
- TC-NET-*, TC-SIEM-*, TC-RVB-*, TC-AVL-*, TC-DOC-*, TC-AIV-* – lab and M11 sprints.
