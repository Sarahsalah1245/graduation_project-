# Lab hardware request – Fenak graduation project (CSAI 498, Group 06CSAI)

**To:** University IT · **From:** Fenak project team · **Date:** 13 Dec 2026
**Needed from:** 10 Jan 2027 · **Needed until:** the project's final defense (date to be confirmed with our supervisor)

## What we need it for

Fenak is an on-demand car-repair app (Flutter mobile app, React admin web, Node.js API). The app itself
already runs on our laptops in Docker. What our laptops cannot run is the **security lab** required by the
project specification. That lab is a small virtual network with five zones behind a firewall, plus
monitoring and attack tests:

- **Zones:** DMZ, Internal, Storage, Management, Monitoring.
- **Firewall:** OPNsense, with WireGuard VPN for admin access.
- **Detection:** Suricata (IDS) and Wazuh (SIEM).
- **Metrics:** Prometheus and Grafana.
- **AI verification:** a worker that checks uploaded documents (OCR, face match, ELA).
- **Attack tests (Red team vs Blue team):** two Kali Linux machines attack our own services inside the lab.

Everything is free, open-source software, and all test data is synthetic: no real people's data.

## Request – please choose whichever option suits you (most preferred first)

### Option 1 – one PC or server we may wipe and install Proxmox VE on

| Item | Minimum | Preferred |
|---|---|---|
| CPU | 8 cores, virtualisation (VT-x / AMD-V) enabled in the BIOS | 8+ cores / 16 threads, VT-d enabled too |
| RAM | **32 GB** | 64 GB |
| Disk | 500 GB SSD | 1 TB SSD |
| Network | 1 network port | 2 ports |
| Access | Physical access in a lab room | Remote access from campus (we never expose it to the internet) |

If a suitable PC has 16 GB, adding a 16 GB RAM module may be the simplest route.

### Option 2 – space on the university's existing virtualisation servers

About **32 GB RAM, 8 virtual CPUs and 400 GB of disk**, plus:

- nested virtualisation allowed, so our firewall VM can route between zones;
- several **internal-only** virtual networks (one per zone) with no route to the campus network;
- permission to run the attack tests described below inside those networks.

### Option 3 – fallback: two lab PCs with 16 GB RAM each

The two PCs are linked only to each other, by a direct cable or a small separate switch, not the campus LAN.

- **PC 1:** firewall, DMZ, the app, storage, management.
- **PC 2:** monitoring, AI worker, attack machines.

## How the 32 GB is used (Option 1 or 2)

Light services run as Linux containers (LXC), not full virtual machines. We also never run every part at
once (see "How we keep within the resources").

| Zone | Component | Type | RAM |
|---|---|---|---|
| Host | Proxmox VE | host | 2 GB |
| Firewall | OPNsense + Suricata + WireGuard | VM | 3 GB |
| DMZ | NGINX reverse proxy | LXC | 0.5 GB |
| Internal | API + Socket.IO + background worker | LXC | 1.5 GB |
| Internal | Redis | LXC | 0.25 GB |
| Internal | PostgreSQL | LXC | 1 GB |
| AI / Verification | Document service + ClamAV | LXC | 2 GB |
| AI / Verification | AI worker (OCR, face match, ELA) | VM | 6 GB |
| Storage | Garage object storage (two instances) | LXC | 0.5 GB |
| Management | OpenBao (secrets) + step-ca (certificates) + update host | LXC | 1 GB |
| Monitoring | Wazuh + Prometheus + Grafana | VM | 6.5 GB |
| Attacker | Kali Linux ×2, no desktop | VM | 3 GB |
| Honeypot | Cowrie (optional) | LXC | 0.5 GB |
| **Total** | | | **≈ 28 GB all on; 22 – 26 GB at peak** |

**Disk:** about 300 GB in use. The largest items are Wazuh's index with 7-day retention, the AI models,
two Kali images and the snapshots taken before each test.

## How we keep within the resources

- We build the lab in stages:
    1. Firewall, proxy and the app (about 10 GB).
    2. Add monitoring (about 17 GB).
    3. Attack runs, with the AI worker switched off.
    4. Document tests, with the attack machines switched off.
- Proxmox memory sharing (KSM) and ballooning are on.
- Wazuh's search engine is capped at 2 GB and logs are kept for 7 days.
- Every machine is snapshotted before a test run and backed up to our own external drive. If the machine
  must be returned early, we can rebuild elsewhere.
- Tests that do not need the lab run on our laptops: app tests, the demo, and load tests (Lab A).

## Safety and network rules we follow (spec SEC-68)

- Attack tools (scans, password guessing, ARP spoofing, traffic floods) run **only inside the isolated lab**
  and only against our own machines. There is no route from the attacker machines to the campus network or
  the internet during a test, and we run a checklist before every session.
- Nothing is published to the internet. No real personal data, keys or payment systems are used.
- Our supervisor authorises each test session.

## Questions for IT

1. Which option (1, 2 or 3) can you offer, and from which date?
2. Can the lab network be fully isolated from the campus network, or may we unplug the machine during attack
   tests?
3. May the machine reach the internet **only for updates** (ClamAV signatures, AI model downloads, OS
   packages), through one controlled path that we switch off during tests?
4. May we install Proxmox VE (Option 1), or will we get VMs on your platform (Option 2)?
5. Is remote access from campus possible, or do we work in a lab room? Which hours?
6. Is there anything you need from us: a signed usage agreement, a supervisor's letter, or a return date?

**Contact:** the Fenak team through our supervisor (CSAI 498).
