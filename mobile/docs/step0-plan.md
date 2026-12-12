# Fenak apps – Step 0 check and plan (revised 2026-12-12 for the Master Prompt)

This plan replaces the first Step 0 draft. The full alignment, conflict register and screen audit are in
`docs/ALIGNMENT_AUDIT.md`. Screen maps: `mobile/docs/screen-map.md` (Flutter) and `web/docs/screen-map.md` (React).

**Scope:**
- Flutter (`mobile/`): customer and mechanic, plus the shared guest screens, Android only (IMP-34).
- React + TypeScript (`web/admin/`, `web/vendor/`, shared `web/packages/`): the Admin Dashboard and the Vendor Portal.
- **IMP-38 (vendor in Flutter web) is Withdrawn.**

## 1. Environment check

| Item | Result (2026-12-12) |
|---|---|
| Flutter | 3.50.3 stable, Dart 3.14.3; Android toolchain (SDK 36.1.0, licences accepted) ✓; Chrome ✓ |
| Android phone over USB | **Not visible to `adb` yet.** Unlock it, choose "File transfer", and accept "Allow USB debugging". Then `adb reverse tcp:8080 tcp:8080` |
| Emulator | Not used (owner's decision) |
| Node / npm | Node 24 (repository standard) for the React apps |
| GitHub CLI | `gh` 2.106.1 installed; **`gh auth login` pending** (owner signs in from their own terminal) |
| Figma | `8LRJr1CFforcN0jiD9GtHL` readable: variables, component library, 27 Arabic-RTL frames. The old file `36Ewl2bhMWk23bcA8cIpmt` is empty and ignored |
| Backend stack | `main` = `c8b2237`: `npm test` 143 + 38 + 5, smoke 48/48, CI success; tag `milestone-6-demo` |

## 2. Design system (Figma is the source)

- **Tokens:** taken from the Figma variables and Foundations frame `2:10` (table in `docs/ALIGNMENT_AUDIT.md` §D). Primary Emerald `#087F5B`, pressed `#066A4B`, soft `#E6F4EE`, background `#F7F9F8`, surface `#FFFFFF`, border `#DCE4DF`, text `#17211D` / `#65736C`. Emergency `#D92D20` is for emergency and critical danger only. Warning `#B54708`, information `#175CD3`. The dark tokens are optional. Spacing 4 – 32, radius 8 / 12 / 16 / 24, touch targets ≥ 48.
- **Fonts:** Cairo (Arabic, default language) and Inter (Latin), bundled as OFL font files, real weights only.
- **Flutter:** `mobile/lib/core/theme/` (tokens, Material 3 light theme, optional dark) and `mobile/lib/core/widgets/`.
- **React:** a shared `web/packages/ui` (tokens + MUI theme with RTL, per TD-03).
- **Components** come from the Figma page `2:3`: Button, Status Badge, Input Field, Service Card / Tile, Provider Card, Confirmation Dialog (Standard / Emergency), Bottom Navigation Item. They are completed with the states Master §7 requires; any state Figma doesn't draw is marked "no Figma frame".
- **Navigation per register IA-01:**
  - Customer: 4 tabs — Home, My Requests, Parts, Account. Figma's "My Cars" tab is not used; see `docs/ALIGNMENT_AUDIT.md` AL-05.
  - Verified mechanic: 3 tabs — Jobs, Profile, Account. Pending or Rejected mechanic: a single gated screen.
  - Admin: sidebar.
  - Vendor: sidebar, as in the Figma vendor frames.
- **Approval stop:** before S2, a style-guide screen plus G-01, G-05 and C-01, in Arabic and English, screenshotted on the owner's phone. The owner approves the look once.

## 3. Endpoints today and the gaps per sprint

The real endpoints are listed in `Handoff.md` §F and checked in `docs/ALIGNMENT_AUDIT.md` §E. Missing per sprint:

| Sprint | Missing (backend) |
|---|---|
| S2 | none for the app shell. API reference doc started (`docs/API.md`) |
| S3 | default vehicle (AL-07: decision needed, then a migration + `fenak_app` grants) |
| S4 + S4A | admin user list / search (US-043, A-05 list) |
| S5 + S6 | mechanic profile read for C-06 (no exact location) |
| S7 | status transitions with StatusHistory + `request:status`, customer cancel (before ON_THE_WAY), `GET /v1/requests`, `GET /v1/jobs`, basic text chat (after acceptance, 30-day retention, hold on report / dispute) |
| S8 | none (emergency dispatch exists); client only |
| S9 | reviews (one per request), US-044 account actions, retention jobs, legal / dispute holds, backups + restore test |
| S10 | chat photos, histories (C-11, C-15, M-09), reports (C-18) |
| S11 | vendor register (`role: vendor`, password + OTP), `/v1/vendor/*` (profile, documents, status, listings), `VendorDocument` migration, document-service vendor types and role rules, `/v1/admin/vendors*` (queue, approve with checklist, reject with reason, suspend; audit-logged), `vendor:decided` |
| S11A | listing CSV import with a row report (V-06, AL-21), Revision 4 order statuses + fields (migration), order endpoints per role, 24-hour expiry job, `order:*` events, vendor rating |
| S10A / S11B | payments (Blocked without Paymob sandbox keys) |
| S12 | A-05 / A-06 / A-07 endpoints (suspend, reactivate, send back to verification, with reason and audit; no hard delete) |

## 4. Test_scenarios.md cases per sprint

| Sprint | TC IDs | Not automatable here (reason) |
|---|---|---|
| S2 | TC-AUTH-001 – 020, TC-PRF-001 – 006, TC-PRIV-001, 002, TC-LOC-001 – 006, admin login parts of TC-ADM, TC-ROLE (auth rows) | Firebase-SMS cases (on hold); TC-LOC-005 screen reader checked by hand with TalkBack |
| S3 | TC-VEH-001 – 010 | – |
| S4 + S4A | TC-VER-001 – 017, TC-EXP (document parts), TC-AIV (display of findings), TC-DOC-014, TC-ADM (queue / review / user list) | – |
| S5 + S6 | TC-EXP-001 – 006, TC-REQ-001 – 019, 022, TC-MAT-001 – 019 (client display), TC-BKG-001 – 013, TC-PRIV-003 – 005, TC-MAP-001 – 006 | TC-MAP with a real map only when a Maps key is supplied |
| S7 | TC-TRK-001 – 014, TC-REQ-020, 021, TC-JOB-001 – 004, TC-CHT-001 – 008 (text parts), TC-NOT (device token parts), TC-PRIV-006 – 008 | TC-TRK-013 live map (IA-04); real push (FCM) |
| S8 | TC-RSA-001 – 019 | push-dependent cases |
| S9 | TC-RAT-001 – 009 (basic), retention / backup cases, full MVP run | Red / Blue round (lab) |
| S10 | TC-HIS-001 – 003, TC-RPT-001 – 005, TC-CHT photo cases | – |
| S11 / S11A | TC-VND-001 – 020, TC-PRT-001 – 013, TC-ROLE-029 – 031 | – |
| S12 | TC-ADM (user management), TC-RPT admin side | – |
| Lab | TC-NET, TC-SIEM, TC-AVL, TC-PERF | Blocked until 10 Jan 2027 |

For every new endpoint, TC-ROLE rows are automated: each other role, and another user of the same role, must be refused.

## 5. Package choices

**Decided by the register (no IMP needed):**

| Need | Package | Version (pub.dev, 2026-12-12) | Source |
|---|---|---|---|
| ViewModels (MVVM) | provider (ChangeNotifier) | 6.1.6 | TD-04 |
| Offline queue | drift + drift_flutter (+ drift_dev, dev) | 2.36.0 / 0.3.1 | TD-04, PRO-06 |
| Tokens | flutter_secure_storage | 11.2.0 | TD-04, SEC-10 |
| Admin / vendor web | React + TypeScript (Vite), RTL component library e.g. MUI | – | TD-03 |

**IMP-37 – Proposed (Flutter, open in the register):** go_router 18.2.0 (role-gate redirects) · dio 5.11.1 · socket_io_client 3.1.6 (server socket.io 4.8.4) · freezed 4.0.3 / freezed_annotation 3.1.0 · json_serializable 6.15.2 / json_annotation 4.12.0 / build_runner 2.17.1 · flutter_localizations + intl 0.20.3 · google_maps_flutter 2.20.1 · geolocator 14.2.0 · image_picker 1.2.4 · uuid 4.7.0 · package_info_plus 10.2.2 · mocktail 1.0.5 (dev) · integration_test (SDK). Riverpod is **not** used (TD-04).

**IMP-39 – Proposed (React web, npm, 2026-12-12):** vite 8.4.2 · react 19.3.1 · react-router 8.5.4 · @tanstack/react-query 5.108.7 · react-i18next 18.0.3 (Arabic default, RTL) · @mui/material 9.6.0 (RTL, TD-03) · typescript 7.0.2 (strict) · vitest 5.1.2 + Testing Library · @playwright/test 1.66.0.

Versions are checked again with `flutter pub outdated` / `npm outdated` when each package is added. Unused ones are removed.

## 6. Order of work

Section H of `docs/ALIGNMENT_AUDIT.md`, in the Master §13 sprint order:
- design-system approval
- S2, S3, S4 + S4A, S5 + S6, S7, S8, S9, S10, S10A (Blocked without keys), S11, S11A, S11B (Blocked), S12
- lab sprints (Blocked until 10 Jan 2027)
- S13

## 7. Open points for the owner / team

- **AL-07:** the default vehicle needs a schema flag, or stays client-side.
- **AL-11:** the team confirms app work in parallel with the Milestone 7 / 8 report. The demo stays on `milestone-6-demo`.
- IMP-37 and IMP-39 package lists.
- The Firebase test numbers stay on hold (Aml's keys, due 15 Dec).
