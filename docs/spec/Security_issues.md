# Fenak – Security Planning and Threat Analysis (`Security_issues.md`)

| Item | Value |
|---|---|
| Project | Fenak – on-demand car repair, roadside assistance and spare parts (Greater Cairo and Giza) |
| Phase | Documentation preparation – no code exists; this document plans security for implementation |
| Prepared | 30 Nov 2026 |
| Version | **v5 – in-app payments added (10 Dec 2026)**; v4 – vendor role added (10 Dec 2026); v3 – team decisions applied (10 Dec 2026); v2 – Major IT integration (5 Dec 2026); v1 content preserved, additions marked **[IT]** |
| Inputs | Information Architecture (IA), User Stories (US), Detailed Features Specification (FS), SRS v2; **IT_Part_of_The_Project.pdf (IT)** |
| Companions | `Implementation.md` (sprints S0–S13, INC/GAP/OQ registers), `Test_scenarios.md` (TC-SEC-* cases) |

> **Status of this document.** Threats are analysed against the features actually documented. Risk ratings are the analysts' assessment using the method in Section 6, not measured values. Mitigations labelled **Must** are proposed as part of the Definition of Done for the sprint named; all mitigations still require team and supervisor approval. Nothing here is legal advice; statements about Egyptian law are flags for verification (Section 9).

> **[IT] v2 changes.** The IT document adds a five-zone network with one firewall, VPN-only management, a reverse proxy in the DMZ, IDS/SIEM monitoring with automatic IP blocking, Red Team vs Blue Team testing, availability protection for Roadside Assistance under DoS, an isolated AI document verification service (M11) and document file security (ClamAV, magic bytes, SHA-256, AES-256, Storage zone, SIEM audit). v2 adds threats TH-61 – TH-96, requirements SEC-39 – SEC-70, decisions SD-18 – SD-26, legal flags L-13 – L-17 and the rules of engagement (9.4). Existing threats affected by IT are updated in place through Section 5.0 rather than duplicated. In Section 7, each new requirement is marked **Mandatory** (required by IT or by an existing confirmed requirement) or **Recommended** (proposed by this analysis).

Labels follow `Implementation.md` Section 0.1: **[Confirmed]** = stated in the input documents; **[Proposed]** = introduced here; **[Open]** = depends on an unanswered RC/OQ.

---

## Revision 3 – security decisions in force (10 Dec 2026)

Every SD item (SD-01 – SD-26) and every L item is decided in the completed register; read any **[Open]** or **[Proposed]** label for them as **[Decided]**. The seven conflicts settled on 10 Dec 2026 change these security points:

| # | Conflict found in the final review | Team decision (10 Dec 2026) |
|---|---|---|
| 1 | RC-06 roadside weights 0.5/0.3/0.2 and "top 3" vs nearest-first in FR-RSA-02, US-028, RC-09 | Emergencies are **nearest-first only**: the 3 nearest eligible mechanics who opted in to Roadside emergency are alerted at once; 90-second rounds widen to 10 km and 20 km; first valid acceptance wins atomically. Roadside weights are dropped. Every routine request ("now" or scheduled) uses 0.3 / 0.4 / 0.3 and returns up to 5 results. |
| 2 | Unrated mechanics shown as 5.0 | **Team decision kept as written**: shown as 5.0 until the first rating; the placeholder is never counted in the average (last 100 ratings). |
| 3 | Admin may decide when the AI is down (OQ-30) vs documents only through the verification service (INC-21) | M11 is split into a **document service** (ClamAV, SHA-256 check, encryption, streaming, access log) and a separate **AI worker**. A-04 opens documents through the document service, so it keeps working when the AI worker is down; the decision is marked "without AI". |
| 4 | Weekly 20% spot-check and four-eyes need selfies vs selfies deleted at the decision | Selfies and face data are kept **encrypted for 30 days after the decision**, then deleted automatically; face embeddings are never stored. History keeps metadata, hashes, AI findings and reasons. Legal hold: data linked to an open report or dispute is kept until it is resolved. |
| 5 | DoS legitimate load (50 VU × 1 rps) vs 10 requests/hour/account and one open emergency | Production limits unchanged. The availability lab seeds **about 1,000 test customer accounts**; virtual users rotate them; mix ≈ 90% reads, 8% routine requests (cancelled by the script), 2% emergencies (each from a different account, closed after measurement). Attack requests dropped by the firewall or a Wazuh block are counted as blocked and reported separately from HTTP 429. |
| 6 | Firebase SMS billing vs free-tier-only constraint | **Firebase test phone numbers** in development and testing; a small SMS budget with a hard cap and budget alert, approved by the supervisor, only for the final demo; SMS region limited to Egypt. |
| 7 | Lab needs 36–40 GB vs 32 GB host | **Slim plan on the 32 GB Proxmox host**: LXC containers for NGINX, Redis, PostgreSQL, Garage and OpenBao + step-ca (+ update host); Wazuh and Prometheus/Grafana in one Monitoring VM (indexer heap 2 GB, 7-day lab retention); headless Kali (1.5 GB each); AI VM 6 GB; KSM and ballooning on. Scenarios run in stages (AI VM off during network attacks; Kali and honeypot off during document tests). Peak ≈ 26 GB (≈ 28 GB with everything on; 39.5 GB as full VMs). |
| Fixes | Smaller items | Camera JPG only for ID and selfie, PDF only for the experience proof (ELA needs JPEG); keyed hash (HMAC) of the full ID number for duplicate persons, last 4 digits displayed; MVP logs to pino, Wazuh from the final product, MVP Storage zone = isolated Docker network; PRO-13 matrix adds Redis, Prometheus scraping, step-ca and OpenBao flows; foreign phone numbers are future work; personal data abroad limited to test data and consenting testers until the legal basis is confirmed. |

Security amendments that follow from the register and the decisions above:

| Item | Amendment |
|---|---|
| Assets (section 2) | Add **selfie images and face-match scores** (biometric, highest sensitivity): kept encrypted 30 days after the admin's decision for spot-checks, then deleted; embeddings never stored. Add **HMAC of the national-ID number** (keyed; key in OpenBao). |
| SEC-08, SEC-28 | Separate NGINX limit zone for emergency endpoints with higher limit and burst; one open emergency per customer and an hourly cap; emergency traffic never auto-blocked (SD-25). The DoS experiment never relaxes production limits (decision 5). |
| SEC-15 | Mechanic documents are never re-encoded or stripped after hashing (they keep the traces ELA needs); profile and request photos are re-encoded and stripped of location metadata (INC-19, OQ-31). |
| Trust boundary (5.18, 5.19) | The document service is the only component that reaches the Storage zone and OpenBao; the AI worker gets files only from it, has no Internet and no storage credentials (decision 3). |
| Retention (SD-12) | As in the table "Key values" below, with the legal hold for data linked to an open report or dispute. |
| Automatic blocking (SD-20) | 15 min → 1 h → 24 h max; never the VPN subnet, internal zones, health checks or emergency traffic. |
| Phone OTP (SD-02) | Test phone numbers in development; capped SMS budget only for the final demo; App Check and API-key restrictions on Firebase (decision 6). |
| Lab safety (5.22) | Lab runs on one isolated 32 GB host with staged scenarios; the isolation pre-check is repeated at each stage change (decision 7). |
| Data abroad (L-02) | Firebase and the cloud demo hold only test data and consenting testers' data until the legal basis is confirmed. |

Key values:

| Area | Decided value | Source |
|---|---|---|
| Sign-in | Phone + password (OTP), Google or Apple for customers; verified phone mandatory; 18+; access token 15 min, refresh 30 days rotated; admins MFA, VPN only, 15-min idle, 8-h max | RC-01, SD-01, SD-04 |
| Matching | Online, Verified, available, category match, location < 30 min old; radius 5 → 10 → 20 km if < 3 found; Score = 0.3·D + 0.4·E + 0.3·Rn; E = 1 (category + make) / 0.5 (category); 5 results; tie-break distance, ratings count, longest since assignment, ID | RC-06, OQ-18 |
| Emergency | 3 nearest opted-in at once; 90-s rounds; 10 / 20 km; emergency numbers + "Keep searching"; one open emergency per customer; up to 20 km outside the area | RC-09, OQ-07, SD-16 |
| Lifecycle | + Cancelled, Expired; offer time-out 3 min (30 for future bookings); expiry 30 min; customer cancel free before On the way, reason after, never In progress; mechanic "Can't make it" before In progress; "Job done?" confirm / dispute, auto after 24 h | RC-08, OQ-06 |
| Data model | 17 entities (+ StatusHistory, AuditLog); vehicle snapshot; price range on ServiceType; car makes and roadside opt-in on MechanicProfile; order status Requested / Acknowledged / Cancelled; report status New / Under review / Resolved | INC-05 – INC-07, RC-07, RC-11 |
| Verification | ID front/back or licence + live selfie (separate consent) + optional proof; 10 MB, 6 files; checklist and fixed reasons; 3 resubmissions; AI advisory (SD-21 thresholds: FN ≤ 10%, FP ≤ 20%, pHash Hamming ≤ 8, name similarity 0.85 / 0.60) | RC-04, SD-21 |
| Retention | Locations 30 d; chat 30 d; request photos 90 d; selfies 30 d after decision; rejected documents 30 d; logs 180 d; audit 1 y; backups 30 d; legal hold for open reports | RC-15, SD-12, decision 4 |
| Blocking | 10 failed logins / 5 min, port scan, > 100 × 429 / min → block 15 min, 1 h, 24 h max; never VPN, internal zones, health checks, emergency traffic | SD-20 |
| Performance | Matching 3 s; p95 2 s; status 5 s; 100 users; live position ≤ 15 s; protected DoS run ≥ 95% legit emergencies, p95 ≤ 2 s, ≥ 90% attack blocked | RC-16, OQ-28 |



## Revision 4 – Vendor role security (10 Dec 2026)

The team added a fifth role on 10 Dec 2026: **Vendor**, a parts company that lists the spare parts it sells and answers order requests. This replaces the earlier "no seller role" decision (INC-01, OQ-09, RC-07 in the register; BR-01 and Section 8 rule 1 in this plan). Roles are now **Guest, Customer, Mechanic, Vendor and Admin**, still one role per account. Payment, delivery and commission stay **outside the app** (RC-10 unchanged): the vendor confirms the final price and a pickup or delivery note, and the buyer pays when collecting or receiving the part.

| Item | Decision |
|---|---|
| Who can be a vendor | A registered Egyptian company: legal name, commercial register number, tax card number, address, contact person, OTP-verified phone, acceptance of the vendor terms |
| Verification | Admin (Verifier) checks the commercial register and tax card (upload pipeline: size, type, ClamAV) against a checklist; Pending and Rejected vendors have no visible listings; a Super-admin can suspend a vendor (listings hidden, open orders closed) |
| Listings | Name, category, brand, part number, condition (new / used), price in EGP, stock, up to 5 photos (scanned, re-encoded, metadata removed), compatibility rows (make, model, year from, year to); stock 0 = "Out of stock" |
| Bulk upload | CSV template, ≤ 1,000 rows, ≤ 5 MB; invalid rows reported; nothing published before confirmation; cells starting with =, +, - or @ stored as text (Could Have) |
| Buying | Only from inside a service request (no stand-alone orders); offers from Verified vendors for compatible parts, sorted by compatibility then price, no paid placement; buyer sees vendor, badge, price, stock, vendor rating |
| Order statuses | Requested → Confirmed (final price, pickup / delivery note) → Ready → Delivered; or Declined, Cancelled (buyer, before Ready), Expired (no vendor answer in 24 h); stock reduced on Confirmed and restored on Cancelled |
| Data shared with vendors | Buyer first name, district, part, quantity, vehicle only; never phone, exact address or location |
| Ratings and reports | Buyer rates the vendor 1–5 stars after Delivered; counterfeit / wrong-part reports go to admins; repeated reports → review and suspension |
| Stories and requirements | US-062 – US-067; FR-VND-01 – FR-VND-07; FR-PRT-01 and FR-PRT-02 rewritten; UC-17, UC-18, UC-11 updated (SRS Milestone 5) |
| Not yet updated | The four Revision 2 original documents and the register still describe "no seller role"; they need a Revision 3 / register note for the vendor role |

**New assets.** Vendor company documents (commercial register, tax card) – confidential business data; vendor account credentials; listings (price, stock – integrity matters to buyers); buyer data shared with vendors (first name, district, order details); vendor ratings and counterfeit reports.

**Vendor access (RBAC).**

| Resource | Vendor may | Vendor may not |
|---|---|---|
| Own company profile, documents, listings, order requests, ratings | Read and edit (documents only re-upload while Pending or sent back) | Change own verification status |
| Other vendors' data | – | Read or edit anything |
| Buyer data | First name, district, part, quantity, vehicle of orders for its own listings | Phone, e-mail, exact address or location, other orders, service request details |
| Customer, mechanic and admin endpoints | – | Any call (refused, logged) |

**New threats.**

| ID | Threat | STRIDE | Likelihood / Impact | Mitigation |
|---|---|---|---|---|
| TH-97 | Fake or unlicensed company registers as a vendor and sells counterfeit or unsafe parts | Spoofing | Medium / High | Admin verification of commercial register and tax card; checklist; buyer reports; ratings; suspension (SEC-73) |
| TH-98 | Vendor reads or scrapes buyer contact data or other vendors' orders (IDOR) | Information disclosure | Medium / High | Vendor-scoped queries, object-level checks, minimal buyer fields, rate limits (SEC-71) |
| TH-99 | Malicious CSV (formula injection) or malicious listing image | Tampering | Medium / Medium | Schema validation, size and row limits, escaping of =, +, -, @; images through ClamAV and re-encoding (SEC-72) |
| TH-100 | Price or stock manipulation after an order is placed (bait and switch) | Tampering / Repudiation | Medium / Medium | Price and stock snapshot on the order; final price shown to the buyer for confirmation; audit log of listing edits (SEC-73) |
| TH-101 | Vendor portal account takeover (credential stuffing) | Spoofing | Medium / High | OTP at sign-up, lockout and rate limits as SD-06, generic errors, session revocation on suspension (SEC-71) |
| TH-102 | Fake vendor ratings or review bombing of competitors | Tampering | Low / Medium | Rating only by the buyer of a Delivered order, once per order (SEC-73) |

**New security requirements.**

| ID | Requirement | Threats |
|---|---|---|
| SEC-71 | Vendor role isolated in RBAC; every vendor query scoped to the vendor's own id; buyer data limited to first name, district and order details; vendor login with password + OTP at sign-up, lockout and rate limits as SD-06; suspension revokes sessions at once (Redis revocation list). | TH-98, TH-101 |
| SEC-72 | Vendor documents and listing photos go through the upload pipeline (size, magic bytes, ClamAV; photos re-encoded and stripped); CSV imports ≤ 5 MB and ≤ 1,000 rows, schema-validated, formula-injection escaped, staged until confirmed. | TH-99 |
| SEC-73 | Vendors listed only after admin verification; price and stock snapshot stored on each order request; listing edits and admin vendor actions written to the AuditLog; vendor ratings only from the buyer of a Delivered order; counterfeit reports trigger review and possible suspension. | TH-97, TH-100, TH-102 |

**New decisions and legal items.**

| ID | Item | Status |
|---|---|---|
| SD-27 | Vendor verification checklist: commercial register and tax card readable, numbers match the entered data, company active, contact phone verified; reasons list for rejection; re-verification yearly or when documents expire | Decided with this revision; checklist to confirm with the supervisor |
| SD-28 | Buyer data shared with vendors limited to first name, district and order details; vendors bound by the vendor terms (no other use, deletion after fulfilment) | Decided |
| L-18 | Vendors become recipients of personal data (PDPL 151/2020): vendor terms must state purpose, retention and deletion; check whether a data-processing clause is needed | To verify (owner: privacy lead) |
| L-19 | Consumer Protection Law No. 181 of 2018: Fenak lists offers but does not sell; vendor terms place product liability and warranty on the vendor; state this in the app | To verify (owner: privacy lead) |

**Map to the SRS Milestone 5.** The Milestone 5 SRS uses local IDs SR-01 – SR-50; this table links each to the items in this file.

