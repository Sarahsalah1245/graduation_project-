# Fenak – architecture as it runs today (Milestone 6, 2026-12-12)

These diagrams show **what really runs** in the local Docker stack (`compose.yaml`, IMP-30), checked
against the running containers on 2026-12-12. The planned lab (Proxmox, five zones with OPNsense, Wazuh and
Suricata, S1A, after the defense) is in `docs/spec/Implementation.md`; the last section lists the
differences.

## 1. Logical architecture (components and data flow)

```mermaid
flowchart LR
  subgraph Clients["Clients (demo: scripts / Postman; apps planned, docs/ALIGNMENT_AUDIT.md §H)"]
    CUST["Customer app<br/>(Android, Flutter, MVVM + Provider – planned)"]
    MECH["Mechanic app<br/>(same Flutter codebase – planned)"]
    ADMIN["Admin Dashboard<br/>(React + TypeScript, web/admin – planned)"]
    VEND["Vendor Portal<br/>(React + TypeScript, web/vendor – planned)"]
  end
  FB["Firebase Auth<br/>phone OTP (test numbers), Google"]

  subgraph Edge["Edge"]
    NGINX["NGINX 1.28<br/>reverse proxy, WebSocket upgrade"]
  end

  subgraph App["Application"]
    API["Fenak API – Node 24, Express, Prisma<br/>modular monolith: auth, users, vehicles,<br/>mechanic onboarding, requests + matching,<br/>parts, admin, Socket.IO hub"]
    WORKER["BullMQ worker – Node 24<br/>emergency rounds (90 s), offer time-outs"]
    DOCS["Document service – Node 24 (M11)<br/>mTLS only; ClamAV → SHA-256 → AI check →<br/>AES-256-GCM → Storage zone"]
    AI["AI worker – Python FastAPI + OpenCV<br/>photo quality (advisory only)"]
  end

  subgraph Data["Data"]
    PG[("PostgreSQL 16<br/>fenak (API), fenak_docs (documents)")]
    REDIS[("Redis 7<br/>rate limits, sessions,<br/>BullMQ queues, real-time events")]
    GARAGE[("Garage – photos")]
    CLAM["ClamAV 1.5"]
  end

  subgraph Storage["Storage zone"]
    GDOCS[("garage-docs<br/>encrypted documents only")]
  end
  subgraph Mgmt["Management zone"]
    BAO["OpenBao 2.4<br/>Transit key fenak-documents"]
  end

  CUST & MECH -- "HTTPS + Socket.IO" --> NGINX
  ADMIN -- "HTTPS, cookies + CSRF, MFA" --> NGINX
  VEND -- "HTTPS, /v1/vendor/* (planned, S11)" --> NGINX
  CUST & MECH -. "OTP / Google sign-in" .-> FB
  NGINX --> API
  API -. "verify ID token (Google public keys)" .-> FB
  API -- "Prisma over TLS, role fenak_app" --> PG
  API --> REDIS
  API -- "S3 API" --> GARAGE
  API -- "photos: clamd" --> CLAM
  API -- "mutual TLS (CN + SAN pinned)" --> DOCS
  API -- "enqueue jobs" --> REDIS
  WORKER -- "jobs + publish events" --> REDIS
  WORKER --> PG
  REDIS -- "events → Socket.IO rooms" --> API
  DOCS -- "TLS, role fenak_docs" --> PG
  DOCS -- "scan" --> CLAM
  DOCS -- "bytes only, token" --> AI
  DOCS -- "wrap / unwrap data keys" --> BAO
  DOCS -- "ciphertext" --> GDOCS
```

## 2. Containers and networks (what `docker compose ps` shows)

