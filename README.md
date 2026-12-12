# Fenak

On-demand car repair, roadside assistance and spare parts for Greater Cairo and Giza.
Graduation project – Zewail City, CSAI School, Group 06CSAI.

The engineering specification is in [`docs/spec/`](docs/spec/):
`Implementation.md` (architecture, sprints), `Security_issues.md` (threats, SEC controls) and
`Test_scenarios.md` (test cases), plus the *Conflicts & Team Decisions Register* (`Decisions_Register.pdf`)
for decided values. When they disagree, the newer one wins (register, "Source-of-truth order"). Progress and test evidence: [`docs/PROGRESS.md`](docs/PROGRESS.md).
Implementation and team decisions: [`docs/DECISIONS.md`](docs/DECISIONS.md). Demo script: [`docs/DEMO.md`](docs/DEMO.md). Architecture as it runs: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
Document security procedures (integrity failure, keys, backups): [`docs/runbooks/document-security.md`](docs/runbooks/document-security.md).

## Repository layout

| Path | Contents | Status |
|---|---|---|
| `backend/` | Node.js 24 + Express + TypeScript modular monolith (Prisma, PostgreSQL, Redis, BullMQ, Socket.IO) | S1 – S3 tested; PoC flows of S4 – S8 and S11 |
| `document-service/` | Mechanic document intake (S3A): mTLS-only Node.js + TypeScript service, ClamAV, SHA-256 hash store, AES-256-GCM with OpenBao, isolated Storage zone | S3A tested (lab parts open) |
| `ai-worker/` | AI photo-quality checks (Python FastAPI + OpenCV, advisory only, IMP-32) | PoC |
| `infra/` | Local stack configuration (`compose.yaml` at the root), NGINX, PostgreSQL TLS, Garage, OpenBao, bootstrap; lab configurations follow in S1A | Running |
| `docs/` | Specifications, progress record, decision log, assessment | – |
| `mobile/` | Flutter app (customer + mechanic, Android): design system, G-01 – G-06, C-01 shell, C-17, M-10, role gate (`mobile/README.md`) | In progress (S2 screens tested) |
| `web/` | React + TypeScript Admin Dashboard (`web/admin/`: A-01, A-02 shell) and, from S11, the Vendor Portal (`web/vendor/`), with shared `web/packages/ui` (`web/README.md`) | In progress (S2 screens tested) |

## Run locally

Docker is required (IMP-01). Everything – NGINX, the API, the BullMQ worker, the document service, the AI
worker, PostgreSQL, Redis, Garage, ClamAV and OpenBao – starts with **one command** from the repository root.
Requirements: Docker (Desktop or Engine, about 4 GB of RAM for the containers) and Node.js 24 (`.nvmrc`) to
run the commands. No Internet deployment before the lab exists (S1A).

```sh
npm run up       # first run: creates .env with fresh random secrets, builds, starts, migrates, seeds synthetic data
                 # → http://127.0.0.1:8080  (the only published port). First start: ClamAV downloads
                 #   signatures, allow a few minutes.
npm test         # every test suite, inside the stack: API (Jest), document service (Jest), AI worker (unittest)
npm run smoke    # end-to-end smoke test of the five demo flows, through NGINX
npm run logs     # follow the logs (add a service name, e.g. `npm run logs api`)
npm run down     # stop; data is kept
npm run reset    # stop and DELETE all local data, then start fresh
npm run demo:totp          # current admin MFA code for the demo Verifier (`-- super` for the Super-admin)
```

- **Secrets:** `.env` is git-ignored and created from `.env.example` on the first run; empty values are filled
  with random secrets. Never commit `.env`; the images contain no secrets.
- **Sign-in:** `OTP_PROVIDER=dev` (default) uses simulated tokens (`dev-otp:<phone>`, `dev-google:<uid>`).
  For real Firebase phone OTP with test numbers set `OTP_PROVIDER=firebase`, `FIREBASE_PROJECT_ID`,
  `FIREBASE_WEB_API_KEY` and `FIREBASE_TEST_NUMBERS` (Firebase owner: Aml). See [`docs/DEMO.md`](docs/DEMO.md).
- **Data:** every seeded person, company and phone number is synthetic (SEC-67).
- **Layout:** containers and networks are described in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
  Developers who want to run a single service outside Docker can still use `npm run dev` inside `backend/`
  or `document-service/` against the stack, but the supported way is `npm run up`.

## Rules that apply to every contribution

- Use only synthetic or explicitly consented data. No real identity documents, payment credentials or secrets in the repository.
- Payment integrations run in provider **test mode** only during the graduation project.
- Attack, DoS and load tests run only in the isolated lab (`Security_issues.md` 9.4).
- Every PR fills in the security checklist from `.github/pull_request_template.md`.