| SRS Milestone 5 ID | Topic | Security_issues.md items |
|---|---|---|
| SR-01 | Transport security | SEC-01 |
| SR-02 | Authentication | SEC-05, SEC-06 |
| SR-03 | Session management | SEC-02, SEC-09, SEC-10 |
| SR-04 | Brute-force protection | SEC-07, SEC-08 |
| SR-05 | Authorisation (RBAC) | SEC-03 |
| SR-06 | Object-level access | SEC-04 |
| SR-07 | Input validation | SEC-12, SEC-13, SEC-14 |
| SR-08 | Rate limiting | SEC-08, SEC-28, SEC-49 |
| SR-09 | Upload security | SEC-15, SEC-60 |
| SR-10 | Document confidentiality | SEC-58, SEC-62 |
| SR-11 | Document integrity | SEC-61 |
| SR-12 | Location privacy | SEC-17 |
| SR-13 | Secrets management | SEC-23 |
| SR-14 | Admin access | SEC-11, SEC-42, SEC-43 |
| SR-15 | Audit logging | SEC-20, SEC-64 |
| SR-16 | Network segmentation | SEC-39 |
| SR-17 | Intrusion detection | SEC-47 |
| SR-18 | Automated response | SEC-46 |
| SR-19 | Service-to-service trust | SEC-57 |
| SR-20 | Dependency security | SEC-30 |
| SR-21 | Static analysis | SEC-30 |
| SR-22 | Security headers | SEC-12 |
| SR-23 | Mobile app security | SEC-10 |
| SR-24 | Notification privacy | SEC-18 |
| SR-25 | Chat safety | SEC-21 |
| SR-26 | Backup security | SEC-31, SEC-70 |
| SR-27 | Logging hygiene | SEC-19 |
| SR-28 | Concurrency safety | SEC-22 |
| SR-29 | Idempotency | SEC-22 |
| SR-30 | AI advisory only | SEC-55 |
| SR-31 | AI input safety | SEC-57 |
| SR-32 | Personal data minimisation | SEC-66 |
| SR-33 | Biometric data | SEC-66 |
| SR-34 | Data retention | SEC-19, SEC-66 (SD-12) |
| SR-35 | Monitoring | SEC-47, SEC-65 |
| SR-36 | DoS resilience | SEC-49, SEC-50 |
| SR-37 | Honeypot (optional) | SEC-69 |
| SR-38 | Test isolation | SEC-67, SEC-68 |
| SR-39 | Firebase configuration | SEC-23 |
| SR-40 | Admin creation | SEC-11 |
| SR-41 | Report confidentiality | SEC-27 |
| SR-42 | Error handling | SEC-07, SEC-19 |
| SR-43 | Clock and log integrity | SEC-47 |
| SR-44 | Least privilege containers | SEC-44 |
| SR-45 | Update zone | SEC-42 |
| SR-46 | Incident response | SD-17 |
| SR-47 | Privacy rights | SEC-66 (RC-15) |
| SR-48 | Vendor access control | SEC-71 |
| SR-49 | Vendor uploads | SEC-72 |
| SR-50 | Vendor trust | SEC-73 |



## Revision 5 – Payment security (10 Dec 2026)

The team approved the payment proposal on 10 Dec 2026 (*Fenak payment proposal* doc). It **replaces RC-10 "no in-app payment"** and the "payment outside the app" rules of the vendor revision (BR-V6, CO-07). Fenak becomes an inDrive-style hybrid: cash stays allowed, card and wallet payments go through a licensed provider, and Fenak earns a commission on every job and parts sale.

| Item | Approved decision |
|---|---|
| Payment methods | Cash, card, mobile wallet (Vodafone Cash and others), Fenak wallet balance; customer picks the method at booking (C-02 / C-12) |
| Price | Estimated range before booking; the mechanic sends a **final invoice** (labour lines, parts lines, notes) after Completed; the customer approves it in the "Job done?" step, then pays |
| Emergencies | Callout fee (inside the Roadside emergency range) **authorised** on the card or wallet at confirmation for digital payers, captured on acceptance, released if nobody accepts; cash customers keep the one-tap flow |
| Vendor parts | Paid in the app when the vendor confirms, or cash on pickup |
| Commission (configurable) | 10% of labour; 3% of parts the mechanic brings; 8% of Delivered vendor orders; EGP 10 booking fee per completed job (customer); 3% labour commission for each mechanic's first 3 months; emergency callout treated as labour |
| Cancellation fee | EGP 30 after On the way, paid to the mechanic |
| Cash jobs | Commission and booking fee debited from the mechanic's balance; vendors likewise for cash pickups |
| Balance limit | Down to −EGP 300 for mechanics and vendors; below it, no new jobs or orders until top-up (Fawry or Paymob kiosk, card, wallet; minimum EGP 50) |
| Provider | **Paymob** (cards, wallets, MarketPlace split, Payouts to wallets / banks / Aman); Kashier as fallback; Fawry for cash top-ups |
| Who holds money | Never Fenak: the CBE-licensed provider collects, splits and pays out; Fenak keeps a double-entry ledger of what each party is owed or owes |
| Payouts | Weekly to the mechanic's or vendor's verified wallet or bank account |
| Scope | Graduation project: provider **test mode only**, no real money. Final product: payments are a **Should** (assumption, see open questions) |

**New assets.** Provider API keys and webhook secret (critical); payment tokens and last-4 digits; payout account details (wallet number, bank account); the ledger and balances (integrity critical: they are money); invoices and receipts; refund and payout permissions.

**Who may do what.**

| Action | Customer | Mechanic | Vendor | Verifier admin | Super-admin |
|---|---|---|---|---|---|
| Pay own invoice / order, top up own wallet | Yes | – | – | – | – |
| Create invoice for own job | – | Yes (before customer approval) | – | – | – |
| See own balance, earnings, payouts | Yes | Yes | Yes | – | – |
| Change own payout account | – | Yes (password + OTP, 48-h hold) | Yes (same) | – | – |
| See any user's payments | – | – | – | Read only, with reason | Yes |
| Refund, resolve dispute, adjust balance | – | – | – | – | Yes (> EGP 2,000 needs a second admin) |
| Change commission rates | – | – | – | – | Yes (audited) |

**New threats.**

| ID | Threat | STRIDE | Likelihood / Impact | Mitigation |
|---|---|---|---|---|
| TH-103 | Forged "payment succeeded" from a tampered app or fake webhook | Spoofing | Medium / High | Paid only on HMAC-verified webhook or provider query (SEC-74) |
| TH-104 | Double charge from retries or double taps | Tampering | High / Medium | Idempotency keys on checkout, capture, payout; webhook dedup (SEC-75) |
| TH-105 | Mechanic inflates the invoice | Tampering | Medium / Medium | Line items, customer approval, 2× range flag, disputes freeze payout (SEC-76) |
| TH-106 | Payout redirected after account takeover | Spoofing / Elevation | Low / High | Payout account change needs password + OTP, 48-hour hold, notification, small verification payout (SEC-77) |
| TH-107 | Ledger tampering or balance edit in the database | Tampering / Repudiation | Low / High | Append-only ledger, balanced entries, daily reconciliation with the provider, no UPDATE grants on ledger tables (SEC-78) |
| TH-108 | Leaked provider API key | Information disclosure | Low / Critical | Keys in OpenBao, server-side only, never in the app, rotation, provider IP allow-list where offered (SEC-79) |
| TH-109 | Card data captured by Fenak's app or logs | Information disclosure | Low / High | Provider-hosted page / SDK only; no PAN in Fenak; log redaction (SEC-80) |
| TH-110 | Refund fraud by an insider | Elevation | Low / High | Super-admin + MFA + VPN; four-eyes above EGP 2,000; audit log (SEC-81) |
| TH-111 | Mechanic avoids cash commission (unpaid balance, new account) | Repudiation | High / Medium | −EGP 300 limit, one account per phone and ID (existing), suspension after repeated debt (SEC-82) |
| TH-112 | Stolen cards used for wallet top-ups (cash-out via fake jobs) | Spoofing | Medium / Medium | 3-D Secure, top-up limits per day, no customer wallet cash-out, velocity rules, admin review of linked accounts (SEC-83) |

**New security requirements.**

| ID | Requirement | Threats |
|---|---|---|
| SEC-74 | Payment state changes only from verified provider webhooks (HMAC with the provider secret) or a server-side provider query; the app's result screen is informational only | TH-103 |
| SEC-75 | Idempotency keys on every checkout, capture, void, refund and payout; webhooks stored and processed exactly once | TH-104 |
| SEC-76 | Invoices itemised; customer approval before capture; invoices above 2× the service range flagged; disputes freeze payout entries | TH-105 |
| SEC-77 | Payout accounts verified by a small test payout; changes need password + OTP, notify the owner and wait 48 hours | TH-106 |
| SEC-78 | Double-entry, append-only ledger (no UPDATE / DELETE privileges for the API role); daily reconciliation with the provider report; mismatches alert the team | TH-107 |
| SEC-79 | Provider keys and webhook secret held in OpenBao, used only by M13 on the server; rotated each semester and on staff change | TH-108 |
| SEC-80 | Card data handled only by the provider's hosted page or SDK (PCI DSS self-assessment for hosted payment pages); Fenak stores token and last 4 only; payment fields redacted from logs | TH-109 |
| SEC-81 | Refunds, balance adjustments and rate changes only by Super-admins over VPN + MFA; four-eyes above EGP 2,000; every action in the AuditLog | TH-110 |
| SEC-82 | Balance limit −EGP 300 enforced server-side before any new offer; repeated unpaid balances lead to suspension | TH-111 |
| SEC-83 | 3-D Secure on cards; daily top-up limit per customer (EGP 5,000 default); customer wallet balance cannot be withdrawn as cash; velocity and linked-account checks | TH-112 |

**New decisions and legal items.**

| ID | Item | Status |
|---|---|---|
| SD-29 | Provider: Paymob primary, Kashier fallback, Fawry for cash top-ups | Decided |
| SD-30 | Test mode only during the graduation project; no real cards or payouts | Decided |
| SD-31 | Reconciliation daily; payouts weekly; refunds to original method or Fenak wallet | Decided |
| SD-32 | Payment records kept 5 years (tax archiving), card tokens deleted when the user deletes the account | Decided (check with L-21) |
| L-20 | CBE payments licensing: Fenak must use a licensed provider's marketplace / payout products and must not hold funds | To confirm with the provider contract |
| L-21 | Tax: 14% VAT on Fenak's commission and fees once registered; ETA e-invoices to mechanics and vendors; check B2C e-receipt phase; 5-year archiving | To verify (owner: privacy lead + supervisor) |
| L-22 | Consumer protection (Law 181/2018): show all fees and refund rules before payment | Decided in UI; wording to verify |



## 1. Security Overview

### 1.1 Why security matters for Fenak specifically

Fenak sends a stranger to a customer's home or to a stranded car at night, based on the platform's matching and a "documents reviewed by admin" badge. A security failure is therefore not only a data breach; it can put people physically at risk.

| What is at stake | Why | Documented control |
|---|---|---|
| Customers' physical safety and privacy | Exact home or roadside location, often at night on highways; vehicle details; photos | Location only to the assigned mechanic while active (FR-PRIV-02, NFR-005) |
| Mechanics' safety and livelihood | Mechanics travel to unknown addresses; their reputation drives their income through ranking | Ratings only after Completed, once per request (FR-RAT-01); fair ranking (NFR-014) |
| Trust in verification | The badge is the main reason a customer accepts a mechanic | Admin-only verification, honest wording (FR-VER-06, 07) |
| Personal data under Egyptian law | Names, phones, locations, identity documents | Consent and minimisation under Law No. 151 of 2020 (FR-PRIV-01, NFR-006) – interpretation to verify |
| Platform availability during emergencies | A stranded user depends on the emergency flow working | Socket.IO reconnect with FCM fallback (NFR-011) |
| Free-tier budgets | Maps and FCM free tiers can be exhausted by abuse | Provider isolation and limits (SRS 2.5(6)) |
| **[IT]** Network-level resilience | A flat network lets one compromised component reach the database, documents and admin systems; DoS can take Roadside Assistance offline exactly when someone is stranded | Five zones, one firewall, VPN-only management, edge limits, three replicas, IDS/SIEM (ITR-NET-*, ITR-AVL-*) |
| **[IT]** Identity documents and biometrics | National-ID images, OCR output and (if approved) selfies and face embeddings are among the most sensitive data the platform could hold | Encrypted Storage zone, integrity records, SIEM audit, advisory-only AI (ITR-DOC-*, ITR-AI-*) |

### 1.2 Security objectives

1. **Confidentiality:** each user sees only their own data and the minimum data about the other party that the task requires; mechanic documents only to admins; exact location only to the assigned mechanic during an active request.
2. **Integrity:** only the right actor can change each piece of state (verification status → admin; request status → assigned mechanic, forward only; review → customer of the completed request, once); reputation and ranking cannot be manipulated.
3. **Availability:** login, request creation, emergency dispatch, status updates and notifications keep working under expected load and degrade gracefully when external services fail.
4. **Accountability:** admin actions, verification decisions and security-relevant events are logged and traceable.
5. **Privacy by design:** data minimisation, consent, retention limits and purpose limitation built into the data model and APIs.

### 1.3 Security principles for implementation

- **Enforce on the server.** The IA states that hiding a screen is never the only protection; every rule is enforced in the API by role and by request assignment **[Confirmed – IA 7, FS F-20]**.
- **Deny by default.** Every endpoint and socket event requires an explicit role and object-level check.
- **Least data.** Responses are shaped per recipient; fields are added only when a role is entitled to them.
- **Secure defaults, configurable limits.** Rate limits, lifetimes and file limits are configuration (many depend on open RCs).
- **Shift left.** Each sprint carries its security requirements (Section 7) and tests (`Test_scenarios.md` Section 6).

### 1.4 Scope of the analysis

In scope: the Flutter mobile app (customer and mechanic interfaces), the web admin panel, the Node.js/Express API, Socket.IO, PostgreSQL, cloud file storage, FCM, Google Maps Platform, and the development and production environments.

Features with no material threat of their own: F-21 (localisation and accessibility) – its only security-relevant aspect is that localised strings and right-to-left rendering must not bypass output encoding in the admin panel (covered by SEC-12). F-17 (service history) is read-only and inherits the controls of F-12 and F-15.

**[IT] Added to scope:** the five zones and the Verification segment (Lab N), the availability lab (Lab A), the firewall, VPN, edge, IDS, SIEM, Prometheus/Grafana, the M11 verification service with its models, the Storage zone, the hash and key stores, and the Red Team activities themselves (which carry their own risk, TH-96). The local labs are analysed as the environment where controls are proven; production hosting is analysed only where IT gives guidance (DDoS limitation) because its design is open (`Implementation.md` 3.11, OQ-25).

Not analysed in depth because the features do not exist in the documents: **payments** (RC-10), **parts fulfilment by sellers** (RC-07, no seller role), **password reset** (RC-02), **OTP** (RC-01). Each has conditional threats and requirements so they are not forgotten when scope changes (TH-09, TH-38, SEC-37).

---

## 2. Assets & Sensitive Information

Classification: **Critical** – disclosure or tampering can cause physical harm, account takeover of many users, or platform-wide compromise; **High** – significant harm to an individual or to trust; **Medium** – limited harm; **Low** – public or near-public.

| # | Asset | Where it lives | Classification | Legitimate access | Key threats |
|---|---|---|---|---|---|
| A-01 | Credentials (password hashes) | User.password_hash (DB) | Critical | System only (comparison at login) | DB leak, weak hashing, logging (TH-01, TH-26) |
| A-02 | Session tokens (JWT) and signing secret | Device secure storage; server secret store | Critical (secret) / High (token) | Token holder; server | Forgery, theft, replay (TH-03 – TH-05) |
| A-03 | Admin accounts and sessions | DB; admin browser | Critical | Admins | Phishing, XSS, CSRF, brute force (TH-07, TH-08) |
| A-04 | Customer exact location and address | ServiceRequest lat/lng/address | Critical | Owning customer; assigned mechanic while active | IDOR, over-sharing, logs, notifications, EXIF (TH-11 – TH-13, TH-24, TH-25) |
| A-05 | Mechanic current location | MechanicProfile.current_location | High | Matching engine; (live map on C-08 open, IA-04) | Tracking of mechanics (TH-31), spoofing (TH-32) |
| A-06 | Mechanic qualification documents | Cloud storage + MechanicDocument refs | Critical (likely identity documents – RC-04) | Admins in A-04 only | Public URLs, IDOR, malware uploads (TH-17, TH-23) |
| A-07 | Personal profile data (name, phone, photo) | User | High | Self; counterparty subset (OQ-05); admins | Enumeration, scraping, over-exposure (TH-02, TH-11) |
| A-08 | Vehicle information | Vehicle | Medium | Owner; offered/assigned mechanic; admins | IDOR (TH-11) |
| A-09 | Service requests and status history | ServiceRequest, RequestOffer, StatusHistory (PRO-03) | High | Customer; offered/assigned mechanic; admins | IDOR, status tampering, races (TH-11, TH-20, TH-44) |
| A-10 | Request photos | Cloud storage + RequestPhoto | High (may reveal home, plate, location) | Customer; offered/assigned mechanic; admins (GAP-27) | EXIF leakage, public URLs (TH-17, TH-24) |
| A-11 | Chat messages | ChatMessage | High (free text, may include phone/address) | The two parties | Room hijack, admin browsing (TH-18, TH-46) |
| A-12 | Reviews and ratings | Review; MechanicProfile.avg_rating | High (drive ranking and income) | Public read; customer write once | Manipulation, XSS (TH-22, TH-35, TH-36) |
| A-13 | Reports (incl. reporter identity) | Report | High | Admins only | Disclosure to the reported mechanic, abuse (TH-37) |
| A-14 | Verification status and badge | MechanicProfile | Critical (trust anchor) | Admin write; public read | Mass assignment, admin misuse, forged documents (TH-15, TH-34, TH-46) |
| A-15 | Consent records | Consent | High (legal evidence) | System; admins | Tampering, loss |
| A-16 | Device FCM tokens | DeviceToken | Medium | System | Pushes to wrong device (TH-50) |
| A-17 | Admin/audit logs | AuditLog (PRO-03), server logs | High | Admins / operators | Tampering, sensitive data in logs (TH-26, TH-48) |
| A-18 | API keys and service credentials (Maps, FCM, storage, DB) | App binary (Maps SDK key), server secrets | High | System | Key extraction, quota theft (TH-28, TH-41) |
| A-19 | Matching configuration and strategy | Server config | Medium (fairness) | Team | Hidden boosts, tampering (NFR-014) |
| A-20 | Backups | Backup storage | Critical (contain everything) | Operators | Unencrypted or exposed backups (TH-47) |
| A-21 | Payment-related information | **Not present** (RC-10) | – | – | Conditional (TH-38, SEC-37) |
| A-22 | Parts catalogue and order requests | Part, PartOrderRequest | Low – Medium | Authenticated users / request parties | IDOR on orders (TH-19) |
| A-23 | **[IT]** Selfies and face embeddings (only if OQ-24 approves) | Storage zone (encrypted); M11 memory | Critical (biometric) | M11; admin sees match score only (proposed) | Over-collection, retention, leakage (TH-93) |
| A-24 | **[IT]** OCR-extracted identity fields (national-ID number, name, birth date, address) | M11 findings via API | Critical | Admins in A-04 | Exposure, over-retention, logging (TH-92, TH-95) |
| A-25 | **[IT]** AES-256 document keys | Key store outside Storage zone (TD-16) | Critical | M11 only | Theft, co-location with files (TH-86) |
| A-26 | **[IT]** Append-only SHA-256 hash records | Hash store (PRO-15) | High | M11 append; auditors read | Tampering (TH-85) |
| A-27 | **[IT]** Firewall rules, VPN keys/configs, edge configuration | Firewall, Management zone, repository | Critical | Team operators via VPN | Misconfiguration, theft (TH-62 – TH-65) |
| A-28 | **[IT]** SIEM and IDS data and alert rules | Monitoring zone | High | Team operators via VPN | Tampering, blinding, sensitive content (TH-67, TH-91, TH-92) |
| A-29 | **[IT]** AI models and thresholds | M11 segment | Medium (integrity and licence) | M11; team | Tampered or unlicensed models (TH-83) |
| A-30 | **[IT]** Availability of Roadside Assistance endpoints | DMZ (edge + replicas), Internal (DB) | Critical (safety) | Customers in an emergency | DoS, resource exhaustion (TH-71 – TH-77) |
| A-31 | **[IT]** Test identity datasets and dataset register | Restricted project storage | High (personal data if consented real samples) | Team | Unlawful sourcing, leakage (TH-94) |