```mermaid
flowchart TB
  HOST(["Developer machine<br/>127.0.0.1:8080 – the ONLY published port"])

  subgraph edge["network: edge (proxy zone; egress for Firebase)"]
    nginx["nginx<br/>uid 101, read-only"]
  end
  subgraph app["network: app (internal)"]
    ai["ai-worker<br/>uid 10001, read-only"]
  end
  subgraph data["network: data (internal)"]
    postgres["postgres<br/>uid 70, TLS only"]
    redis["redis<br/>uid 999, password"]
    garage["garage<br/>uid 1001"]
    clamav["clamav<br/>(daemons run as clamav)"]
  end
  subgraph storage["network: storage-zone (internal)"]
    gdocs["garage-docs<br/>uid 1001"]
  end
  subgraph mgmt["network: management (internal)"]
    openbao["openbao<br/>uid 100, persistent, auto-unsealed (dev share)"]
  end
  subgraph updates["network: updates (egress for signatures)"]
    upd(( ))
  end

  api["api<br/>uid 1000, read-only<br/>edge + app + data"]
  worker["worker<br/>uid 1000, read-only<br/>app + data"]
  docsvc["document-service<br/>uid 1000, read-only<br/>app + data + storage-zone + management"]

  HOST --> nginx
  nginx --> api
  api --> ai
  api --> postgres & redis & garage & clamav
  api --> docsvc
  worker --> postgres & redis
  docsvc --> ai
  docsvc --> postgres & clamav
  docsvc --> gdocs
  docsvc --> openbao
  clamav --- upd
```

One-shot containers (they run, finish and exit before the services start):

| Container | Runs as | Networks | Does |
|---|---|---|---|
| `prepare` | root, **no network** | none | creates the local dev CA and certificates (PostgreSQL, document service, API client identity); gives each non-root service ownership of its own files |
| `bootstrap` | uid 1000 | data, storage-zone, management | PostgreSQL roles and databases (least privilege), Garage layouts/keys/buckets, OpenBao initialise/unseal/Transit key/policy/token |
| `migrate` | uid 1000 | data | Prisma migrations as the owner, grants for `fenak_app`, synthetic seed data |

Rules this layout enforces (checked on 2026-12-12):

- Only NGINX publishes a port, and only on 127.0.0.1. Databases, Redis, storage, OpenBao and ClamAV have
  no host port, and from the NGINX container their names do not even resolve.
- `storage-zone` and `management` are internal networks: only the document service (and the one-shot
  bootstrap) is on them. The API cannot reach garage-docs or OpenBao.
- PostgreSQL refuses plain-text connections (`pg_hba.conf`: `hostnossl … reject`); the API connects as
  `fenak_app` over TLS 1.3 and cannot run DDL, TRUNCATE, or change the append-only tables (SEC-14, SEC-48).
- The document service accepts a client only if the certificate is from our CA **and** its name and SAN are
  `fenak-api` (IMP-24).
- Secrets come from the git-ignored `.env` (generated on the first `npm run up`); the images contain none.

## 3. Request flows of the demo

```mermaid
sequenceDiagram
  autonumber
  participant C as Customer
  participant A as API
  participant W as Worker (BullMQ)
  participant M as Mechanics (Socket.IO)
  C->>A: POST /v1/requests/emergency
  A->>W: job "round 1" (immediately)
  W->>W: NearestFirst: 3 nearest opted-in within 5 km
  W-->>M: emergency:alert to each (via Redis → API → Socket.IO)
  W->>W: schedule round 2 in 90 s (10 km), then round 3 (20 km)
  M->>A: POST /v1/jobs/offers/{id}/accept
  A->>A: conditional UPDATE: first valid accept wins (PRO-05)
  A-->>C: request:accepted
  A-->>M: offer:closed to the others
```

## 4. Differences from the planned lab (S1A, January 2027)

| Here (local Docker) | Lab (Proxmox, after the defense) |
|---|---|
| Docker networks stand in for the five zones | OPNsense firewall between real zone segments, Suricata IDS |
| Plain HTTP on 127.0.0.1:8080 at the edge | TLS at NGINX with step-ca certificates, edge rate limits (SEC-49/50) |
| Dev CA made by the `prepare` container | step-ca (TD-19) |
| OpenBao unsealed automatically with one dev share | Two custodians (Rana, Shaimaa) unseal manually (IMP-28) |
| Security events in the container logs (pino) | Shipped to Wazuh, with the document alert rules as Wazuh rules |
| Simulated Google sign-in token for the demo | Real Google sign-in from the Android app |
