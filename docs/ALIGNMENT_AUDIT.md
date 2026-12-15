# Fenak – alignment with the Master Prompt (2026-12-12)

Branch `alignment/master-prompt` (from `main` = `c8b2237`, tag `milestone-6-demo` unchanged). Documentation only: no code changed.

**References and their order** (Master Prompt §0, alignment prompt §2):
1. Decisions explicitly taken by the project owner.
2. The Conflicts & Team Decisions Register (`docs/spec/Decisions_Register.pdf`).
3. The specs in `docs/spec/`.
4. The repository, for the current state.
5. `FENAK — MASTER IMPLEMENTATION PROMPT` (kept outside the repository, merged 12 Dec 2026). It is the controlling *implementation* reference below the register and specs.

The original IA, User Stories, Features Specification and SRS are **not in the repository**. This audit uses the three engineering specs plus the register; screen names come from them, the Master Prompt §9 and Figma.

**Evidence used:**
- `git` state;
- `backend/src/app.ts` and `modules/*/routes.ts`;
- `prisma/schema.prisma`;
- the register text (extracted from the PDF);
- the Figma file `8LRJr1CFforcN0jiD9GtHL`, read through the Figma connector (pages, frames, variables, components).

**Owner decisions taken on 2026-12-12 (this audit; report accepted by the owner the same day):**
1. The new Figma file is the visual reference.
2. Flutter state management follows register **TD-04**: Provider + ChangeNotifier, with Drift for the offline queue.
3. The Vendor Portal stays **React + TypeScript**; IMP-38 (vendor in Flutter web) is **Withdrawn**.
4. The customer bottom tabs follow register **IA-01**.

## A. Alignment report