---

## 3. User Roles & Access Control

### 3.1 Role summary

| Role | Authenticates via | Token audience (proposed) | Notes |
|---|---|---|---|
| Guest | – | – | Only G-01 – G-06 and public endpoints (register, login, password reset when defined) |
| Customer | Mobile app login | mobile | Own data only |
| Mechanic – Pending / Rejected | Mobile app login | mobile | Verification branch only (M-01, M-02, M-10; M-08/M-09 unclear – INC-04) |
| Mechanic – Verified | Mobile app login | mobile | Offered and assigned jobs only |
| Admin | Web admin panel login | admin | Web only; mobile endpoints refuse admin tokens (IA 4.4) |
| System actors | Service credentials | – | Backend jobs, FCM, storage |
| **[IT]** M11 Verification service | Service identity (mutual TLS proposed, PRO-14) | internal | Only component allowed to reach Storage and keys; accepts calls only from API replicas |
| **[IT]** Network / security operator | VPN + host credentials (Management zone) | – | Team members administering firewall, SIEM, dashboards; never an app role |
| **[IT]** Red Team tester | Lab-only accounts and Kali host | – | Authorised only within the rules of engagement (9.4); never against production or third parties |

### 3.2 What each role may and may not access

| Resource / action | Guest | Customer | Mechanic (Pending/Rejected) | Mechanic (Verified) | Admin |
|---|---|---|---|---|---|
| Register / log in | ✔ | – | – | – | Admin login only (A-01) |
| Own profile (read/edit name, phone, photo) | ✘ | ✔ own | ✔ own | ✔ own | – (A-06 view; actions RC-11) |
| Edit role, verification status, rating | ✘ | ✘ | ✘ | ✘ | Status only, via verification flow |
| Vehicles | ✘ | ✔ own CRUD | ✘ | Read vehicle of offered/assigned job only | Read (A-06, scope GAP-27) |
| Upload own documents | ✘ | ✘ | ✔ | ✔ (resubmission RC-04) | ✘ |
| Read mechanic documents | ✘ | ✘ | ✘ (own? not stated – propose ✘ after submission) | ✘ | ✔ in A-04 only |
| Expertise and availability | ✘ | ✘ | ✘ | ✔ own | Read |
| Create routine/emergency request | ✘ | ✔ own vehicle | ✘ | ✘ | ✘ |
| Read request (summary, distance, photos) | ✘ | ✔ own | ✘ | ✔ if offered or assigned | ✔ (scope GAP-27) |
| Read request **exact location** | ✘ | ✔ own | ✘ | ✔ only if assigned **and** status Accepted / On the way / In progress | Proposed: ✘ by default, break-glass with audit (OQ-10) |
| Accept / decline offer | ✘ | ✘ | ✘ | ✔ only offers sent to them, while available | ✘ |
| Advance status | ✘ | ✘ | ✘ | ✔ only as assigned mechanic, next status only | ✘ (no admin override documented) |
| Chat | ✘ | ✔ own request after acceptance | ✘ | ✔ assigned request after acceptance | Proposed ✘ (OQ-10) |
| Parts catalogue | ✘ | ✔ | ✘ | ✔ (from a job) | – |
| Create order request | ✘ | ✔ own active request | ✘ | ✔ assigned active request | ✘ |
| Rate / review | ✘ | ✔ own Completed request, once | ✘ | ✘ (read own reviews) | ✘ edit (removal RC-11) |
| Report mechanic or review | ✘ | ✔ | ✘ (RC-11) | ✘ (RC-11) | Read all |
| View matching results | ✘ | ✔ for own request | ✘ | ✘ | ✘ |
| Verification queue and decisions | ✘ | ✘ | ✘ | ✘ | ✔ |
| Users list, details, account actions | ✘ | ✘ | ✘ | ✘ | ✔ (actions RC-11) |
| Reports list | ✘ | ✘ | ✘ | ✘ | ✔ |
| Audit log | ✘ | ✘ | ✘ | ✘ | ✔ read (proposed); nobody edits |

### 3.3 Privilege escalation scenarios

| # | Scenario | Type | Related threat | Prevention |
|---|---|---|---|---|
| PE-01 | Guest registers with `role=admin` in the request body | Vertical | TH-15 | Server accepts only customer/mechanic; reject unknown/forbidden fields (SEC-13) |
| PE-02 | Mechanic registers or edits profile with `verification_status=Verified` or `avg_rating=5` | Vertical | TH-15 | Allow-list of editable fields (SEC-13); status changes only via admin decision endpoint |
| PE-03 | Pending mechanic calls job endpoints directly (accept, status) | Vertical | TH-14 | Server checks Verified on every job endpoint (SEC-03) |
| PE-04 | Customer token used against admin endpoints, or admin token against mobile endpoints | Vertical / cross-interface | TH-16 | Role + audience checks (SEC-02, SEC-03) |
| PE-05 | Mechanic A accepts an offer sent to mechanic B by changing the offer/request ID | Horizontal | TH-12 | Offer-ownership check inside the accept transaction (SEC-04, SEC-22) |
| PE-06 | Customer A reads customer B's request, location or chat by changing IDs | Horizontal | TH-11 | Ownership guard on every read (SEC-04) |
| PE-07 | Mechanic joins the Socket.IO room of a request they are not assigned to | Horizontal | TH-18 | Membership check on join and on every emit (SEC-21) |
| PE-08 | Forged JWT (weak secret, `alg=none`, algorithm confusion) | Vertical | TH-03 | Fixed algorithm, strong secret, verification library defaults (SEC-02) |
| PE-09 | Suspended user continues with an unexpired token | Vertical (status bypass) | TH-04 | Token revocation / status check per request (SEC-09, SEC-35) |
| PE-10 | Assigned mechanic keeps reading location after Completed via cached ID | Horizontal (time) | TH-13 | Status-aware location filtering (SEC-17) |
| PE-11 | Admin with stolen session approves fraudulent mechanics | Vertical (account takeover) | TH-08 | MFA, session limits, audit (SEC-11, SEC-20) |

**[IT] Access rules for the new components.**

| Resource | Customer / Mechanic | Admin (app role) | M11 service | Operator (VPN) | Everyone else |
|---|---|---|---|---|---|
| Stored document files (Storage zone) | ✘ | Only through API → M11, for verification (A-04), logged and hash-checked | ✔ read/write | ✘ (no direct storage access – R-13) | ✘ |
| AES-256 keys | ✘ | ✘ | ✔ | Key custodian only (procedure TD-16) | ✘ |
| Hash records | ✘ | ✘ | Append and read | Read for audit (proposed) | ✘ |
| AI findings | ✘ | ✔ on A-04 | Write | ✘ | ✘ |
| SIEM / IDS / Grafana UIs | ✘ | ✘ unless also an operator | ✘ | ✔ via VPN | ✘ |
| Firewall and VPN administration | ✘ | ✘ | ✘ | ✔ via VPN | ✘ |
| Database direct access | ✘ | ✘ | ✘ | Denied by default; break-glass if approved (R-17) | ✘ |

Inter-zone network rules are listed in `Implementation.md` 3.8 (R-01 – R-17).

**[IT] Additional privilege escalation scenarios.**

| # | Scenario | Type | Related threat | Prevention |
|---|---|---|---|---|
| PE-12 | Attacker who compromises an API replica pivots to the database host, Storage or Management | Lateral (network) | TH-61 | Zone rules: DMZ may reach only DB port and M11 API (SEC-39, SEC-40) |
| PE-13 | Compromised M11 used to read every document | Lateral (service) | TH-82, TH-89 | M11 hardening, no Internet, SIEM volume alerts (SEC-57, SEC-65) |
| PE-14 | Admin app account used to browse all documents without verification purpose | Insider | TH-46b | Purpose-bound access via A-04 only, 50-in-5-minutes and unusual-time alerts (SEC-63, SEC-65) |
| PE-15 | Stolen VPN profile gives management access | Credential | TH-64 | Per-user keys, revocation, VPN logs, MFA recommended (SEC-43) |

### 3.4 Risks of unauthorized data access

| Data | If accessed by the wrong party | Severity |
|---|---|---|
| Customer exact location / home address | Stalking, burglary when the owner is known to be away, harassment | Critical |
| Mechanic documents | Identity theft (if national ID), forged profiles elsewhere | Critical |
| Chat | Exposure of phone numbers, addresses, private arrangements | High |
| Reporter identity | Retaliation against the customer by the reported mechanic | High |
| Mechanic current location | Tracking mechanics' movements; competitor intelligence | High |
| Request lists | Behaviour profiling (when the owner is not home, which car they have) | High |
| Admin user lists | Bulk personal data exfiltration | Critical |

---

## 4. Threat Analysis

### 4.1 Threat categories and their relevance to Fenak

| Category (brief) | Relevant? | Why, in terms of Fenak features | Threat IDs |
|---|---|---|---|
| Broken access control | **Yes – highest** | Nearly every resource is "own" or "assigned party only"; IDs are passed in requests; location reveal depends on status | TH-11 – TH-20 |
| Authentication vulnerabilities | Yes | Password login with JWT; identifier type and OTP open (RC-01) | TH-01 – TH-06, TH-09 |
| Account takeover | Yes | Credential stuffing; phone change if phone is the identifier; admin phishing | TH-01, TH-08, TH-10 |
| SQL injection | Yes (mitigated by mandate) | Search on A-05 and C-13, filters; NFR-004 requires parameterized queries | TH-21 |
| Cross-site scripting | Yes (admin web) | User-generated text (names, reviews, report reasons, chat, vehicle free text) is rendered in the web admin panel; Flutter UI is not HTML-based so mobile XSS risk is low | TH-22 |
| CSRF | Conditional | Mobile app sends bearer tokens in headers (not vulnerable). Admin panel is vulnerable only if it uses cookies for the session (TD-13) | TH-07 |
| Sensitive data exposure | Yes | Over-broad API responses, notifications, logs, photo metadata, public storage URLs | TH-17, TH-24 – TH-28 |
| Insecure file uploads | Yes | Documents (M-02), profile photos, request photos; admins open documents | TH-23, TH-24 |
| API abuse | Yes | Request/emergency spam, matching floods, scraping profiles, quota exhaustion | TH-40 – TH-43 |
| Brute-force attacks | Yes | Login (mobile and admin), future OTP/reset | TH-01, TH-08 |
| Session management | Yes | Token lifetime open (RC-01); logout only deletes the local copy | TH-04, TH-05, TH-50 |
| Location privacy | **Yes – highest** | Core feature; home addresses; night-time roadside location; mechanic tracking | TH-12, TH-13, TH-24, TH-29 – TH-32 |
| Payment manipulation and transaction fraud | **Not applicable now** | No payment in scope (RC-10). Off-platform price disputes remain a trust risk | TH-38, TH-39 |
| Fake providers and fraudulent listings | Yes | Forged documents to obtain the badge; fake mechanic accounts to harvest addresses | TH-34, TH-06 |
| Review manipulation | Yes | Ratings drive ranking; mechanic controls "Completed"; no OTP | TH-35, TH-36, TH-37 |
| Denial of service | Yes | Free-tier limits; emergency path must stay up | TH-40 – TH-43 |
| Insider threats and admin misuse | Yes | Admins see documents and user details; single admin can verify | TH-46 – TH-48 |
| Business-logic races | Yes | Emergency fan-out, accept vs cancel, offline resends | TH-44, TH-45 |
| Physical-world threats | Yes | Fake emergencies luring mechanics; customer/mechanic safety | TH-29, TH-33 |
| Supply chain and client tampering | Yes | npm/pub dependencies; modified APK bypassing UI rules | TH-51, TH-52 |
| **[IT]** Network segmentation and unauthorised inter-zone communication | Yes | A flat network would let a compromised API replica reach the database host, documents and admin systems | TH-61, TH-66 |
| **[IT]** Firewall misconfiguration | Yes | One firewall carries all zone separation; one wrong rule breaks the model | TH-62 |
| **[IT]** Unauthorised management access and VPN security | Yes | Management is VPN-only by design (ITR-NET-04) | TH-63, TH-64 |
| **[IT]** DMZ and reverse proxy security | Yes | The edge is the only public entry and decides client IP for rate limiting | TH-65, TH-75 |
| **[IT]** DoS / DDoS, HTTP flood, connection exhaustion | **Yes – safety-critical** | Roadside Assistance must stay available (ITR-AVL-01) | TH-71 – TH-74, TH-76, TH-77 |
| **[IT]** Rate- and connection-limit bypass | Yes | Per-IP limits are bypassed by IP spoofing in headers or by many sources | TH-74, TH-75 |
| **[IT]** AI document verification risks | Yes | Wrong findings can mislead admins; image parsers are an attack surface | TH-78 – TH-83 |
| **[IT]** Malicious uploads, MIME and magic-byte validation, ClamAV | Yes (expands TH-23) | Documents are opened by admins and parsed by M11 | TH-23, TH-23a, TH-23b, TH-81 |
| **[IT]** Document tampering, integrity, encryption, storage access | Yes | Documents are the trust anchor of verification | TH-84 – TH-89 |
| **[IT]** SIEM monitoring and suspicious administrative behaviour | Yes | Detection depends on complete, trustworthy logs and good rules | TH-46b, TH-67, TH-90 – TH-92 |
| **[IT]** Privacy of identity documents and biometrics | **Yes – highest legal sensitivity** | Selfies, face embeddings and national-ID data (OQ-24) | TH-93 – TH-95 |
| **[IT]** Safety of the testing activities themselves | Yes | Attack tools can hit real networks if the lab is not isolated | TH-96 |

### 4.2 Threat actors

| Actor | Motivation | Typical capability |
|---|---|---|
| Curious or malicious customer | See other users' data, get free service, harass a mechanic | Modify app traffic with a proxy; script API calls |
| Dishonest mechanic | Rank higher, get more jobs, inflate reputation, access addresses | Fake customer accounts; GPS spoofing; colluding friends |
| Fake mechanic / criminal | Obtain the badge to access customers' homes; harvest locations | Forged documents; multiple accounts |
| External attacker | Data theft, account takeover, quota theft, defacement | Credential stuffing, injection, XSS, key extraction |
| Insider (admin, team member) | Curiosity, bribery, mistakes | Legitimate access to admin panel, database, backups |
| Competitor | Damage reputation, scrape mechanics | Mass false reports, scraping |
| **[IT]** Network attacker / botnet operator | Take Roadside Assistance offline; probe for exposed services | Port scanning, brute force, HTTP floods, Slowloris, distributed floods |
| **[IT]** Attacker on the same local network (café Wi-Fi, compromised internal host) | Intercept or alter traffic | ARP spoofing, MITM tools |
| **[IT]** Authorised Red Team (team members) | Find weaknesses before real attackers | Kali tools inside the lab only (9.4) |

---

## 5. Feature-Specific Security Analysis

