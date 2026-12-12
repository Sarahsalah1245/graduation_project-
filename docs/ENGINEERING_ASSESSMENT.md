# Fenak – engineering assessment (start of implementation, 10 Dec 2026)

## Understanding of Fenak

An on-demand platform for Greater Cairo and Giza that connects car owners with individually verified
mechanics who come to the customer for routine repairs and roadside emergencies, links vehicle-compatible
spare parts from verified vendors to a service request, and (Revision 5) takes cash or provider-processed
digital payments with a commission ledger. Five roles: Guest, Customer, Mechanic, Vendor, Admin (one role per
account). The IT part adds a five-zone segmented lab, SIEM/IDS monitoring, DoS-resilient roadside assistance,
a secure document pipeline and an advisory-only AI document checker.

## Repository state at start

The GitHub repository was empty. No code, schema or infrastructure existed; the three specification files
were the only inputs. Everything in this repository was created from S0 onward.

## Approved architecture (from the specifications)

- Flutter app (customer + mechanic interfaces), React + TypeScript admin panel (VPN + MFA) and vendor portal (public edge).
- Node.js + Express + TypeScript modular monolith, Prisma, PostgreSQL, Redis (Socket.IO adapter, limits,
  revocation, BullMQ), Socket.IO.
- M11 split: document service (ClamAV, SHA-256, AES-256-GCM, streaming, access log, Garage, OpenBao keys) and a
  separate Python AI worker (advisory only).
- NGINX edge (limit_req, limit_conn, least_conn, 3 replicas in Lab A), step-ca, Wazuh, Prometheus/Grafana.
- Paymob adapter (sandbox only) behind a `PaymentProvider` interface; Kashier fallback.

## Scope

- **MVP (S0 – S9):** Must stories US-001 – 008, 011 – 017, 019 – 029, 034, 035, 037, 038, 042 – 044, basic chat and
  rating, cash payment with the invoice recorded (TC-PAY-010), the IT checklist items in Test_scenarios 9.3.
- **Final product (S10 – S13):** chat/rating/history completion, payments core in sandbox (S10A), vendor portal
  (S11, S11A), vendor payments, payouts, refunds, reconciliation (S11B), reporting and admin management (S12),
  hardening, performance, Red vs Blue round 2, UAT (S13).

## Execution order

S0 → S1 (+ S1A, S1B in parallel) → S2 → S3 → S3A → S4 → S4A → S5 → S6 → S7 → S8 → S8A → S9 (MVP) →
S10 → S10A → S11 → S11A → S11B → S12 → S13.

## Critical dependencies

- Lab host (32 GB Proxmox) for S1A, S8A and Red vs Blue; Docker for the local Compose environments.
- Firebase project (phone auth with test numbers, FCM), Google Maps keys (restricted), Paymob sandbox account.
- Flutter SDK on a development machine (not installed on the machine used so far).
- Synthetic identity-document dataset and register (SEC-67) before S1B / S3A.

## Unresolved questions (see `docs/DECISIONS.md`)

- The *Conflicts & Team Decisions Register* is cited as the source of several decided values (password policy,
  service-type list, score normalisation details) but is not among the three files. Defaults were chosen and
  recorded as IMP-03 – IMP-05 for confirmation.
- Commit identity for the repository.

## Technical risks

| Risk | Mitigation |
|---|---|
| Docker engine unavailable on the development laptop | Embedded PostgreSQL + in-memory Redis for local tests (IMP-01); CI uses real services |
| Socket.IO across 3 replicas | Redis adapter (decided architecture) – implement in S7, test in S8A |
| Python AI worker resource use on the 32 GB host | Staged lab scenarios (decision 7); AI VM off during network attacks |
| Firebase SMS cost | Test phone numbers only until the capped demo budget is approved (decision 6) |
| Scope size vs. team capacity | Strict MVP-first order; later-sprint features are not started early |

## First implementation tasks (done in this phase)

1. S0 scaffolding: repository layout, `.gitignore`, PR template with the security checklist, CI with
   PostgreSQL/Redis services and `npm audit`, environment example, ERD as Prisma schema + migration.
2. S1 matching engine with both strategies and the unit-test suite.
3. S2 backend: registration, login, refresh rotation, logout, device tokens, admin login with MFA, RBAC guards,
   lockout, rate limits, audit log, metrics, structured logging with redaction.

## Update of 11 Dec 2026

The sections above are kept as written on 10 Dec. What has changed since then:

| 10 Dec statement | Now |
|---|---|
| "Docker engine unavailable on the development laptop" (risk table) | Docker works. Local development and tests use Docker PostgreSQL 16, Redis 7, Garage and ClamAV (`infra/docker-compose.dev.yml`). **2026-12-12:** the embedded-PostgreSQL fallback is removed; everything runs from one `compose.yaml` (IMP-30). |
| "Flutter SDK … not installed" (critical dependencies) | Flutter 3.50.3 and the Android SDK are installed; the app is tested on a real Android phone over USB (no emulator). |
| The register "is not among the three files" (unresolved questions) | `docs/spec/Decisions_Register.pdf` (final, 11 Dec) is now in the repository; IMP-03 – IMP-07, 09 and 12 were aligned to it and confirmed. |
| M11 document service storage: "MinIO" | The MinIO image can no longer be pulled without a login. Garage (the register's other named option, TD-02) is used for the local photo store (IMP-23). The lab document store choice is made in S3A. |
| First implementation tasks: S0, S1, S2 backend | Also done: S3 backend (profiles, vehicles, photo storage and pipeline), tested 2026-12-11. The Flutter screens for S2 and S3 are not started. |
| Local folder name contained "%" | Folder renamed to `Baselines_mdFiles`; the Docker workaround was removed. |

Current status and evidence: `docs/PROGRESS.md`.