| | Findings |
|---|---|
| **Already aligned** | Backend modular monolith, PostgreSQL 16 + Prisma, Redis / BullMQ / Socket.IO, NGINX, Docker Compose, Garage, Document Service, AI Worker (advisory, start-up independent since `c8b2237`), OpenBao, ClamAV. Matching weights 0.3 / 0.4 / 0.3 and radii 5 → 10 → 20 km in `backend/src/config/business.ts`. Emergency nearest-first, 3 per round, 90 s rounds. Registration hands customers to C-16 (`next: 'C-16'`), as INC-09 requires. Paymob not connected (test mode only). |
| **Inconsistent** | `Handoff.md` matching-weights wording (fixed). README and Handoff named `admin-web/` and `vendor-portal/`, but the Master Prompt uses `web/admin/`, `web/vendor/` and `web/packages/` (fixed). My Step 0 plan: blue `#1F4E8C`, Riverpod, vendor in Flutter, role-based phase order, "no Figma" (all corrected; see B). |
| **Missing** | All client code: Flutter customer and mechanic app, React admin and vendor apps (no `mobile/` code, no `web/`). Backend parts listed in section E (S7 lifecycle, vendor module, order statuses, default vehicle, …). Retention jobs, legal holds and backups (documented only). Lab parts: S1A and S8A. |
| **Incorrectly implemented by the previous prompt** | Nothing in code: the previous prompt produced only two untracked plan files (`mobile/docs/step0-plan.md`, `mobile/docs/screen-map.md`). Both are rewritten here. |
| **Corrected in this branch** | The two plan files (rewritten); new `web/docs/screen-map.md`; `docs/DECISIONS.md` (IMP-37, IMP-38 Withdrawn, IMP-39, references); `Handoff.md` (weights, references, open items, next steps, structure); `docs/ARCHITECTURE.md` (client boxes); `docs/PROGRESS.md` (change record); `README.md` (layout). |
| **Blocked** | Firebase test numbers (on hold, Aml's keys due 15 Dec). S1A / S8A and Red/Blue rounds (lab, 10 Jan 2027). S10A / S11B payments (need Paymob sandbox keys). Real Maps (needs a key, not committed). Real FCM (needs the Firebase project). PRs (needs `gh auth login` by the developer). Manual phone checks (phone not yet visible to `adb`). |

## B. Conflict register

| ID | Area | Master Prompt requirement | Current implementation / plan | Conflict | Recommended resolution | Approval required? | Class |
|---|---|---|---|---|---|---|---|
| AL-01 | Figma | §7: use Figma `8LRJr1CFforcN0jiD9GtHL` | Alignment prompt §6 and my plan: "Figma empty" (that was the old file `36Ewl2bhMWk23bcA8cIpmt`) | The new file has tokens, components and 27 frames | Use the new file; mark screens without a frame "no Figma frame" | **Decided by owner 12 Dec** | Aligned (after fix) |
| AL-02 | Flutter state | §14: "Proposed: Riverpod" | My plan: Riverpod | Register TD-04 (S0): Provider + ChangeNotifier, Drift offline queue | Follow TD-04; IMP-37 covers only what the register leaves open | **Decided by owner 12 Dec** | Aligned (after fix) |
| AL-03 | Vendor architecture | §0, §6: React + TypeScript Vendor Portal; vendor-in-Flutter withdrawn | My plan / IMP-38: vendor in Flutter + Flutter web | Specs say React | IMP-38 **Withdrawn**; vendor and admin are React apps in `web/` | **Decided by owner 12 Dec** | Aligned (after fix) |
| AL-04 | Visual identity | §7: Emerald `#087F5B`, Cairo / Inter, red only for emergency | My plan: blue `#1F4E8C` | Second identity | Emerald tokens from the Figma variables; blue removed | No (already approved) | Aligned (after fix) |
| AL-05 | Customer navigation | Register IA-01: Home, My Requests, Parts, Account | Figma C-01 `12:2`: Home, My Requests, My Cars (سياراتي), Account | Figma differs from the register | Register tabs; vehicles from Account and the vehicle gate; report the Figma difference to the designer | **Decided by owner 12 Dec** | Aligned (after fix) |
| AL-06 | Emergency screen | §0 / §10: INC-09 decided (default vehicle as one changeable line, one tap + one confirmation) | Figma C-12 `16:72` "Decision-gated" with a block notice and a disabled submit; flow board "Emergency (decision-gated)" | Figma predates the INC-09 decision | Build C-12 to INC-09 using the Figma layout without the block notice; tell the designer | No (register decided) | Mismatch (Figma) |
| AL-07 | Default vehicle | §10: C-12 uses the customer's default vehicle | `Vehicle` model has no default flag; `POST /v1/requests/emergency` takes a `vehicleId` | No server notion of "default" | **Decided by owner 2026-12-12:** a default-vehicle flag added by a new Prisma migration in S3 (exactly one default per customer, enforced by a partial unique index; the first vehicle becomes the default; changeable on C-15; deleting the default promotes another; `fenak_app` grants unchanged) | Decided | Missing (scheduled S3) |
| AL-08 | Vendor registration | §9 V-01: password + OTP, role `vendor` | `POST /v1/auth/register` accepts `customer \| mechanic` only (comment: vendors register through the vendor portal, S11) | Not yet built | Add in S11 with the React portal, not in S2 | No | Missing (scheduled S11) |
| AL-09 | Matching wording | §0: 0.3 distance / 0.4 expertise / 0.3 rating | `Handoff.md` said "0.4 rating / 0.3 expertise"; code was right | Doc error | Fixed in `Handoff.md` | No | Aligned (after fix) |
| AL-10 | Phase order | §13: sprint order S2 → S3 → S4 / S4A → S5 / S6 → S7 → S8 → S9 → … | My plan: role-based phases 1 – 9 (vendor early, emergency before lifecycle) | Order differs | Use §13 (section H) | No | Aligned (after fix) |
| AL-11 | Schedule | §13: build the product phase by phase now | `docs/PROGRESS.md` re-plan / `Handoff.md` §E: "13 – 28 Dec: no new features", app shell in February 2027 | The team plan predates the owner's instruction to build now | Owner instruction stands. The 17 Dec demo is protected by the `milestone-6-demo` tag; each phase merges only after the quality gate. Confirm with the team that app work may run in parallel with the Milestone 7 / 8 report | **Yes – team confirmation** | Proposed |
| AL-12 | Folder layout | §14: `web/admin/`, `web/vendor/`, `web/packages/` | README / Handoff: `admin-web/`, `vendor-portal/` (planned names only, no folders) | Names differ | Use `web/…` (fixed in README and Handoff) | No | Aligned (after fix) |
| AL-13 | Guest screens | §9: G-01 – G-06 | No G-frames in Figma | No visual reference | Build from the design system and components; mark "no Figma frame" | No | Missing (design) |
| AL-14 | Password reset | §9 G-06: build it unless the register says otherwise | Register RC-02 / IA-02: phone → 6-digit OTP (10 min) → new password; Google users see "Sign in with Google". `POST /v1/auth/password/reset` exists | None (my earlier plan doubted it) | Build G-06 per IA-02 in S2 | No | Aligned |
| AL-15 | Payments screens | §9 lists C-19, M-11, A-09, A-10, V-08 | Not in the previous plan | Later scope (S10A / S11B, sandbox) | Listed in the screen maps as payments scope; Blocked without Paymob sandbox keys | No | Blocked (keys) |
| AL-16 | Chat and rating | §0: basic chat in S7, basic rating in S9 (MVP) | My plan: chat and rating "out of scope" | Scope error | Chat C-09 / M-06 in S7; rating C-10 in S9 | No | Aligned (after fix) |
| AL-17 | Mechanic navigation | Register IA-01: verified 3 tabs (Jobs, Profile, Account); Pending / Rejected single gated screen | Figma has no mechanic tab bar | – | Follow IA-01 | No | Aligned |
| AL-18 | Screen maps | §4: `mobile/docs/screen-map.md` and `web/docs/screen-map.md` with the Figma frame | Only a mobile map without frames | Missing web map, missing frames | Both maps written | No | Aligned (after fix) |
| AL-19 | Offline queue | TD-04: Drift offline queue with idempotency keys (PRO-06) | Not in my earlier package list | Missing dependency | Add `drift` (+ `sqlite3_flutter_libs`, `drift_dev` for code generation) in S2 / S5 when the first queued action exists | No (register decided) | Missing |
| AL-21 | CSV upload timing | §13: V-06 CSV import in S11 | Spec (Implementation.md M12 sprint plan): CSV upload is in **S11A** | Master differs from the spec | Spec wins: V-06 in S11A | No | Aligned (after fix) |
| AL-20 | Figma bottom nav and C-01 | Figma C-01 shows a map preview labelled as a placeholder | §7: never show fake live maps | – | Real Google Maps when `MAPS_API_KEY` is set; otherwise a clearly labelled preset-point picker | No | Aligned |

## C. Screen audit

No screen has any code yet. Every row's existing implementation is **none**, its tests are **none**, and its final status is **Missing / Not Started**. The required correction for every row is **build to the spec + Figma + design system**. Columns that are the same for every row are left out.

**Flutter (customer, mechanic, guest).** Arabic is the default language (RTL), with English (LTR); both are planned for every screen.

| Screen | Role | Figma frame | Spec / register points to honour | Backend integration (today) | Sprint |
|---|---|---|---|---|---|
| G-01 Language | Guest | no Figma frame | NFR-010, Arabic default | client only (`x-lang`) | S2 |
| G-02 Welcome | Guest | no Figma frame | – | none | S2 |
| G-03 Consent | Guest | no Figma frame | F-20, consent version, permissions explained when first needed | part of `POST /v1/auth/register` | S2 |
| G-04 Registration | Guest | no Figma frame | role customer / mechanic, 18+, OTP, INC-09 → C-16 | `POST /v1/auth/register` ✓ | S2 |
| G-05 Login | Guest | no Figma frame | password, Google, one-time phone verification, `next` hint | `login`, `social`, `phone/verify` ✓ | S2 |
| G-06 Password recovery | Guest | no Figma frame | RC-02 / IA-02 | `POST /v1/auth/password/reset` ✓ | S2 |
| C-01 Home | Customer | `12:2` (Arabic); `2:77` English draft (archive) | IA-01 tabs, emergency button, active card | `GET /v1/me`, `GET /v1/requests/:id` ✓ | S2 shell · S5 · S8 |
| C-02 Service request | Customer | `15:16` | vehicle gate, cash-only note | `GET /v1/service-types`, `POST /v1/requests` ✓ | S5 |
| C-03 Location | Customer | `16:16` | draggable pin; denied → manual address (TC-PRIV-004) | client + request body | S5 |
| C-04 Review and confirm | Customer | `16:28` | idempotency key | `POST /v1/requests` ✓ | S5 |
| C-05 Matching results | Customer | `16:51` | top 5, distance only, "no provider" state | `GET /v1/requests/:id/matches` ✓ | S5 / S6 |
| C-06 Mechanic profile | Customer | `16:86` | no exact location | **missing** (profile read endpoint) | S6 |
| C-07 Booking confirmation | Customer | `16:103` | 3-minute timer, declined / expired | `POST /v1/requests/:id/select` ✓ + `offer:*` / `request:accepted` events | S6 |
| C-08 Active request | Customer | `15:37` | lifecycle, cancel before ON_THE_WAY, order list (S11A) | **missing** (status, cancel) | S7 |
| C-09 Chat | Customer | no Figma frame | basic text, after acceptance only | **missing** | S7 |
| C-10 Rating | Customer | `16:116` | one review per request | **missing** | S9 |
| C-11 History | Customer | `16:129` | – | **missing** (`GET /v1/requests`) | S10 |
| C-12 Emergency | Customer | `16:72` (decision-gated, see AL-06) | INC-09, one tap + one confirmation | `POST /v1/requests/emergency` ✓ + dispatch events | S8 |
| C-13 Parts catalogue | Customer | `16:146` | vehicle-filtered, offers per vendor | `GET /v1/parts` ✓ (PoC) | S11 |
| C-14 Part details | Customer | `16:165` | "Order for this request" | order endpoints **missing** | S11 / S11A |
| C-15 Vehicles + history | Customer | no Figma frame | ≤ 5, locked while a request is open, default (AL-07) | `/v1/vehicles` ✓ | S3 (history S10) |
| C-16 Add / edit vehicle | Customer | no Figma frame | catalogue | `GET /v1/vehicles/catalogue`, `POST`, `PATCH` ✓ | S3 |
| C-17 Profile and settings | Customer | no Figma frame | photo, privacy, logout | `/v1/me` ✓, `POST /v1/auth/logout` ✓ | S2 |
| C-18 Reports | Customer | no Figma frame | – | **missing** | S10 |
| C-19 Wallet and receipts | Customer | no Figma frame | payments scope | **missing** | S11B (Blocked: keys) |
| M-01 Verification status | Mechanic | `16:184` | gated screen (IA-01) | `GET /v1/mechanic/status` ✓ + `verification:decided` | S4 |
| M-02 Onboarding and documents | Mechanic | `16:199` | 4 documents, retake warning, AI "assistant unavailable" | `POST /v1/mechanic/documents`, `verification/submit` ✓ | S4 |
| M-03 Dashboard | Mechanic | `15:60` | availability, location, incoming | `PATCH /v1/mechanic/work`, `GET /v1/jobs/offers` ✓; job lists **missing** | S5 / S6 (lists S7) |
| M-04 Incoming request | Mechanic | `15:82` | distance only, timer, emergency marking | `GET /v1/jobs/offers`, `accept`, `decline` ✓ | S6 / S8 |
| M-05 Active job | Mechanic | `15:99` | address after acceptance, status buttons | `GET /v1/jobs/:id` ✓; status **missing** | S7 |
| M-06 Chat | Mechanic | no Figma frame | basic text | **missing** | S7 |
| M-07 Parts for job | Mechanic | no Figma frame | – | `GET /v1/parts` ✓ | S11 |
| M-08 Expertise, availability, location | Mechanic | `16:218` | emergency opt-in (INC-09) | `PATCH /v1/mechanic/work` ✓ | S5 |
| M-09 Reviews and history | Mechanic | `16:238` | read-only reviews | **missing** | S10 |
| M-10 Profile and settings | Mechanic | no Figma frame | – | `/v1/me` ✓ | S2 |
| M-11 Earnings and wallet | Mechanic | no Figma frame | payments scope | **missing** | S11B (Blocked: keys) |

**React (admin, vendor).**

| Screen | Role | Figma frame | Backend integration (today) | Sprint |
|---|---|---|---|---|
| A-01 Login + TOTP | Admin | no Figma frame | `/v1/admin/auth/*` ✓ (cookies + CSRF) | S2 |
| A-02 Dashboard | Admin | `15:118` | `GET /v1/admin/dashboard` ✓ | S2 shell |
| A-03 Mechanic queue | Admin | `15:171` | `GET /v1/admin/verifications` ✓ | S4A |
| A-04 Document review | Admin | `15:226` | `verifications/:id`, `documents/:docId`, `approve`, `reject` ✓ | S4A |
| A-05 Users (US-043 list / search) | Admin | no Figma frame | **missing** | S4A (list) · S12 |
| A-06 User details and actions | Admin | no Figma frame | **missing** | S12 |
| A-07 Reports and disputes | Admin | no Figma frame | **missing** | S12 |
| A-08 Vendor queue | Admin | `16:344` | **missing** | S11 |
| A-09 Payments, refunds, disputes | Admin | no Figma frame | **missing** | S11B (Blocked: keys) |
| A-10 Reconciliation | Admin | no Figma frame | **missing** | S11B (Blocked: keys) |
| V-01 Sign up and login | Vendor | `16:254` (shared with V-02) | **missing** (register `vendor`) | S11 |
| V-02 Company profile and documents | Vendor | `16:254` | **missing** (+ document service vendor types) | S11 |
| V-03 Verification status | Vendor | no Figma frame | **missing** | S11 |
| V-04 Listings | Vendor | `15:259` | **missing** | S11 |
| V-05 Add / edit listing | Vendor | `16:286` | **missing** | S11 |
| V-06 CSV upload and report | Vendor | `16:322` | **missing** | S11A (AL-21) |
| V-07 Order requests | Vendor | `15:308` | **missing** | S11A |
| V-08 Earnings and payouts | Vendor | no Figma frame | **missing** | S11B (Blocked: keys) |

## D. Design-system audit

**Exists in code:** nothing. There is no `mobile/lib/core/theme`, no `mobile/lib/core/widgets` and no `web/packages/ui`.

**Source of truth: the Figma variables** (read from frame `12:2`), with the remaining values from Foundations frame `2:10`:

| Token | Value | Token | Value |
|---|---|---|---|
| action-primary | `#087F5B` | pressed | `#066A4B` |
| bg-brand-subtle | `#E6F4EE` | bg-default | `#F7F9F8` |
| bg-surface | `#FFFFFF` | border-default | `#DCE4DF` |
| text-primary | `#17211D` | text-secondary | `#65736C` |
| status-emergency | `#D92D20` (emergency and critical danger only) | warning / information | `#B54708` / `#175CD3` |
| dark bg / surface / elevated | `#101916` / `#18231F` / `#202D27` | dark text / secondary | `#F1F5F2` / `#B0BDB5` |
| spacing | 4 · 8 · 12 · 16 · 24 · 32 | radius | 8 · 12 (md) · 16 (lg) · 24 |
| touch target | 48 – 56 px | type | Cairo (Arabic), Inter (Latin), real weights only |

**Planned components and the screens that will use them.** Built in `mobile/lib/core/widgets/` and `web/packages/ui/` from the Figma components page `2:3`.

| Component (Figma) | Used by |
|---|---|
| Button S / M / L × Primary / Secondary × Default / Disabled `9:26` (+ loading state, required by §7) | every form and action screen |
| Status Badge Success / Warning / Info / Emergency `9:35` (always icon + text, never colour alone) | M-01, C-08, C-11, M-03, M-05, A-03, A-08, V-03, V-04, V-07 |
| Input Field Default / Focused / Error / Disabled `9:52` | G-04, G-05, G-06, C-02, C-16, M-08, V-02, V-05, A-01 |
| Service Card / Service Tile `9:77`, `11:14` | C-01, C-02 |
| Provider Card `9:78` | C-05, C-06, C-07 |
| Confirmation Dialog Standard / Emergency `9:101` | C-12 (emergency), cancel / destructive actions |
| Bottom Navigation Item `11:21` | customer and mechanic shells (IA-01) |
| States from Master §7 not drawn in Figma (skeleton, empty, "no provider", offline / reconnecting, permission denied, session expired, 429, DEV OTP banner) | built from the tokens, marked "no Figma frame" |

## E. API-to-screen map (by sprint; ✓ exists in `backend/src`, ✗ missing)

| Sprint | Screens | Endpoints / events | Backend status | Frontend | Tests today |
|---|---|---|---|---|---|
| S2 | G-01 – G-06, C-17, M-10, A-01, A-02 | `/v1/auth/*` ✓, `/v1/me` ✓, `/v1/admin/auth/*` ✓, `/v1/admin/dashboard` ✓ | Tested | Missing | API Jest (auth 37, register-decisions 23, profile-vehicles 27, …) |
| S3 | C-15, C-16 | `/v1/vehicles` ✓; default vehicle ✓ (AL-07, 2026-12-15) | Tested | Tested (2026-12-15) | profile-vehicles |
| S4 + S4A | M-01, M-02, A-03, A-04, A-05 (list) | `/v1/mechanic/status`, `documents`, `verification/submit` ✓; `/v1/admin/verifications*`, `documents/:docId` ✓; `verification:decided`, `document:reupload_required` ✓; user list / search ✗ | Tested (user list ✗) | Missing | document-service 38, API document-service 4 |
| S5 + S6 | M-08, M-03, C-02 – C-07, M-04 | `PATCH /v1/mechanic/work` ✓, `/v1/service-types` ✓, `POST /v1/requests` ✓, `matches` ✓, `select` ✓, `/v1/jobs/offers*` ✓, `offer:*` ✓; mechanic profile for C-06 ✗ | smoke-verified (C-06 ✗) | Missing | matching 23 + smoke |
| S7 | C-08, M-05, M-03 lists, C-09, M-06 | status transitions ✗, cancel ✗, `request:status` ✗, `GET /v1/requests` / `GET /v1/jobs` ✗, chat ✗, `POST /v1/auth/device-tokens` ✓ | Missing (device tokens ✓) | Missing | – |
| S8 | C-01, C-12, M-04 alert | `POST /v1/requests/emergency` ✓, `emergency:alert`, `request:dispatch_round`, `request:no_mechanic` ✓ | smoke-verified | Missing | smoke |
| S9 | C-10, account actions | reviews ✗, retention / holds / backups ✗ | Missing | Missing | – |
| S10 | C-11, C-15 history, M-09, C-18 | ✗ | Missing | Missing | – |
| S11 | V-01 – V-06, A-08, C-13, C-14, M-07 | `GET /v1/parts` ✓ (PoC); vendor register, `/v1/vendor/*`, `VendorDocument`, `/v1/admin/vendors*`, document-service vendor types ✗ | Partly (PoC) | Missing | smoke (parts) |
| S11A | V-07, order lists in C-08 / M-05 | Revision 4 order statuses + endpoints + 24 h expiry ✗ | Missing | Missing | – |
| S10A / S11B | C-19, M-11, V-08, A-09, A-10 | payment entities ✗ (only a `PaymentMethod` enum) | Blocked (Paymob sandbox keys) | Missing | – |
| S12 | A-05, A-06, A-07 | ✗ | Missing | Missing | – |

Cross-cutting rules, as checked in the code:
- Zod `.strict()` schemas on all existing routes.
- RBAC guards in `modules/auth/guards.ts`.
- Error envelope `{ error: { code, message } }` with AR/EN messages in `backend/src/shared/errors.ts`.
- `x-app-version` gate (`UPDATE_REQUIRED`), refresh rotation with reuse detection, and the admin `__Host-` cookie + CSRF.

New endpoints follow the same rules (Master §15).

## F. Documentation audit

| File | State after this branch |
|---|---|
| `Handoff.md` | **Updated**: weights wording; references (register > specs > repo > Master Prompt; Figma); folder names; open items; next steps (S2) |
| `docs/ARCHITECTURE.md` | **Updated**: client boxes (Flutter customer + mechanic, React admin + vendor), still "planned" |
| `docs/DECISIONS.md` | **Updated**: IMP-37 Proposed, IMP-38 Withdrawn, IMP-39 Proposed, references and Figma |
| `docs/PROGRESS.md` | **Updated**: change record for this alignment |
| `README.md` | **Updated**: layout table (`mobile/`, `web/`) |
| `docs/DEMO.md` | **Consistent** (backend-only demo; no app yet). The mobile and web sections come with the S2 PR |
| `docs/HANDOFF_AUDIT.md` | **Consistent** (audit of 2026-12-12; AI start-up item marked resolved) |
| `docs/runbooks/document-security.md` | **Consistent**; vendor documents are added in S11 |
| `mobile/docs/step0-plan.md`, `mobile/docs/screen-map.md` | **Updated** (rewritten) |
| `web/docs/screen-map.md` | **New** |
| API reference (Master §18, e.g. `docs/API.md`) | **Missing**: the endpoint table lives in `Handoff.md` §F; a standalone reference starts with S2 |
| `docs/spec/*` | Untouched (authoritative) |

## G. Test report

No code, configuration or schema changed in this branch, so no test suite needed re-running for the change itself. Checks run for this audit (2026-12-12):
- `git ls-remote --tags origin milestone-6-demo` → `c8b2237` (unchanged).
- `git diff --stat main` lists only documentation files.
- Every route in section E was checked against the `app.ts` mounts and `modules/*/routes.ts`.

The latest suite results stay as recorded on `main` (`c8b2237`): API 143/143, document service 38/38, AI worker 5/5, smoke 48/48, CI success.

## H. Corrected implementation plan (Master §13 sprint order)

Every phase is a vertical slice: backend + Flutter + React for that sprint → smoke section → docs → quality gate (Master §16) → PR → merge.

| # | Sprint | Content | Stops / needs |
|---|---|---|---|
| 0 | – | Design system in Flutter (`mobile/lib/core/theme`, `core/widgets`, Provider MVVM skeleton) and the style-guide screen + G-01, G-05, C-01 in AR / EN on the phone | **Stop for the owner's one-time approval of the look**; the phone must be visible to `adb`; `gh auth login` |
| 1 | S2 | G-01 – G-06, role-gate routing from `next`, C-17 / M-10, logout, DEV OTP banner; React workspace `web/` with shared UI, A-01 login + MFA, A-02 shell | – |
| 2 | S3 | C-15, C-16, registration → C-16, vehicle gate, default-vehicle flag (AL-07, decided) | – |
| 3 | S4 + S4A | M-01, M-02, `verification:decided`; A-03, A-04 with the AI findings panel; A-05 list / search (US-043) | – |
| 4 | S5 + S6 | M-08 (emergency opt-in), M-03 availability and location; C-02 → C-07; M-04; C-06 endpoint | Maps key optional (fallback picker) |
| 5 | S7 | lifecycle + StatusHistory + `request:status`, cancel, C-08, M-05, device tokens, basic chat C-09 / M-06 | real FCM waits for Firebase |
| 6 | S8 | C-01 emergency → C-12 (INC-09) → rounds; mechanic full-screen alert; "taken by another mechanic" | – |
| 7 | S9 | C-10 rating, US-044 account actions, retention jobs, holds, backup + restore test, MVP TC run | Red/Blue round Blocked until the lab |
| 8 | S10 | chat photos, C-11, C-15 history, M-09, C-18 | – |
| 9 | S10A | payments core (sandbox) | **Blocked** without Paymob sandbox keys → continue with S11 |
| 10 | S11 | React V-01 – V-05, A-08, document-service vendor types, C-13, C-14, M-07 | – |
| 11 | S11A | V-06 CSV import, V-07, order statuses, order lists, "Rate vendor", expiry | – |
| 12 | S11B | payouts, refunds, reconciliation (C-19, M-11, V-08, A-09, A-10) | **Blocked** without keys |
| 13 | S12 | A-05, A-06, A-07 | – |
| 14 | S1A / S8A | lab | **Blocked until 10 Jan 2027** |
| 15 | S13 | final integration | – |

**Decisions still needed from the owner or team:**
- **AL-11:** the team confirms app work runs in parallel with the Milestone 7 / 8 report.
- **IMP-37 and IMP-39** package lists (Proposed).
- The Firebase hold.