Each threat lists: affected feature, description, attack scenario, impact, likelihood (L), impact rating (I), overall risk (Section 6 method), mitigation (SEC requirements in Section 7) and related stories or requirements. L and I use 1 = Low, 2 = Medium, 3 = High.

**[IT]** Sections 5.16 – 5.22 use an extended table that also gives the sprint where the mitigation is implemented and the related test cases, as requested for the Major IT integration. Mitigations there are marked **M** (mandatory: required by IT or by an existing confirmed requirement) or **R** (recommended: proposed by this analysis).

### 5.0 Existing threats updated by the IT integration [IT]

These threats already existed in v1. IT strengthens or changes their mitigation; they are updated here instead of being duplicated.

| Threat | What changes | New / changed mitigation | Sprint | New tests |
|---|---|---|---|---|
| TH-17 Document exposure via storage | Documents move to an encrypted Storage zone reachable only by M11; signed URLs no longer used for documents | SEC-58, SEC-62, SEC-63 (M) replace SEC-16 for documents | S3A, S4 | TC-NET-004, TC-DOC-011, TC-DOC-013 |
| TH-23 Malicious document upload | ClamAV is now specified and mandatory; magic-byte, size and dimension checks precede any parsing | SEC-60 (M) supersedes "scan: Should" in SEC-15 | S3A | TC-DOC-001 – 007 |
| TH-23a (new variant) Extension / MIME spoofing | Executable or script renamed `.jpg`/`.pdf`, or client-declared Content-Type trusted | SEC-60 magic bytes (M); never trust extension or client MIME | S3, S3A | TC-DOC-003 – 005 |
| TH-23b (new variant) Malware evading or bypassing ClamAV | Zero-day sample, outdated signatures, ClamAV down and upload accepted anyway | SEC-60 (M) with fail-closed (PRO-19), controlled signature updates (TD-20); re-encoding of images (R) | S3A | TC-DOC-001, 002 |
| TH-40 / TH-40a API abuse and emergency flood | Edge per-IP limits and three replicas added in front of application limits | SEC-49 – SEC-53 (M) | S8, S8A | TC-AVL-* |
| TH-42 Socket connection exhaustion | Edge `limit_conn` now applies to all connections | SEC-50 (M) | S8A | TC-AVL-007 |
| TH-46 / TH-46a Admin misuse | SIEM now records every document access and alerts on volume and timing | SEC-64, SEC-65 (M) | S3A | TC-SIEM-001, 003 |
| TH-46b (new variant) Admin bulk-browsing documents | An admin opens many documents without a verification purpose | SEC-63, SEC-65 (M) | S3A, S4 | TC-SIEM-001, 003, 004 |
| TH-47 Environments and backups | Storage-zone backups must keep encryption, keys and hash records consistent | SEC-70 (R) | S3A, S9 | TC-DOC-012 |
| TH-08 Admin account compromise | Admin devices sit in a VPN-only Management zone (admin panel exposure open, OQ-23) | SEC-42, SEC-43 (M) | S1A, S2 | TC-NET-007, TC-RVB-005 |
| TH-27 Interception in transit | MITM is now actively tested; internal zone-to-zone traffic also considered | SEC-48 (M for documents, R for DB) | S1A, S3A | TC-RVB-006, 007 |
| TH-26 Sensitive data in logs | SIEM receives far more events, including document access | SEC-19 extended by SEC-64 (M): no document content or full national-ID numbers in events | S1A, S3A | TC-SIEM-007 |

### 5.1 Registration and authentication (F-01, F-20, M1)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-01 | Credential stuffing / brute force on login (G-05) | Attacker replays leaked phone/email–password pairs against the login endpoint with a script | Takeover of customer accounts (locations, history) or mechanic accounts (receive customer addresses) | 2 | 3 | **High (6)** | SEC-06, SEC-07, SEC-08, SEC-36 | US-003, FR-AUTH-03, GAP-01, GAP-02 |
| TH-02 | Account enumeration | Registration returns "account already exists" (a documented requirement, US-001); login timing differs for unknown identifiers | Builds a list of registered phone numbers for phishing / targeting | 3 | 1 | Medium (3) | SEC-07, SEC-08 (rate-limit the registration check); accept residual risk of the documented message or change wording (decision SD-03) | US-001, US-003 |
| TH-03 | JWT forgery | Weak or leaked signing secret; library accepting `alg=none` or algorithm confusion; missing expiry check | Impersonate any user including admin | 1 | 3 | Medium (3) | SEC-02, SEC-23 | US-003 AC3, NFR-002 |
| TH-04 | Token reuse after logout or suspension | Logout only deletes the token on the device (FR-AUTH-06); a copied token remains valid until expiry; suspended users keep working | Continued access after the user believes they logged out or after admin action | 2 | 2 | Medium (4) | SEC-09, SEC-35 | US-004, US-044, GAP-03 |
| TH-05 | Token theft from device | Token stored in plain shared preferences; device backups; rooted phone malware | Session hijack | 2 | 2 | Medium (4) | SEC-10, SEC-02 (short lifetime – RC-01) | FS F-01 step 6 |
| TH-06 | Fake and bulk accounts | No OTP (RC-01 open) → scripted registrations of customers (fake reviews, emergency pranks) or mechanics (address harvesting attempts) | Review manipulation, spam, wasted mechanic trips | 3 | 2 | **High (6)** | SEC-08, SEC-28, RC-01 decision (OTP), SEC-26 | US-001, US-002, RC-01 |
| TH-09 | Password reset abuse (conditional, when RC-02 is defined) | Predictable reset tokens, no expiry, reset via unverified channel, user enumeration via reset | Account takeover | 2 | 3 | High (6) – conditional | SEC-38 (conditional) | RC-02, G-06 |
| TH-10 | Phone number change hijack | If phone is the login identifier (RC-01), changing it in F-02 without verification moves the login credential to an attacker's number after a session theft | Persistent takeover | 1 | 2 | Low (2) | SEC-13 (re-authentication for identifier change – proposed), RC-01 | US-005, GAP-31 |

### 5.2 User profiles (F-02)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-15 | Mass assignment / vertical escalation | PATCH profile with extra fields `role`, `verification_status`, `avg_rating`, `completed_count` | Self-verification, fake rating, role change | 2 | 3 | **High (6)** | SEC-13, SEC-03 | FR-AUTH-05, FS F-02 business rules |
| TH-11a | Profile over-exposure to counterparty | API returns full User (phone, login identifier, created_at) where only name and photo are needed | Phone numbers leak despite chat being the intended channel | 2 | 2 | Medium (4) | SEC-17 (response shaping), OQ-05 | US-005, US-036, INC-16 |

### 5.3 Vehicle management (F-03)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-11b | IDOR on vehicles | Customer edits/removes vehicle by ID belonging to another customer | Data tampering; blocked requests for the victim | 2 | 1 | Low (2) | SEC-04 | FR-VEH-02 |
| TH-53 | Stored XSS through free-text make/model (if OQ-17 chooses free text) | Make field contains script; rendered in admin panel A-06 | Admin session theft | 1 | 3 | Medium (3) | SEC-12, SEC-13 | OQ-17 |

### 5.4 Mechanic onboarding, documents and verification (F-04, F-05, F-23)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-17 | Document exposure via storage | Bucket or object URLs are public or guessable; signed URLs never expire; API returns document refs to non-admins | Mass leak of identity documents | 2 | 3 | **High (6)** | SEC-15, SEC-16 | FR-VER-03, NFR-013, US-026 AC2 |
| TH-23 | Malicious document upload | Mechanic uploads an executable renamed `.pdf`, a PDF with embedded scripts, or a polyglot image; admin opens it on A-04 | Compromise of the admin workstation → admin session and all data | 2 | 3 | **High (6)** | SEC-15 (content-type allow-list, size limits, malware scan TD-14, render in sandboxed viewer, download with safe headers) | US-011, RC-04, GAP-11 |
| TH-34 | Forged or borrowed documents | Criminal submits someone else's certificates or edited images; admin approves | Verified badge for an unqualified or dangerous person who then visits homes | 2 | 3 | **High (6)** | SEC-25 (checklist RC-04, name match with profile, duplicate document detection, re-verification), honest badge wording **[Confirmed FR-VER-07]**, report path (F-16) | US-014, US-015, MVR Risk O5 |
| TH-14 | Gate bypass by Pending/Rejected mechanic | Mechanic calls accept/status/job APIs directly, ignoring M-01 gate | Unverified mechanic receives customer data | 2 | 3 | **High (6)** | SEC-03 (Verified check server-side on every job endpoint and in matching) | FR-VER-01, IA 4.4 |
| TH-46a | Single-admin approval without oversight | One admin approves a friend or under bribery; no second review | Fraudulent verification | 2 | 3 | **High (6)** | SEC-20 (audit of every decision with checklist results), SEC-25 (periodic review of approvals; optional four-eyes rule – decision SD-07) | FR-VER-06, BR-28 |

### 5.5 Mechanic expertise, availability and location (F-06, F-22)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-32 | GPS spoofing | Mechanic uses a mock-location app to appear near busy areas or close to every customer | Unfair ranking (NFR-014 violated in effect); customers wait longer | 2 | 2 | Medium (4) | SEC-29 (Android mock-location flag, plausibility checks, location timestamp), SEC-13 (coordinate range) | US-012, US-024, GAP-20 |
| TH-31 | Mechanic location tracking | API returns mechanics' raw coordinates in matching results, or C-08 shows live position (IA-04) beyond the job | Mechanics' movements tracked by customers or competitors | 2 | 2 | Medium (4) | SEC-17 (never return mechanic coordinates; distances only, rounded), retention policy, IA-04 decision | GAP-12, IA-04 |

### 5.6 Service requests and booking (F-07, F-09, F-18, M4)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-11 | IDOR on requests | Customer changes `requestId` in GET request / photos / offers endpoints to read others' requests, locations, photos | Location and behaviour exposure across customers | 3 | 3 | **Critical (9)** | SEC-04, SEC-17, SEC-16 | FR-REQ-08, FR-PRIV-02 |
| TH-12 | Pre-acceptance location leak | M-04 hides location in the UI but the API response for the offered request includes lat/lng/address; or non-offered mechanics can fetch any request | Exact customer location disclosed to every offered/emergency-alerted mechanic, including rejected/fake ones | 3 | 3 | **Critical (9)** | SEC-17 (serializer per role/status), SEC-04, SEC-09 | US-020 AC2, US-037 AC1, FR-REQ-06 |
| TH-20 | Unauthorised status manipulation | Customer or unassigned mechanic calls status endpoint; assigned mechanic jumps Accepted → Completed or moves backward | False completion, fake history, rating prompt abuse | 2 | 2 | Medium (4) | SEC-04, SEC-22 (state machine) | FR-TRK-01 |
| TH-44 | Race conditions in acceptance | Two mechanics accept the same emergency simultaneously (RC-09); accept races with a decline/cancel; customer chooses a second mechanic while the first offer is pending (OQ-02) | Two mechanics travel to one customer; inconsistent states | 2 | 2 | Medium (4) | SEC-22 (atomic conditional update; unique assignment) | GAP-05, RC-08, RC-09 |
| TH-45 | Replay / duplicate submissions | Offline queue resends a request or emergency after a timeout although the first attempt succeeded; attacker replays a captured request | Duplicate requests, double dispatch | 2 | 2 | Medium (4) | SEC-22 (idempotency keys), TLS prevents capture (SEC-01) | FR-REQ-02, GAP-06 |
| TH-30 | Location inference from distances | Fake or colluding mechanic accounts at different points each read the rounded distance to the same customer before acceptance and triangulate the location | Approximate customer location disclosed without acceptance | 1 | 2 | Low (2) | SEC-17 (rounded distances, PRO-09), SEC-08 (limits on offers/alerts per mechanic), verification gate for all mechanics (SEC-03) | US-037 AC1, FR-PRIV-02 |
| TH-24 | Location leak through photos | Request photos (shown to offered mechanics before acceptance) carry EXIF GPS tags or show the house/plate | Exact location revealed before acceptance, defeating FR-PRIV-02 | 3 | 2 | **High (6)** | SEC-15 (strip metadata, re-encode), user hint on C-02/C-12 not to photograph house numbers (proposed) | US-016 AC3, US-020 AC2, GAP-11 |

### 5.7 Matching (F-08)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-54 | Ranking manipulation through hidden criteria or config tampering | Developer or insider adds a boost; config changed without review | Unfair ranking contrary to NFR-014 | 1 | 2 | Low (2) | SEC-20 (config changes audited, reviewed in PR), SEC-30 | NFR-014, FR-MAT-04 |
| TH-55 | Scraping of mechanic data via repeated matching | Script creates requests at many locations to map all mechanics and their ratings | Competitor intelligence; mechanic location inference | 2 | 1 | Low (2) | SEC-08 (request creation limits), SEC-17 (rounded distances) | US-024, US-025 |

### 5.8 Roadside assistance (F-10)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-33 | Fake emergencies / luring | Prankster or criminal sends emergency requests from fake accounts to lure mechanics to remote locations at night | Wasted trips; robbery or assault of mechanics | 2 | 3 | **High (6)** | SEC-28 (one open emergency per customer, rate limits, verified identity via RC-01, mechanic can decline and report, abuse monitoring), REC-04 | US-027, US-028, GAP-19 |
| TH-56 | Emergency fan-out exposes location to many mechanics | If RC-09 alerts several mechanics at once and the alert payload includes exact location | Location disclosed to all alerted mechanics | 2 | 3 | **High (6)** | SEC-17, SEC-18 (alerts carry distance only; exact location only to the accepting mechanic) | US-028, NFR-005 |
| TH-40a | Emergency flood | Script floods emergency endpoint | Mechanics flooded with false alerts; real emergencies delayed | 2 | 3 | **High (6)** | SEC-08, SEC-28, SEC-36 | NFR-008 |

### 5.9 Real-time tracking, location sharing and chat (F-12, F-13, F-20)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-18 | Socket.IO room hijack | Client connects with a valid token and emits `join` for another request's room; or connects without auth | Real-time status and chat of other users exposed | 2 | 3 | **High (6)** | SEC-21 | FR-TRK-02, FR-TRK-04, SRS 3.5.4 |
| TH-13 | Location after completion | Assigned mechanic keeps reading the request's location from the API or local cache after Completed | Customer's home address retained by the mechanic in the app | 2 | 2 | Medium (4) | SEC-17 (status-aware), clear client cache on Completed (proposed) | US-037 AC3 |
| TH-29 | Offline misuse of address | Mechanic writes down the home address and returns later; nothing technical prevents this | Stalking, burglary | 2 | 3 | **High (6)** | Partly non-technical: verification (SEC-25), reports (F-16), audit of who saw which location (SEC-20), safety guidance (REC-01/02). Residual risk accepted explicitly (SD-08) | NFR-005 |
| TH-57 | Chat abuse and data sharing | Harassing messages; sharing phone numbers; phishing links | Harassment; off-platform fraud | 2 | 2 | Medium (4) | SEC-13 (plain text, length limits), link handling (no auto-open), report message path (GAP-28/REC-05), retention (RC-13) | US-036 |
| TH-27 | Interception in transit | WebSocket falls back to unencrypted transport; debug builds allow cleartext; certificate validation disabled | Status, chat, location intercepted on public Wi-Fi | 1 | 3 | Medium (3) | SEC-01 | NFR-001 |

### 5.10 Spare parts (F-11)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-19 | Unauthorised order requests | Unassigned mechanic or another customer posts an order request against a request ID | Confusing or fraudulent orders attached to a victim's job | 2 | 1 | Low (2) | SEC-04 | US-031 AC2, FR-PRT-02 |
| TH-21a | Injection through parts search | Search term crafted for SQL injection | Data exfiltration | 1 | 3 | Medium (3) | SEC-14, SEC-13 | FR-PRT-01, NFR-004 |
| TH-58 | Misleading compatibility | Data error (INC-06) shows an incompatible part as compatible | Customer buys the wrong part – the problem Fenak aims to solve | 2 | 1 | Low (2) | PRO-04 data model; catalogue review | INC-06 |

### 5.11 Payments (not in scope – conditional)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-38 | Payment manipulation (conditional) | If payments are added: client-side price tampering, replayed callbacks, refund fraud, card data storage | Financial loss; regulatory exposure | – | – | Not rated (feature absent) | SEC-37 (conditional) | RC-10 |
| TH-39 | Off-platform price disputes | Price agreed verbally or in chat; mechanic overcharges; no record | Trust damage; customers cannot evidence complaints | 3 | 2 | **High (6)** – business risk | Out of technical scope; REC-06 (informational price ranges); chat retention (RC-13) can provide evidence; report path | Brief vs RC-10 (INC-02) |

