# Implementation decision log

The three specification files in `docs/spec/` are the source of truth. This log records only what
the specifications **do not fix** and that the implementation had to choose, so the team can confirm
or change each item. Nothing here changes a documented requirement, ID or decided value.

Status: **Proposed** = chosen by the implementation, awaiting team confirmation; **Confirmed** = approved by the team.

| ID | Topic | Decision taken in code | Why | Spec reference | Status |
|---|---|---|---|---|---|
| IMP-01 | Local development without Docker | `scripts/local-postgres.ts` runs PostgreSQL 16 (embedded binaries, UTF-8) on the same port as `infra/docker-compose.dev.yml`; `REDIS_URL=memory://` selects an in-process Redis stand-in for **dev/test only** (refused when `NODE_ENV=production`). CI (`.github/workflows/ci.yml`) always uses real PostgreSQL 16 and Redis 7. | Docker Desktop's engine was not available on the development machine; tests must still run against a real PostgreSQL | NFR-015, Test_scenarios 1.2 | Proposed |
| IMP-02 | bcrypt implementation | `bcryptjs` (pure JavaScript implementation of bcrypt, `$2b$` hashes, cost 12) instead of the native `bcrypt` addon | Same algorithm and hash format; avoids native build failures on Windows/Node 24 | NFR-003, SEC-05 | Proposed |
| IMP-03 | Password policy values | Minimum 8, maximum 72 characters, at least one letter and one digit, blocked common-password list. Configurable in `backend/src/config/business.ts` | GAP-01 is decided in the Conflicts & Team Decisions Register, which is **not** among the three files provided | SEC-06, TC-SEC-040 | Proposed – replace with the register value |
| IMP-04 | Service-type list | Prototype list of 8 types with EGP price ranges in `backend/prisma/seed.ts` (incl. `roadside_emergency`) | RC-14 is decided in the register, not in the three files | RC-14, Revision 3 data model | Proposed – replace with the register list |
| IMP-05 | Score normalisation | `D = 1 − distance / radius-in-use`; `Rn = rating / 5` (unrated uses the displayed 5.0); exactly-at-radius counts as inside | OQ-18 fixes weights, E values and tie-break but the three files do not give the D and Rn formulas | RC-06, OQ-18, TC-MAT-005, TC-MAT-009 | Proposed |
| IMP-06 | 18+ check | Registration requires an explicit `ageConfirmed: true` attestation; no date of birth is stored | Data minimisation (NFR-006): the only purpose is the age gate | RC-01 "18+" | Proposed |
| IMP-07 | Phone OTP | The app completes Firebase phone auth; the API verifies the Firebase ID token (RS256, Google keys, `aud`/`iss`, `auth_time` ≤ 10 min) and requires its phone number to equal the registration phone. `OTP_PROVIDER=dev` (tokens `dev-otp:<phone>`) is refused in production | Decision 6 (Firebase test numbers); avoids shipping the Firebase Admin SDK just for token verification | RC-01, SEC-38, TC-AUTH-020 | Proposed |
| IMP-08 | Admin MFA | TOTP (RFC 6238, authenticator app). Admin accounts are created only by `backend/scripts/create-admin.ts`, which prints the initial password and enrolment URI once and writes `admin.created` to the AuditLog | SD-04 decides "MFA" without naming a factor; ASM-02 requires a logged procedure | SEC-11, ASM-02, TC-SEC-039 | Proposed |
| IMP-09 | Session revocation | Access JWT carries a session id (`sid`) and token version (`tv`). Logout revokes the session (refresh tokens + `revoked-sid` key in Redis for the access-token lifetime); password change/suspension bumps `tv`; reuse of a rotated refresh token revokes the session | SD-05 mechanism is left to the implementation | SEC-09, TC-SEC-026 | Proposed |
| IMP-10 | Library majors | Express 4, Prisma 6, Zod 4 (upgraded from 3 for advisory GHSA-mrhx-c7xc-m3w5 on the request-validation path), Jest 29 pinned (exact versions in `package-lock.json`) | Stable majors; Prisma 7/8 changes the client model | TD-05 | Proposed |
| IMP-11 | Metrics exposure | Prometheus metrics on a separate port (`METRICS_PORT`, default 9464), never on the public API port | Only the Monitoring zone may scrape (PRO-13 Prometheus flow) | SEC-45, DoD 12 | Proposed |
| IMP-12 | Admin audience | Admin panel tokens use a separate secret and audience (`fenak-admin`); a token of the wrong audience gets **403** (TC-SEC-006/007). VPN-only access to the admin panel is enforced at the NGINX edge (allow-list of the VPN subnet), added with the lab configuration | OQ-23 decided "VPN only"; the API cannot see the VPN, the edge can | SEC-42, BR-29 | Proposed |
| IMP-13 | Vendor role in the schema | The `Role` enum already contains `VENDOR` (Revision 4) but no vendor tables, routes or registration exist before S11 | Avoids a later enum migration while keeping vendor features in their sprint | Revision 4, Implementation 5.3 S11 | Proposed |
| IMP-14 | Accepted dependency exceptions | `backend/scripts/audit-check.js` fails CI on any High/Critical production advisory except GHSA-ggr8-5vv4-36mx and GHSA-7589-6fvf-x4pw (Prisma 6 CLI config loader; build-time only, never handles request input). Review by 2027-01-31 or on the Prisma 7 migration | SEC-30 allows "an accepted exception"; the fix requires a major Prisma upgrade | SEC-30, TC-SEC-035 | Proposed |

## Questions for the team (do not block current work)

1. Please share the *Conflicts & Team Decisions Register* (completed), or confirm IMP-03, IMP-04 and IMP-05. Several decided values (password policy, service types, score formulas) are referenced by the specifications but not written in them.
2. Commit authorship: which name and e-mail should the repository commits use? (See README "Contributing".)
