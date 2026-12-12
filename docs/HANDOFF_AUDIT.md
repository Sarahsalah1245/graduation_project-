# Fenak – Handoff audit (2026-12-12)

Second, evidence-based review of `Handoff.md`. Scope: review and documentation only. No source code,
schema, migration, Docker configuration, dependency, Firebase/billing setting or specification was changed.
Evidence was gathered by reading the code, the Decisions Register PDF (text extracted locally), `docs/*`,
Git history and the GitHub Actions API. Two runtime checks were also run on the local stack; both are
described below with their exact results.

Evidence labels: **Verified (run)** = executed and observed · **Verified (code)** = read in the code, not
executed · **Not Verified** · **Pending** = needs a team decision or external input.

---

## 1. Firebase phone OTP and cost

**Three modes exist; they are not equivalent.**

| Mode | How it works in this repo | Sends SMS? | Cost | Status |
|---|---|---|---|---|
| 1. Simulated dev OTP (`OTP_PROVIDER=dev`, default) | The client sends `dev-otp:<phone>`; `DevOtpVerifier` accepts it (`backend/src/modules/auth/otp.ts`). Refused when `NODE_ENV=production` (`config/env.ts`) | No | None | **Verified (run)**: used by `npm test`, `npm run smoke` and CI |
| 2. Firebase test phone numbers (`OTP_PROVIDER=firebase`) | Fictional numbers with fixed codes are configured in the Firebase console. The client gets an ID token through the Identity Toolkit REST API (`sendVerificationCode`, then `signInWithPhoneNumber`, in `backend/scripts/smoke.ts`); the API verifies the token with `FirebaseOtpVerifier` (RS256, Google keys, `aud`/`iss`) | No (by Firebase's design for test numbers) | None expected | **Not Verified**: no Firebase project or keys exist yet (owner Aml) |
| 3. Real SMS phone auth | The same code path with a real number; Firebase sends an SMS | Yes | Billed per SMS on the Blaze plan (register TD-12) | **Not used**; must not be enabled without the approval below |

**What the register decides** (TD-12 and conflict 6, update 10 Dec 2026):
- Firebase test phone numbers in development and testing.
- A small SMS budget with a hard cap and a budget alert, **approved by the supervisor, only for the final demo**.
- SMS region limited to Egypt. This is "the one paid exception to the free-tier constraint".
- The team decision of 2026-12-12 (IMP-33): the 17 Dec demo uses **test numbers**.

So the 17 Dec demo needs no real SMS, and the free-tier constraint holds while only modes 1 and 2 are used.

**Pending decisions:**
- Whether the 28 Dec defense counts as the "final demo" that may use paid SMS, and whether the supervisor has approved the capped budget. **Pending (team / supervisor).**
- Whether a project without billing (Spark plan) can use phone auth with test numbers. **Not Verified**: Aml should confirm in the Firebase console without enabling billing.

**Confirmed gaps in the Firebase test-number path (Verified (code)):**
1. `FIREBASE_TEST_NUMBERS` is **not in `.env.example`** and is **not passed to the `smoke` container** in `compose.yaml`. Only `OTP_PROVIDER` and `FIREBASE_WEB_API_KEY` are passed.
2. `smoke.ts` registers every account with `randomPhone()`. In Firebase mode `otpToken()` accepts only phones listed in `FIREBASE_TEST_NUMBERS`, so the first registration would throw.
3. `smoke.ts` (Google customer phone check) hard-codes `dev-otp:` and would be refused in Firebase mode.
4. Phones are unique per account, so a repeated run with the same test numbers would hit "phone already registered" unless the data is reset.
5. The REST call sends no reCAPTCHA / app-verification token. Whether Identity Toolkit accepts that for test numbers is **Not Verified**.

**Consequence:** `README.md`, `docs/DEMO.md` and the previous `Handoff.md` describe `npm run smoke` in Firebase mode as ready; it is not. The server-side verifier is implemented and unit-tested with locally signed tokens. The end-to-end Firebase test-number flow is **not implemented in the smoke test and not verified**.

**Minor inaccuracy elsewhere:** `docs/DECISIONS.md` IMP-33 says Google sign-in is shown with "locally signed test tokens". The code uses `dev-google:<uid>` strings (`DevOtpVerifier.verifySocial`); locally signed tokens appear only in unit tests.

**Smallest proposed task** (S2, fix only, needs team OK):
- Pass `FIREBASE_TEST_NUMBERS` to the smoke container and add it to `.env.example`.
- In Firebase mode, make `smoke.ts` use the listed test numbers for the phone sign-ups (dev tokens for the rest) and skip or reset duplicate phones.
- Run once against Aml's project with test numbers only.

## 2. AI worker failure vs document viewing

> **Resolved after the audit (tag `milestone-6-demo`):** `compose.yaml` now uses `service_started` for the AI worker, and the document-service test "AI worker unreachable" proves upload (findings `unavailable`) and admin list/open work with no AI worker. The findings below describe the state at audit time.

**Code (Verified (code)):**
- Uploads and storage are done only by the document service (`document-service/src/app.ts`, `POST /v1/documents`). The AI call is one step in that pipeline: `(deps.ai ?? noAi).imageQuality(body)`, JPEG only.
- `HttpAiChecker` (`document-service/src/ai.ts`) has a 5-second timeout. Any error, non-2xx answer or timeout returns `{ status: 'unavailable', advisory: true }` and the upload continues.
- Opening or downloading a document (`GET /v1/documents/:id`) **does not call the AI worker**. It enforces the actor role (mechanics refused), decryption via OpenBao, the SHA-256 integrity check (mismatch → `integrity_failed`, high-priority event, 409) and an access-log row for every attempt.
- The admin decision (`backend/src/modules/admin/routes.ts`) reads stored findings and never requires them.

**Tests:**
- `document-service/tests/service.test.ts` "IMP-32 … upload continues when the AI worker is down" covers only the **upload**, with an injected stub. It does not exercise `HttpAiChecker` against an unreachable host, and does not open a document afterwards. **No automated test proves admin viewing works with the AI worker stopped.**

**Runtime check run in this audit (Verified (run), 2026-12-12):**
- Ran `docker compose stop ai-worker`, then the smoke test with `--no-deps` (so the worker stayed down), then `docker compose start ai-worker`.
- Result:
  - Upload of the 4 documents, ClamAV, hashing, encryption: **ok**
  - Submit, admin queue, admin review: **ok**
  - Admin opens a document (decrypted, hash-checked): **ok**
  - Mechanic refused: **ok**
  - Admin approves: **ok**
  - CSRF refusal: **ok**
  - Only "the AI worker checked photo quality" **failed**, which is the expected `unavailable` status.
- The same run also failed matching and emergency checks. The cause is unrelated to the AI worker (finding 5.1 below).

**Confirmed gap (Verified (code)):** in `compose.yaml` the document service has `depends_on: ai-worker: condition: service_healthy`. If the AI worker is unhealthy **at start-up**, the document service does not start, so uploads and admin viewing are unavailable. This contradicts the intent of register conflict 3 ("A-04 keeps working when the AI worker is down") for the start-up case. At runtime, stopping the worker has no effect (shown above).

**Smallest proposed tasks** (S3A/S4, need team OK):
- Change that dependency to `service_started` or remove it.
- Add one automated test: start the document service with `HttpAiChecker` pointing at an unreachable URL, upload a JPEG (expect 201 and `ai:unavailable`), open it as admin (expect 200 and one access-log row).

## 3. Retention, legal holds and backups

**Approved rules** (Register RC-15, SD-12, conflict 4, updates of 10 Dec 2026; RC-15 marked "pending L-05/L-08"):

| Data | Rule |
|---|---|
| Exact request location | deleted 30 days after the request ends |
| Chat | 30 days after Completed / Cancelled; **chats linked to an open report or dispute are held until it is resolved** |
| Request photos | 90 days |
| Selfies and face data | kept encrypted 30 days after the admin's decision, then deleted; face embeddings never stored; legal hold for open reports |
| Rejected mechanics' documents | 30 days after the final rejection |
| Approved documents | kept while the account is active, then 30 days |
| Submission history (GAP-10) | metadata, hashes, AI findings and reasons are kept |
| Logs / audit / backups | 180 / 365 / rolling 30 days |

**Implementation (Verified (code)):**

| Item | State |
|---|---|
| Retention values | Constants in `backend/src/config/business.ts` (`retentionDays`). **Not referenced by any code.** |
| `deleteAfter` columns | On `MechanicDocument`, `RequestPhoto`, `ChatMessage` (`schema.prisma`). **Never written by any code.** |
| Retention jobs | **None.** The only BullMQ queues are `dispatch` and `offers`. |
| Legal hold | **Not represented**: no hold field or table; `Report` has no link to chats or documents that a job could check. |
| Deletion respecting open reports/disputes | **Not implemented** (no deletion exists). There is no automatic deletion either, so nothing is deleted wrongly today. |
| Document deletion | `DELETE /v1/documents/:id` in the document service removes the ciphertext and keeps hash and history; covered by TC-DOC-014. **Nothing in the API calls it.** |
| Selfie 30-day deletion, rejected-document deletion | **Not implemented.** |
| Submission history | Partially: `MechanicDocument` rows keep hash and `aiFindings`; the document service keeps an append-only hash and access log; rejection reasons are in the audit log. |
| Chat | No chat endpoints exist (S10). |
| Backups | **None.** Procedure written in `docs/runbooks/document-security.md` §5 (GAP-39); no backup job, no `backup/` objects, no PostgreSQL dumps. |
| Restore | `POST /v1/documents/:id/restore` (IMP-27) looks for `backup/<object key>`. Tested only with a backup object planted by the test. **A restore from a real backup has never been possible or tested.** |

**Unresolved:** RC-15 is "pending L-05/L-08" in the register. The 2026-12-12 team decisions record the legal checks as done, but the written answers are not in the repository. **Pending (team):** confirm the final retention values before the retention jobs are built.

## 4. Git state and reproducibility (Verified (run), 2026-12-12)

| Item | Value |
|---|---|
| Branch | `main` |
| HEAD | `9e3ffa1c4308be31237cc7aa3db992b708da52d5` ("Docs: Handoff.md rewritten in the A-M handoff structure") |
| `origin/main` | same SHA after `git fetch` – local and remote in sync |
| Recent commits | `9e3ffa1` docs; `8dd5099` docs (sprint board); `0ea1c50` PoC (code); `9dae5f9`, `439a8c4` docs |
| Working tree before this audit | clean |
| Working tree after this audit | `Handoff.md` modified, `docs/HANDOFF_AUDIT.md` new – **uncommitted, as instructed** |
| CI | GitHub Actions `push` runs on `9e3ffa1`, `8dd5099`, `0ea1c50`: **success** |

**Reproducibility:**
- Each CI run is a fresh clone on Ubuntu running `npm run up`, `npm test` and `npm run smoke`. That is evidence that a fresh clone builds and passes, as long as the smoke test runs soon after start-up (see 5.1).
- A fresh clone on Windows has **Not been Verified**; only this working copy was used. The team rehearsal on a second laptop is still open.

## 5. Other findings from this audit

### 5.1 Demo data goes stale after 30 minutes (confirmed, Verified (run))
- Matching ignores mechanics whose location is older than `locationMaxAgeSec` = 30 minutes (`backend/src/config/business.ts`, `modules/matching/strategies.ts`).
- The seed stamps `locationUpdatedAt: new Date()` when `npm run up` runs the `migrate` container.
- Observed: seeded locations stamped 12:24 UTC; at 15:22 UTC the smoke test failed 13 checks (routine matching 0 results, no emergency alerts).
- After `npm run up` (which re-seeds) the smoke test passed **47/47** again.

**Impact:** the live demo and `npm run smoke` fail if more than 30 minutes have passed since `npm run up`. CI is unaffected because it starts fresh.


**Fix applied after the audit (working tree, not committed):**
- The demo mechanic list and positions moved to `backend/prisma/demo-data.ts`, used by both `prisma/seed.ts` and `scripts/smoke.ts`.
- At the start of section 3, `smoke.ts` logs each seeded mechanic in once and sends `isAvailable` + location through the existing `PATCH /v1/mechanic/work`, reusing those sessions later. That is 3 more logins per run than before, well under the 20/min limit.
- New check: "the 8 seeded mechanics report their current location". The smoke test now has 48 checks.
- `docs/DEMO.md` Flow 3 shows the same call for manual demos.
- Verified: the seeded locations were aged by 3 hours in the local dev DB, then the smoke test ran: **48/48 passed**. The matching rule (`locationMaxAgeSec`) is unchanged.

### 5.2 Project readiness (objective)

| Level | State |
|---|---|
| Backend Proof of Concept | **Reached.** Five flows end to end through NGINX → API → worker / document service / AI worker, in Docker, with automated tests and CI |
| Functional MVP (S9 sign-off) | **Not reached.** No app screens, no request lifecycle after Accepted, no chat or ratings, no push, no payments, no lab controls |
| Frontend | **Not started:** no `mobile/`, `admin-web/` or `vendor-portal/` folder |
| Infrastructure and network security lab | **Not started** (lab host 10 Jan 2027). Docker networks only imitate the zones |
| Final product | **Not started** |

Demonstrated end to end: sign-up and login (dev tokens), admin MFA, mechanic documents to admin decision, routine request to accept, emergency rounds with real-time alerts, parts by car. All of these are **backend-only** and driven by HTTP and Socket.IO calls.

| Area | Status |
|---|---|
| Firebase | Verifier implemented; real project **Pending** |
| Payments | Not started |
| Monitoring / SIEM | pino security events only; Wazuh, Prometheus and Grafana not started |
| Network segmentation / VPN | Not started (Docker networks only) |
| Roadside availability protection (S8A) | Not started; only application rate limits |
| Testing | Automated API, document service and AI suites plus smoke; manual checks of database hardening; no formal TC-VER / TC-ADM / TC-RSA runs, no UI, load or lab tests |

### 5.3 Documentation corrections needed outside `Handoff.md` (not made: out of scope)
- `README.md`, `docs/DEMO.md`: Firebase-mode smoke is not ready (section 1); add the 30-minute freshness rule (5.1).
- `docs/DECISIONS.md` IMP-33: "locally signed test tokens" → `dev-google:` simulated tokens.
- `.env.example`: add `FIREBASE_TEST_NUMBERS` (configuration change, needs approval).