### 5.12 Ratings, reviews and reports (F-15, F-16, F-17)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-35 | Review manipulation | Mechanic creates customer accounts (or friends) to request and "complete" jobs and rate 5 stars; competitors' friends rate 1 star after staged jobs | Ranking distorted; customers misled | 2 | 2 | Medium (4) | SEC-26 (one review per Completed request **[Confirmed]**, verified phone via RC-01, anomaly checks: same device for customer and mechanic, very short jobs, repeated pairs), OQ-20 | FR-RAT-01, NFR-014 |
| TH-36 | Fake completion | Mechanic marks Completed without doing the work (customer cannot confirm, GAP-08) | Inflated completed_count; customer forced into rating flow | 2 | 2 | Medium (4) | SEC-26 (customer confirmation – OQ-06/REC-03), status history (PRO-03) | FR-TRK-01, GAP-08 |
| TH-22 | Stored XSS via user text in admin panel | Review text, report reason, user name or chat (if admins view it) contains script; executes when an admin opens A-06/A-07 | Admin session theft → full platform compromise | 2 | 3 | **High (6)** | SEC-12, SEC-13 | US-041, US-045 |
| TH-37 | Report abuse | Competitor floods reports against a mechanic; reporter identity leaked to the mechanic | Admin workload; unfair suspension; retaliation | 2 | 1 | Low (2) | SEC-27 | FR-RAT-03, GAP-18 |
| TH-59 | Rating tampering via API | Direct API call to update `avg_rating` or to submit rating for a non-Completed or other customer's request; rating out of scale | Reputation tampering | 2 | 2 | Medium (4) | SEC-04, SEC-13 (rating scale), SEC-26 (DB uniqueness) | US-039 AC3, AC4 |

### 5.13 Notifications and deep links (F-14)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-25 | Sensitive data in notifications | Push body contains address, customer name or exact location; lock-screen preview shows it | Location disclosed to anyone seeing the phone | 2 | 2 | Medium (4) | SEC-18 | US-038 AC5, NFR-005 |
| TH-50 | Push to wrong device | User logs out but DeviceToken remains; shared or sold phone keeps receiving pushes | Privacy leak of job events and chat previews | 2 | 2 | Medium (4) | SEC-09 (remove token at logout), SEC-18 (no message content in chat pushes – proposed) | US-004, GAP-03 |
| TH-49 | Deep link tampering | Crafted deep link opens a request ID of another user | Only harmful if the API trusts the link | 1 | 2 | Low (2) | SEC-34 (API re-authorises; IA 4.2 already requires "if the target belongs to the user") | IA 4.2 |

### 5.14 Administrative dashboard (F-19, F-05, F-16)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-07 | Admin session theft or CSRF | Admin token in localStorage stolen by XSS; or cookie session without CSRF protection lets a malicious page trigger approvals | Unauthorised approvals, account actions, data export | 2 | 3 | **High (6)** | SEC-12, SEC-11, TD-13 | US-042, FR-ADM-01 |
| TH-08 | Admin account compromise | Phishing, password reuse, brute force on A-01; no MFA | Full access to documents, users, decisions | 2 | 3 | **High (6)** | SEC-11, SEC-08, SEC-36 | US-042, GAP-04 |
| TH-16 | Cross-interface token use | Customer token calls admin APIs; admin token used in mobile endpoints | Privilege escalation or confused authorization | 2 | 3 | **High (6)** | SEC-02 (audience), SEC-03 | US-042 AC2, IA 4.4 |
| TH-46 | Admin misuse (insider) | Admin browses customers' requests, locations, chats or documents without need; exports user lists | Privacy breach by trusted party | 2 | 3 | **High (6)** | SEC-20, SEC-17 (admin sees location only with justification – OQ-10), least privilege, SEC-32 | GAP-27, BR-28 |
| TH-48 | Missing or mutable audit trail | No audit entity (INC-07); logs editable by admins | Cannot investigate misuse or disputes | 2 | 2 | Medium (4) | SEC-20, PRO-03 | FR-ADM-03 |
| TH-21 | SQL injection in admin search | A-05 search/filter concatenated into SQL | Full database exfiltration | 1 | 3 | Medium (3) | SEC-14 | NFR-004, FR-ADM-02 |

### 5.15 Platform-wide (operations, availability, supply chain)

| ID | Threat | Attack scenario | Impact | L | I | Risk | Mitigation | Related |
|---|---|---|---|---|---|---|---|---|
| TH-26 | Sensitive data in logs | Request bodies (passwords, tokens, coordinates) logged by default middleware; error traces include SQL with data | Breach via logs; longer retention than DB | 2 | 2 | Medium (4) | SEC-19 | NFR-003, NFR-015 |
| TH-28 | API key extraction and quota theft | Maps key extracted from APK and used elsewhere; FCM server credentials committed to Git | Free-tier exhaustion → maps and pushes stop (emergency impact); unexpected charges | 3 | 2 | **High (6)** | SEC-23, SEC-24 | SRS 2.5(6), MVR Risk T5 |
| TH-40 | API abuse / application DoS | Floods of request creation (each triggers matching), uploads, chat messages, report submissions | Degraded service; emergency path slowed | 2 | 2 | Medium (4) | SEC-08, SEC-24, SEC-36 | NFR-011, NFR-016 (proposed) |
| TH-41 | External quota exhaustion | Legitimate growth or abuse exceeds Maps/FCM free tiers | Maps degraded (FS F-22), pushes delayed | 2 | 2 | Medium (4) | SEC-24, monitoring | FS F-22 |
| TH-42 | Socket connection exhaustion | Many idle sockets opened with valid tokens | Real-time updates fail for all | 2 | 2 | Medium (4) | SEC-21 (connection limits per user), SEC-08 | NFR-011 |
| TH-43 | Storage exhaustion via uploads | Repeated large uploads or orphaned files | Cost / storage full | 2 | 1 | Low (2) | SEC-15 (size limits, orphan clean-up) | F-23 |
| TH-47 | Exposure via environments and backups | Production data copied to development; unencrypted backups; shared DB credentials | Large-scale breach | 2 | 3 | **High (6)** | SEC-31 | NFR-015 |
| TH-51 | Vulnerable dependencies | Outdated npm/pub packages with known CVEs (e.g., JWT, upload or image libraries) | Remote code execution, auth bypass | 2 | 3 | **High (6)** | SEC-30 | NFR-015 |
| TH-52 | Client tampering / reverse engineering | Modified APK removes UI gates, changes requests | Only harmful if server trusts the client | 2 | 2 | Medium (4) | SEC-03, SEC-04 (server enforcement); release signing; optional obfuscation | IA 7 |
| TH-60 | Information leakage via errors and CORS | Stack traces in API errors; permissive CORS allowing any origin with credentials | Recon for attacks; cross-origin data reads (admin) | 2 | 2 | Medium (4) | SEC-33 | NFR-004 |

### 5.16 Network segmentation, firewall, VPN and DMZ [IT] (MIT-01)

| ID | Component | Threat | Attack scenario | Impact | L | I | Risk | Mitigation (M = mandatory, R = recommended) | Sprint | Tests |
|---|---|---|---|---|---|---|---|---|---|---|
| TH-61 | Zones / firewall | Unauthorised inter-zone communication (lateral movement) | Attacker exploits an API replica and scans or connects to the DB host, Storage, Management or Monitoring | Database, documents and admin systems compromised from one foothold | 2 | 3 | **High (6)** | SEC-39, SEC-40 (M) | S1A | TC-NET-001, 002, 005, 012; TC-RVB-003 |
| TH-62 | Firewall | Firewall misconfiguration or rule drift | Temporary "allow any" rule left in place; management GUI exposed on WAN; rules changed without review | Segmentation silently void | 2 | 3 | **High (6)** | SEC-41 (M: logging, no WAN management, documented rule table; R: periodic review) | S1A | TC-NET-005, 006 |
| TH-63 | Management | Management interfaces reachable without VPN | SIEM UI, Grafana, SSH or firewall GUI reachable from the DMZ or Internet | Full control of monitoring or network | 2 | 3 | **High (6)** | SEC-42 (M) | S1A | TC-NET-007; TC-RVB-005 |
| TH-64 | VPN | VPN credential compromise or weak configuration | Shared or leaked VPN profile; weak pre-shared key (IPsec); no revocation when a member leaves | Persistent management access | 1 | 3 | Medium (3) | SEC-43 (M: per-user keys, revocation, logging; R: MFA) | S1A | TC-NET-008, 009 |
| TH-65 | Edge / DMZ | Reverse proxy bypass or misconfiguration | Backend ports reachable directly; proxy leaks internal headers; TLS weak; trusts client-supplied forwarding headers | Rate limits and TLS bypassed; internal details exposed | 2 | 3 | **High (6)** | SEC-44 (M) | S1A, S2 | TC-NET-010, 011, 015 |
| TH-66 | Internal | Database exposure | DB port reachable from Internet or from zones other than the API | Bulk data theft | 1 | 3 | Medium (3) | SEC-39 (M); R-04, R-14 | S1A | TC-NET-001, 002, 003 |
| TH-67 | Monitoring | Monitoring tampering or blinding | Attacker reaches the SIEM and deletes logs, stops Suricata, or floods logs | Attacks go undetected; evidence lost | 1 | 3 | Medium (3) | SEC-45 (M) | S1A | TC-NET-013; TC-SIEM-006 |
| TH-68 | Monitoring → firewall | Abuse of automatic IP blocking | Attacker triggers rules from a shared or spoofed source so the system blocks legitimate users or the team | Self-inflicted denial of service | 2 | 2 | Medium (4) | SEC-46 (M if auto-block is enabled) | S1A, S9 | TC-RVB-010 |
| TH-69 | Whole network | Reconnaissance (port and service scanning) | Nmap reveals open services and versions | Attack planning made easy | 3 | 1 | Medium (3) | SEC-39 minimal exposure (M); SEC-47 IDS detection (M); SEC-69 honeypot (R) | S1A | TC-RVB-002, 003 |
| TH-70 | Local segments | ARP spoofing / MITM | Attacker on the same layer-2 segment redirects traffic and tries to read or alter it | Credential or data interception if any traffic is unencrypted | 2 | 3 | **High (6)** | SEC-01, SEC-48 (M for app and document traffic); static ARP or switch protections (R) | S1A, S3A | TC-RVB-006, 007 |

### 5.17 Availability, DoS and DDoS [IT] (MIT-03)

| ID | Component | Threat | Attack scenario | Impact | L | I | Risk | Mitigation (M = mandatory, R = recommended) | Sprint | Tests |
|---|---|---|---|---|---|---|---|---|---|---|
| TH-71 | Edge, API, Roadside Assistance | HTTP flood (single source) | k6-style flood of request creation and status endpoints | Legitimate emergencies time out | 2 | 3 | **High (6)** | SEC-49, SEC-53 (M) | S8A | TC-AVL-002, 004, 006 |
| TH-72 | Edge | Slowloris / connection exhaustion | Many slow, never-completed requests hold all connections | New users cannot connect | 2 | 3 | **High (6)** | SEC-50 (M: limit_conn; R: timeout tuning) | S8A | TC-AVL-003, 005, 007; TC-RVB-009 |
| TH-73 | Firewall / hosts | Network-layer floods (SYN flood) | hping3 floods SYN packets at the DMZ | State tables exhausted; edge unreachable | 2 | 2 | Medium (4) | SEC-51 (R); SEC-47 detection (M) | S1A, S9 | TC-RVB-008 |
| TH-74 | Whole service | Distributed DoS (many sources) | Botnet spreads requests over thousands of IPs, each below the per-IP limit | Per-IP limits ineffective; service degraded | 2 | 3 | **High (6)** – residual | Documented limitation (7.3); SEC-54 upstream CDN/scrubbing for production (R) | S8A (documentation) | TC-AVL-013 |
| TH-75 | Edge / API | Rate-limit bypass and collateral blocking | Spoofed X-Forwarded-For; IP rotation; traffic spread over endpoints without limits; many legitimate users behind one carrier-NAT IP blocked | Protection bypassed or legitimate users refused | 2 | 2 | Medium (4) | SEC-44 trusted client IP (M); SEC-52 layered limits and emergency policy (M) | S8, S8A | TC-AVL-012, 014; TC-NET-011 |
| TH-76 | API replicas, PostgreSQL | Backend resource exhaustion | Expensive endpoints (matching) or many connections exhaust CPU, memory or the DB connection pool shared by three replicas | All replicas degrade together | 2 | 3 | **High (6)** | SEC-53 (M: replicas, least_conn, health checks; R: container limits, pool limits, timeouts) | S8A | TC-AVL-004, 009 |
| TH-77 | Edge, PostgreSQL | Single points of failure | Edge or shared DB fails; replicas do not help | Full outage | 1 | 3 | Medium (3) | Accepted in the lab; SEC-54 redundancy for production (R) | S8A | TC-AVL-010 |

### 5.18 AI document verification (M11) [IT] (MIT-05)

| ID | Component | Threat | Attack scenario | Impact | L | I | Risk | Mitigation (M = mandatory, R = recommended) | Sprint | Tests |
|---|---|---|---|---|---|---|---|---|---|---|
| TH-78 | M11, A-04 | False negatives and automation bias | A forged or borrowed document passes all checks; admin trusts the "no warnings" panel and approves | Unqualified or dangerous person verified | 2 | 3 | **High (6)** | SEC-55 advisory-only and checklist still mandatory (M); SEC-56 measured error rates shown to admins (M) | S1B, S4A | TC-AIV-013 – 016 |
| TH-79 | M11 | False positives and unfairness | Low-end phone cameras, Arabic OCR errors or skin-tone bias in face models produce warnings for legitimate mechanics | Legitimate mechanics delayed or rejected | 2 | 2 | Medium (4) | SEC-56 per-check evaluation including varied capture conditions (M); admin decides (M) | S1B, S4A | TC-AIV-013 |
| TH-80 | M11 | Adversarial or spoofed inputs | Photo of a printed photo used as selfie; document image edited to defeat ELA | Face match and manipulation checks fooled | 2 | 3 | **High (6)** | Advisory only (SEC-55, M); liveness out of scope – REC-13 (R) | S4A | TC-AIV-011, 012 |
| TH-81 | M11 parsers | Exploits in image/OCR/PDF parsing libraries | Crafted image triggers a decoder vulnerability or a decompression bomb in OpenCV/OCR libraries | Code execution inside the only service with storage access | 2 | 3 | **High (6)** | SEC-60 checks before parsing (M); SEC-57 isolation, least privilege, resource limits, patching (M) | S3A, S4A | TC-DOC-003, 005, 006 |
| TH-82 | M11 | Verification service compromise | Attacker controls M11 (via TH-81 or stolen service credentials) | Access to all documents and keys | 1 | 3 | Medium (3) | SEC-57, SEC-58 (M); no Internet egress (R-14) | S3A | TC-NET-003, 014 |
| TH-83 | Models | Model supply chain and licensing | Tampered pretrained weights; model licence forbids the intended use | Wrong results; legal exposure | 1 | 2 | Low (2) | SEC-59 (R: pin and hash models; M: verify licence before use) | S1B | TC-AIV-018 |

### 5.19 Document file security and storage [IT] (MIT-04)

| ID | Component | Threat | Attack scenario | Impact | L | I | Risk | Mitigation (M = mandatory, R = recommended) | Sprint | Tests |
|---|---|---|---|---|---|---|---|---|---|---|
| TH-84 | Storage zone | Document tampering after acceptance | Stored file replaced or edited (insider, compromised host) | Admin reviews a different document than submitted; evidence corrupted | 1 | 3 | Medium (3) | SEC-61 hash verified on every access (M) | S3A | TC-DOC-009 |
| TH-85 | Hash store | Hash record tampering | Attacker modifies both the file and its hash | Tampering undetected | 1 | 3 | Medium (3) | SEC-61 append-only, separate store, hash events in SIEM (M) | S3A | TC-DOC-010 |
| TH-86 | Key store | Encryption key compromise | Key kept next to files, in code, or in the repository | Encryption void | 1 | 3 | Medium (3) | SEC-62 key separation (M); rotation, dedicated key service (R) | S3A | TC-DOC-011 |
| TH-87 | Storage / backups | Theft of disk, VM image or backup | Copy of the Storage zone or a backup taken | Mass leak of identity documents | 1 | 3 | Medium (3) | SEC-62 AES-256 at rest (M); SEC-70 encrypted backups (R) | S3A | TC-DOC-012 |
| TH-88 | Storage zone | Unauthorised access from other zones | API replica, admin workstation or DB host tries to reach Storage directly | Bypass of integrity check and audit | 2 | 3 | **High (6)** | SEC-58 (M); R-13; SIEM alert (SEC-65, M) | S1A, S3A | TC-NET-004; TC-SIEM-002 |
| TH-89 | M11 API | Bulk document exfiltration through the legitimate path | Compromised API replica or insider calls M11's document endpoint repeatedly | Mass leak while every call looks authorised | 1 | 3 | Medium (3) | SEC-63 purpose-bound requests (M); SEC-65 volume alert (M) | S3A | TC-SIEM-001; TC-DOC-014 |

### 5.20 SIEM monitoring and suspicious administrative behaviour [IT] (MIT-02)

| ID | Component | Threat | Attack scenario | Impact | L | I | Risk | Mitigation (M = mandatory, R = recommended) | Sprint | Tests |
|---|---|---|---|---|---|---|---|---|---|---|
| TH-90 | SIEM rules | Alert evasion | Insider opens 40 documents per 5 minutes during working hours, staying under thresholds | Slow exfiltration unnoticed | 2 | 2 | Medium (4) | SEC-65 configurable thresholds (M); per-admin baselines REC-15 (R); periodic access review (R) | S3A | TC-SIEM-004, 005 |
| TH-91 | Log pipeline | Logging failure | Agent stopped or disk full; events lost | Blind spot; no evidence for detection times | 2 | 2 | Medium (4) | SEC-64 log-health alert (R → M for document events) | S1A | TC-SIEM-006 |
| TH-92 | SIEM data | Sensitive data inside security logs | Events contain OCR output, national-ID numbers or document contents | SIEM becomes a second copy of sensitive data | 2 | 2 | Medium (4) | SEC-19 + SEC-64: identifiers only (M) | S1A, S3A | TC-SIEM-007 |

