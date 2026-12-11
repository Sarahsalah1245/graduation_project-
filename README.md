# Fenak

On-demand car repair, roadside assistance and spare parts for Greater Cairo and Giza.
Graduation project – Zewail City, CSAI School, Group 06CSAI.

The engineering specification is in [`docs/spec/`](docs/spec/):
`Implementation.md` (architecture, sprints), `Security_issues.md` (threats, SEC controls) and
`Test_scenarios.md` (test cases), plus the *Conflicts & Team Decisions Register* (`Decisions_Register.pdf`)
for decided values. When they disagree, the newer one wins (register, "Source-of-truth order"). Progress and test evidence: [`docs/PROGRESS.md`](docs/PROGRESS.md).
Implementation choices awaiting confirmation: [`docs/DECISIONS.md`](docs/DECISIONS.md).
Document security procedures (integrity failure, keys, backups): [`docs/runbooks/document-security.md`](docs/runbooks/document-security.md).

## Repository layout

| Path | Contents | Status |
|---|---|---|
| `backend/` | Node.js + Express + TypeScript modular monolith (Prisma, PostgreSQL, Redis) | S1 tested, S2 and S3 backend tested |
| `document-service/` | Mechanic document intake (S3A): mTLS-only Node.js + TypeScript service, ClamAV, SHA-256 hash store, AES-256-GCM with OpenBao, isolated Storage zone | S3A tested (lab parts open) |
| `infra/` | Docker Compose for local dependencies; lab configurations follow in S1A / S8A | Started |
| `docs/` | Specifications, progress record, decision log, assessment | – |
| `mobile/` | Flutter app (customer + mechanic) | Not started |
| `admin-web/`, `vendor-portal/` | React + TypeScript web apps | Not started |

## Backend – local setup

Requirements: Node.js ≥ 20 (22 LTS recommended); PostgreSQL 16, Redis 7, Garage (S3 API) and ClamAV via Docker, **or** the no-Docker fallback.

```bash
cd backend
npm ci
cp .env.example .env            # development values only; never commit .env

# Dependencies, option A (Docker). ClamAV needs about 2 GB of RAM and a few minutes on first start.
docker compose -f ../infra/docker-compose.dev.yml --profile clamav up -d
(cd .. && sh infra/garage/init.sh)   # first start only: storage layout, dev key, buckets
docker compose -f ../infra/docker-compose.dev.yml exec postgres createdb -U fenak fenak_test   # first start only
# Dependencies, option B (no Docker): embedded PostgreSQL on the same port, in-memory Redis stand-in
npx tsx scripts/local-postgres.ts   # keep running in its own terminal
#   and set REDIS_URL=memory://, STORAGE_DRIVER=memory, MALWARE_SCANNER=dev in .env (development only;
#   the tests need the real Garage and clamd)

npx prisma migrate deploy        # dev database
DATABASE_URL=postgresql://fenak:fenak_dev_only@127.0.0.1:55432/fenak_test npx prisma migrate deploy   # test database
npm run db:seed                  # prototype service types
npm run admin:create -- --phone 010XXXXXXXX --first Name --last Admin --level SUPER_ADMIN

npm test                         # unit + integration tests (serial; uses Redis DB 1, or REDIS_URL=memory://)
npm run dev                      # API on :3000, metrics on :9464
```

## Document service – local setup (S3A)

Needs the Docker option above. From the repository root:

```bash
sh infra/dev-certs/make-certs.sh                 # dev CA + mTLS certificates (git-ignored)
docker compose -f infra/docker-compose.dev.yml --profile clamav up -d
sh infra/document-service/init.sh                # database role and schema, document bucket, OpenBao
                                                 # (run again after every restart: OpenBao starts sealed)
docker compose -f infra/docker-compose.dev.yml --profile clamav --profile docs up -d --build document-service

cd document-service && npm ci && npm test        # 32 tests against real PostgreSQL, clamd, OpenBao, Garage
```

The document store (`garage-docs`) has no published port: only the document service can reach it. The API
reaches the service at `https://localhost:53443` with its client certificate (`DOCUMENT_SERVICE_*` in `.env`).

## Rules that apply to every contribution

- Use only synthetic or explicitly consented data. No real identity documents, payment credentials or secrets in the repository.
- Payment integrations run in provider **test mode** only during the graduation project.
- Attack, DoS and load tests run only in the isolated lab (`Security_issues.md` 9.4).
- Every PR fills in the security checklist from `.github/pull_request_template.md`.