### 5.21 Privacy of identity documents and biometric verification [IT]

| ID | Component | Threat | Attack scenario | Impact | L | I | Risk | Mitigation (M = mandatory, R = recommended) | Sprint | Tests |
|---|---|---|---|---|---|---|---|---|---|---|
| TH-93 | M11, Storage | Over-collection and over-retention of biometric and ID data | Selfies and face embeddings kept forever; used for purposes beyond verification | Legal exposure under Law No. 151 of 2020 (to verify); severe harm if leaked | 2 | 3 | **High (6)** | SEC-66 (M pending legal check); OQ-24; GAP-40 | S0, S4A | TC-AIV-019 |
| TH-94 | Development | Real identity documents used for development or testing | Team downloads ID images from the Internet to train or test models | Unlawful processing; real people's data exposed | 2 | 3 | **High (6)** | SEC-67 (M) | S0, S1B | TC-AIV-020 |
| TH-95 | A-04, database | Exposure of OCR-extracted identity data | Extracted national-ID numbers stored in plain database fields or shown beyond A-04 | Identity theft | 2 | 3 | **High (6)** | SEC-66 encryption and display limits (M); SEC-62 (M) | S4A | TC-AIV-019; TC-SIEM-007 |

### 5.22 Safety of the security testing activities [IT] (MIT-06)

| ID | Component | Threat | Attack scenario | Impact | L | I | Risk | Mitigation (M = mandatory, R = recommended) | Sprint | Tests |
|---|---|---|---|---|---|---|---|---|---|---|
| TH-96 | Lab | Attack traffic escaping the lab | Kali bridged to the home/university network; tool pointed at a public IP; DoS run against the cloud demo | Harm to third parties; legal and provider-policy violations | 1 | 3 | Medium (3) | SEC-68 rules of engagement and pre-flight check (M) | S0, S1A, S9 | TC-RVB-001 |

> TH-11a, TH-11b, TH-21a, TH-40a and TH-46a are variants of TH-11, TH-21, TH-40 and TH-46 in a specific feature; they share the parent's controls and test cases. **[IT]** TH-23a, TH-23b and TH-46b are variants added in v2 (Section 5.0).

---

## 6. Risk Assessment

### 6.1 Method

Risk = **Likelihood × Impact**, each rated 1–3.

| Rating | Likelihood – how plausible in Fenak's context during the prototype and early operation | Impact – worst realistic outcome |
|---|---|---|
| 1 Low | Needs insider access, rare skills, or several controls to fail | Minor inconvenience; no personal data of others; easy to reverse |
| 2 Medium | Needs a motivated user with common tools (proxy, script) or a common mistake | Harm to one or a few users; limited personal data; reputation effects |
| 3 High | Trivial (change an ID, replay a list), widely automated, or directly incentivised | Physical-safety risk, exposure of location/documents at scale, admin or platform compromise |

| Score | Severity | Required handling |
|---|---|---|
| 9 | **Critical** | Must be mitigated before the feature ships in any build used by real users; dedicated negative tests; re-tested every release |
| 6 | **High** | Must be mitigated before MVP (S9) or before the feature's release if later; tests required |
| 3–4 | **Medium** | Mitigate in the feature's sprint where feasible; otherwise tracked with an owner and a target sprint |
| 1–2 | **Low** | Mitigate if cheap; otherwise accept and record |

Ratings consider the documented controls as **not yet implemented** (inherent risk). Residual risk is re-assessed after implementation in S9 and S13.

### 6.2 Risk register (sorted by severity)

| Severity | Threats |
|---|---|
| Critical (9) | TH-11 IDOR on requests · TH-12 Pre-acceptance location leak |
| High (6) | TH-01 Credential stuffing · TH-06 Fake/bulk accounts · TH-07 Admin session theft/CSRF · TH-08 Admin compromise · TH-09 Reset abuse (conditional) · TH-14 Gate bypass · TH-15 Mass assignment · TH-16 Cross-interface tokens · TH-17 Document exposure · TH-18 Socket room hijack · TH-22 Stored XSS (admin) · TH-23 Malicious uploads · TH-24 EXIF/photo location leak · TH-28 API key/quota theft · TH-29 Offline misuse of address · TH-33 Fake emergencies · TH-34 Forged documents · TH-39 Off-platform price disputes · TH-40a Emergency flood · TH-46 / TH-46a Admin misuse · TH-47 Environments/backups · TH-51 Vulnerable dependencies · TH-56 Emergency fan-out location exposure · **[IT]** TH-23a/23b Upload spoofing / scan evasion · TH-46b Admin bulk browsing · TH-61 Inter-zone movement · TH-62 Firewall misconfiguration · TH-63 Management exposure · TH-65 Edge bypass · TH-70 MITM · TH-71 HTTP flood · TH-72 Slowloris · TH-74 DDoS (residual) · TH-76 Resource exhaustion · TH-78 AI false negatives · TH-80 Adversarial inputs · TH-81 Parser exploits · TH-88 Storage access from other zones · TH-93 Biometric over-collection · TH-94 Real IDs in testing · TH-95 OCR data exposure |
| Medium (3–4) | TH-02 · TH-03 · TH-04 · TH-05 · TH-11a · TH-13 · TH-20 · TH-21 / TH-21a · TH-25 · TH-26 · TH-27 · TH-31 · TH-32 · TH-35 · TH-36 · TH-40 · TH-41 · TH-42 · TH-44 · TH-45 · TH-48 · TH-50 · TH-52 · TH-53 · TH-57 · TH-59 · TH-60 · **[IT]** TH-64 · TH-66 · TH-67 · TH-68 · TH-69 · TH-73 · TH-75 · TH-77 · TH-79 · TH-82 · TH-84 · TH-85 · TH-86 · TH-87 · TH-89 · TH-90 · TH-91 · TH-92 · TH-96 |
| Low (1–2) | TH-10 · TH-11b · TH-19 · TH-30 · TH-37 · TH-43 · TH-49 · TH-54 · TH-55 · TH-58 · **[IT]** TH-83 |
| Not rated | TH-38 Payment manipulation (feature absent) |

### 6.3 Risk by module (heat summary)

Counts are taken from the tables in Section 5 (variants such as TH-11a are counted in the module where they appear).

| Module (Section 5 table) | Critical | High | Medium | Low | Not rated |
|---|---|---|---|---|---|
| 5.1 – 5.2 Auth and profiles (M1) | – | 3 (+1 conditional: TH-09) | 5 | 1 | – |
| 5.3 Vehicles (M2) | – | – | 1 | 1 | – |
| 5.4 – 5.5 Verification, documents, availability (M3) | – | 5 | 2 | – | – |
| 5.6 Requests and booking (M4) | 2 | 1 | 3 | 1 | – |
| 5.7 Matching (M5) | – | – | – | 2 | – |
| 5.8 Roadside (M6) | – | 3 | – | – | – |
| 5.9 Tracking, location, chat (M8) | – | 2 | 3 | – | – |
| 5.10 Parts (M7) | – | – | 1 | 2 | – |
| 5.11 Payments (absent) | – | 1 (business risk TH-39) | – | – | 1 |
| 5.12 Ratings and reports (M9) | – | 1 | 3 | 1 | – |
| 5.13 Notifications | – | – | 2 | 1 | – |
| 5.14 Admin (M10) | – | 4 | 2 | – | – |
| 5.15 Platform-wide | – | 3 | 6 | 1 | – |
| **[IT]** 5.16 Network, firewall, VPN, DMZ | – | 5 | 5 | – | – |
| **[IT]** 5.17 Availability, DoS, DDoS | – | 4 | 3 | – | – |
| **[IT]** 5.18 AI verification | – | 3 | 2 | 1 | – |
| **[IT]** 5.19 Document file security | – | 1 | 5 | – | – |
| **[IT]** 5.20 SIEM | – | – | 3 | – | – |
| **[IT]** 5.21 Identity and biometric privacy | – | 3 | – | – | – |
| **[IT]** 5.22 Testing safety | – | – | 1 | – | – |

The two Critical risks and most High risks are authorization and location-exposure problems in M4, M6 and M8, and trust problems in M3 and M10. These areas get the earliest and most thorough negative testing.

**[IT]** The IT integration adds no Critical risk but 19 High risks (16 new threats plus the variants TH-23a, TH-23b and TH-46b). They concentrate in three places: the network boundary (a flat network or a wrong firewall rule voids every other control), availability of the emergency path under DoS, and identity documents and biometrics (legal sensitivity and AI over-trust).

---

## 7. Security Requirements & Mitigation Plan

Priority: **Must** = part of the Definition of Done for the sprint named (MVP-blocking when the sprint is ≤ S9); **Should** = before the final product; **Conditional** = only when the related feature is approved. Sprint numbers refer to `Implementation.md` Section 5. All values marked "to decide" are open security decisions (Section 9).

| ID | Requirement | Priority | Sprint | Mitigates | Verified by |
|---|---|---|---|---|---|
| SEC-01 | TLS for all API, admin and Socket.IO traffic; reject plain HTTP/WS; HSTS on the admin panel; Android network security config forbids cleartext; certificate validation never disabled in release builds. **[Confirmed NFR-001]** | Must | S2 | TH-27, TH-45 | TC-SEC-025 |
| SEC-02 | JWT: single fixed signing algorithm; strong secret from a secret store; verify signature, expiry, issuer and audience (separate audiences for mobile and admin – proposed); short lifetime (value RC-01). **[Confirmed FR-AUTH-03 for signature/expiry/role]** | Must | S2 | TH-03, TH-05, TH-16 | TC-SEC-003 – 005, 007 |
| SEC-03 | Deny-by-default RBAC on every route and socket event; role taken only from the verified token; Verified status re-checked on every mechanic job endpoint and in matching. **[Confirmed NFR-002, FR-VER-01]** | Must | S2 (framework), each sprint | TH-14, TH-15, TH-16, TH-52 | TC-SEC-006, 007, 012 |
| SEC-04 | Object-level authorization guard: every read/write checks ownership (customer), offer (offered mechanic) or assignment (assigned mechanic) for the specific record, including photos, offers, chat, orders, reviews. **[Confirmed FS F-20 "by request assignment"]** | Must | S3 onward | TH-11, TH-12, TH-19, TH-20, TH-59 | TC-SEC-008, 010, 028, 029, 030 |
| SEC-05 | Passwords hashed with bcrypt (cost factor to decide and review over time); never logged, never returned. **[Confirmed NFR-003]** | Must | S2 | TH-01 (offline cracking) | TC-AUTH-005 |
| SEC-06 | Password policy (minimum length and blocked common passwords – values to decide, GAP-01). | Must | S2 | TH-01 | TC-SEC-040 |
| SEC-07 | Anti-enumeration: generic login error **[Confirmed]**; uniform response time for unknown identifier vs wrong password; registration duplicate check rate-limited (documented "account already exists" message kept unless SD-03 changes it). | Must | S2 | TH-02 | TC-SEC-002 |
| SEC-08 | Rate limiting and lockout (per account and per IP/device): login, admin login, registration, OTP/reset (when defined), request creation, emergency creation, chat messages, report submission, uploads. Values to decide; returns a localised, non-revealing message. | Must | S2 (auth), S5 – S12 (per feature) | TH-01, TH-02, TH-06, TH-33, TH-40, TH-42, TH-55 | TC-SEC-001, 027 |
| SEC-09 | Session revocation: server-side invalidation on logout, password change and admin suspension (e.g. token version or deny-list – mechanism to decide); DeviceToken removed at logout (GAP-03). | Must | S2 | TH-04, TH-50 | TC-SEC-026 |
| SEC-10 | Mobile token storage in platform secure storage (Android Keystore-backed); no tokens in logs, analytics or crash reports; tokens cleared on logout. **[Confirmed FS F-01 "secure storage"]** | Must | S2 | TH-05 | TC-AUTH-018 |
| SEC-11 | Admin hardening: no self-registration; accounts created by a logged procedure (ASM-02); MFA for admins (proposed, SD-04); shorter session and idle timeout; lockout; separate admin audience; least-privilege admin roles if more than one admin type is needed. | Must (MFA: Should, SD-04) | S2, S4 | TH-07, TH-08, TH-46 | TC-SEC-039, TC-ADM-001 – 004 |
| SEC-12 | Admin web security: framework auto-escaping, no raw HTML rendering of user text, Content-Security-Policy, safe token storage per TD-13; if cookies are used: HttpOnly, Secure, SameSite and CSRF tokens. | Must | S4 | TH-07, TH-22, TH-53 | TC-SEC-017 |
| SEC-13 | Input validation schemas on every endpoint: types, lengths, enums (role, status, service type), coordinate ranges, rating scale, text as plain text; reject unknown fields (mass-assignment protection); re-authentication for login-identifier changes (proposed). **[Confirmed NFR-004 for server-side validation]** | Must | Every sprint | TH-15, TH-21, TH-22, TH-32, TH-53, TH-57, TH-59, TH-10 | TC-SEC-013, 016 |
| SEC-14 | Parameterized queries only (ORM or query builder in parameter mode); no string-built SQL; least-privileged database user for the API. **[Confirmed NFR-004]** | Must | S0/S2 | TH-21 | TC-SEC-016 |
| SEC-15 | Upload controls: allow-list by content type (magic bytes), size limits (RC-04), image re-encoding and EXIF/GPS stripping, random object keys, private storage, separate admin-only area for documents, malware scanning of documents (TD-14), documents served with safe download headers / sandboxed viewer, orphan clean-up. | Must (scan: Should) | S3, S4 | TH-17, TH-23, TH-24, TH-43 | TC-SEC-018, 019 |
| SEC-16 | File access only through API-authorised, short-lived signed URLs (PRO-08); no public buckets; documents only to admin role. **[Confirmed NFR-013 for documents]** | Must | S3 | TH-11, TH-17 | TC-SEC-014, 036 |
| SEC-17 | Location minimisation and response shaping: request coordinates/address only to the owning customer and to the assigned mechanic in Accepted / On the way / In progress; offered and emergency-alerted mechanics receive distance only, rounded (PRO-09); mechanic coordinates never returned to clients (distances only) unless IA-04 decides otherwise; counterparty sees only approved profile fields (OQ-05). **[Confirmed FR-PRIV-02, NFR-005]** | Must | S6, S7, S8 | TH-11a, TH-12, TH-13, TH-31, TH-55, TH-56 | TC-SEC-009, 011, TC-PRIV-005 – 008 |
| SEC-18 | Notification content policy: IDs and generic localised text only; no address, coordinates, document data; chat pushes without message body on the lock screen (proposed); entitlement checked at send time. **[Confirmed FR-NOT-01 "no sensitive data"]** | Must | S2 – S8 | TH-25, TH-50, TH-56 | TC-SEC-023 |
| SEC-19 | Logging policy: structured logs; redaction of passwords, tokens, coordinates, addresses, phone numbers and message bodies; log security events (failed logins, authorization denials, admin actions); log retention defined (RC-15). | Must | S0/S2 | TH-26 | TC-SEC-024 |
| SEC-20 | Audit log (PRO-03) for verification decisions (incl. checklist results), account actions, report handling, configuration changes and admin access to sensitive records; append-only for the application role; periodic review. **[Confirmed FR-ADM-03 "saved and logged"]** | Must | S4 | TH-46, TH-46a, TH-48, TH-54, TH-29 (partial) | TC-SEC-031 |
| SEC-21 | Socket.IO: JWT verification at handshake; server-side room assignment (client cannot choose arbitrary rooms) or membership check on every join and emit; disconnect on token expiry or revocation; message size limits; per-user connection limits; TLS only. | Must | S7 | TH-18, TH-42 | TC-SEC-015 |
| SEC-22 | Integrity of state changes: single server-side state machine with conditional (compare-and-set) updates for offers, acceptance, status, completion; unique constraint on assignment and on one review per request; idempotency keys for client-retried writes (PRO-05, PRO-06). | Must | S5 – S8 | TH-20, TH-44, TH-45 | TC-SEC-020, 021, 022 |
| SEC-23 | Secrets management: no secrets in the repository or app binary except the restricted Maps SDK key; Maps key restricted by Android package and signing certificate and by API; separate server-side key for geocoding (if OQ-16 → backend); FCM admin credentials server-only; rotation procedure. | Must | S0 | TH-03, TH-28 | TC-SEC-032 |
| SEC-24 | Quota and cost protection: per-user limits on geocoding, cache geocoding results, alerts at quota thresholds, graceful degradation **[Confirmed FS F-22: map display degraded]**. | Should | S5 | TH-28, TH-41 | TC-PERF-* (Test_scenarios 8) |
| SEC-25 | Mechanic trust controls: checklist (RC-04) including identity match between documents and profile; detection of re-used documents across accounts; badge wording "documents reviewed by admin" **[Confirmed]**; re-verification on document change or expiry (GAP-10); rapid suspension path (RC-11). | Must (checklist, wording), Should (rest) | S4 | TH-34, TH-46a | TC-VER-010 – 017 |
| SEC-26 | Review integrity: one review per Completed request by its customer **[Confirmed]** (enforced by DB uniqueness); anomaly flags for self-dealing (same device/phone across customer and mechanic accounts, repeated pairs, very short jobs); customer completion confirmation if OQ-06 approves; reviewed reports can remove reviews (RC-11). | Must (uniqueness), Should (anomaly flags) | S10 | TH-06, TH-35, TH-36, TH-59 | TC-RAT-005 – 007, TC-SEC-030 |
| SEC-27 | Reports: reporter identity never exposed to the reported party **[Confirmed]**; rate limit and duplicate suppression; admins only. | Must | S12 | TH-37 | TC-SEC-038 |
| SEC-28 | Emergency abuse controls: at most one open emergency per customer (proposed); rate limits; accountable identity (RC-01 OTP decision); mechanic can decline and report; monitoring of emergency volume per account. | Must | S8 | TH-33, TH-40a | TC-SEC-027, TC-RSA-* |
| SEC-29 | Location integrity: reject coordinates outside valid ranges and service area (GAP-15); record location timestamp; flag Android mock-location and implausible jumps for mechanics. | Should | S5 | TH-32 | TC-SEC-037 |
| SEC-30 | Software supply chain: lockfiles, dependency vulnerability scanning in CI (npm and pub), branch protection, mandatory PR review **[Confirmed NFR-015 for PRs]**, signed release builds, no debug builds in production. | Must | S0 | TH-51, TH-52, TH-54 | TC-SEC-035 |
| SEC-31 | Environment and backup security: dev and production separated **[Confirmed NFR-015]**; no production personal data in dev/test (SRS 3.7); backups encrypted, access-restricted and restore-tested (GAP-22); separate credentials per environment. | Must | S0, S9 | TH-47 | TC-REL-* (Test_scenarios 8) |
| SEC-32 | Privacy governance: consent versioning **[Confirmed Consent.version]**; data inventory mapping each stored field to a feature (NFR-006); retention schedule and deletion process (RC-15); data-subject request handling (to verify under law, Section 9). | Must (consent, inventory), Should (retention, deletion once RC-15) | S2, S13 | TH-46, TH-47 | TC-PRIV-001 – 002 |
| SEC-33 | API hardening: restrictive CORS (admin origin only); security headers; generic error responses without stack traces in production; request size limits. | Must | S2 | TH-60, TH-40 | TC-SEC-034 |
| SEC-34 | Deep links: carry only IDs; the API authorises the target on open **[Confirmed IA 4.2]**. | Must | S7 | TH-49 | TC-SEC-033 |
| SEC-35 | Account lifecycle: suspension blocks login and invalidates sessions; behaviour for active requests/offers defined (GAP-09). | Must once RC-11 defines actions | S12 | TH-04 | TC-ADM-009 – 011 |
| SEC-36 | Security monitoring: alerts for spikes in failed logins, authorization denials, emergency volume, upload rejections, quota usage. | Should | S9 | TH-01, TH-08, TH-33, TH-40 | TC-REL-* |
| SEC-37 | Payments (conditional on RC-10): use a regulated payment provider; never store card data; amounts computed server-side; verify provider callbacks; reconcile; legal review of Egyptian e-payment rules (Section 9). | Conditional | – | TH-38 | – |
| SEC-38 | Password reset / OTP (conditional on RC-01/RC-02): single-use, short-lived, high-entropy codes; rate-limited; no enumeration; sessions revoked after reset. | Conditional | S2 | TH-09 | TC-SEC-041 (conditional) |

### 7.0A Security requirements added by the IT integration [IT]

"Class" states whether the control is **Mandatory** (required by the IT document or by an existing confirmed requirement – source given) or **Recommended** (proposed by this analysis). Mandatory controls are part of the Definition of Done of the sprint named.

| ID | Requirement | Class (source) | Sprint | Mitigates | Verified by |
|---|---|---|---|---|---|
| SEC-39 | Segment the network into DMZ, Internal, Management, Monitoring, Storage and the Verification segment (plus optional honeypot); default-deny between zones; only the flows R-01 – R-17 allowed; every deny logged. | Mandatory (ITR-NET-01 – 07) | S1A | TH-61, TH-66, TH-69 | TC-NET-001 – 005, 012 |
| SEC-40 | All inter-zone traffic passes the firewall; no host is attached to two zones except the firewall. | Mandatory (ITR-NET-07) | S1A | TH-61 | TC-NET-005 |
| SEC-41 | Firewall hardening and change control: no management on WAN; rule table documented and reviewed before change; configuration backed up; firewall logs to SIEM. | Mandatory (logging, no WAN management – ITR-NET-04/05); Recommended (periodic review) | S1A | TH-62 | TC-NET-005, 006 |
| SEC-42 | Management interfaces (firewall GUI, VPN admin, SIEM, IDS, Grafana, Prometheus, SSH, DB administration) reachable only from VPN clients. Admin web panel per OQ-23. | Mandatory (ITR-NET-04) | S1A, S2 | TH-63, TH-08 | TC-NET-007 |
| SEC-43 | VPN: per-user credentials/keys; revocation on departure; modern cipher configuration; no shared pre-shared keys; connection logs to SIEM. MFA for VPN where supported. | Mandatory (per-user, revocation, logging); Recommended (MFA) | S1A | TH-64 | TC-NET-008, 009 |
| SEC-44 | Edge hardening: only 443 (and 80 redirect) public; backends bind to DMZ-internal addresses only; TLS terminated at the edge; the API trusts the client-IP header only from the edge and ignores client-supplied forwarding headers (PRO-18); server banners removed. | Mandatory (ITR-NET-02; NFR-001) | S1A, S2 | TH-65, TH-75 | TC-NET-010, 011, 015 |
| SEC-45 | Monitoring zone protection: inbound only for log/metric shipping; UIs only via VPN; outbound only the block-list call to the firewall (R-11); log storage protected from deletion by application accounts. | Mandatory (ITR-NET-05) | S1A | TH-67 | TC-NET-013 |
| SEC-46 | Automatic IP blocking policy: only high-confidence alerts block; blocks are time-limited; allow-list for lab clients and the team; every block logged; manual unblock procedure. | Mandatory if auto-block is enabled (ITR-NET-08); values SD-20 | S1A, S9 | TH-68 | TC-RVB-010 |
| SEC-47 | IDS rules and SIEM correlation for scanning, brute force (API, admin, VPN, SSH), HTTP floods, slow connections and, where detectable, ARP anomalies; alerts carry timestamps for detection-time measurement. | Mandatory (ITR-NET-05, 08; ITR-RVB-02) | S1A, S2 | TH-69, TH-73, TH-01 | TC-SIEM-008; TC-RVB-002 – 009 |
| SEC-48 | Encryption of internal traffic: API ↔ M11 and M11 ↔ Storage encrypted and mutually authenticated (PRO-14); API ↔ PostgreSQL encrypted. | Mandatory (documents – NFR-013, ITR-DOC-04); Recommended (database) | S1A, S3A | TH-70, TH-27 | TC-RVB-006, 007 |
| SEC-49 | Edge per-IP request rate limiting (`limit_req`) with a general zone and a separate zone for emergency endpoints (PRO-16); 429 responses for rejected requests; rejections logged as metrics and SIEM events. | Mandatory (ITR-AVL-02) | S8A | TH-71, TH-40 | TC-AVL-004, 006 |
| SEC-50 | Edge per-IP connection limiting (`limit_conn`); client header/body timeouts to drop slow connections. | Mandatory (limit_conn – ITR-AVL-02); Recommended (timeout tuning) | S8A | TH-72, TH-42 | TC-AVL-005, 007 |
| SEC-51 | Network-layer flood protection at the firewall (SYN protection, state-table limits). | Recommended | S1A | TH-73 | TC-RVB-008 |
| SEC-52 | Layered limits: edge per-IP limits **and** application per-account limits (SEC-08, SEC-28); an approved policy guarantees that legitimate emergency requests are not rejected by generic limits (OQ-26). | Mandatory (SEC-08 existing; NFR-008) | S8, S8A | TH-75, TH-40a | TC-AVL-014 |
| SEC-53 | Backend resilience: three API replicas with least-connections balancing and health checks; stateless API; container CPU/memory limits; bounded DB connection pools; request timeouts. | Mandatory (replicas, least_conn – ITR-AVL-02, 03); Recommended (limits, pools, timeouts) | S8A | TH-71, TH-76 | TC-AVL-004, 008, 009, 010 |
| SEC-54 | Production DDoS protection upstream of the server (CDN or traffic scrubbing) and redundancy for the edge and database. | Recommended (ITR-AVL-09; REC-12) | Production (OQ-25) | TH-74, TH-77 | TC-AVL-013 (documents the limitation only) |
| SEC-55 | AI is advisory only: M11 cannot change verification status; A-04 labels findings as assistant warnings; the RC-04 checklist and a reason for rejection remain mandatory; badge never says "AI verified". | Mandatory (ITR-AI-01; FR-VER-06, 07) | S4A | TH-78, TH-80 | TC-AIV-014 – 016 |
| SEC-56 | AI quality control: error rates per check measured on a labelled synthetic set before warnings are shown; thresholds documented and versioned; re-evaluation after any model or threshold change; capture conditions varied (lighting, phone quality). | Mandatory (to make ITR-AI-01 safe); thresholds SD-21 | S1B, S4A, S13 | TH-78, TH-79 | TC-AIV-013 |
| SEC-57 | M11 isolation and hardening: own segment; calls accepted only from API replicas; no Internet egress; runs with least privilege; resource limits and time-outs per file; parsers updated; files parsed only after SEC-60 checks. | Mandatory (ITR-AI-01 isolation); Mandatory (parsing order – ITR-DOC-01, 02) | S3A | TH-81, TH-82 | TC-NET-003, 014; TC-DOC-006 |
| SEC-58 | Only M11 reaches the Storage zone (firewall rule and storage-level credentials held only by M11); any other attempt is denied and alerted. | Mandatory (ITR-NET-06; ITR-DOC-06) | S1A, S3A | TH-17, TH-88, TH-82 | TC-NET-004; TC-SIEM-002 |
| SEC-59 | Model supply chain: models and libraries pinned by version and checksum; licences verified before use. | Recommended (pinning); Mandatory (licence check before use) | S1B | TH-83 | TC-AIV-018 |
| SEC-60 | Upload pipeline: size and image-dimension limits, magic-byte type validation against an allow-list, ClamAV scan – all before any decoder or AI runs; rejection with reason and SIEM event; fail closed if ClamAV is unavailable (PRO-19); controlled signature updates (TD-20). Order per PRO-15 once approved. | Mandatory (ITR-DOC-01, 02) | S3A (documents); S3 (photos, if OQ-31) | TH-23, TH-23a, TH-23b, TH-81 | TC-DOC-001 – 007 |
| SEC-61 | Integrity: SHA-256 of each document at upload recorded in an append-only store separate from the files; recomputed and compared on every access; mismatch blocks access and raises an alert. | Mandatory (ITR-DOC-03) | S3A | TH-84, TH-85 | TC-DOC-008 – 010 |
| SEC-62 | Confidentiality at rest: AES-256 encryption of every stored document (and selfie, if collected); keys stored away from the files and readable only by M11; no plaintext temporary files left behind. | Mandatory (ITR-DOC-04); Recommended (rotation, dedicated key service REC-14) | S3A | TH-86, TH-87, TH-95 | TC-DOC-011, 012 |
| SEC-63 | Purpose-bound document access: documents are served only through API → M11 for an admin reviewing that mechanic on A-04; no direct links or signed URLs to stored documents (replaces SEC-16 for documents). | Mandatory (ITR-NET-06; FR-VER-03) | S4 | TH-46b, TH-89, TH-17 | TC-DOC-013, 014 |
| SEC-64 | SIEM audit of every document open, download and delete (actor, time, document id, source IP); identifiers only, never content or full ID numbers; log-pipeline health alert. | Mandatory (ITR-DOC-05); Recommended (health alert for non-document sources) | S1A, S3A | TH-89, TH-91, TH-92 | TC-DOC-014; TC-SIEM-006, 007 |
| SEC-65 | SIEM alert rules: one admin opening 50 documents within 5 minutes; any attempt to reach Storage from outside M11; document access at unusual times (definition GAP-36). Thresholds configurable. | Mandatory (ITR-DOC-06) | S3A | TH-46b, TH-88, TH-89, TH-90 | TC-SIEM-001 – 004 |
| SEC-66 | Identity and biometric data minimisation: collect selfies and ID images only if OQ-24 and the legal check approve; store only fields needed for verification; encrypt OCR output; show it only on A-04; define retention and deletion (GAP-40); update consent text (RC-15). | Mandatory (NFR-006; ITR-AI-09) pending legal check | S0, S4A | TH-93, TH-95 | TC-AIV-019 |
| SEC-67 | Test-data policy: only synthetic documents or documents provided with explicit, recorded consent; no identity documents collected from the Internet; dataset register with provenance; restricted access. | Mandatory (ITR-AI-09) | S0, S1B | TH-94 | TC-AIV-020 |
| SEC-68 | Rules of engagement for all attack and DoS activity (9.4): isolated lab only, authorised target list, no route to external networks from the attacker during tests, no testing against cloud, public or third-party systems, supervisor authorisation, pre-flight check before each session. | Mandatory (ITR-RVB-03, ITR-AVL-07) | S0, S1A, S8A, S9, S13 | TH-96 | TC-RVB-001 |
| SEC-69 | Optional Cowrie SSH honeypot VLAN isolated from all real zones, logging to the SIEM. | Recommended (ITR-NET-09, optional in IT) | S1A | TH-69 | TC-NET-016; TC-RVB-011 |
| SEC-70 | Encrypted backups of the Storage zone that keep files, hash records and keys consistent; restore test that re-verifies hashes. | Recommended (extends SEC-31; GAP-39) | S3A, S9 | TH-87, TH-47 | TC-DOC-012 |

### 7.0B Changes to existing security requirements [IT]

| Existing | Change | Reason |
|---|---|---|
| SEC-01 TLS | Extended by SEC-48 to internal zone-to-zone traffic | MITM testing (ITR-RVB-01) and document protection |
| SEC-08 Rate limiting | Complemented by edge limits SEC-49 – SEC-52 | ITR-AVL-02 |
| SEC-15 Upload controls | Malware scanning becomes **Mandatory** for documents (ClamAV, SEC-60); was "Should" in v1 | ITR-DOC-01 |
| SEC-16 Signed URLs | No longer used for mechanic documents (SEC-63); still applies to photos | ITR-NET-06 |
| SEC-19 Logging policy | Extended to SIEM content rules (SEC-64) | ITR-DOC-05 |
| SEC-20 Audit log | Document access additionally logged in the SIEM (SEC-64) | ITR-DOC-05 |
| SEC-25 Mechanic trust controls | AI findings assist the checklist (SEC-55, SEC-56); "detection of re-used documents across accounts" is now implemented by perceptual hashing (ITR-AI-04) | ITR-AI-* |
| SEC-31 Environments and backups | Extended by SEC-70 | ITR-DOC-04 |
| SEC-36 Security monitoring | Priority raised from **Should** to **Mandatory** (IDS and SIEM are required components in IT) and implemented by SEC-45 – SEC-47, SEC-64, SEC-65 | ITR-NET-05, 08 |

### 7.1 Security checklist for every pull request (to embed in the PR template)

1. New endpoint/socket event: role check and object-level check present? Negative test added?
2. Response includes location, phone, documents or other sensitive fields? Entitlement checked per role and status?
3. All inputs validated by schema; unknown fields rejected?
4. Queries parameterized?
5. Anything logged that could contain PII, tokens or coordinates?
6. New user-visible text rendered safely (admin panel) and localised?
7. State change done through the state machine with a conditional update? Retry-safe (idempotent)?
8. New dependency checked for known vulnerabilities and licence?
9. New configuration value (limit, lifetime) documented and defaulted safely?

### 7.2 Mitigation plan by sprint

| Sprint | Security deliverables |
|---|---|
| S0 | SEC-14 (DB user), SEC-19 policy, SEC-23 secrets, SEC-30 pipeline, SEC-31 environments; decisions SD-01 – SD-05 |
| **S0 [IT additions]** | Approve zone model and rule matrix; SEC-67 test-data policy; SEC-68 rules of engagement; decisions SD-18 – SD-26; legal flags L-13 – L-17 |
| **S1A [IT]** | SEC-39 – SEC-47, SEC-51, SEC-58 (firewall part), SEC-64 (pipeline health), SEC-69 (optional) |
| **S1B [IT]** | SEC-56 (PoC evaluation), SEC-59, SEC-67 |
| S1 | NFR-014 checks on the matching strategy (TH-54) |
| S2 | SEC-01, 02, 03, 05 – 10, 11 (accounts), 13, 32 (consent), 33 |
| **S3A [IT]** | SEC-48 (documents), SEC-57, SEC-58, SEC-60 – SEC-62, SEC-64, SEC-65, SEC-70 |
| **S4 / S4A [IT]** | SEC-63 (S4); SEC-55, SEC-56, SEC-66 (S4A) |
| **S8 / S8A [IT]** | SEC-52 emergency policy (S8); SEC-49, SEC-50, SEC-53 (S8A); SEC-54 documented as production recommendation |
| S3 | SEC-04 (profiles, vehicles), SEC-15, SEC-16 |
| S4 | SEC-11 (admin session), SEC-12, SEC-20, SEC-25 |
| S5 | SEC-08 (request creation), SEC-22 (idempotency), SEC-24, SEC-29 |
| S6 | SEC-17 (pre-acceptance shaping), SEC-22 (accept atomicity) |
| S7 | SEC-17 (reveal/hide), SEC-18, SEC-21, SEC-34 |
| S8 | SEC-28, SEC-17 for fan-out, SEC-22 for double acceptance |
| S9 | Security review of all Critical/High threats; SEC-31 restore test; SEC-36; **[IT]** Red vs Blue round 1 against SEC-39 – SEC-53, SEC-58, SEC-60 – SEC-61 |
| S10 | SEC-26; chat limits (SEC-08, SEC-13) |
| S11 | SEC-04 for orders |
| S12 | SEC-27, SEC-35 |
| S13 | Full re-test; dependency scan; residual-risk sign-off; **[IT]** Red vs Blue round 2; final DoS and AI evaluation |

### 7.3 Limitation of IP-based rate limiting against distributed attacks [IT]

The protection required by IT (NGINX `limit_req` and `limit_conn` keyed by client IP) counts requests and connections **per source address**. This is effective against the single-source DoS used in the experiments: the attacker container exceeds its per-IP budget and receives HTTP 429 or has connections closed, while legitimate users from other addresses continue.

It is **not** sufficient against a distributed DDoS (ITR-AVL-09):

1. Thousands of sources can each stay under the per-IP limit while together exceeding the capacity of the edge, the replicas or the database (TH-74).
2. Volumetric attacks can saturate the network link before NGINX sees any request.
3. Per-IP limits can harm legitimate users who share one public IP, which is common on mobile networks using carrier-grade NAT (GAP-37), and can therefore reject a real emergency request unless the emergency policy (SEC-52, OQ-26) prevents it.
4. Per-IP limits depend on the edge knowing the real client IP; if the API or edge trusted a client-supplied header, the attacker could rotate fake addresses (TH-75, SEC-44).

**Consequence for the project:** the local experiments demonstrate and measure single-source protection only. Any production deployment needs protection upstream of the server, such as a CDN or a traffic-scrubbing service (SEC-54, Recommended), plus per-account limits inside the application (SEC-08, SEC-52). The report must state this limitation explicitly (TC-AVL-013).

### 7.4 Summary: mandatory vs recommended IT controls [IT]

| Mandatory (required by IT or by an existing confirmed requirement) | Recommended (proposed by this analysis) |
|---|---|
| SEC-39, SEC-40, SEC-42, SEC-44, SEC-45, SEC-47, SEC-49, SEC-52, SEC-55 – SEC-58, SEC-60 – SEC-68; the mandatory parts of SEC-41, SEC-43, SEC-46 (if auto-block enabled), SEC-48 (documents), SEC-50 (limit_conn), SEC-53 (replicas, least_conn), SEC-59 (licence check) | SEC-51, SEC-54, SEC-69, SEC-70; the recommended parts of SEC-41 (periodic review), SEC-43 (MFA), SEC-48 (database TLS), SEC-50 (timeouts), SEC-53 (resource limits, pools, timeouts), SEC-59 (pinning), SEC-62 (rotation, key service); REC-12 – REC-15 |

---

## 8. Security Testing Recommendations

The following security scenarios must be included in `Test_scenarios.md` (Section 6 there contains the full test cases).

| Area | Scenario | Threats | Test IDs |
|---|---|---|---|
| Authentication | Lockout/rate limit after repeated failures; generic errors; uniform timing | TH-01, TH-02 | TC-SEC-001, 002 |
| Tokens | Tampered signature; `alg=none`; expired token; wrong audience; revoked after logout | TH-03, TH-04, TH-16 | TC-SEC-003 – 007, 026 |
| Object-level access | Customer reads another customer's request; non-offered mechanic reads a request; offered mechanic gets no exact location; location hidden after Completed | TH-11, TH-12, TH-13 | TC-SEC-008 – 011 |
| Vertical access | Pending mechanic calls job APIs; mass assignment of role/status/rating | TH-14, TH-15 | TC-SEC-012, 013 |
| Files | Non-admin document access; signed URL expiry; malicious file types; EXIF stripping | TH-17, TH-23, TH-24 | TC-SEC-014, 018, 019, 036 |
| Real-time | Join foreign Socket.IO room; connect without token | TH-18 | TC-SEC-015 |
| Injection | SQL injection in A-05 search, C-13 search; stored XSS in review/report/name viewed in admin | TH-21, TH-22 | TC-SEC-016, 017 |
| Races and replays | Concurrent accept (routine), concurrent emergency acceptance, duplicate submission with same idempotency key | TH-44, TH-45 | TC-SEC-020 – 022 |
| Data exposure | Notification payload content; log redaction; TLS/cleartext refusal; error responses and CORS | TH-25, TH-26, TH-27, TH-60 | TC-SEC-023 – 025, 034 |
| Abuse | Rate limits on request, emergency, chat, report creation | TH-33, TH-40 | TC-SEC-027 |
| Business rules | Status changes by wrong actor or out of order; parts order by unassigned mechanic; invalid reviews | TH-20, TH-19, TH-59 | TC-SEC-028 – 030 |
| Accountability | Admin actions appear in audit log | TH-46, TH-48 | TC-SEC-031 |
| Secrets and supply chain | Maps key restrictions; dependency scan | TH-28, TH-51 | TC-SEC-032, 035 |
| Deep links | Notification deep link to another user's request | TH-49 | TC-SEC-033 |
| Location integrity | Mock location flagged | TH-32 | TC-SEC-037 |
| Reports | Reporter anonymity | TH-37 | TC-SEC-038 |
| Admin hardening | Session timeout, MFA (if approved) | TH-08 | TC-SEC-039 |
| Policies | Password policy (once defined); reset/OTP (conditional) | TH-01, TH-09 | TC-SEC-040, 041 |
| **[IT]** Network segmentation | Zone isolation, default deny, VPN-only management, edge exposure, DB and Storage isolation, client-IP trust | TH-61 – TH-67 | TC-NET-001 – 016 |
| **[IT]** Red Team vs Blue Team | Nmap, Hydra, Ettercap or Bettercap, hping3 or slowloris, auto-block, honeypot, file-security attacks; detection and blocking times recorded | TH-68 – TH-73, TH-96 | TC-RVB-001 – 012 |
| **[IT]** Availability under DoS | Baseline / unprotected / protected experiments; rate and connection limits; load distribution; replica failure; recovery; emergency during high traffic; DDoS limitation | TH-71 – TH-77 | TC-AVL-001 – 015 |
| **[IT]** AI verification | Accuracy per check, false positives/negatives, advisory-only behaviour, model licensing, biometric data handling, test-data provenance | TH-78 – TH-83, TH-93 – TH-95 | TC-AIV-001 – 020 |
| **[IT]** Document file security | EICAR, wrong extensions, bad magic bytes, oversized files, integrity mismatch, encryption at rest, unauthorised storage access, audit logging | TH-23, TH-23a, TH-23b, TH-84 – TH-89 | TC-DOC-001 – 014 |
| **[IT]** SIEM alerting | 50-in-5-minutes, storage access outside M11, unusual hours, below-threshold behaviour, pipeline failure, content of events, IDS-to-SIEM flow | TH-46b, TH-88 – TH-92 | TC-SIEM-001 – 008 |

**Recommended methods:** automated API negative tests in the backend suite (Jest + Supertest are named in the SRS) for every authorization rule; a manual proxy-based review of the mobile app traffic before MVP (intercept and modify IDs, fields, statuses); OWASP ASVS / MASVS used as checklists (reference standards – level to decide, SD-09); dependency scanning in CI; one focused penetration-style review of the admin panel before MVP. Testing uses only simulated data. **[IT]** All attack, DoS and load testing follows the rules of engagement in 9.4 and runs only in the isolated local lab; identity-document tests use synthetic or consented documents and the EICAR test file instead of real malware.

---

## 9. Unresolved Security Decisions

### 9.1 Decisions required from the team / supervisor

| ID | Decision | Related | Needed by |
|---|---|---|---|
| SD-01 | Token lifetime, refresh-token use, session persistence after app close (part of RC-01) | SEC-02, SEC-09 | S2 |
| SD-02 | Phone OTP at registration (RC-01) – strongly affects fake accounts, emergency pranks and review fraud | TH-06, TH-33, TH-35 | S2 |
| SD-03 | Keep the documented "account already exists" message (usability) or replace it with a neutral flow (anti-enumeration) | TH-02, US-001 | S2 |
| SD-04 | MFA for admins; admin session/idle timeouts; whether more than one admin permission level is needed | TH-08, GAP-04 | S2/S4 |
| SD-05 | Session revocation mechanism (token version, deny-list, short lifetime only) | TH-04 | S2 |
| SD-06 | Rate-limit and lockout values per endpoint | SEC-08 | S2 – S12 |
| SD-07 | Four-eyes approval or periodic second review of mechanic verifications | TH-34, TH-46a | S4 |
| SD-08 | Accept residual risk of offline address misuse (TH-29); what safety measures (REC-01/02/04) are in scope | TH-29, TH-33 | S8 |
| SD-09 | Reference standard and level (e.g. OWASP ASVS / MASVS level) for the security review | Section 8 | S0 |
| SD-10 | Admin access to chat, photos and exact locations (OQ-10); break-glass with audit? | TH-46, GAP-27 | S12 |
| SD-11 | Distance rounding granularity before acceptance (PRO-09) and whether mechanics' distance to customers is shown with direction | TH-12, TH-30 | S6 |
| SD-12 | Retention periods: request locations, chat (RC-13), photos, documents of Rejected mechanics, logs, backups (RC-15) | SEC-19, SEC-32 | S13 (design earlier) |
| SD-13 | Admin token storage/session approach for the web panel (TD-13) | TH-07 | S2 |
| SD-14 | Malware scanning approach within free-tier constraints (TD-14) | TH-23 | S4 |
| SD-15 | Whether customers confirm completion (OQ-06) | TH-36 | S7 |
| SD-16 | Maximum open requests/emergencies per customer (OQ-02) | TH-33, TH-40 | S6 |
| SD-17 | Incident response: who is contacted, how users are notified after a breach | All | S9 |
| SD-18 | **[IT]** Tool choices among IT alternatives (OQ-22), with security implications: IPsec pre-shared keys vs WireGuard keys; Wazuh vs ELK detection features | SEC-43, SEC-47 | S0/S1A |
| SD-19 | **[IT]** Admin panel exposure: VPN-only vs public edge with MFA (OQ-23) | TH-08, SEC-42 | S2 |
| SD-20 | **[IT]** Automatic IP blocking policy: triggers, duration, allow-lists, unblock (OQ-29) | TH-68, SEC-46 | S1A |
| SD-21 | **[IT]** AI thresholds and acceptable error rates per check (GAP-32, GAP-34) | TH-78, TH-79, SEC-56 | S1B |
| SD-22 | **[IT]** Collect selfies and ID images at all (OQ-24); retention of biometric data (GAP-40) | TH-93, SEC-66 | S0 |
| SD-23 | **[IT]** Key management design (TD-16) and who is key custodian | TH-86, SEC-62 | S3A |
| SD-24 | **[IT]** Hash-mismatch response procedure (GAP-35) and SIEM alert responders (GAP-36) | TH-84, TH-90 | S3A |
| SD-25 | **[IT]** Emergency treatment under rate limiting (OQ-26) | TH-75, SEC-52 | S8 |
| SD-26 | **[IT]** Production DDoS protection and zone realisation (OQ-25, REC-12) | TH-74, SEC-54 | Before production |

### 9.2 Privacy and regulatory items to verify (not legal conclusions)

The input documents reference **Egypt's Personal Data Protection Law No. 151 of 2020** (PDPL) and design consent and minimisation around it. The team has not documented a legal review. The following must be checked with a qualified legal adviser or the supervisor before production use with real users. None of the points below is a statement of what the law requires.

| # | Item to verify | Why it matters for Fenak |
|---|---|---|
| L-01 | Whether Fenak (as controller/processor) must obtain a licence, permit or registration from the authority established under the PDPL, and the current status of its executive regulations | Determines whether the platform may lawfully process personal data at launch |
| L-02 | Rules on transferring personal data outside Egypt | Firebase (FCM), Google Maps and the not-yet-chosen hosting and storage providers may process or store data abroad (TD-01, TD-02) |
| L-03 | Whether location data, identity documents (if RC-04 includes national ID) or other collected fields fall into a special/sensitive category with stricter conditions | Affects consent wording, storage and access controls for A-04, A-05, A-06 |
| L-04 | Consent requirements (form, granularity, withdrawal) for location and for marketing-free operational notifications | Shapes G-03 wording (RC-15) and permission flows |
| L-05 | Data-subject rights (access, correction, deletion, objection) and response obligations | Requires account deletion and export flows (RC-15) |
| L-06 | Breach notification obligations and timelines | Incident response plan (SD-17) |
| L-07 | Whether a data protection officer or responsible person must be appointed | Governance |
| L-08 | Retention obligations or limits, including any data-retention obligations for service providers under other Egyptian laws (for example the Anti-Cyber and Information Technology Crimes Law No. 175 of 2018 – applicability to Fenak unknown) | Retention schedule (SD-12) |
| L-09 | Minimum age for consent and use (OQ-08) | Registration rules |
| L-10 | Consumer-protection obligations for a platform that connects customers with independent mechanics | Terms of service, complaint handling (reports) |
| L-11 | If payments are added (RC-10): Central Bank of Egypt and e-payment regulations | SEC-37 |
| L-12 | Liability wording for "documents reviewed by admin" and the emergency feature (not a guarantee, not an emergency service) | Terms of service; FR-VER-07; REC-01 |
| L-13 | **[IT]** Whether facial images, face embeddings and face matching are treated as biometric or sensitive personal data under Law No. 151 of 2020 and its executive regulations, and what conditions (explicit consent, licence/permit, security measures) apply | Face match (ITR-AI-06), OQ-24 |
| L-14 | **[IT]** Conditions for processing national-ID numbers and ID card images, and whether automated assistance in identity checks has additional obligations | ITR-AI-02, ITR-AI-03 |
| L-15 | **[IT]** Rules for using consented personal images to develop and test AI models (purpose limitation, consent form content, withdrawal) | ITR-AI-09, SEC-67 |
| L-16 | **[IT]** Whether storing identity documents with a hosting provider outside Egypt (if production uses one) is permitted and under what conditions | INC-20, OQ-25 |
| L-17 | **[IT]** Whether security testing in a university or home lab requires any authorisation beyond the supervisor's (for example network owner consent when using university infrastructure) | SEC-68 |

### 9.3 Security gaps inherited from the functional analysis

GAP-01 – GAP-06, GAP-08 – GAP-12, GAP-17, GAP-19, GAP-20, GAP-22, GAP-27, GAP-28, GAP-29 and GAP-31 in `Implementation.md` Appendix A.3 have direct security impact and are addressed by the SEC requirements above once the related decisions are made.

**[IT]** GAP-32 – GAP-44 (AI thresholds and datasets, hash-mismatch handling, alert response, carrier NAT, lab sizing, backups, biometric retention, auto-block false positives, MITM lab placement, findings UI, selfie capture) also have direct security impact; conflicts INC-18 – INC-29 are listed in `Implementation.md` Appendix A.2.

### 9.4 Rules of engagement for attack simulations and DoS experiments [IT]

These rules are **Mandatory** (SEC-68) and must be signed off by the supervisor before S1A testing, S8A experiments and each Red vs Blue round.

1. **Scope.** Only systems built and owned by the team inside Lab N or Lab A. The target list (hosts, IP ranges, URLs) is written down before each session; anything not on it is out of scope.
2. **Forbidden targets.** Public infrastructure, third-party systems, cloud providers (including the cloud demo deployment of Fenak), university or home networks outside the lab, Google, Firebase or any external API.
3. **Isolation.** During attacks, the Kali host and load generators have no route to external networks; virtual networks are host-only/internal; no bridged interfaces. External services used by the app are replaced by test doubles.
4. **Pre-flight check (TC-RVB-001).** Before each session: confirm isolation (no default route from the attacker; a test probe to an external address fails), confirm the target list, confirm clocks are synchronised, confirm monitoring is recording.
5. **Tools.** Only the tools listed by IT (Kali, Nmap, Hydra, Ettercap or Bettercap, hping3 or slowloris, k6, slowhttptest) and the EICAR test file. No real malware samples.
6. **Data.** Only synthetic users and synthetic or consented documents in the lab. Credential lists for Hydra target lab accounts only.
7. **Stop conditions.** Any sign that traffic left the lab, an unexpected system responds, or the host becomes unstable: stop immediately, record the event, report to the supervisor.
8. **Evidence.** Tool output, packet captures, SIEM/IDS alert exports and dashboard screenshots are kept for the report; they contain no personal data.
9. **Roles.** Red Team and Blue Team members are named per session; the Blue Team does not receive the attack schedule in advance when detection time is being measured (proposed).

*End of Security_issues.md*
