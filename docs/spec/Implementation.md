# Fenak – Implementation Plan (`Implementation.md`)

| Item | Value |
|---|---|
| Project | Fenak: an on-demand mobile platform for on-site car repair, roadside assistance and spare parts (Greater Cairo and Giza first) |
| Team | Sarah Salah, Aml Ali, Rana Ahmed, Alshaimaa Ramadan (Zewail City, CSAI School, Group 06CSAI) |
| Supervisors | Dr. Yousry Abdulazeem; Eng. Ahmed Fathy (co-supervisor) |
| Phase | Documentation preparation (before implementation). **No code, schema or API is defined by this document.** |
| Prepared | 30 Nov 2026 |
| Version | **v5 – in-app payments added (10 Dec 2026)**; v4 – vendor role added (10 Dec 2026); v3 – team decisions applied (10 Dec 2026); v2 – Major IT integration (5 Dec 2026). v1 (30 Nov 2026) content is preserved; additions are marked **[IT]** |
| Input documents | Fenak – Information Architecture (IA, 20 Nov 2026); Fenak – User Stories (US, 20 Nov 2026); Fenak – Detailed Features Specification (FS, 20 Nov 2026); Fenak SRS v2 (SRS, 30 Nov 2026); **IT_Part_of_The_Project.pdf (IT, Major IT part, received 5 Dec 2026, written in Arabic)** |
| Companion documents | `Security_issues.md`, `Test_scenarios.md` |

> **How to use this document.** It is the master roadmap that future developers and AI models follow when they implement Fenak. It does not replace the four input documents; it organises them into an implementable plan, records every inconsistency and gap found between them, and separates what is confirmed from what is proposed. When this document and an input document disagree, the input document wins until the disagreement is resolved and recorded in Section 9.

### Document history

| Version | Date | Change |
|---|---|---|
| v1 | 30 Nov 2026 | Initial plan from IA, US, FS and SRS v2 |
| v2 | 5 Dec 2026 | Integrated the Major IT document (IT): five-zone network security architecture, security monitoring (IDS/SIEM), Red Team vs Blue Team testing, Roadside Assistance availability under DoS, AI-assisted document verification (new module M11) and document file security. New sprints S1A, S1B, S3A, S4A, S8A inserted in dependency order; S0, S2, S3, S4, S8, S9 and S13 extended. New registers: MIT components, ITR requirements, INC-18 – INC-29, GAP-32 – GAP-44, OQ-21 – OQ-31, TD-15 – TD-20, ASM-09 – ASM-12, PRO-13 – PRO-20, REC-11 – REC-15. No v1 requirement was removed or silently changed. |
| v5 | 10 Dec 2026 | Added in-app payments (approved payment proposal): module M13 Payments, stories US-068 – US-075, FR-PAY-01 – 12, eight new entities (29 in total), payment screens, sprints S10A and S11B, rates and business rules. RC-10, BR-V6 and CO-07 replaced. See "Revision 5" below. |
| v4 | 10 Dec 2026 | Added the Vendor role (parts companies): new module M12 Vendor Portal, stories US-062 – US-067, FR-VND-01 – 07, four new entities (21 in total), vendor screens V-01 – V-07 and A-08, sprint S11 split into S11 and S11A, and the SRS SR-nn ↔ SEC map. See "Revision 4" below. |
| v3 | 10 Dec 2026 | Applied the completed Conflicts & Team Decisions Register and the seven conflicts settled on 10 Dec 2026 (section "Revision 3" below). Items marked Open / Proposed / Needs approval that the register decides are now **Decided**; the register is the reference for each value. Data model 17 entities, lifecycle with Cancelled and Expired, decided architecture (Redis, document service + AI worker, OpenBao, step-ca), sprint moves and slim lab plan added. |

### Revision 3 – decisions in force (10 Dec 2026)

All INC, RC, IA, OQ, TD, SD, ASM, PRO and GAP items are decided in *Fenak – Conflicts & Team Decisions Register (completed)*. Where this plan still labels one of them **[Open]**, **[Proposed]** or **[Needs approval]**, read it as **[Decided]** with the value in the register. The four original documents were reissued as Revision 2 with these decisions. The final review found seven more conflicts, settled as follows:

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

Key values now fixed (use these instead of placeholders such as `<RADIUS>` in this plan and in `Test_scenarios.md`):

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


### Revision 4 – Vendor role (10 Dec 2026)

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

**New module M12 – Vendor Portal (VND).** Part of the same Node.js modular monolith, with its own routes under a vendor scope and the role `vendor` in RBAC. The vendor portal is a separate **React + TypeScript web app** reached over the public Internet through NGINX in the DMZ (not through the admin VPN), with password + OTP login. It reuses: M1 (accounts, OTP), the document service (vendor documents and listing photos), M7 (catalogue and order requests), Notifications (FCM for mobile buyers, e-mail or in-portal notices for vendors), M10 (vendor queue and suspension) and the AuditLog.

```mermaid
flowchart LR
  V["Vendor web portal (React)"] -->|HTTPS| NGX["NGINX (DMZ)"] --> API["API: M12 Vendor Portal"]
  API --> M7["M7 Parts: listings, compatibility, order requests"]
  API --> DOCS["Document service: vendor documents, listing photos"]
  API --> M10["M10 Admin: vendor queue A-08, suspension"]
  APP["Flutter app: C-13, C-14, M-07"] --> M7
  M7 -->|order request| API
  API --> N["Notifications"]
```

**Screens.** Vendor portal: V-01 Sign up and login (OTP), V-02 Company profile and documents, V-03 Verification status, V-04 Listings (search, edit, deactivate), V-05 Add / edit listing (compatibility rows, photos), V-06 CSV upload with row report, V-07 Order requests (confirm with price and note, decline, Ready, Delivered) and ratings. Admin panel: A-08 Vendor queue and vendor details (approve, reject with reason, suspend). App changes: C-13 and M-07 show offers per vendor; C-14 shows vendor offers and "Order for this request"; C-08 and M-05 list order requests with the new statuses; a "Rate vendor" prompt after Delivered.

**Data model (21 entities).** New: **Vendor** (id, user_id, legal_name, commercial_register_no, tax_card_no, address, district, status Pending / Verified / Rejected / Suspended, rejection_reason, avg_rating), **VendorDocument** (id, vendor_id, doc_type, file_ref, sha256, uploaded_at), **Listing** (id, vendor_id, part_id, brand, part_number, condition, price_egp, stock, photos, active, updated_at), **VendorReview** (id, order_request_id, buyer_id, vendor_id, rating 1–5, text, created_at). Changed: **Part** becomes the shared catalogue item (name, category) with compatibility rows; **PartOrderRequest** gains vendor_id, listing_id, quantity, final_price, fulfilment_note, and the statuses Requested, Confirmed, Ready, Delivered, Declined, Cancelled, Expired (replacing Requested / Acknowledged / Cancelled); **User.role** adds `vendor`; **Report** target types add vendor and listing.

**Sprint plan.** S11 – Vendor onboarding and listings: vendor sign-up, documents through the upload pipeline, A-08 queue, listings with compatibility, buyer-side offers on C-13 / C-14 / M-07 (US-062 – US-064, US-067 AC1). **S11A – Vendor orders and ratings** (new, after S11): order request flow with the new statuses, 24-hour expiry job (BullMQ), stock handling, vendor rating and reports, CSV upload (US-065, US-066, US-067 AC2). S12 adds vendor suspension to A-06 / A-08 and vendor reports to A-07; S13 adds vendor tests to UAT. Dependencies: S3A (upload pipeline), S4 (admin verification pattern), S6 (service requests).

**Business rules added.** BR-V1 one role per account (a company cannot also be a customer or mechanic on the same phone); BR-V2 only Verified, non-suspended vendors' active listings are visible; BR-V3 orders only inside a service request; BR-V4 vendors see only first name and district of the buyer; BR-V5 vendor offers never influence mechanic ranking; BR-V6 no payment, delivery or commission in the app.

**Open points for the team.** Vendor terms text (supervisor draft); whether e-mail is required for vendors (proposed: yes, for notices); whether vendors may list used parts (proposed: yes, labelled); future commission or payment (out of scope).

**SRS Milestone 5 security IDs.** The Milestone 5 SRS numbers its security requirements SR-01 – SR-50; each one maps to the `Security_issues.md` items below (vendor items SEC-71 – SEC-73 are new in that file).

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


### Revision 5 – In-app payments (10 Dec 2026)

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

**Module M13 Payments (PAY).** Inside the modular monolith, behind a **provider adapter** (`PaymentProvider` interface: createCheckout, authorise, capture, void, refund, payout, queryTransaction, verifyWebhook) so Paymob can be replaced by Kashier. Parts: Invoice service; Checkout service (provider-hosted card page and mobile SDK, wallet redirect); Webhook handler (HMAC verification, idempotent); Ledger (double-entry, append-only); Wallet service (customer, mechanic, vendor balances); Payout job (weekly, BullMQ); Reconciliation job (daily, against the provider's transaction report); Rates configuration.

```mermaid
sequenceDiagram
  participant C as Customer app
  participant M as Mechanic app
  participant API as Fenak API (M13)
  participant P as Paymob (licensed)
  M->>API: Completed + invoice (labour, parts)
  API->>C: "Job done?" with invoice
  C->>API: Approve, pay by card / wallet
  API->>P: Create checkout (amount, idempotency key)
  P-->>C: Hosted payment page / SDK
  P->>API: Signed webhook: paid
  API->>API: Ledger: customer -> mechanic share, Fenak commission, provider fee
  API->>M: Earnings updated
  Note over API,P: Weekly: payout job sends mechanic and vendor balances via Paymob Payouts
```

Cash path: on customer confirmation the ledger debits the mechanic balance by commission + booking fee; the job is not blocked. Disputed invoices (Report a problem) freeze the related payout entry until an admin resolves the dispute.

**Data model (29 entities).** New: **Invoice** (request_id, mechanic_id, status Draft / Sent / Approved / Disputed / Paid / Void, totals, approved_at) with **InvoiceLine** (type labour / part / callout / fee, description, qty, unit_price); **Payment** (payer, invoice or order, method cash / card / wallet / fenak_wallet, amount, provider_ref, status Pending / Authorised / Captured / Failed / Voided / Refunded, idempotency_key); **WalletAccount** (owner type customer / mechanic / vendor / fenak, balance, limit); **LedgerEntry** (account, debit, credit, reference, created_at; append-only, every movement balanced); **Payout** (account, amount, destination, provider_ref, status Scheduled / Sent / Failed); **Refund** (payment_id, amount, reason, admin_id, status); **PayoutAccount** (owner, type wallet / bank, masked number, verified_at, changed_at). ServiceRequest and PartOrderRequest gain payment_method and payment_status. Card numbers are never stored: only provider tokens and last 4 digits.

**Stories (summary; full ACs go into the User Stories revision).** US-068 choose a payment method at booking; US-069 approve and pay the invoice; US-070 mechanic sends the invoice; US-071 Fenak wallet (refunds, promotions, top-up); US-072 mechanic and vendor balance, top-up, payout account and weekly payouts; US-073 receipts and earnings history; US-074 admin refunds, disputes and reconciliation; US-075 emergency callout authorisation.

**Functional requirements.** FR-PAY-01 methods per request; FR-PAY-02 invoice creation and limits; FR-PAY-03 invoice approval / dispute; FR-PAY-04 provider-hosted checkout and capture; FR-PAY-05 emergency authorise / capture / void; FR-PAY-06 commission and fee calculation from configuration; FR-PAY-07 ledger postings; FR-PAY-08 balances, −EGP 300 limit and top-ups; FR-PAY-09 weekly payouts to verified accounts; FR-PAY-10 refunds (admin only); FR-PAY-11 receipts and ETA e-invoices for Fenak's commission; FR-PAY-12 webhooks, idempotency and daily reconciliation.

**Screens.** Changed: C-02 and C-12 (payment method), C-08 (invoice approval, payment, receipt), M-05 (invoice entry), V-07 (in-app paid orders), A-06 (balance and payouts of a user). New: C-19 Wallet and receipts; M-11 Earnings, balance, top-up, payout account; V-08 Vendor earnings and payouts; A-09 Payments, refunds and disputes; A-10 Reconciliation report.

**Sprints.** MVP (SP2 Week 9) stays **cash only** with the invoice recorded. **S10A – Payments core (sandbox)** after S10: provider adapter, checkout, webhooks, invoice approval, ledger, commission, cash balances, limit, top-ups, C-19 / M-11. **S11B – Payouts, vendor payments and refunds** after S11A: vendor order payments, weekly payouts, payout accounts, refunds and disputes (A-09), reconciliation (A-10), receipts. S13 adds payment tests to UAT. Dependencies: S7 (lifecycle), S11A (vendor orders), S12 (admin).

**Business rules.** BR-P1 Fenak never holds customer funds; the licensed provider does. BR-P2 a payment is Paid only after a verified provider webhook (or provider query), never on the app's word. BR-P3 the customer approves the invoice before any capture. BR-P4 an invoice above 2× the top of the service's price range needs a line note and is flagged to admins. BR-P5 a dispute freezes the payout entry. BR-P6 balance below −EGP 300 blocks new work. BR-P7 refunds only by Super-admins with a reason; above EGP 2,000 a second admin approves. BR-P8 rates live in configuration and every change is audited. BR-P9 prices and payment method never affect mechanic ranking (NFR-014). BR-P10 one payment method per invoice in v1 (no split tender).

**Open questions (non-blocking, defaults used).** OQ-P1 payments Must or Should for the final product (default Should); OQ-P2 whether Fenak registers for VAT during the pilot (default: before any real money); OQ-P3 payout day (default Sunday); OQ-P4 whether the booking fee also applies to cash jobs (default yes, added to the mechanic's balance).


> **How the IT document is treated.** IT is a team document that adds infrastructure, security and verification requirements. Its requirements are recorded as **ITR-** items (Section 2.1A) with the page they come from. Where IT names a single tool (for example ClamAV, Docker Compose, k6, Prometheus, Grafana), the tool is treated as **specified by the team**. Where IT offers alternatives (pfSense **or** OPNsense, WireGuard **or** IPsec, NGINX **or** HAProxy, Tesseract **or** EasyOCR, InsightFace **or** DeepFace, Ettercap **or** Bettercap, hping3 **or** slowloris, Wazuh **or** ELK), **no choice is made here** (OQ-22). Where IT conflicts with the SRS, IA, US or FS, the conflict is recorded (INC-18 – INC-29) and nothing is silently changed.

## 0. Conventions used in all three planning files

### 0.1 Status labels

Every requirement, decision or statement in this file carries one of these labels, either explicitly or by the section it sits in.

| Label | Meaning | May be implemented? |
|---|---|---|
| **[Confirmed]** | Stated in at least one input document and not contradicted by another. | Yes |
| **[Confirmed – conflict]** | Stated in the input documents, but two documents disagree. See the INC entry. | Only after the conflict is resolved |
| **[Open RC-nn / IA-nn]** | An open question already recorded in the input documents. | No – blocked until answered |
| **[Gap GAP-nn]** | Needed for a complete, reliable system but not described in any input document. Found during this analysis. | No – needs a decision |
| **[Proposed PRO-nn]** | A design or architecture proposal made in this document. | Only after approval |
| **[Assumption ASM-nn]** | A working assumption this plan relies on. | Only after approval |
| **[Recommended REC-nn]** | An enhancement that would improve the product but is not required by the input documents. | Only if added to scope |

### 0.2 Identifier families

| Prefix | Defined in | Example |
|---|---|---|
| US-nnn, NFR-nnn | User Stories | US-027, NFR-008 |
| FR-<MODULE>-nn | User Stories / SRS | FR-MAT-02 |
| F-nn | Features Specification | F-10 |
| G-, C-, M-, A- | Information Architecture | C-12, M-05, A-04 |
| UC-x-n | SRS use cases | UC-1-7 |
| RC-nn, IA-nn | User Stories / IA / SRS (open questions) | RC-09, IA-04 |
| NFR-016 | SRS only (proposed performance targets) | NFR-016 |
| INC-nn, GAP-nn, ASM-nn, PRO-nn, REC-nn, OQ-nn | **This file** (Appendix A and Section 9) | INC-07 |
| SEC-nn, TH-nn | `Security_issues.md` | SEC-12 |
| TC-<AREA>-nnn | `Test_scenarios.md` | TC-REQ-004 |
| MIT-nn | **[IT]** Major IT components, this file Sections 4.13 – 4.16 and 6.24 – 6.29 | MIT-03 |
| ITR-<AREA>-nn | **[IT]** Requirements extracted from the IT document (areas NET, RVB, AVL, AI, DOC), Section 2.1A | ITR-AVL-02 |
| TC-NET, TC-RVB, TC-AVL, TC-AIV, TC-DOC, TC-SIEM | **[IT]** New test families in `Test_scenarios.md` | TC-AVL-004 |
| S0–S13, S1A, S1B, S3A, S4A, S8A | Sprints, this file Section 5 (a letter suffix marks a sprint inserted after the numbered sprint; IDs were kept stable for traceability) | S6, S3A |

### 0.3 Glossary of terms fixed for all three files

- **Customer** – car owner using the customer interface (C- screens). Never "user" when the role matters.
- **Mechanic** – independent or small-workshop mechanic (M- screens). Fenak has no separate "service provider", "roadside assistance provider" or "workshop" role (see INC-01).
- **Admin** – platform operator using the web admin panel (A- screens).
- **Guest** – unauthenticated person on G- screens.
- **Verification status** – Pending, Verified or Rejected (MechanicProfile.verification_status).
- **Service request** (or "request") – a routine or emergency job (ServiceRequest). The mechanic-side view of the same object is a **job**.
- **Request status** – Submitted, Awaiting acceptance, Accepted, On the way, In progress, Completed (FS 2.3, SRS Figure 1). "Active request" means Accepted, On the way or In progress.
- **Offer** – a RequestOffer: the act of sending a request to one mechanic and recording the response.
- **Order request** – a PartOrderRequest. Fenak has no purchase, checkout or payment flow (RC-07, RC-10).
- **Matching** – the M5 filter-then-rank process; **WeightedScoreStrategy** for routine requests, **NearestFirstStrategy** for emergencies.
- **[IT] Zone** – a network security segment separated by the firewall: **DMZ**, **Internal**, **Management**, **Monitoring**, **Storage**, plus the **Verification segment** that hosts the AI document verification service (IT p.3) and an optional **Honeypot VLAN** (IT p.1 diagram).
- **[IT] Edge** – the reverse proxy / load balancer in the DMZ (NGINX or HAProxy; the availability lab uses NGINX).
- **[IT] Verification service** – the isolated M11 service that scans, checks, hashes, encrypts and stores mechanic documents and produces advisory findings. It is the only component allowed to reach the Storage zone.
- **[IT] Findings** – advisory warnings and recommendations produced by M11 for the admin. Findings are never a verification decision.
- **[IT] Local lab** – the isolated environment on the team's own machine(s) used for network security tests, Red Team vs Blue Team exercises and DoS experiments. It is **not** the production deployment.
- **[IT] Legitimate traffic** – requests generated to represent real users (k6 normal load). Availability is computed only from legitimate traffic; attack traffic rejected with HTTP 429 is counted separately and is never a service failure.
- **[IT] SIEM / IDS** – Security Information and Event Management (Wazuh or ELK, IT diagram) and Intrusion Detection System (Suricata, IT diagram), both in the Monitoring zone.

---

## 1. Project Overview

### 1.1 Purpose

Fenak connects car owners in Greater Cairo and Giza with individually verified mechanics who come to the customer's home or current location for repair, maintenance or roadside assistance, and links spare parts that fit the customer's registered vehicle to each request (SRS 1.2). **[Confirmed]**

### 1.2 Problem being solved

The project brief describes the problem as follows, and the input documents address parts of it:

| Problem (project brief) | How the documented scope addresses it | Coverage |
|---|---|---|
| Owners struggle to find **trustworthy** mechanics | Admin document verification (F-04, F-05) shown honestly as "documents reviewed by admin" (FR-VER-07); ratings, reviews and service history (F-15, F-17); reporting (F-16) | Addressed |
| Owners struggle to locate **compatible spare parts** | Vehicle-filtered sample catalogue and order requests linked to a job (F-11) | Partly addressed: no fulfilment, seller, price or delivery (RC-07) |
| Owners cannot **understand service prices** | Not addressed. Pricing, quotes and payment are deferred to the SP2 business case (RC-10) | **Not addressed – see INC-02** |
| Lost hours and transport costs taking the car to a workshop | On-site service at home or current location, with a chosen time (F-07, US-018) | Addressed (future-time model open, RC-12) |
| Unsafe roadside waiting, especially on highways and at night | One-tap emergency request with nearest-first dispatch (F-10) | Partly addressed: dispatch rules open (RC-09); no escalation when nobody accepts (GAP-14); service area boundary undefined (GAP-15) |
| Independent mechanics lack affordable digital channels and a way to show reputation | Mechanic interface, verification badge, ratings, completed-services count (F-06, F-15, F-17, F-18) | Addressed |
| Spare-parts sellers are disconnected from repair requests | Order requests link parts to the service request (F-11), but **no seller role or interface exists** | **Not addressed – see INC-01** |
| **[IT]** Roadside help must work when the platform is under attack | Edge rate and connection limiting, three API replicas behind a load balancer, monitoring, and measured DoS experiments (MIT-03) | Addressed for single-source DoS in the local lab; distributed DDoS needs upstream protection (ITR-AVL-09, REC-12) |
| **[IT]** Customers must be able to trust that a mechanic is who the documents say | AI-assisted document checks (OCR, national-ID rules, duplicates, image quality, face match, basic manipulation) that warn the admin, who still decides (MIT-05) | Addressed as decision support only; advanced forgery and deepfake detection are out of scope (ITR-AI-08) |

### 1.3 Target users

| User class | Description (SRS 2.3) | Interface | Screens |
|---|---|---|---|
| Guest | Opened the app, not registered or logged in | Flutter mobile app, shared onboarding | G-01 – G-06 |
| Customer | Private car owner aged about 22–55, Greater Cairo and Giza; persona Omar, 34, accountant, New Cairo. Price-sensitive, limited car knowledge, may be stressed and one-handed on a highway at night | Flutter mobile app, customer interface | C-01 – C-18 |
| Mechanic | Independent or small-workshop mechanic with long practical experience and limited digital experience; persona Mahmoud, 41, Nasr City. Starts Pending; Verified after admin approval; may be Rejected | Flutter mobile app, mechanic interface | M-01 – M-10 |
| Admin | Platform operator on a desktop browser | Web admin panel | A-01 – A-07 |
| System actors | Fenak backend; Google Maps Platform; Firebase Cloud Messaging (FCM); cloud file storage | – | – |

### 1.4 Main system capabilities [Confirmed]

1. Role-based registration, login, consent and bilingual (Arabic RTL / English) interface.
2. Customer vehicle management with a per-vehicle service record.
3. Mechanic onboarding with qualification document upload and admin verification.
4. Routine service requests at a chosen location and time, with rule-based matching (filter by verification, availability, expertise, radius; rank by weighted score).
5. Customer choice of mechanic or "accept best match"; mechanic accept/decline.
6. One-tap emergency (roadside) requests dispatched nearest-first, continuing into a normal repair.
7. Real-time status tracking (Accepted → On the way → In progress → Completed) over Socket.IO with FCM fallback.
8. In-app chat between the customer and the assigned mechanic.
9. Vehicle-filtered spare-parts catalogue and order requests linked to a service request.
10. Ratings, reviews, reports, and mechanic reputation.
11. Web admin panel for verification, user management and reports.
12. Location privacy: exact location shared only with the assigned mechanic while the request is active.
13. **[IT]** Segmented network with five security zones, one firewall, VPN-only management access and a reverse proxy in the DMZ (MIT-01).
14. **[IT]** Security monitoring: IDS and SIEM in a Monitoring zone with alert rules and automatic IP blocking (MIT-02).
15. **[IT]** Roadside Assistance availability under DoS: rate limiting, connection limiting and load balancing across three API replicas, measured with Prometheus/Grafana (MIT-03).
16. **[IT]** Secure document intake: ClamAV scan, magic-byte validation, size/dimension limits, SHA-256 integrity records, AES-256 encryption and a Storage zone reachable only by the verification service (MIT-04).
17. **[IT]** AI-assisted document verification that warns the admin and never decides (MIT-05, module M11).
18. **[IT]** Red Team vs Blue Team security testing in an isolated lab, with detection and blocking times recorded (MIT-06).

### 1.5 Scope

**In scope [Confirmed]:** the 23 features F-01 – F-23, the 45 functional stories US-001 – US-045, the 15 NFR stories NFR-001 – NFR-015, the 41 screens, and the 15-entity domain model.

**Out of scope [Confirmed] (US 1, SRS 1.2):** operating or managing a physical workshop; performing repairs or manufacturing parts through the app; live video consultations; vehicle-registration or ownership database integration; smart-vehicle / IoT integration; advanced business analytics and financial reporting for mechanic businesses.

**Not defined, therefore not implementable yet:** pricing, quotes and payment (RC-10); parts fulfilment, seller, price, delivery, order status (RC-07); request cancellation and time-outs (RC-08); password reset (RC-02); admin account creation and account actions (RC-11). See Section 9.

**Platform scope [Confirmed]:** Android first; single Flutter codebase that can later support iOS (NFR-012); admin panel on desktop Chrome, Edge and Firefox (SRS 2.4).

**Major IT scope [IT]:** network segmentation, monitoring, Red vs Blue testing and availability under DoS (IT Part 1), and the AI document verification module with file security (IT Part 2). IT p.1 describes network security as "the heart of the project"; its priority relative to the Must/Should stories is still to be confirmed (OQ-21).

**Out of scope [IT]:** advanced forgery detection and deepfake detection (ITR-AI-08); any attack or DoS test against cloud infrastructure, public infrastructure or third-party systems (ITR-RVB-03, ITR-AVL-07); collecting real identity documents from the Internet (ITR-AI-09). Cloud hosting may be used only to demonstrate the application (IT p.3).

**Milestones named in the input documents [Confirmed]:** matching proof of concept at SP1 Week 12; system design / final ERD at SP1 Week 12; Figma wireframes SP1 Weeks 10–12; MVP at SP2 Week 9; final product at SP2 Week 12; integration, functional, usability and performance testing SP2 Weeks 10–11. This plan maps sprints to these milestones but **adds no dates**.

---

## 2. System Requirements Overview

### 2.1 Functional requirements [Confirmed]

The SRS (3.1) is the most complete statement of functional requirements. They are grouped by backend module below; full wording lives in SRS 3.1 and US 4.x. Priority: **Must** = MVP (SP2 Week 9) or matching PoC (SP1 Week 12); **Should** = final product (SP2 Week 12).

| Module | FR IDs | Summary | Priority | Stories | Features |
|---|---|---|---|---|---|
| M1 User & Authentication (AUTH) | FR-AUTH-01 – 06, FR-PRIV-01, FR-LOC-01 | Role-based registration (customer/mechanic), server-side validation, bcrypt + JWT login, role-based interface, own-profile edit, log out, consent and data minimisation, Arabic/English | Must | US-001 – US-007 | F-01, F-02, F-20, F-21 |
| M2 Vehicle Management (VEH) | FR-VEH-01 – 03 | Store make/model/year; vehicle gate; edit/remove own vehicles (blocked while active request); per-vehicle service record | Must (01), Should (02, 03) | US-008 – US-010 | F-03, F-17 |
| M3 Mechanic Verification (VER) | FR-VER-01 – 07 | Pending at creation; document upload to access-controlled storage; admin-only documents; expertise and availability; status display; admin-only decision; honest badge | Must | US-002, US-011 – US-015 | F-04, F-05, F-06 |
| M4 Service Request & Booking (REQ) | FR-REQ-01 – 09 | Create request; confirm before submit; adjust location; requested time; choose mechanic; accept/decline; declines and empty results; customer request list; mechanic jobs list | Must (04 Should) | US-016 – US-023 | F-07, F-09, F-18 |
| M5 Matching (MAT) | FR-MAT-01 – 05 | Eligibility filter; Haversine distance and radius; weighted ranking; swappable strategy; mechanic profile | Must | US-024 – US-026 | F-08, F-17 |
| M6 Roadside Assistance (RSA) | FR-RSA-01 – 03 | One tap + one confirmation emergency; nearest-first dispatch; standard lifecycle after acceptance | Must | US-027 – US-029 | F-10 |
| M7 Spare-Parts Marketplace (PRT) | FR-PRT-01 – 03 | Vehicle-filtered parts; order request linked to service; parts for a job | Should | US-030 – US-033 | F-11 |
| M8 Tracking & Communication (TRK) | FR-TRK-01 – 04, FR-PRIV-02 | Forward-only status changes by assigned mechanic; real-time delivery; visible current status; chat after acceptance; location only while active | Must (TRK-04 Should) | US-034 – US-037 | F-12, F-13, F-20 |
| Notifications (NOT, cross-cutting) | FR-NOT-01 – 02 | FCM push for defined events; FCM as fallback for status | Must | US-038 | F-14 |
| M9 Rating & Review (RAT) | FR-RAT-01 – 03 | Rate once per completed request; mechanics cannot edit reviews; report mechanic or review | Should | US-039 – US-041 | F-15, F-16, F-17 |
| M10 Admin (ADM) | FR-ADM-01 – 04 | Admin-only access; list and search users; manage accounts (actions RC-11); view reports | Must (04 Should) | US-042 – US-045 | F-19, F-16 |
| Integrations | (FS F-22, F-23) | Google Maps (maps, geocoding, distance display); cloud file storage | Must | US-005, US-011, US-016, US-017, US-024, US-027, US-029 | F-22, F-23 |

### 2.1A Major IT requirements [IT] (ITR)

Extracted from IT_Part_of_The_Project.pdf. "p." is the PDF page. Items marked *(diagram)* come only from the architecture drawings on pages 1 and 3. Tools in the "Specified tools" column are named by IT; "A or B" means IT leaves the choice open (OQ-22).

| ID | Requirement | Source | Specified tools | Component |
|---|---|---|---|---|
| ITR-NET-01 | The network is split into five security zones: DMZ, Internal, Management, Monitoring, Storage. | p.1 | – | MIT-01 |
| ITR-NET-02 | DMZ contains the API and web behind a reverse proxy and is the only zone open to the Internet, and only through the proxy. | p.1 | NGINX or HAProxy | MIT-01 |
| ITR-NET-03 | Internal contains the database, has no direct Internet connection, and is reachable only from the DMZ. | p.1 | PostgreSQL (existing) | MIT-01 |
| ITR-NET-04 | Management contains admin devices and is reachable only through a VPN. | p.1 | WireGuard or IPsec | MIT-01 |
| ITR-NET-05 | Monitoring contains SIEM and IDS, receives logs from every zone, and nobody from outside can reach it. | p.1 | Suricata; Wazuh or ELK *(diagram)* | MIT-02 |
| ITR-NET-06 | Storage holds encrypted documents and is reachable only by the verification service. | p.1, p.4 | – | MIT-01, MIT-04 |
| ITR-NET-07 | One firewall separates every zone with strict inter-zone rules; every zone connects to the firewall only. | p.1 + diagram | pfSense or OPNsense | MIT-01 |
| ITR-NET-08 | The Monitoring layer detects attacks and triggers automatic IP blocking. | p.1 *(diagram)* | Suricata; Wazuh or ELK | MIT-02 |
| ITR-NET-09 | Optional Honeypot VLAN with a fake SSH server, isolated from real zones. | p.1 *(diagram, optional)* | Cowrie | MIT-02 (optional) |
| ITR-RVB-01 | Real attacks are run from a Kali machine against the project environment: port scanning, brute force, ARP spoofing/MITM, DoS. | p.1 – 2 | Kali; Nmap; Hydra; Ettercap or Bettercap; hping3 or slowloris | MIT-06 |
| ITR-RVB-02 | Results are recorded in a table: attack, detected or not, detection time, blocking time (the request brief adds "blocked or not"). | p.2 | – | MIT-06 |
| ITR-RVB-03 | All attacks are run only against the project's own environment. | p.3 | – | MIT-06 |
| ITR-AVL-01 | The Roadside Assistance service must stay available during DoS; availability is measured before and after protection. | p.2 | – | MIT-03 |
| ITR-AVL-02 | Protection: per-IP rate limiting, concurrent-connection limiting, and load balancing across three API replicas using the least-connections algorithm. | p.2 | NGINX `limit_req`, `limit_conn`, `upstream` with `least_conn` | MIT-03 |
| ITR-AVL-03 | The whole system runs on one machine using Docker Compose; all replicas share one PostgreSQL database; Prometheus and Grafana monitor performance. | p.2 | Docker / Docker Compose; PostgreSQL; Prometheus; Grafana | MIT-03 |
| ITR-AVL-04 | Legitimate load and HTTP flood are generated with k6; Slowloris is simulated with slowhttptest. | p.2 | k6; slowhttptest | MIT-03 |
| ITR-AVL-05 | Three experiments of equal duration (example: 5 minutes): (1) baseline – one instance, no protection, no attack; (2) attack without protection – one instance; (3) attack with protection – three replicas, all limits on. | p.2 | – | MIT-03 |
| ITR-AVL-06 | Metrics are computed on legitimate users' requests only: availability = successful (2xx) requests ÷ total requests; p95 latency; error rate; share of attack requests rejected with HTTP 429 (proves the protection acted). The request brief adds CPU, memory, active connections and the count of successful Roadside Assistance requests. | p.2 | – | MIT-03 |
| ITR-AVL-07 | Experiments run in a local environment, not in the cloud (cloud providers restrict DoS tests; free-tier limits; isolation; offline demo). Cloud may be used only to show the application, with no attack. | p.3 | – | MIT-03 |
| ITR-AVL-08 | Attacker and legitimate users run in separate containers with different IP addresses so NGINX can tell them apart. | p.3 | Docker | MIT-03 |
| ITR-AVL-09 | Limitation: IP-based protection works against single-source DoS; distributed DDoS needs protection before the server (CDN or traffic scrubbing). | p.3 | – | MIT-03 |
| ITR-AI-01 | The AI module is an isolated service in its own VLAN; it is a review assistant that raises warnings; the admin takes the final decision. | p.3 | – | MIT-05 |
| ITR-AI-02 | OCR extracts data from the national ID card / driving licence, including Arabic. | p.4 | Tesseract or EasyOCR | MIT-05 |
| ITR-AI-03 | National ID consistency is checked with programmed rules (the 14 digits encode birth date, governorate and gender). | p.4 | – | MIT-05 |
| ITR-AI-04 | Duplicate documents across different accounts are detected with perceptual hashing. | p.4 | Perceptual hashing | MIT-05 |
| ITR-AI-05 | Image quality (blur, glare, incomplete cropping) is assessed. | p.4 | OpenCV | MIT-05 |
| ITR-AI-06 | The ID card photo is matched against a selfie with a pretrained model. | p.4 | InsightFace or DeepFace | MIT-05 |
| ITR-AI-07 | Basic manipulation is detected with Error Level Analysis plus a small CNN or a Random Forest (the request brief lists the three as alternatives – INC-27). | p.4 | ELA; small CNN or Random Forest | MIT-05 |
| ITR-AI-08 | Out of scope: advanced forgery detection and deepfakes (hard, accuracy not guaranteed in a graduation project). | p.4 | – | MIT-05 |
| ITR-AI-09 | Only synthetic images or images used with their owners' consent; real ID cards are not collected from the Internet (Law No. 151 of 2020). | p.4 | – | MIT-05 |
| ITR-DOC-01 | Every file reaching the server is scanned by ClamAV before anything else; infected files are rejected and recorded in the SIEM. | p.4 | ClamAV | MIT-04 |
| ITR-DOC-02 | The real file type is checked from the first bytes (magic bytes), not the extension, with maximum size and maximum dimensions. | p.4 | – | MIT-04 |
| ITR-DOC-03 | A SHA-256 fingerprint is computed at upload for each document, stored separately in append-only form, and compared every time the document is opened. | p.4 | SHA-256 | MIT-04 |
| ITR-DOC-04 | Documents are encrypted with AES-256, the key is stored away from the files, and files live in a dedicated Storage VLAN. | p.4 | AES-256 | MIT-04 |
| ITR-DOC-05 | Every open, download or delete is recorded in the SIEM: who, when, which document, from which IP. | p.4 | SIEM | MIT-02, MIT-04 |
| ITR-DOC-06 | SIEM alert rules: one admin opens 50 documents in 5 minutes; an attempt to reach storage from outside the verification service; documents opened at an unusual time. | p.4 – 5 | SIEM | MIT-02 |
| ITR-DOC-07 | Document journey: upload → magic bytes → ClamAV → AI check → SHA-256 → encryption and storage in the Storage VLAN → every later access logged in the SIEM and compared with the hash (order differs from the request brief and from p.4 – INC-18, INC-19). | p.5 | – | MIT-04, MIT-05 |
| ITR-DOC-08 | Testing: upload an EICAR file, a file with a wrong extension, and modify a stored document; check that each is detected. | p.5 | EICAR test file | MIT-06 |

Mapping to existing requirements: ITR-DOC-* and ITR-AI-* extend FR-VER-02, FR-VER-03, FR-VER-06, FR-VER-07, NFR-013 and F-04, F-05, F-23. ITR-AVL-* extend FR-RSA-01 – 03, NFR-011 and NFR-016 (proposed). ITR-NET-* extend NFR-001, NFR-002, NFR-015 and FR-ADM-01. **No existing FR, NFR or story is changed by these additions;** where an ITR would change one, a conflict is recorded instead (Appendix A.2, INC-18 – INC-29).

### 2.2 Non-functional requirements

| ID | Category | Requirement | Status |
|---|---|---|---|
| NFR-001 | Security | HTTPS/TLS for all app and admin traffic, including WebSocket (SRS adds WebSocket); plain HTTP refused | Confirmed |
| NFR-002 | Security | Every endpoint protected by JWT and RBAC; missing token or wrong role refused | Confirmed |
| NFR-003 | Security | Passwords stored only as bcrypt hashes; never logged | Confirmed |
| NFR-004 | Security | Server-side validation on every endpoint; parameterized SQL only | Confirmed |
| NFR-005 | Privacy | Exact location only to the assigned mechanic during an active request; never in notifications | Confirmed |
| NFR-006 | Privacy | Data minimisation; consent at registration; each stored field maps to a feature (Law No. 151 of 2020 referenced by the documents) | Confirmed; legal interpretation to verify (Section 8.4) |
| NFR-007 | Accessibility | WCAG 2.1/2.2 contrast; respects phone text size; screen-reader labels on all controls | Confirmed (mobile); admin panel coverage not stated (GAP-23) |
| NFR-008 | Usability | Emergency in one tap + one confirmation; large, high-contrast targets; confirmation before every request submission | Confirmed – see INC-09 (vehicle gate on emergency) |
| NFR-009 | Usability | Mechanic screens: clear icons, large Accept/Decline, minimal text | Confirmed |
| NFR-010 | Localisation | Arabic and English, full RTL checked from first prototype | Confirmed |
| NFR-011 | Reliability | Socket.IO auto-reconnect; FCM push and status refresh as fallback | Confirmed |
| NFR-012 | Platform | Android build tested on several devices and screen sizes; single Flutter codebase | Confirmed |
| NFR-013 | Security | Mechanic documents in access-controlled storage; non-admin requests refused | Confirmed |
| NFR-014 | Fairness | Ranking uses only distance, rating and expertise; criteria explained to users | Confirmed – explanation screen not defined (GAP-21) |
| NFR-015 | Operations | Separate dev and production environments; automated DB backups; server error and activity logging; GitHub branches and pull requests | Confirmed |
| NFR-016 | Performance | SRS proposes: matching ≤ 3 s; ordinary API ≤ 2 s for 95 % of requests; status change visible ≤ 5 s; ≥ 100 concurrent users in load testing. US says these are Not Specified (RC-16) | **Proposed – requires supervisor approval** (INC-10) |

**[IT] Relation to NFR-016 and NFR-011.** IT adds measurement tools (k6, Prometheus, Grafana) and availability metrics (ITR-AVL-06) but no numeric targets. NFR-016 remains proposed. The IT availability experiments compare scenarios against each other; they do not by themselves approve the NFR-016 numbers.

### 2.3 Technical constraints [Confirmed – SRS 2.5, 2.4, 3.5]

1. Three-tier client–server architecture: Flutter mobile app (MVVM) and web admin panel; Node.js (Express) REST API with Repository, Observer and Strategy patterns and Socket.IO; PostgreSQL.
2. Files in cloud file storage; the database stores only references.
3. HTTPS/TLS everywhere; bcrypt; JWT + RBAC enforced in the API, not only in the UI.
4. Exactly one role per user (customer, mechanic or admin).
5. Arabic (full RTL) and English; WCAG 2.1/2.2.
6. Only free tiers of Google Maps Platform, FCM and cloud hosting; map and notification logic isolated so the provider can be replaced (MVR Risk T5).
7. Android and Greater Cairo / Giza first.
8. Spare-parts catalogue is a curated sample for a few popular models; mechanic data used to tune matching is simulated (MVR Risks T1, T6).
9. Vehicle data entered by the user; no registry integration.
10. Navigation pattern (tab bars, admin sidebar) is a proposal pending Figma confirmation (IA-01).
11. Testing tools named in SRS 3.5.3: Jest and Supertest (backend), Flutter testing framework (app).
12. Version control: Git, shared GitHub repository, branches and pull requests.

13. **[IT]** Infrastructure and security tools named by IT (see 2.1A for the full list): firewall pfSense or OPNsense; VPN WireGuard or IPsec; reverse proxy / load balancer NGINX or HAProxy (NGINX for the availability lab); IDS Suricata and SIEM Wazuh or ELK *(diagram)*; Docker and Docker Compose; Prometheus and Grafana; k6 and slowhttptest; Kali Linux with Nmap, Hydra, Ettercap or Bettercap, hping3 or slowloris; ClamAV; OCR with Tesseract or EasyOCR; OpenCV; perceptual hashing; InsightFace or DeepFace; ELA with a small CNN or Random Forest; SHA-256; AES-256; optional Cowrie honeypot.
14. **[IT]** DoS and attack experiments run only in the local lab; cloud only for demonstration (ITR-AVL-07, ITR-RVB-03).
15. **[IT]** Only synthetic or consented identity documents in development and testing (ITR-AI-09).
16. **[IT] Implied, not named:** the OCR, OpenCV, face-matching and ML libraries named by IT are normally used from **Python**, a runtime not in the confirmed stack (Node.js backend). Adding a Python runtime for the isolated verification service is implied by IT but **not approved** (TD-18).

**Not specified by any document (must not be assumed):** cloud hosting provider; cloud file storage provider (FS F-23 says "Not Specified"); admin panel web framework; Flutter state-management library; ORM or query library; Socket.IO scaling approach; CI/CD tooling; logging/monitoring tooling; secret management; email/SMS provider (none is mentioned anywhere, which matters for RC-01 and RC-02). See Section 9.2.

**[IT] Update:** monitoring and logging tooling is now partly specified by IT (Prometheus, Grafana, Suricata, Wazuh or ELK). The Socket.IO scaling approach is now urgent because IT requires three API replicas (INC-24, TD-07). The production network (how the five zones map onto cloud hosting) is not specified (TD-01, OQ-25).

### 2.4 Business rules [Confirmed unless marked]

| ID | Rule | Source |
|---|---|---|
| BR-01 | Each account holds exactly one role; the role decides interface and permissions. | US 2, SRS 2.5 |
| BR-02 | The login identifier is unique. | FS F-01 |
| BR-03 | Registration cannot complete until the consent notice is accepted. | US-006, FR-PRIV-01 |
| BR-04 | Login errors never reveal whether the identifier or the password was wrong. | US-003, FR-AUTH-03 |
| BR-05 | Users edit only their own profile; role, verification status and rating are never user-editable. | FR-AUTH-05 |
| BR-06 | A new mechanic starts Pending. Pending and Rejected mechanics never appear in matching and cannot reach job features (M-03 – M-07). | FR-VER-01, IA 4.4 |
| BR-07 | Only admins change verification status. Reject requires a reason. | FR-VER-06 |
| BR-08 | Verification is shown as "documents reviewed by admin", never as a guarantee. | FR-VER-07 |
| BR-09 | Mechanic documents are readable only by admins and only in the verification flow (A-04). | FR-VER-03, FR-ADM-02 |
| BR-10 | A customer needs at least one vehicle before C-02, C-12 or C-13 (vehicle gate). | IA 4.4, FR-VEH-01 – see INC-09 |
| BR-11 | A vehicle linked to an active request cannot be removed. | FR-VEH-02 |
| BR-12 | Every request submission is confirmed first. | FR-REQ-02, NFR-008 |
| BR-13 | Matching keeps only Verified, available mechanics whose expertise includes the requested service type and who are within the radius (Haversine). | FR-MAT-01, 02 |
| BR-14 | Routine ranking: weighted score of normalised distance, average rating and expertise match, descending. Emergency: nearest-first. Ranking rule is a swappable strategy. | FR-MAT-03, 04, FR-RSA-02 |
| BR-15 | No mechanic is favoured for payment or personal characteristics; criteria are explained to users. | NFR-014 |
| BR-16 | One assigned mechanic per request. Only the offered mechanic can accept an offer. | FS F-09 |
| BR-17 | Before acceptance a mechanic sees service type, vehicle, description, photos and distance only. | FR-REQ-06, FR-PRIV-02 |
| BR-18 | After acceptance only the assigned mechanic sees the exact location; after Completed it is hidden. | FR-PRIV-02 |
| BR-19 | Chat, parts ordering from a job and exact location unlock only after acceptance (acceptance gate). | IA 4.4, FS F-09 |
| BR-20 | Only the assigned mechanic changes status; order Accepted → On the way → In progress → Completed; forward only; every change time-stamped. | FR-TRK-01 |
| BR-21 | Completed adds the request to the vehicle service record and the mechanic's completed count, and prompts rating. | FR-TRK-01, F-17 |
| BR-22 | Only the customer of a Completed request rates the assigned mechanic, once per request. | FR-RAT-01 |
| BR-23 | Mechanics cannot edit or delete reviews. | FR-RAT-02 |
| BR-24 | Reports are visible only to admins; the reporter's identity is not shown to the reported mechanic. | FS F-16, FR-RAT-03 |
| BR-25 | Notifications contain no sensitive data (exact location, documents). | FR-NOT-01 |
| BR-26 | Parts results are always filtered by vehicle compatibility; order requests link to a request the user owns or is assigned to. | FS F-11, FR-PRT-02 |
| BR-27 | Mechanics with location permission denied cannot be set as available. | FS F-06, SRS 2.7 |
| BR-28 | Every admin action is saved and logged. | FR-ADM-03, FS F-05, F-19 |
| BR-29 | Admin screens are web-only and refuse non-admin tokens; mobile screens refuse admin tokens. | IA 4.4 |
| BR-30 | A notification tapped while logged out opens G-05 first, then the target only if it belongs to the user. | IA 4.2 |
| BR-31 | **[IT]** AI verification is advisory: M11 produces findings only; it never approves, rejects or changes verification status. | ITR-AI-01, FR-VER-06 |
| BR-32 | **[IT]** No uploaded file is parsed, displayed or processed until it has passed malware scanning and magic-byte, size and dimension validation (order: INC-18). | ITR-DOC-01, 02 |
| BR-33 | **[IT]** Each stored document has a SHA-256 record in an append-only store; every access recomputes and compares the hash; a mismatch blocks access and raises an alert. | ITR-DOC-03 |
| BR-34 | **[IT]** Documents are stored only encrypted (AES-256) in the Storage zone; the key is stored away from the files; only the verification service reaches the Storage zone. | ITR-DOC-04, ITR-NET-06 |
| BR-35 | **[IT]** Every document open, download and delete is logged to the SIEM with actor, time, document and source IP. | ITR-DOC-05 |
| BR-36 | **[IT]** Management interfaces (firewall, SIEM, dashboards, servers) are reachable only through the VPN. Whether the admin web panel is also VPN-only is open (OQ-23, INC-21). | ITR-NET-04 |
| BR-37 | **[IT]** Availability is computed from legitimate requests only; attack requests rejected with HTTP 429 are reported separately. | ITR-AVL-06 |
| BR-38 | **[IT]** Attack simulations and DoS experiments run only in the isolated local lab against project-owned systems. | ITR-RVB-03, ITR-AVL-07 |

### 2.5 Known assumptions

**Assumptions stated in the input documents [Confirmed as assumptions – SRS 2.7]:** users have an Android smartphone with GPS, camera and internet; users grant permissions when first needed; mechanics can photograph their documents; admin document review is the only verification step; admin accounts are created by the team (method open, RC-11); Google Maps, FCM and cloud storage remain available on free tiers; enough users can be recruited for interviews and usability tests.

**Decisions already made in the companion documents that still need team confirmation [FS 8.2, SRS C.2]:** (1) statuses Submitted and Awaiting acceptance; (2) the RequestOffer record; (3) mechanics see distance only until they accept; (4) the navigation pattern; (5) a Rejected verification status.

**Assumptions introduced by this plan (all require approval):** see ASM-01 – ASM-12 in Section 9.3 (ASM-09 – ASM-12 were added with the IT integration).

---

## 3. System Architecture Planning

### 3.0 Four architecture views [IT]

The IT document adds infrastructure that must not be confused with the application design or with the final deployment. This plan therefore keeps four separate views. **Each view answers a different question; a decision in one view does not decide another.**

| View | Question it answers | Where | Status |
|---|---|---|---|
| **A. Logical system architecture** | Which software modules exist and how they talk (M1 – M11) | 3.1 – 3.7 (v1) plus M11 in 3.9 | Confirmed stack (SRS) + PRO-01; M11 added from IT |
| **B. Network security architecture** | Which zones exist, what runs in each, which flows the firewall allows | 3.8 | Required by IT (ITR-NET-*); rule matrix is PRO-13 |
| **C. Local testing architecture** | What the team builds on its own machine(s) to run network tests, Red vs Blue and DoS experiments | 3.10 | Required by IT (ITR-AVL-03, ITR-AVL-07, ITR-RVB-*) |
| **D. Future production deployment architecture** | How Fenak is hosted for real users | 3.11 | **Not decided** (TD-01, OQ-25); must not be inferred from view C |

> **Rule:** the Docker Compose environment of view C (one machine, three API replicas, one shared PostgreSQL, Prometheus, Grafana, k6, slowhttptest) is an **experiment environment**. It is not the production infrastructure, and its settings (replica count, limits) are not production values until approved.


### 3.1 What is decided and what is not

The input documents already fix the main technology choices (SRS 2.1, 2.4, 2.5, 3.5). This plan treats them as **[Confirmed]** and does not add any other technology.

| Layer | Confirmed by the documents | Not specified – must be decided (Section 9.2) |
|---|---|---|
| Mobile client | Flutter (Dart), MVVM, Android first, one app showing the customer or mechanic interface by role; Observer pattern for live status | State-management library; local storage library for offline queue; secure-storage library; minimum Android version; app distribution channel |
| Admin client | Web application for desktop Chrome, Edge, Firefox | Web framework; hosting; token storage approach (affects CSRF/XSS, see `Security_issues.md` TH-07) |
| Application tier | Node.js (Express) REST API, JSON over HTTPS; ten modules M1–M10; Repository, Observer and Strategy patterns; Socket.IO for status and chat, one channel per request; JWT, RBAC, bcrypt | Process model (single service vs several); ORM / query builder; job/queue mechanism for time-outs and notifications; Socket.IO scaling across instances |
| Data tier | PostgreSQL; 15-entity conceptual model; final ERD is an SP1 Week 12 deliverable | Physical schema; indexing; geospatial support (plain lat/lng vs a spatial extension); migration tooling |
| Files | Cloud file storage, access-controlled; DB keeps only references | Provider; access mechanism (signed URLs vs streaming through API); malware scanning |
| Integrations | Google Maps Platform (maps, geocoding, distance display); FCM (push, fallback); free tiers only; provider logic isolated | Exact Google APIs used and quota budget; directions hand-off to an external maps app (IA 4.3 "Not Specified") |
| Operations | Separate dev and production environments; automated DB backups; server error and activity logging; GitHub branches and PRs; cloud hosting | Hosting provider; staging environment; CI/CD; monitoring and alerting; backup retention and restore objectives |
| **[IT]** Network & security infrastructure | Five zones; one firewall (pfSense or OPNsense); VPN for Management (WireGuard or IPsec); reverse proxy / load balancer in the DMZ (NGINX or HAProxy); IDS Suricata and SIEM Wazuh or ELK in Monitoring; automatic IP blocking; optional Cowrie honeypot | Which alternative of each pair; virtualisation platform for the lab (TD-15); how zones map to production hosting (OQ-25); auto-block policy (OQ-29) |
| **[IT]** Availability (local lab) | Docker Compose on one machine; NGINX `limit_req`, `limit_conn`, `least_conn`; three API replicas; shared PostgreSQL; Prometheus + Grafana; k6; slowhttptest | Limit values and traffic levels (OQ-28); Socket.IO behaviour with replicas (INC-24, TD-07) |
| **[IT]** AI document verification service (M11) | Isolated service in its own VLAN; OCR (Tesseract or EasyOCR); OpenCV; perceptual hashing; InsightFace or DeepFace; ELA + small CNN or Random Forest; ClamAV; SHA-256; AES-256 | Runtime (Python implied, TD-18); API between M11 and the backend (TD-19); key management (TD-16); thresholds (GAP-32) |

### 3.2 Proposed high-level architecture [Proposed PRO-01 – requires approval]

A **modular monolith**: one Node.js/Express deployable whose code is split into the ten documented modules (M1–M10) plus the cross-cutting Notifications module and two integration adapters. Each module owns its routes, validation, business logic and repositories, and talks to other modules only through their public service interfaces. This keeps one deployment (fits the free-tier and team-size constraints) while preserving the module boundaries the documents define. Splitting into separate services is **not** proposed.

```mermaid
flowchart TB
  subgraph Clients
    APP["Flutter mobile app<br/>(customer + mechanic interfaces, MVVM)"]
    WEB["Web admin panel<br/>(desktop browser)"]
  end

  subgraph API["Node.js / Express application (modular monolith, PRO-01)"]
    GW["HTTP layer: TLS termination, auth middleware (JWT + RBAC),<br/>input validation, rate limiting (SEC), error handling"]
    RT["Real-time layer: Socket.IO<br/>(authenticated handshake, one room per request, PRO-07)"]
    M1["M1 Auth & Profile<br/>(+ consent, language)"]
    M2["M2 Vehicles"]
    M3["M3 Verification<br/>(+ expertise, availability)"]
    M4["M4 Requests & Booking<br/>(state machine, offers, jobs)"]
    M5["M5 Matching<br/>(Strategy: WeightedScore / NearestFirst)"]
    M6["M6 Roadside"]
    M7["M7 Parts"]
    M8["M8 Tracking & Chat"]
    M9["M9 Ratings, Reviews, Reports"]
    M10["M10 Admin"]
    NOTIF["Notifications (cross-cutting)<br/>FCM adapter (isolated, replaceable)"]
    MAPS["Maps adapter<br/>(geocoding; isolated, replaceable)"]
    FILES["File storage adapter<br/>(access-controlled)"]
    AUDIT["Audit / activity log (PRO-03)"]
  end

  DB[("PostgreSQL")]
  STORE[("Cloud file storage<br/>(provider not specified)")]
  FCM["Firebase Cloud Messaging"]
  GMP["Google Maps Platform"]

  APP -- "HTTPS JSON + JWT" --> GW
  WEB -- "HTTPS JSON + JWT (admin role)" --> GW
  APP <-- "WSS (Socket.IO)" --> RT
  GW --> M1 & M2 & M3 & M4 & M7 & M8 & M9 & M10
  M4 --> M5
  M6 --> M4
  M6 --> M5
  M4 --> RT
  M8 --> RT
  M1 & M2 & M3 & M4 & M7 & M8 & M9 & M10 --> DB
  M1 & M3 & M4 --> FILES --> STORE
  M3 & M4 & M6 & M8 & M9 --> NOTIF --> FCM
  M4 --> MAPS --> GMP
  APP -- "Maps SDK (map display, device GPS)" --> GMP
  M3 & M10 & M4 --> AUDIT --> DB
```

Notes on the diagram:

- The **mobile app renders maps** with the Google Maps SDK (C-03, C-12, M-05) and reads device GPS. **Geocoding of manual addresses** is shown through the backend Maps adapter; doing it on the device instead is also possible and is an open decision (OQ-16). Distances shown in lists come from M5's Haversine calculation, not from Google (FS F-22 step 5) **[Confirmed]**.
- The **audit log** is not one of the 15 entities but is required by FR-ADM-03, FS F-05 and F-19 (INC-07). PRO-03 proposes adding it.
- The HTTP layer items "rate limiting" and similar controls come from `Security_issues.md` and are proposals.
- **[IT]** The diagram shows the v1 logical view. The IT document adds **M11 Document Verification** as a separate, isolated service outside the Node.js monolith (it runs in its own network segment, ITR-AI-01). M3 calls M11 for document intake and review; M11 alone reaches the Storage zone. See 3.9. In the network view (3.8) the API runs as three replicas behind the edge in the DMZ; the database sits in the Internal zone.

**[v3] Decided architecture (10 Dec 2026).** The modular monolith stays (PRO-01 approved), now in TypeScript with Prisma (TD-05). Redis is added for the Socket.IO adapter, rate-limit counters, token revocation and BullMQ jobs; M11 is split into a document service and an AI worker (decision 3).

```mermaid
flowchart TB
  APP["Flutter app"] -->|HTTPS / WSS| NGX["NGINX reverse proxy (DMZ)<br/>TLS, rate limits, emergency zone"]
  ADM["React admin panel"] -->|WireGuard VPN + MFA| NGX
  NGX --> API["Node.js / Express API x3 (TypeScript, Prisma)<br/>M1–M10, Socket.IO"]
  API <--> REDIS[("Redis<br/>Socket.IO adapter, rate limits,<br/>revocation, BullMQ")]
  API --> PG[("PostgreSQL<br/>17 entities")]
  API -->|mTLS| DOCS["Document service (AI / Verification zone)<br/>ClamAV, SHA-256, AES-256-GCM, streaming, access log"]
  DOCS -->|jobs| AIW["AI worker<br/>OCR, ID rules, HMAC + pHash, quality,<br/>face match, ELA + Random Forest"]
  DOCS --> STORE[("Storage zone: Garage<br/>encrypted documents and selfies")]
  DOCS --> KMS["OpenBao (Management)<br/>document keys"]
  API --> GEN[("General file storage<br/>profile and request photos")]
  API --> FB["Firebase Auth + FCM"]
  API --> GMP["Google Maps Platform"]
  CA["step-ca (Management)"] -. certificates .-> API & DOCS
  API & DOCS & NGX -. logs and metrics .-> MON["Monitoring: Wazuh + Prometheus / Grafana"]
```

### 3.3 Main components and responsibilities

| Component | Responsibilities | Documented basis |
|---|---|---|
| Flutter app – shared shell | Language choice (G-01), consent (G-03), register/login (G-04, G-05), secure token storage, role gate routing (C-01 / M-03 / M-01), connection banner, offline action queue, FCM token registration, deep-link routing | IA 2, 4, 6; FS F-01, F-14, F-21 |
| Flutter app – customer interface | C-01 – C-18; vehicle gate; request creation and confirmation; matching results; tracking (Observer); chat; parts; rating; report | IA 3.2 |
| Flutter app – mechanic interface | M-01 – M-10; verification gate; availability switch and location reporting; jobs dashboard; accept/decline; status buttons; chat; parts for job | IA 3.3 |
| Web admin panel | A-01 – A-07; verification queue and review with checklist; users list/search/details; reports list; confirmation dialogs | IA 3.4 |
| Auth middleware | Verify JWT signature, expiry and role on every protected route and socket; deny by default | NFR-002, FR-AUTH-03 |
| Ownership / assignment guard | For every read and write, check the caller owns the record or is the request's assigned/offered mechanic | FS F-20 "enforced in the API by role and by request assignment" |
| Request state machine (M4) | Single authority for status transitions; enforces allowed transitions and actors; time-stamps changes; emits events | FR-TRK-01, FS 2.3 |
| Matching engine (M5) | Filter → distance → rank → return; strategy selection by request type | FR-MAT-01 – 04, FR-RSA-02 |
| Real-time hub | Authenticated Socket.IO connections; one room per request; emits status and chat events; reconnect support | FR-TRK-02, 03, NFR-011, SRS 3.5.4 |
| Notification service | Maps domain events to FCM messages in the recipient's language; strips sensitive data; removes invalid tokens | FS F-14, FR-NOT-01, 02 |
| Maps adapter | Geocoding of manual addresses; isolated so the provider can be replaced; respects free-tier quota | FS F-22, SRS 2.5(6) |
| File storage adapter | Uploads, reference creation, access control by file category (documents admin-only) | FS F-23, NFR-013 |
| Audit/activity logging | Admin actions, verification decisions, account actions, server errors | NFR-015, FR-ADM-03 |
| **[IT]** Firewall | Only path between zones; default-deny inter-zone rules (PRO-13); VPN termination for Management; logs to Monitoring; executes automatic IP blocks requested by Monitoring | ITR-NET-04, 07, 08 |
| **[IT]** Edge (reverse proxy / load balancer) | Only public entry; TLS termination; per-IP request limiting; per-IP connection limiting; least-connections balancing over API replicas; health checks; forwards client IP to the API in a trusted header | ITR-NET-02, ITR-AVL-02 |
| **[IT]** M11 Document Verification service | Malware scan, magic-byte/size/dimension validation, AI checks, SHA-256 record, AES-256 encryption, storage and retrieval of documents; integrity check on every access; advisory findings for A-04 | ITR-AI-*, ITR-DOC-* |
| **[IT]** Hash record store | Append-only SHA-256 records per document, kept separate from the files | ITR-DOC-03 |
| **[IT]** Key store | AES-256 keys stored away from the encrypted files; mechanism open (TD-16) | ITR-DOC-04 |
| **[IT]** IDS (Suricata) and SIEM (Wazuh or ELK) | Collect logs from all zones; detect scans, brute force, floods, abnormal document access; raise alerts; request automatic IP blocking | ITR-NET-05, 08, ITR-DOC-05, 06 |
| **[IT]** Metrics (Prometheus + Grafana) | Collect and display latency, error rate, availability, CPU, memory, connections for experiments and operations | ITR-AVL-03, 06 |

### 3.4 Relationships between components (module dependency rules) [Proposed PRO-01]

```mermaid
flowchart LR
  M1["M1 Auth"] --> |identity, role| ALL(("all modules"))
  M2["M2 Vehicles"] --> M4["M4 Requests"]
  M2 --> M7["M7 Parts"]
  M3["M3 Verification"] --> M5["M5 Matching"]
  M9["M9 Ratings"] --> |avg_rating| M5
  M4 --> |run matching| M5
  M6["M6 Roadside"] --> |create Emergency request| M4
  M6 --> |NearestFirstStrategy| M5
  M4 --> |status events| M8["M8 Tracking/Chat"]
  M4 --> |Completed| M9
  M4 --> |Completed| M2
  M7 --> |link order to request| M4
  M10["M10 Admin"] --> M3
  M10 --> M1
  M10 --> M9
  M3 & M4 & M8 & M9 --> N["Notifications"]
```

Rules: (1) no module reads another module's tables directly; it calls that module's service (Repository pattern per module); (2) M5 is read-only over mechanic data and has no side effects other than returning a ranked list; (3) only M4 changes `ServiceRequest.status`; (4) only M3 (via an admin action from M10) changes `verification_status`; (5) only M9 changes `avg_rating`.

### 3.5 Data flow between major modules

**A. Routine request (core chain US-008 → US-016 → US-024 → US-025 → US-019 → US-020 → US-034 → US-039):**

```mermaid
sequenceDiagram
  autonumber
  actor C as Customer app
  participant API as API (M4)
  participant MAT as M5 Matching
  participant N as Notifications/FCM
  participant RT as Socket.IO
  actor K as Mechanic app
  C->>API: Create request (service type, vehicle, location, time, description, photo refs) after C-04 confirm
  API->>API: Validate, save status=Submitted
  API->>MAT: Run WeightedScoreStrategy(request)
  MAT-->>API: Ranked mechanics (id, name, photo, badge, rating, distance, expertise)
  API-->>C: Results (C-05)
  C->>API: Choose mechanic / accept best match
  API->>API: Create RequestOffer(Pending), status=Awaiting acceptance
  API->>N: "New request" push to mechanic (no exact location)
  N-->>K: Push → M-04 (distance only)
  K->>API: Accept
  API->>API: Atomic: offer=Accepted, assigned_mechanic_id, status=Accepted
  API->>RT: Emit status to request room
  RT-->>C: Live update (C-08) / FCM if closed
  K->>API: On the way → In progress → Completed (forward only)
  API->>RT: Emit each change; FCM fallback
  API->>API: On Completed: completed_count+1, vehicle service record, hide location
  C->>API: Rate (once)
  API->>API: Store Review, recompute avg_rating (used by later matching)
```

**B. Emergency (US-027 → US-028 → US-029 → US-034):** C-01 → C-12 (one confirmation, auto GPS) → request type Emergency saved → M5 NearestFirstStrategy → alerts the **3 nearest eligible mechanics who opted in to Roadside emergency at the same time** (RC-09, decided) → first valid acceptance assigns in one atomic step, others see "Taken by another mechanic" → no acceptance in 90 s: next 3 at 10 km, then 20 km, then official emergency numbers and "Keep searching" → same lifecycle as A. **[v3]** No weighted score is used for emergencies.

**C. Mechanic trust chain (US-002 → US-011 → US-014 → US-024):** register (Pending) → M-02 upload (files to storage, references to MechanicDocument) → A-03 queue → A-04 approve/reject (audit log, push) → Verified mechanics become eligible in M5.

**D. Parts chain (US-008 → US-030 → US-031):** C-13 / M-07 list parts filtered by vehicle compatibility → C-14 → "Order for this request" (only with an Accepted/active request the user owns or is assigned to) → PartOrderRequest visible to both parties. Nothing happens after creation because fulfilment is **RC-07**.

**E. Location data flow (privacy-critical):**

| Data | Captured | Stored on | Visible to | Hidden when |
|---|---|---|---|---|
| Customer request location (lat, lng, address) | C-03 / C-12 | ServiceRequest | Assigned mechanic (M-05) after acceptance, the customer | Completed (FR-PRIV-02); retention after that **RC-15** |
| Distance customer–mechanic | Computed by M5 | Not stored (proposed) | Offered mechanic before acceptance (M-04), customer (C-05, C-06) | – |
| Mechanic current location | Device GPS while available (INC-14) | MechanicProfile.current_location | M5 only (proposed); customer sees distance only; live map on C-08 is **IA-04** | When unavailable (proposed GAP-12) |

### 3.6 External services and integrations

| Service | Used for | Features | Failure behaviour required by the documents | Constraints |
|---|---|---|---|---|
| Google Maps Platform | Map display with draggable pin (C-03, C-12), read-only map (M-05), geocoding of manual addresses, distance display | F-07, F-08, F-10, F-22 | Weak signal → pin adjustment or manual address; retry when connection returns; quota reached → map display degraded (beyond that Not Specified) | Free tier only; provider isolated (MVR Risk T5) |
| Firebase Cloud Messaging | Push for defined events; fallback when Socket.IO drops | F-14 and users F-04, F-05, F-09, F-10, F-12, F-13 | Permission denied → in-app updates only; invalid/expired token removed and refreshed at next login | Free tier; isolated; no sensitive data in payload |
| Cloud file storage | Mechanic documents (admin-only), profile photos, service photos | F-02, F-04, F-05, F-07, F-10, F-23 | Upload failure → retry; record never saved with a broken reference; documents fail to load on A-04 → retry, no decision possible | Provider Not Specified; access-controlled |
| Socket.IO (library, part of backend) | Live status and chat | F-12, F-13 | Auto-reconnect; FCM fallback; refresh on reconnect (MVR Risk T3) | TLS (NFR-001) |
| Device services | GPS, camera/gallery, secure storage, notifications permission | F-06, F-07, F-10, F-14, F-22 | Location denied → manual address (customer) / cannot be available (mechanic) | Android first |

No integration exists with: payment gateways, SMS/OTP providers, email providers, vehicle registries, IoT devices, parts suppliers. RC-01 (OTP) and RC-02 (password reset) may require an SMS or email provider; none is approved.

**[IT] Internal infrastructure services (project-operated, not external SaaS):** firewall, VPN, edge proxy, IDS, SIEM, Prometheus, Grafana, ClamAV, M11 and its models. They are internal components, so their failure modes are covered in 3.8 – 3.10 and `Test_scenarios.md` Sections 7 – 8. Two new external dependencies appear: **ClamAV signature updates** and **pretrained model downloads** (InsightFace or DeepFace). Both conflict with "no Internet" rules for isolated zones unless they come through a controlled update path (TD-20).

### 3.7 Important architectural considerations

1. **Authorization is the core risk.** Almost every feature is "own data only" or "assigned party only". The architecture must make the ownership/assignment check a reusable guard applied to every route and socket event, not ad-hoc code (see `Security_issues.md` SEC-03, SEC-04).
2. **Single state machine for ServiceRequest.** Transitions (including future cancellation and time-outs, RC-08) must be implemented in one place with atomic, conditional updates, because routine offers, emergency fan-out (RC-09), offline resends and real-time events can race (GAP-05, GAP-06). **[Proposed PRO-05]**
3. **Matching as a pure, swappable strategy.** FR-MAT-04 requires that weights and criteria change without touching other modules. The strategy interface should take a request and a candidate list and return an ordered list with scores, so the PoC (S1) can be reused unchanged in S6. Weight values, radius, default rating for unrated mechanics and result count are **RC-06** and must be configuration, not constants.
4. **Real-time with fallback.** Every status change must be persisted first, then emitted on the request's Socket.IO room, then pushed via FCM when the recipient is not connected; the client must re-fetch current state on reconnect (NFR-011). The server is the source of truth; the client never assumes a transition happened.
5. **Offline-tolerant writes need idempotency.** The documents require that requests, chat messages and status updates are "kept and resent when the connection returns". Without idempotency keys a resend can create a duplicate request or a duplicate emergency dispatch (GAP-06). **[Proposed PRO-06]**
6. **Provider isolation.** Map, notification and file-storage logic each sit behind an adapter (SRS 2.5(6)); business modules never call vendor SDKs directly.
7. **Privacy by construction.** Location fields are never serialised into responses for parties not entitled to them, never written into notification payloads, and never written into logs (NFR-005, BR-25).
8. **Free-tier budgets.** Geocoding and map loads should be minimised (for example, only geocode on manual address entry; do not call Google for list distances – those come from Haversine).
9. **Localisation at the source.** All user-facing strings, including notification text and server error messages, must exist in Arabic and English (FS F-21); server responses should return stable error codes that the app localises.
10. **Time handling.** Requested times, time-outs and "newest first" ordering depend on consistent time handling. Proposed: store UTC, display in Africa/Cairo (GAP-30). **[Proposed PRO-11]**
11. **Configuration over constants.** Radius, weights, result count, emergency fan-out N, time-outs, file limits and rate limits are all open questions and must be externally configurable so that answering an RC does not require a code change.
12. **[IT] Stateless API replicas.** Three replicas behind a least-connections balancer require that no request depends on in-memory state in one replica (sessions, rate counters, offline queues, Socket.IO rooms). REST is already stateless (JWT). **Socket.IO is not**: rooms and long-polling handshakes are per-process, so either sticky sessions or a shared adapter is needed, and least-connections balancing conflicts with stickiness (INC-24, TD-07). Until decided, availability experiments target the REST Roadside Assistance endpoints and treat real-time delivery as out of the experiment's measurement scope.
13. **[IT] Defence in depth for uploads.** Malware scan and magic-byte checks run before any parser (image decoder, OCR, PDF reader) touches the file, because parsing libraries are themselves an attack surface (Security TH-81).
14. **[IT] One authorised path to documents.** Every document read, including the admin's view on A-04, goes API → M11 → Storage, with hash verification and SIEM logging. No other component holds storage credentials or keys.
15. **[IT] Advisory AI.** M11 returns findings with a confidence and a short reason; the M3 decision endpoint ignores them except for display and logging. No code path turns a finding into a status change.
16. **[IT] Observability first.** Metrics and security logs must exist before experiments or Red vs Blue tests start, otherwise detection and recovery times cannot be measured.
17. **[IT] Two different meanings of "rate limiting".** Edge per-IP limits (ITR-AVL-02) protect capacity; application per-account limits (SEC-08) protect against abuse by authenticated users. Both are needed; neither replaces the other. Per-IP limits can block many legitimate users who share one public IP (mobile carrier NAT, GAP-37) and must not block emergency requests without an approved policy (INC-26).

### 3.8 Network security architecture [IT] (view B)

**Zones (ITR-NET-01 – 09).** All zones connect only to the firewall; every zone sends logs to Monitoring.

| Zone | Contents | Basic access rule (IT p.1) | Fenak components placed here |
|---|---|---|---|
| DMZ | Reverse proxy and the API/web behind it | Open to the Internet only through the proxy | Edge (NGINX or HAProxy); Node.js API replicas (M1 – M10, Socket.IO); admin web panel static files (OQ-23) |
| Internal | Database | No direct Internet; only the DMZ reaches it | PostgreSQL |
| Management | Admin devices | Access only through VPN | Admin workstations (VPN clients); management access to firewall, SIEM, Grafana, servers |
| Monitoring | SIEM and IDS | Receives logs; nobody from outside reaches it | Suricata (IDS), Wazuh or ELK (SIEM), Prometheus, Grafana (placement of the last two in Monitoring is proposed) |
| Storage | Encrypted documents | Only the verification service | Encrypted mechanic documents; hash record store (proposed placement, PRO-15); keys **not** here (ITR-DOC-04) |
| Verification segment *(own VLAN, ITR-AI-01)* | AI document verification service | Not listed among the five zones (INC-25) | M11 service, ClamAV, OCR/vision models |
| Honeypot VLAN *(optional)* | Fake SSH server | Isolated from real zones | Cowrie (REC-11) |

```mermaid
flowchart TB
  NET["Internet<br/>(customers, mechanics; Kali only in the lab)"]
  FW{{"Firewall<br/>pfSense or OPNsense<br/>default-deny between zones"}}
  subgraph DMZ["DMZ"]
    EDGE["Edge: NGINX or HAProxy<br/>TLS, limit_req, limit_conn, least_conn"]
    API["API replicas x3<br/>(Node.js M1–M10, Socket.IO)"]
  end
  subgraph INT["Internal"]
    DB[("PostgreSQL")]
  end
  subgraph MGT["Management (VPN only)"]
    ADM["Admin devices"]
  end
  subgraph VER["Verification segment (own VLAN)"]
    M11["M11 Document Verification<br/>ClamAV · magic bytes · AI · SHA-256 · AES-256"]
  end
  subgraph STO["Storage"]
    DOCS[("Encrypted documents")]
  end
  subgraph MON["Monitoring"]
    IDS["Suricata (IDS)"]
    SIEM["Wazuh or ELK (SIEM)"]
    MET["Prometheus + Grafana"]
  end
  HP["Honeypot VLAN (optional)<br/>Cowrie"]
  NET -->|"HTTPS only"| FW
  NET -->|"VPN (WireGuard or IPsec)"| FW
  FW --> EDGE --> API
  API -->|"PostgreSQL port only"| FW
  FW --> DB
  API -->|"internal API (PRO-14)"| FW
  FW --> M11
  M11 -->|"storage protocol only"| FW
  FW --> DOCS
  ADM -.->|"management UIs via VPN"| FW
  DMZ & INT & VER & STO & MGT -.->|"logs"| MON
  SIEM -.->|"block request (ITR-NET-08)"| FW
  HP -.->|"logs"| MON
```

**Inter-zone rule matrix [Proposed PRO-13 – requires approval].** Everything not listed is denied and logged. "IT" marks rules stated by the IT document; the rest are proposals derived from the documented features.

| # | From | To | Allowed traffic | Basis |
|---|---|---|---|---|
| R-01 | Internet | Edge (DMZ) | HTTPS (443); HTTP (80) only to redirect to HTTPS | IT (ITR-NET-02); NFR-001 |
| R-02 | Internet | Firewall VPN endpoint | VPN protocol only | IT (ITR-NET-04) |
| R-03 | Edge | API replicas (DMZ) | Application port; health checks | IT (ITR-AVL-02) |
| R-04 | API replicas | PostgreSQL (Internal) | Database port only | IT (ITR-NET-03) |
| R-05 | API replicas | M11 (Verification) | Authenticated internal API for upload, findings, document view | Proposed (PRO-14); needed by F-04, F-05 |
| R-06 | M11 | Storage | Storage protocol only | IT (ITR-NET-06) |
| R-07 | API replicas | Internet (allow-list) | FCM and Google Maps endpoints only | Proposed; needed by F-14, F-22 |
| R-08 | Management (VPN clients) | Firewall GUI, SIEM UI, Grafana, server administration | Management protocols | IT (ITR-NET-04) |
| R-09 | Management | Admin web panel | Through the edge like other clients, or VPN-only | **Open – OQ-23** |
| R-10 | All zones | Monitoring | Log and metric shipping only (one direction) | IT (ITR-NET-05) |
| R-11 | Monitoring | Firewall | Block-list update API for automatic IP blocking | IT diagram (ITR-NET-08); mechanism proposed |
| R-12 | M11, Monitoring | Update source | ClamAV signatures, IDS rules via a controlled mirror/proxy | Proposed (TD-20) |
| R-13 | Any zone except M11 | Storage | **Denied** and alerted | IT (ITR-NET-06, ITR-DOC-06) |
| R-14 | Internal, Storage, Verification | Internet | **Denied** | IT (ITR-NET-03) for Internal; proposed for the others |
| R-15 | DMZ | Management, Monitoring UIs | **Denied** | IT (ITR-NET-04, 05) |
| R-16 | Honeypot | Any real zone | **Denied** | IT diagram (ITR-NET-09) |
| R-17 | Management | PostgreSQL | Denied by default; break-glass with audit if approved | Proposed (OQ-10 family) |

### 3.9 M11 Document Verification service – logical design and data flow [IT]

**Responsibilities.** M11 receives every mechanic document from the API, validates and scans it, runs the AI checks, records its SHA-256 hash, encrypts it and stores it in the Storage zone. It returns **findings** (warnings, recommendations, extracted fields, confidence) to the API, which shows them on A-04. On every later access it decrypts the file, recomputes the hash, compares it with the append-only record, logs the access to the SIEM and returns the file only if the hashes match.

**Document journey (ITR-DOC-07, as written on IT p.5).** Upload → magic bytes → ClamAV → AI checks → SHA-256 → AES-256 encryption → Storage zone → every access logged and hash-compared. Two ordering questions are open: the request brief puts ClamAV before magic bytes and IT p.4 says ClamAV scans "before anything" (INC-18); IT p.4 says the hash is computed "at upload" but p.5 places it after AI (INC-19). PRO-15 proposes a resolution for approval.

```mermaid
sequenceDiagram
  autonumber
  actor K as Mechanic app (M-02)
  participant API as API (M3) – DMZ
  participant V as M11 Verification – own VLAN
  participant S as Storage zone
  participant L as SIEM – Monitoring
  actor A as Admin (A-04)
  K->>API: Upload document(s) over TLS (JWT, mechanic, Pending)
  API->>V: Forward file + metadata (R-05)
  V->>V: Size and dimension limits; magic bytes; ClamAV (order: INC-18)
  alt rejected
    V-->>L: Event: rejected (reason, uploader, source IP)
    V-->>API: Rejected (reason code)
    API-->>K: Localised error, retry (FS F-04)
  else accepted
    V->>V: AI checks: OCR (Arabic), national-ID rules, perceptual-hash duplicates, image quality, face match with selfie (INC-22), basic manipulation (ELA)
    V->>V: SHA-256 (timing: INC-19) → append-only hash record
    V->>S: Store AES-256-encrypted file (key held outside Storage)
    V-->>L: Event: stored (document id, hash id)
    V-->>API: Findings (warnings, confidence, extracted fields)
  end
  A->>API: Open mechanic on A-04 (admin JWT)
  API->>V: Request document (admin id, purpose = verification)
  V->>S: Read encrypted file
  V->>V: Decrypt; recompute SHA-256; compare
  V-->>L: Event: opened (who, when, which, IP) / mismatch alert
  V-->>API: File (only if hash matches) + findings
  API-->>A: Document + advisory findings; admin completes checklist and decides (FR-VER-06)
```

**Checks and what they produce (ITR-AI-02 – 07).**

| Check | Tool (IT) | Output to admin | Difficulty (IT p.4) | Notes |
|---|---|---|---|---|
| OCR of ID card / driving licence | Tesseract or EasyOCR (Arabic) | Extracted fields with confidence; "unreadable" warning | Easy | Field list depends on accepted document types (RC-04) |
| National ID consistency | Programmed rules over the 14 digits (birth date, governorate, gender) | Valid / inconsistent with reasons; mismatch with profile data | Easy | Rule set to be documented from an authoritative description (GAP-32) |
| Duplicate across accounts | Perceptual hashing | "Similar document already submitted by another account" with link for admin | Easy | Needs a store of perceptual hashes per document (7.7) |
| Image quality | OpenCV (blur, glare, incomplete crop) | Quality warnings; suggestion to request re-upload | Easy | Re-upload flow depends on RC-04 resubmission |
| Face match ID ↔ selfie | InsightFace or DeepFace pretrained | Match score and warning below threshold | Medium | **Selfie capture is not in the IA/US (INC-22)**; biometric data (Security L-13) |
| Basic manipulation | ELA + small CNN or Random Forest | "Possible editing" warning with heat-map | Medium | Advanced forgery and deepfakes out of scope (ITR-AI-08) |

**Security boundaries.** M11 has no Internet access (models and signatures arrive through the controlled update path, TD-20); it accepts calls only from the API replicas (R-05); it alone holds storage credentials and access to keys (BR-34); it never writes to PostgreSQL directly (proposed – findings are returned to the API, which stores them with the mechanic profile).

**Admin review workflow (extends F-05, US-014, US-015).** A-03 queue → A-04 shows documents **and** an "Assistant findings" panel (new UI element, GAP-43) → admin completes the RC-04 checklist → Approve or Reject (reason required) → decision, checklist and the findings shown at decision time are written to the audit log (SEC-20). Findings never pre-select a decision. If M11 is unavailable, A-04 shows "assistant unavailable"; whether the admin may still decide without findings is open (OQ-30 family, test TC-AIV-017).

### 3.10 Local testing architecture [IT] (view C)

> **[v3] Lab sizing decided (decision 7).** One 32 GB Proxmox host. LXC containers: NGINX 0.5 GB, API 1.5 GB, Redis 0.25 GB, PostgreSQL 1 GB, document service + ClamAV 2 GB, Garage 0.5 GB, OpenBao + step-ca + update host 1 GB. VMs: OPNsense + Suricata 3 GB, AI worker 6 GB, Monitoring (Wazuh with 2 GB indexer heap + Prometheus/Grafana) 6.5 GB, two headless Kali 1.5 GB each, optional honeypot 0.5 GB; Proxmox 2 GB. Peak ≈ 22–26 GB when scenarios run in stages. The availability lab (Lab A) runs in Docker Compose on a laptop with the seeded test-account pool (decision 5).

Two lab environments are described by IT. They may run on the same physical machine, but they serve different experiments and must be documented separately.

**Lab N – Network security lab (ITR-NET-*, ITR-RVB-*).** Virtual machines or containers on separate virtual networks, one per zone, connected only through a virtual firewall (pfSense or OPNsense). WireGuard or IPsec on the firewall for Management. Suricata and Wazuh or ELK in Monitoring. A Kali VM in an "Internet/Attacker" segment; for ARP spoofing / MITM tests the Kali VM must also be attachable to a lab client segment, because ARP attacks only work inside one layer-2 segment (GAP-42). Optional Cowrie honeypot VLAN. Virtualisation platform not specified (TD-15). No bridge to the real home/university network during attacks (SEC-68).

**Lab A – Availability lab (ITR-AVL-*).** One machine running Docker Compose:

```mermaid
flowchart TB
  LEG["k6 – legitimate users<br/>(own container / IP)"]
  ATK["k6 HTTP flood · slowhttptest Slowloris<br/>(own container / IP)"]
  NG["NGINX edge<br/>limit_req · limit_conn · upstream least_conn"]
  R1["API replica 1"]
  R2["API replica 2"]
  R3["API replica 3"]
  PG[("PostgreSQL (shared)")]
  PM["Prometheus + Grafana<br/>availability, p95, errors, CPU, memory, connections"]
  LEG --> NG
  ATK --> NG
  NG --> R1 & R2 & R3
  R1 & R2 & R3 --> PG
  NG -.-> PM
  R1 & R2 & R3 -.-> PM
```

| Experiment (ITR-AVL-05) | API instances | NGINX protection | Attack | Duration |
|---|---|---|---|---|
| 1 Baseline | 1 | Off (plain proxy) | None | Equal for all three (IT example: 5 minutes – ASM-12) |
| 2 Unprotected attack | 1 | Off | HTTP flood (k6) and, in a separate run, Slowloris (slowhttptest) | Same |
| 3 Protected attack | 3 | `limit_req`, `limit_conn`, `least_conn` on | Same attack profile as 2 | Same |

Lab rules: external services (FCM, Google Maps) are replaced by test doubles so the experiment does not consume free-tier quota or depend on the Internet (ASM-11); the legitimate workload uses a pool of synthetic customer accounts so per-account limits (SEC-08, SEC-28) do not distort the result; the same seed data is restored before each run.

**Relation between the labs.** Lab A's NGINX corresponds to the edge in the DMZ of Lab N; Lab A does not include the firewall, VPN, M11 or Storage. Whether Lab A is deployed *inside* Lab N's DMZ (so that Suricata/SIEM also see the DoS) is a decision (OQ-28 family). The plan's default is: run the three availability experiments in Lab A for clean measurements, and repeat the protected scenario inside Lab N during Red vs Blue to measure detection and blocking times.

### 3.11 Future production deployment architecture (view D) – not decided

| Aspect | Local lab (view C) | Production (view D) |
|---|---|---|
| Purpose | Experiments and demonstrations under controlled attack | Serving real customers and mechanics |
| Hosting | Team machine(s) | Cloud hosting on free tier (SRS 2.5); provider TD-01 |
| Zones | Virtual networks + pfSense/OPNsense VM | Provider network constructs (virtual networks, security groups) or a virtual firewall appliance – **open (OQ-25)**; free-tier limits may not allow every zone (INC-23) |
| Edge | NGINX in a container | NGINX or HAProxy, or a managed load balancer – open |
| Replicas | Exactly three (IT) | Sized from load; three is not a production requirement |
| Database | One shared PostgreSQL container | Managed or self-hosted PostgreSQL with backups (NFR-015) |
| Documents | Storage zone container/VM with AES-256 files | "Cloud file storage" per FS F-23 vs dedicated Storage zone – **conflict INC-20** |
| Monitoring | Suricata, Wazuh or ELK, Prometheus, Grafana | Same tools if resources allow, or managed equivalents – open |
| DDoS | Single-source only, per-IP limits | Upstream CDN or scrubbing service recommended (REC-12, ITR-AVL-09) |
| Attacks | Allowed only here, only against project-owned systems | **Never** – no DoS or Red Team activity against production or cloud providers (ITR-AVL-07) |

### 3.12 Architecture decisions introduced by IT that need approval

OQ-21 (priority), OQ-22 (tool alternatives), OQ-23 (admin panel exposure), OQ-24 (selfie and national-ID collection), OQ-25 (production zones), OQ-26 (emergency requests under rate limiting), OQ-27 (Socket.IO with replicas), OQ-28 (limit values and experiment parameters), OQ-29 (auto-block policy), OQ-30 (admin decision when M11 unavailable; mechanic-facing quality feedback), OQ-31 (pipeline order and scope), TD-15 – TD-20, PRO-13 – PRO-20. Details in Section 9.

---

## 4. Module Breakdown

Each module below lists purpose, responsibilities, roles, features and sub-features, inputs and outputs, dependencies, business rules, related stories and implementation considerations. Screen IDs are from the IA.

### 4.1 M1 – User & Authentication (AUTH) (+ consent, language, profile)

| Field | Content |
|---|---|
| Purpose | Create accounts, authenticate every user, decide the interface by role, record consent, manage own profile and language. |
| Responsibilities | Registration (customer/mechanic); login with bcrypt comparison and JWT issue; role-based routing; log out; profile view/edit with photo upload; consent capture and versioning; language preference; device (FCM) token registration. |
| Roles | Guest, Customer, Mechanic (admin login is in M10 but shares the token mechanism). |
| Features / sub-features | **F-01** registration (role choice, validation, uniqueness, Pending profile for mechanics), login, token verification middleware, log out, password reset (**RC-02, G-06 – blocked**). **F-02** view/edit name, phone, photo. **F-20 (part)** consent notice and record (G-03), permission explanations. **F-21** language selection (G-01, C-17, M-10), RTL, text scaling, screen-reader labels. |
| Screens | G-01 – G-06, C-17, M-10 |
| Inputs | Role, name, phone, login identifier (**RC-01**), password, consent; profile edits; photo file; language. |
| Outputs | User (+ Consent, + MechanicProfile Pending for mechanics); signed JWT with user id, role, expiry; role-specific landing (C-01 / C-16 after registration, M-02 after mechanic registration, M-03 / M-01 on login). |
| Dependencies | F-23 (photo), F-14 (device token), F-04 (mechanic next step). |
| Business rules | BR-01 – BR-05, BR-29. |
| Related stories | US-001 – US-007; NFR-001 – NFR-004, NFR-006, NFR-007, NFR-010. |
| Implementation considerations | (1) Server-side validation for every field (FR-AUTH-02). (2) Generic login error (BR-04); identical response timing for unknown identifier vs wrong password is proposed (SEC). (3) No partial account on failure → wrap user + consent + mechanic profile creation in one transaction. (4) Token lifetime, refresh and session persistence are **RC-01**; design the middleware so lifetime is configuration. (5) Token stored in device secure storage (FS F-01 step 6). (6) Logout removes the token on the device (FR-AUTH-06); server-side revocation and FCM token removal are **GAP-03**. (7) If the phone number is the login identifier (RC-01), changing it in F-02 changes the login credential (GAP-31). (8) Consent wording and version are **RC-15**; store the accepted version. |

### 4.2 M2 – Vehicle Management (VEH)

| Field | Content |
|---|---|
| Purpose | Store the customer's vehicle(s) so requests and parts match the car; keep the per-vehicle service record. |
| Responsibilities | Add, edit, remove own vehicles; enforce the vehicle gate; provide vehicle data to M4, M6, M7; list completed requests per vehicle. |
| Roles | Customer. |
| Features / sub-features | **F-03** add (C-16), list (C-15), edit, remove (blocked while active request). **F-17 (vehicle side)** service record on C-15. |
| Screens | C-15, C-16, C-01 prompt, gates on C-02, C-12, C-13 |
| Inputs | Make, model, year (all required). Extra fields (plate, mileage) **RC-03**. |
| Outputs | Vehicle record; service record list (date, service type, mechanic name, newest first). |
| Dependencies | M1; consumed by M4 (F-07), M6 (F-10), M7 (F-11); fed by M4 on Completed. |
| Business rules | BR-10, BR-11; year must be within a valid range (range Not Specified – GAP); only Completed requests appear in the record. |
| Related stories | US-008, US-009, US-010. |
| Implementation considerations | (1) Whether more than one vehicle is allowed is **RC-03**, yet IA C-13 has a vehicle selector and C-15 a vehicle list (INC-05) – design for many, enforce a limit by configuration. (2) Make/model source list: free text vs a fixed list is not specified; the parts filter (F-11) only works reliably with a controlled list (OQ-17). (3) Editing a vehicle that has completed requests would silently change history unless the record keeps a snapshot (GAP-16). (4) "Active request" for removal must be defined (OQ-04). |

### 4.3 M3 – Mechanic Verification (VER) (+ expertise and availability)

| Field | Content |
|---|---|
| Purpose | Turn a registered mechanic into a Verified, matchable mechanic through admin document review; hold expertise, availability and current location. |
| Responsibilities | Document upload and storage; verification status lifecycle (Pending → Verified / Rejected); status display; expertise (service types) and availability; mechanic current location while available. |
| Roles | Mechanic (upload, view status, set expertise/availability); Admin (decision, via M10 UI). |
| Features / sub-features | **F-04** upload (M-02), status (M-01), job-feature lock. **F-05** queue (A-03, oldest first), review (A-04) with checklist (**RC-04**), approve, reject with required reason, push, audit. **F-06** expertise (M-08), availability switch (M-03, M-08), location capture. |
| Screens | M-01, M-02, M-03 (switch), M-08, A-03, A-04 |
| Inputs | Document files (types and limits **RC-04**); checklist results; decision; rejection reason; service types (≥1); availability; device location. |
| Outputs | MechanicDocument references; verification_status; rejection_reason; badge "documents reviewed by admin"; expertise; availability; current_location. |
| Dependencies | M1, F-23, F-14, M10 (admin UI), F-22 (location); consumed by M5. |
| Business rules | BR-06 – BR-09, BR-27; nothing submitted until all uploads succeed; documents fail to load on A-04 → no decision possible. |
| Related stories | US-002, US-011 – US-015; NFR-013. |
| Implementation considerations | (1) Document types, sizes, checklist, rejection reasons and resubmission are all **RC-04**; the data model needs a document type and a submission/review cycle once decided (GAP-10). (2) Availability model (switch vs schedule) and idle location capture are **RC-05**; INC-14 records the three slightly different wordings. (3) Location must be refreshed often enough for distance to be meaningful but within battery and privacy limits; frequency is not specified. (4) Mechanic location privacy is not described anywhere (GAP-12). (5) IA access matrix vs gate disagree on M-08/M-09 for Pending mechanics (INC-04). (6) Every decision is logged (BR-28) – needs the audit log (INC-07). |

**[IT] Changes to M3.** Document upload no longer writes directly to generic cloud storage: M3 forwards files to M11 (4.13), which runs the secure intake pipeline (4.14) and returns findings. The A-04 review adds an advisory findings panel. Verification decisions remain admin-only (FR-VER-06) and the badge wording stays "documents reviewed by admin" (FR-VER-07) – never "AI verified". If selfie and national-ID collection is approved (OQ-24), M-02 gains a selfie step, which changes US-011 and the IA; this is **not** done here (INC-22).

### 4.4 M4 – Service Request & Booking (REQ) (+ mechanic jobs)

| Field | Content |
|---|---|
| Purpose | Own the service request from creation to assignment, and the mechanic's job lists. |
| Responsibilities | Create routine requests (with photos and location); confirmation step; trigger matching; record customer's choice; create offers; accept/decline; decline/empty handling; request and job lists; the request state machine (shared with M8 for later statuses). |
| Roles | Customer, Mechanic (Verified), System. |
| Features / sub-features | **F-07** form (C-02), location (C-03), review/confirm (C-04), save Submitted, photos, offline resend. **F-09** choose / accept best match (C-05, C-07), offer, accept/decline (M-04), decline message and return to list. **F-18** jobs dashboard (M-03: Incoming, Active, Completed, emergencies marked), request details (M-04), active job (M-05). **F-12 (lists)** C-11 my requests. |
| Screens | C-01, C-02, C-03, C-04, C-05, C-07, C-11, M-03, M-04, M-05 |
| Inputs | Service type (list **RC-14**), vehicle, location (GPS / pin / geocoded address), requested time ("now" default or future, model **RC-12**), description, photos; chosen mechanic or best match; mechanic Accept/Decline. |
| Outputs | ServiceRequest (Submitted → Awaiting acceptance → Accepted); RequestPhoto; RequestOffer; ranked list for C-05; lists for C-11, M-03. |
| Dependencies | M2 (vehicle), M5 (matching), F-22, F-23, F-14, M8 (real-time), F-20. |
| Business rules | BR-12, BR-16, BR-17, BR-19; customers see only own requests (FR-REQ-08); mechanics see only requests sent or assigned to them (FR-REQ-09); an unavailable mechanic cannot accept an offer (FS F-09). |
| Related stories | US-016 – US-023. |
| Implementation considerations | (1) Statuses before acceptance were added by the FS (INC-03) – confirm. (2) No cancellation, time-out or re-matching exists (**RC-08**); without them a request can stay in Awaiting acceptance forever. (3) Whether a customer may send a new offer while one is pending, and how many active requests a customer or a mechanic may have, are not defined (OQ-02, OQ-03, GAP-05). (4) After a decline, is the old ranked list reused or matching re-run? (GAP-13). (5) Future-time requests: matching "only mechanics available at that time" cannot be implemented with a boolean availability (INC-11). (6) Offline resend needs idempotency (GAP-06). (7) Photos are visible to offered mechanics before acceptance (M-04) – they may reveal location via image content or EXIF metadata (GAP-11). |

### 4.5 M5 – Matching (MAT)

| Field | Content |
|---|---|
| Purpose | Filter and rank mechanics so customers see suitable, available, verified mechanics. |
| Responsibilities | Step 1 filter (Verified, available, expertise includes service type); Step 2 Haversine distance and radius; Step 3 rank (WeightedScoreStrategy routine / NearestFirstStrategy emergency); Step 4 return top results; supply mechanic profile data (C-06). |
| Roles | System (runs); Customer (views results and profiles). |
| Features / sub-features | **F-08** filter, distance, rank, return, strategy selection; mechanic profile content (FR-MAT-05); ranking explanation to users (NFR-014). |
| Screens | C-05, C-06 |
| Inputs | Request location, service type, request type (routine/emergency), requested time; mechanic status, availability, expertise, current_location, avg_rating. |
| Outputs | Ordered list: mechanic id, name, photo, badge, rating, distance, expertise (and score, internally). |
| Dependencies | M3 (eligibility data), M9 (ratings), F-22 (coordinates). |
| Business rules | BR-13 – BR-15; results visible only to the requesting customer; documents never shown on profiles. |
| Related stories | US-024, US-025, US-026, US-028. |
| Implementation considerations | (1) Radius, weights, unrated default and result count are **RC-06**; initial weights are to be tuned with a simulated Greater Cairo dataset and tester feedback (FS F-08). (2) Normalisation method for distance and the definition of "expertise match" (binary? partial?) are not defined (OQ-18). (3) Tie-breaking order is not defined (OQ-18). (4) Haversine on every eligible mechanic is fine for the prototype scale; a spatial pre-filter (bounding box) is a proposed optimisation, not a requirement. (5) Emergency service-type filtering is unclear (INC-09). (6) Stale mechanic locations (app closed) distort distance (RC-05, INC-14). (7) GPS spoofing by mechanics to rank higher is a fairness risk (GAP-20). |

### 4.6 M6 – Roadside Assistance (RSA)

| Field | Content |
|---|---|
| Purpose | Give a stranded customer a one-tap emergency request that reaches the nearest available verified mechanics and continues into a normal repair. |
| Responsibilities | Emergency button (C-01) and screen (C-12); auto GPS; optional note/photo; nearest-first dispatch to N mechanics; emergency marking on mechanic side; hand-over to the standard lifecycle. |
| Roles | Customer, Mechanic (Verified), System. |
| Features / sub-features | **F-10** one tap + one confirmation; weak GPS → C-03; NearestFirstStrategy; push and in-app alert marked Emergency; acceptance; lifecycle with chat and parts. |
| Screens | C-01, C-12, C-03, C-07, C-08, M-03, M-04, M-05 |
| Inputs | Confirmation; location (auto or adjusted); optional note, photo. |
| Outputs | ServiceRequest type Emergency; RequestOffers to nearest mechanics; assigned mechanic. |
| Dependencies | M2 (vehicle gate – INC-09), M4, M5, F-12, F-14, F-20, F-22. |
| Business rules | At most one tap + one confirmation (FR-RSA-01, NFR-008); nearest-first replaces weighted ranking; exact location visible only to the accepting mechanic. |
| Related stories | US-027, US-028, US-029. |
| Implementation considerations | (1) **RC-09** blocks dispatch: number alerted, simultaneous vs sequential, two acceptances. (2) Vehicle and service type for an emergency are undefined (INC-09). (3) No escalation when nobody accepts (GAP-14). (4) Service area for highway breakdowns (GAP-15). (5) Duplicate emergency from offline resend must not dispatch twice (GAP-06). (6) C-07 content assumes one chosen mechanic (INC-13). (7) Emergency types beyond "emergency roadside request" are **RC-14**. |

**[IT] Changes to M6.** The Roadside Assistance endpoints (emergency creation, nearest-first matching, emergency offer/accept, status reads) are the service whose availability is protected and measured by MIT-03 (4.16). The emergency flow's one tap + one confirmation (NFR-008) must not be broken by protection: a legitimate customer receiving HTTP 429 during an emergency is a failure (INC-26, OQ-26).

### 4.7 M7 – Spare-Parts Marketplace (PRT)

| Field | Content |
|---|---|
| Purpose | Let customers and assigned mechanics find parts compatible with the vehicle and submit an order request linked to a service request. |
| Responsibilities | Catalogue listing filtered by make/model/year; search within compatible parts; part details and compatibility; order request creation linked to a request; display order requests in request details. |
| Roles | Customer; Mechanic (assigned to the request). |
| Features / sub-features | **F-11** browse (C-13), search, details (C-14), order from active request (C-08 → C-14), mechanic parts for job (M-05 → M-07), browse without request (US-033). |
| Screens | C-13, C-14, C-08, M-05, M-07 |
| Inputs | Vehicle (selected or the job's), search text, chosen part, target request. |
| Outputs | Filtered part list; PartOrderRequest. |
| Dependencies | M2, M4 (Accepted request), F-12. |
| Business rules | BR-26; unassigned mechanics cannot order (US-031 AC2); no active request → app asks to attach to a request (stand-alone orders **RC-07**). |
| Related stories | US-030 – US-033. |
| Implementation considerations | (1) Everything after "order request created" – who fulfils, price, delivery, status, notifications – is **RC-07 / RC-10**; IA-08 asks for order status screens. Build only creation and display. (2) Catalogue is a curated sample; how it is loaded and maintained is RC-07 (ASM-07). (3) Compatibility model in the documents cannot represent make/model/year combinations (INC-06). (4) No seller role exists (INC-01). |

### 4.8 M8 – Tracking & Communication (TRK) (+ location privacy)

| Field | Content |
|---|---|
| Purpose | Keep both parties in sync on the request status, let them chat, and enforce location visibility rules. |
| Responsibilities | Status transitions after acceptance (On the way, In progress, Completed) by the assigned mechanic; real-time emit; FCM fallback; reconnect and refresh; four-step indicator; chat threads per request; location reveal/hide. |
| Roles | Mechanic (updates), Customer (views); both chat. |
| Features / sub-features | **F-12** status update (M-05), live tracking (C-08), lists (C-11, M-03), completion effects. **F-13** chat (C-09, M-06), history, offline queue, sent/failed state. **F-20 (location part)** reveal at Accepted, hide at Completed. |
| Screens | C-01 (active card), C-08, C-09, C-11, M-03, M-05, M-06 |
| Inputs | Next-status action; message text (types **RC-13**). |
| Outputs | New status with timestamp; Socket.IO events; FCM pushes; ChatMessage. |
| Dependencies | M4, Notifications, Socket.IO, M2 (service record), M9 (rating prompt). |
| Business rules | BR-18 – BR-21; chat only between the customer and the assigned mechanic, only after acceptance (FR-TRK-04); messages validated server-side. |
| Related stories | US-022, US-023, US-034, US-035, US-036, US-037. |
| Implementation considerations | (1) Status timestamps need storage not present in the entity list (INC-07). (2) Whether C-08 shows the mechanic's live position is **IA-04**. (3) Chat retention after completion and message types are **RC-13**; whether chat stays readable after Completed affects privacy. (4) Socket rooms must check membership on join, not only at connection (SEC). (5) Completed is set by the mechanic alone (GAP-08). |

### 4.9 Notifications (NOT, cross-cutting)

| Field | Content |
|---|---|
| Purpose | Inform users of events when the app is closed; act as fallback for live updates. |
| Responsibilities | Device token registration and refresh; event-to-message mapping; localisation; deep links; sensitive-data exclusion; invalid token clean-up. |
| Roles | All mobile users (admins receive none). |
| Features | **F-14**. |
| Events [Confirmed] | Mechanic: new request; emergency alert; verification approved; verification rejected. Customer: accepted; declined; each status change; new chat message; completed. Both: new chat message. |
| Deep links [Confirmed – IA 4.2] | new request/emergency → M-04; accepted/declined/status → C-08 (C-07 after a decline); chat → C-09 / M-06; completed → C-10 (if not yet rated); verification → M-03 / M-01; tapped while logged out → G-05 then target if it belongs to the user. |
| Dependencies | FCM, M1 (device token at login), all event-producing modules. |
| Related stories | US-038; NFR-011. |
| Implementation considerations | (1) Payloads carry IDs and localised text only – never exact location, document data or full addresses (BR-25). (2) Push for order events is Not Specified (FS F-11). (3) An in-app notification centre is **IA-06**. (4) Device token should be removed at logout (GAP-03). (5) "No response" / time-out notifications depend on RC-08. |

### 4.10 M9 – Rating & Review (RAT) (+ reports, service history)

| Field | Content |
|---|---|
| Purpose | Build mechanic reputation from completed jobs and let customers flag bad behaviour. |
| Responsibilities | Rating prompt on Completed; one review per request; average rating recomputation; read-only reviews on M-09; profile reviews on C-06; reports on a mechanic or a review; completed-services count. |
| Roles | Customer (rate, report), Mechanic (read own), Admin (reads reports, via M10). |
| Features / sub-features | **F-15** rate and review (C-10), average update, read-only for mechanics. **F-16** report (C-18), admin view (A-07). **F-17** mechanic history (C-06, M-09) and vehicle record (C-15, with M2). |
| Screens | C-06, C-10, C-15, C-18, M-09, A-07 |
| Inputs | Rating (scale **RC-11**, 1–5 assumed – ASM-03), optional text; report target and reason (list RC-11). |
| Outputs | Review; updated avg_rating; Report; completed_count. |
| Dependencies | M4/M8 (Completed), M5 (uses avg_rating), M10. |
| Business rules | BR-21 – BR-24; empty report reason blocked; duplicate reports Not Specified (GAP-18). |
| Related stories | US-010, US-026, US-039, US-040, US-041, US-045. |
| Implementation considerations | (1) Whether customers can edit their own review is **RC-11**. (2) Rating later from C-11 has no time limit (INC-15). (3) Mechanics cannot report reviews or customers (RC-11, GAP-19). (4) The rating directly changes ranking, so review integrity is a fairness and security concern (completion is mechanic-controlled, GAP-08). (5) Text reviews are user-generated content shown to others – output encoding is required (XSS in admin panel, SEC). |

### 4.11 M10 – Admin (ADM)

| Field | Content |
|---|---|
| Purpose | Platform operation from a desktop browser. |
| Responsibilities | Admin login; dashboard counts; verification queue and review UI (M3 logic); users list/search/filter; user details and account actions; reports list; audit logging. |
| Roles | Admin. |
| Features / sub-features | **F-19** A-01 login, A-02 dashboard, A-05 users, A-06 details and actions (**RC-11**), A-07 reports; **F-05** UI (A-03, A-04); **F-16** admin side. |
| Screens | A-01 – A-07 |
| Inputs | Admin credentials; search and filters; account actions; verification decisions. |
| Outputs | Lists and details; saved and logged actions. |
| Dependencies | M1 (JWT/RBAC), M3, M9, audit log. |
| Business rules | BR-07, BR-09, BR-28, BR-29; documents visible only in the verification flow. |
| Related stories | US-014, US-015, US-042 – US-045. |
| Implementation considerations | (1) Admin account creation is **RC-11** (SRS 2.7: created by the team) – ASM-02. (2) Account actions (suspend, reactivate, delete, edit) are Not Specified; their effect on active requests is unknown (GAP-09). (3) "New reports" on A-02 implies a report status that does not exist (GAP-18). (4) Admin data access scope (chat, location history) is not defined (GAP-27). (5) Admin authentication strength (MFA, session timeout) not defined (GAP-04). (6) Accessibility and language of the admin panel not stated (GAP-23). |

**[IT] Changes to M10.** Admin access may become VPN-only (OQ-23). Every document view on A-04 goes through M11 with hash verification and SIEM logging. Admin document access patterns feed SIEM alert rules (50 documents in 5 minutes; unusual hours) (ITR-DOC-06).

### 4.12 Integration modules

| Module | Purpose | Features | Key considerations |
|---|---|---|---|
| Maps & geolocation (F-22) | Device GPS, map display, draggable pin, geocoding, read-only map on M-05 | F-07, F-08, F-10 | Free tier; isolated adapter; accuracy hint when GPS weak; quota exhaustion behaviour Not Specified; directions via external app Not Specified (IA 4.3). |
| Cloud file storage (F-23) | Store documents, profile photos, service photos | F-02, F-04, F-05, F-07, F-10 | Provider Not Specified; documents admin-only; photos readable by the request's parties; no broken references; types/sizes RC-04; metadata stripping GAP-11. |
| Localisation & accessibility (F-21) | Arabic RTL / English, WCAG, scaling, screen readers | All mobile screens | Missing translation falls back to English and is logged as a defect (FS F-21). |
| Consent & privacy (F-20) | Consent, permission prompts, visibility rules | Cross-cutting | Enforced in the API (not only UI); RC-15 retention/deletion. |

### 4.13 M11 – AI Document Verification (VRF) [IT]

| Field | Content |
|---|---|
| Purpose | Assist the admin in reviewing mechanic documents by raising warnings and recommendations; operate as an isolated service; never decide (ITR-AI-01). |
| Responsibilities | Run AI checks (OCR incl. Arabic, national-ID rules, duplicate detection, image quality, face match, basic manipulation); produce findings with confidence and reasons; host the secure intake pipeline (4.14); serve documents to authorised admin requests with integrity verification. |
| Roles | System (service); Admin (consumer of findings on A-04); Mechanic (indirectly – uploads on M-02). |
| Features / sub-features | ITR-AI-02 OCR; ITR-AI-03 national-ID consistency; ITR-AI-04 duplicates; ITR-AI-05 image quality; ITR-AI-06 face match; ITR-AI-07 manipulation (basic); findings panel on A-04 (GAP-43). Out of scope: advanced forgery, deepfake detection, liveness (ITR-AI-08). |
| Screens | M-02 (upload; selfie step only if OQ-24 approves), A-04 (findings panel) |
| Inputs | Document files (types per RC-04: national ID, driving licence as implied by IT), selfie (OQ-24), mechanic profile fields for consistency checks. |
| Outputs | Findings: per-check status (pass / warning / unable), confidence, short reason, extracted fields; perceptual hash; references to stored encrypted document and hash record. |
| Dependencies | MIT-04 pipeline (must precede AI processing); MIT-01 (own segment, Storage rule); MIT-02 (SIEM logging); M3 (caller); M10/A-04 (display); runtime and libraries (TD-18); evaluation dataset (GAP-33). |
| Business rules | BR-31 – BR-35; FR-VER-06, FR-VER-07; ITR-AI-09 (synthetic or consented data only). |
| Related stories / reqs | US-011, US-014, US-015 (extended, not changed); FR-VER-02, 03, 06, 07; NFR-006, NFR-013; ITR-AI-01 – 09, ITR-DOC-01 – 07. |
| Implementation considerations | (1) False positives and negatives are expected; each check needs measured error rates on a labelled synthetic set before its warnings are shown (SEC-56). (2) Thresholds (blur, face-match score, ELA) are configuration (GAP-32). (3) Face matching processes biometric data; consent, retention and legal basis must be confirmed before collection (INC-22, Security L-13). (4) Pretrained model licences must be checked before use (TH-83). (5) Image parsers run only after ClamAV and magic-byte checks, with resource limits (TH-81). (6) Findings and extracted ID numbers are sensitive personal data: encrypted at rest, shown only on A-04 (SEC-66). |

### 4.14 Document file security pipeline (MIT-04) [IT]

| Field | Content |
|---|---|
| Purpose | Protect the document file itself in transit and at rest, independently of what the AI says about its content (IT p.4). |
| Responsibilities | Size and dimension limits; magic-byte type validation; ClamAV malware scan; rejection with SIEM event; SHA-256 at upload in append-only records; AES-256 encryption with separately stored keys; storage in the Storage zone; hash verification and SIEM logging on every open, download, delete. |
| Roles | System; Admin (accesses); Mechanic (uploads). |
| Screens | M-02 (errors for rejected files), A-04 (access) |
| Inputs | Uploaded files; access requests from the API. |
| Outputs | Accepted encrypted file + hash record, or rejection with reason; access events and alerts. |
| Dependencies | MIT-01 (Storage zone, R-06, R-13); MIT-02 (SIEM); key management (TD-16); ClamAV signature updates (TD-20). |
| Business rules | BR-32 – BR-35; NFR-013. |
| Related stories / reqs | US-011, US-014; FR-VER-02, FR-VER-03; NFR-013; ITR-DOC-01 – 07; supersedes the "malware scan: Should" in v1 SEC-15 with "Mandatory" for documents (Security 7). |
| Implementation considerations | (1) Pipeline order and the hash timing need approval (INC-18, INC-19, PRO-15). (2) Whether the same scan and type checks apply to profile photos and request photos (IT p.4 says "any file reaching the server") is open (OQ-31). (3) Hash mismatch handling procedure (block, alert, restore from backup) is not defined (GAP-35). (4) Backups of the Storage zone must keep encryption and hash records consistent (GAP-39). |

### 4.15 Network security and monitoring (MIT-01, MIT-02) [IT]

| Field | Content |
|---|---|
| Purpose | Segment the platform into zones with a single firewall, restrict management to VPN, expose only the edge, and detect and block attacks through IDS/SIEM. |
| Responsibilities | Zone design and inter-zone rules (3.8, PRO-13); VPN; edge hardening; log shipping from every zone; IDS signatures; SIEM correlation and alert rules; automatic IP blocking; optional honeypot. |
| Roles | Team members acting as network/security operators (Management zone); Admin (consumer of alerts – who responds is GAP-36). |
| Inputs | Network flows; logs from firewall, edge, API, DB, M11, Storage, VPN; IDS events. |
| Outputs | Allowed/denied flows; alerts; automatic blocks; dashboards. |
| Dependencies | Lab hardware and virtualisation (TD-15); tool choices (OQ-22); logging policy (SEC-19). |
| Business rules | BR-36, BR-38. |
| Related stories / reqs | NFR-001, NFR-002, NFR-015; FR-ADM-01; ITR-NET-01 – 09; ITR-DOC-05, 06. |
| Implementation considerations | (1) Auto-blocking can block legitimate users (shared IPs) – time-limited blocks, allow-list, manual unblock (OQ-29). (2) SIEM must not receive document contents or full national-ID numbers (SEC-19 extension). (3) Wazuh/ELK are resource-heavy; lab sizing is open (GAP-38). (4) Monitoring zone must not become a path into other zones (R-10, R-11 one-directional). |

### 4.16 Roadside Assistance availability protection (MIT-03) [IT]

| Field | Content |
|---|---|
| Purpose | Keep the Roadside Assistance service available to legitimate users during a single-source DoS, and prove it with measurements (ITR-AVL-01). |
| Responsibilities | Edge per-IP rate limiting (`limit_req`), connection limiting (`limit_conn`), least-connections balancing over three replicas, shared PostgreSQL, Prometheus/Grafana metrics, three controlled experiments, comparison report, documentation of the DDoS limitation. |
| Roles | System; customers (legitimate traffic); test attacker (lab only). |
| Inputs | Legitimate workload (k6), attack workload (k6 flood, slowhttptest), configuration values (OQ-28). |
| Outputs | Experiment results table (availability, p95, error rate, successful Roadside Assistance requests, 429 share, CPU, memory, connections); Grafana dashboards. |
| Dependencies | M6 emergency endpoints (S8); stateless API (3.7 item 12); monitoring (S1A); test doubles for FCM/Maps (ASM-11); emergency rate policy (OQ-26). |
| Business rules | BR-37, BR-38; NFR-008 (emergency must stay one tap + one confirmation). |
| Related stories / reqs | US-027, US-028, US-029; FR-RSA-01 – 03; NFR-011; NFR-016 (proposed); ITR-AVL-01 – 09. |
| Implementation considerations | (1) Per-IP limits do not stop DDoS and can harm users behind carrier NAT (ITR-AVL-09, GAP-37). (2) Socket.IO across replicas (INC-24). (3) PostgreSQL and the edge remain single points of failure in the lab (TH-77); this is acceptable for the experiment but not for production (REC-12). (4) Emergency requests must not be rejected by generic limits without an approved policy (INC-26). |

### 4.17 Security testing lab – Red Team vs Blue Team (MIT-06) [IT]

| Field | Content |
|---|---|
| Purpose | Attack the project's own segmented environment and measure what the monitoring detects and blocks, and how fast (ITR-RVB-01, 02). |
| Responsibilities | Rules of engagement; isolated attacker host; scripted runs of Nmap, Hydra, Ettercap or Bettercap, hping3 or slowloris; Blue Team observation in SIEM/IDS; results table with detected / blocked / detection time / mitigation time; evidence archive; file-security tests with EICAR, wrong extensions and modified stored documents (ITR-DOC-08). |
| Roles | Red Team and Blue Team (team members, rotating); supervisor (authorisation). |
| Dependencies | All controls under test must exist first (MIT-01 – MIT-04); synchronised clocks for timing measurements (NTP in the lab – proposed). |
| Business rules | BR-38; SEC-68. |
| Related stories / reqs | ITR-RVB-01 – 03; ITR-DOC-08; NFR-001, NFR-002; all TC-RVB cases. |
| Implementation considerations | (1) Attacks never leave the lab (no default route to the Internet from the attacker during tests). (2) MITM tests need attacker and victim on one layer-2 segment (GAP-42). (3) Results must be reported honestly, including attacks that were not detected. |
---

## 5. Development Roadmap & Sprint Planning

### 5.1 Planning principles

1. **Order by dependency first**, then business value, then complexity. The dependency chains in US 6.2 (trust, core request, emergency, parts, notifications) drive the order.
2. **Blocking questions are closed before the sprint that needs them**, not during it. Each sprint lists its blocking RC/OQ items; a sprint must not start while a blocker is open (or it must be re-scoped to exclude the blocked part).
3. **Security and tests are part of every sprint** (Definition of Done), not a final phase.
4. **No dates.** Sprints are sized as small, coherent increments. The only time anchors are the milestones already named in the documents: matching PoC (SP1 Week 12), MVP (SP2 Week 9), final product (SP2 Week 12), testing window (SP2 Weeks 10–11).
5. **Must before Should**, except where a Must requirement depends on a Should feature (INC-08). The plan below keeps the documented priorities and flags each conflict rather than silently promoting a story.
6. **[IT] Infrastructure and security prerequisites come before the features that depend on them** (v2): zones, firewall, VPN and edge before APIs and admin access are exposed; upload validation, malware scanning, hashing and encryption before any document is stored or processed; monitoring before anything is measured; controls before they are attacked.
7. **[IT] Stable sprint IDs.** Existing sprint IDs S0 – S13 are kept so that every v1 reference stays valid. Inserted sprints carry a letter suffix (S1A runs after or in parallel with S1, S3A after S3, and so on). The **Order** column in 5.2 is the execution sequence.

### 5.2 Sprint overview

> **[2026-12-12] Execution order re-planned to the new deadlines.** Milestone 6 (PoC) 17 Dec 2026,
> Milestone 7 (draft report) 24 Dec, Milestone 8 (defense) 28 Dec; lab host by 2027-01-10, S1A by 2027-01-31.
> The sprints, their IDs and contents below are unchanged; only the order in which the work is done changed:
>
> | Phase | When | Sprints (in order) |
> |---|---|---|
> | 1 – Proof of Concept (done) | until 17 Dec 2026 | S0, S1, S1B (PoC), S2 backend, S3 backend, S3A service, then the **backend PoC** of S4, S5/S6, S8, S11 and the real-time part of S7, in the local Docker stack |
> | 2 – Report and defense | 18 – 28 Dec 2026 | No new features: fixes, documentation, Milestones 7 and 8 |
> | 3 – Lab and platform | January 2027 | S1A, then the lab parts of S2 and S3A; Express 5 migration |
> | 4 – Remaining sprints | February 2027 → | App screens for S2 – S4, S4A, S5/S6 and S7 completion, S8 completion, S8A, S9 (MVP), S10, S10A, S11 completion, S11A, S11B, S12, S13 |
>
> Deviation from the order below: S1A was planned before S2; it now follows the Proof of Concept because the
> lab host is only available in January. Nothing is deployed to the Internet before S1A. Detailed board with
> what is done and what remains per sprint: `docs/PROGRESS.md` ("Sprint board"). Decisions: `docs/DECISIONS.md`
> (IMP-30 – IMP-36).

| Order | Sprint | Name | Main features / components | Priority | Milestone alignment | Key blockers (must be answered first) |
|---|---|---|---|---|---|---|
| 1 | S0 | Decision closure & foundations (+ network design, lab plan, data and testing policies [IT]) | – (setup, ERD, decisions, zone model, rules of engagement) | – | SP1 Week 12 (design deliverables) | RC-01, RC-06 (initial), RC-11 (admin creation), RC-14, RC-15 (consent wording), Section 9.2 tech decisions; **[IT]** OQ-21, OQ-22, OQ-24, TD-15, TD-18 |
| 2 | S1 | Matching proof of concept | F-08 (standalone) | Must | SP1 Week 12 (matching PoC) | RC-06 (initial radius, weights, unrated default, result count), OQ-18 |
| 2 (parallel) | **S1A** [IT] | Network & monitoring foundation lab | MIT-01, MIT-02 (base): zones, firewall, VPN, edge, Internal DB isolation, IDS/SIEM, Prometheus/Grafana | IT component – OQ-21 | Before S2 (APIs and admin access must not be exposed before boundaries exist) | OQ-22 (firewall, VPN, proxy, SIEM choices), TD-15, GAP-38, PRO-13 approval |
| 2 (parallel) | **S1B** [IT] | AI document verification proof of concept | MIT-05 checks on synthetic data (standalone) | IT component – OQ-21 | Before S4A | TD-18, SEC-67 data policy, OQ-24 (face match only if approved), GAP-33 |
| 3 | S2 | Authentication, roles, consent, localisation shell (+ API behind edge, VPN-only management, auth events to SIEM [IT]) | F-01, F-20 (consent), F-21, F-14 (token registration), F-19 (A-01 only) | Must | MVP | RC-01, RC-15 (wording/version), RC-11 (admin creation), GAP-01 – GAP-04; **[IT]** OQ-23 |
| 4 | S3 | Profiles, vehicles, file storage (photos) | F-02, F-03, F-23 | Must (US-009 Should) | MVP | RC-03, OQ-17, storage provider; **[IT]** OQ-31 (scan scope for photos), INC-20 |
| 5 | **S3A** [IT] | Secure document intake & encrypted storage | MIT-04: magic bytes, size/dimension limits, ClamAV, SHA-256 append-only records, AES-256, Storage zone, SIEM document logging and alerts | IT component; prerequisite of S4 (Must) | MVP (because S4 stores documents) | INC-18, INC-19 / PRO-15, TD-16, TD-20, GAP-35 |
| 6 | S4 | Mechanic onboarding & admin verification (documents through M11 [IT]) | F-04, F-05, F-19 (A-02 – A-04) | Must | MVP | RC-04; **[IT]** OQ-23 |
| 7 | **S4A** [IT] | AI verification integration (advisory findings on A-04) | MIT-05 integrated into M11 and A-04 | IT component – OQ-21 | Before S9 if OQ-21 makes it MVP; otherwise final product | S1B results, OQ-24, GAP-32, GAP-43, OQ-30 |
| 8 | S5 | Expertise, availability & request creation | F-06, F-07, F-22 | Must (US-018 Should) | MVP | RC-05, RC-14, RC-12 (only for future time), OQ-16 |
| 9 | S6 | Matching integration, selection & booking | F-08, F-09, F-18 (M-03, M-04) | Must | MVP | RC-06 (final), RC-08, OQ-02, OQ-03, GAP-05, GAP-13 |
| 10 | S7 | Status tracking, real-time & notifications | F-12, F-14, F-18 (M-05), F-20 (location rules), F-17 (record write) | Must | MVP | IA-04, GAP-07 / PRO-03, GAP-08; **[IT]** OQ-27 (Socket.IO with replicas) |
| 11 | S8 | Roadside emergency (+ emergency rate policy [IT]) | F-10 | Must | MVP | RC-09, OQ-01 / INC-09, GAP-14, GAP-15; **[IT]** OQ-26 |
| 12 | **S8A** [IT] | Roadside Assistance availability under DoS | MIT-03: three replicas, NGINX limits and least_conn, Prometheus/Grafana, three experiments | IT component – OQ-21 | Before MVP sign-off | OQ-26, OQ-27, OQ-28, ASM-11, ASM-12 |
| 13 | S9 | MVP hardening & integration + **Red vs Blue round 1 [IT]** | Cross-cutting (security, E2E, RTL, accessibility); MIT-06 | Must | **MVP (SP2 Week 9)** | NFR-016 approval (RC-16); **[IT]** SEC-68 rules of engagement signed |
| 14 | S10 | Chat, ratings & service history | F-13, F-15, F-17 | Should (started in MVP per US 1) | Final product | RC-11 (scale, edit), RC-13 |
| 15 | S11 | Spare-parts marketplace | F-11 | Should (started in MVP per US 1) | Final product | RC-07, INC-06, IA-08 |
| 16 | S12 | Reporting & admin user management | F-16, F-19 (A-05 – A-07) | Should / Must (US-043, US-044 are Must) | Final product | RC-11 (actions, report handling), GAP-09, GAP-18 |
| 17 | S13 | Final hardening, performance & UAT + **Red vs Blue round 2, final DoS and AI evaluation [IT]** | Cross-cutting; MIT-03, MIT-05, MIT-06 re-runs | – | **Final product (SP2 Week 12)**; testing SP2 Weeks 10–11 | NFR-016 approval |

> **Priority conflict (INC-08).** US-043 and US-044 (admin list/search/manage users) are **Must**, but are scheduled in S12 together with the Should reporting work because their actions are blocked by RC-11. If RC-11 is answered early, move US-043/US-044 into S4 or S9 so the MVP meets its Must list. Similarly, FR-RSA-03 / US-029 (Must) require chat (US-036, Should) and parts ordering (US-031, Should) for emergency jobs: the MVP emergency flow will deliver the lifecycle without chat and parts unless the team promotes them. **Decision required: OQ-19.**

```mermaid
flowchart LR
  S0 --> S1
  S0 --> S1A
  S0 --> S1B
  S1A --> S2 --> S3 --> S3A --> S4 --> S4A
  S4 --> S5 --> S6 --> S7 --> S8 --> S8A --> S9
  S1 -.->|strategy reused| S6
  S1B -.->|checks reused| S4A
  S1A -.->|monitoring needed| S8A
  S4A -.->|if MVP (OQ-21)| S9
  S9 --> S10 --> S11 --> S12 --> S13
  S7 -.-> S10
  S6 -.-> S11
```

### 5.2A Changes to the sprint sequence in v2 [IT]

> **[v3] Sprint changes from the register (10 Dec 2026).** Basic text chat (US-036) and basic rating (US-039) move into the MVP (S7 and S9), with photos in chat and the full marketplace in S10–S11 (OQ-19). US-043 (list and search users) moves to S4; US-044 (account actions) to S9. Parts ordering for emergency jobs moves to the final product. New stories US-046 – US-061 join: US-046 and US-054 in S2; US-047, US-048 and US-049 in S6–S7; US-050 in S5; US-051 in S7; US-052 in S12; US-053 in S12; US-055 and US-056 in S4A; US-057 and US-060 in S3A; US-058 in S8A; US-059 and US-061 in S1A and S13. S1A builds the lab with the slim 32 GB plan (decision 7).

| Change | What moved or was added | Why (dependency) |
|---|---|---|
| S1A inserted before S2 | Zones, firewall, VPN, edge, DB isolation, IDS/SIEM, Prometheus/Grafana | Reverse proxy and network boundaries must exist before backend APIs are exposed; Management VPN must exist before admin access (A-01) is exposed; monitoring must exist before anything is measured |
| S1B inserted, parallel to S1 | Standalone AI checks on synthetic data | Same pattern as the matching PoC: algorithms are de-risked before integration; needs only data policy and runtime decision |
| S3A inserted between S3 and S4 | Secure intake pipeline and encrypted Storage zone | Upload validation and malware scanning must happen before processing; integrity and encryption must exist before any document is stored – and S4 is where mechanics start uploading |
| S4 changed | M-02 uploads and A-04 views go through M11 instead of the generic storage adapter | Storage zone is reachable only by the verification service (ITR-NET-06) |
| S4A inserted after S4 | AI findings integrated into M11 and A-04 | AI processing must follow validation (S3A) and needs the admin review screen (S4) |
| S8A inserted between S8 and S9 | Availability protection and the three DoS experiments | Needs the Roadside Assistance endpoints (S8) and monitoring (S1A); load balancing must be in place before the protected experiment; must finish before MVP sign-off |
| S9 extended | Red vs Blue round 1 | Attacks evaluate controls that now exist (S1A, S2, S3A, S8A) |
| S13 extended | Red vs Blue round 2, final DoS and AI evaluation | Final re-test after all fixes |
| S0, S2, S3, S8 extended | Design decisions, edge deployment, SIEM events, photo scanning scope, emergency rate policy | See each sprint's "Major IT additions" |
| Nothing removed | All v1 tasks remain in their sprints | – |

**Dependency rules from the IT integration request and how the order satisfies them:**

| Required dependency | Satisfied by |
|---|---|
| Network segmentation and firewall rules planned before isolated services are deployed | Planned in S0, built in S1A; M11 deployed in S3A |
| Management VPN before administrative access is exposed | S1A before S2 (A-01) |
| Reverse proxy and boundaries before backend APIs are exposed | S1A before S2 |
| Upload validation before AI processing | S3A before S4A (and the pipeline order inside M11) |
| Malware scanning and type validation before processing uploaded files | S3A pipeline; BR-32 |
| Integrity and encryption before documents are stored | S3A before S4 |
| SIEM logging integrated with security-sensitive operations | S1A base; then S2 (auth), S3A (documents), S4 (admin decisions), S8A (rate-limit events), S12 (account actions) |
| Load balancing and availability mechanisms before protected experiments | Inside S8A (tasks 1 – 4 before task 7) |
| Monitoring before measuring | S1A before S8A and S9 |
| Red vs Blue after the controls exist | S9 round 1, S13 round 2; DoS attacks only in S8A after protection is built |



### 5.3 Sprint details

Each sprint below lists: objectives, scope, included features, tasks and subtasks, dependencies, prerequisites, deliverables, acceptance criteria and Definition of Done (DoD). The **common DoD** in 5.4 applies to every sprint in addition to the sprint-specific items.

---

#### S0 – Decision closure & project foundations

- **Objectives:** close the questions that block the first build sprints; establish environments and working conventions; finalise the ERD (an SP1 Week 12 deliverable).
- **Scope:** decisions, design artefacts and empty project scaffolding only. No feature behaviour.
- **Included features:** none (prepares all).
- **Tasks and subtasks:**
  1. Decision workshop with the supervisor for blocking items: RC-01 (identifier, OTP, token lifetime), RC-11 (admin account creation), RC-14 (service-type list), RC-15 (consent wording and version), RC-06 (initial values for the PoC), INC-01/INC-02 (seller role, pricing in scope?), OQ-19 (priority conflicts).
     - Record each answer in Section 9 with date and decision owner.
  2. Technology decisions still open (Section 9.2): hosting provider, file storage provider, admin web framework, Flutter state management, ORM/query library, CI tool, staging environment (PRO-12).
  3. Finalise the ERD from the 15-entity model plus approved proposals (PRO-03 status history and audit log, PRO-04 part compatibility, RequestOffer identity and timestamps).
  4. Confirm navigation in Figma wireframes (IA-01) including screens still marked RC (G-06, cancellation location IA-03).
  5. Repository setup: GitHub repo, branch protection, PR template with the security checklist (`Security_issues.md` 7), issue labels mapped to F-/US- IDs.
  6. Environment setup: development and production (NFR-015), optional staging (PRO-12); secrets handling decision.
  7. Seed data plans: simulated Greater Cairo mechanic dataset (for S1), curated sample parts catalogue (for S11), test accounts per role.
  8. Agree coding conventions: error-code catalogue for localisation, API conventions (to be designed, not finalised here), logging rules (no PII, tokens or locations in logs).
- **Dependencies:** none.
- **Prerequisites:** the four input documents accepted as baseline (ASM-01).
- **Major IT additions [IT]:**
  9. Approve the zone model (3.8) and the inter-zone rule matrix (PRO-13); decide where M11, Prometheus/Grafana and the hash store sit (INC-25).
  10. Choose between the IT alternatives or record that the choice is deferred (OQ-22): pfSense/OPNsense, WireGuard/IPsec, NGINX/HAProxy, Wazuh/ELK, Tesseract/EasyOCR, InsightFace/DeepFace, small CNN/Random Forest, Ettercap/Bettercap, hping3/slowloris.
  11. Lab plan: hardware, virtualisation platform (TD-15), resource budget for Wazuh/ELK (GAP-38), clock synchronisation.
  12. Rules of engagement for all attacks and DoS tests (SEC-68): isolated lab only, authorised targets list, no route to the Internet from the attacker during tests, supervisor sign-off.
  13. Test-data policy and dataset register for identity documents (SEC-67): synthetic or consented only.
  14. Decisions that change existing requirements are taken here, not in code: OQ-21 (priority of IT components), OQ-23 (admin panel VPN-only?), OQ-24 (selfie and national-ID collection – would change US-011, M-02 and consent text), INC-20 (cloud file storage vs Storage zone), OQ-31 (pipeline order and scan scope), TD-18 (Python runtime for M11).
  15. Legal check of identity-document and biometric processing under Law No. 151 of 2020 (Security L-13 – L-15).
- **Expected deliverables:** decision log entries; approved ERD; approved wireframes; repository and environments; seed-data plans; updated Section 9.
- **Acceptance criteria:** every blocker listed for S1 and S2 is either answered or explicitly descoped; the ERD covers all 15 entities and every approved proposal; dev and production environments exist and are separated.
- **Definition of Done:** decisions recorded and approved by the supervisor; no open blocker for S1/S2; **[IT]** zone model, rules of engagement and test-data policy approved; no open blocker for S1A/S1B.

---

#### S1 – Matching proof of concept (standalone)

- **Objectives:** prove the M5 algorithm on simulated Greater Cairo data before the app exists (SP1 Week 12 milestone).
- **Scope:** the matching engine as an isolated, tested component with a swappable strategy interface; no app screens, no real users.
- **Included features:** F-08 (US-024, US-025; NearestFirst part of US-028).
- **Tasks and subtasks:**
  1. Define the strategy interface (input: request location, service type, request type, requested time; candidate mechanics; output: ordered list with score and distance).
  2. Implement filter step (Verified, available, expertise contains service type).
  3. Implement Haversine distance (FS F-08 formula, R ≈ 6371 km) and radius exclusion (radius from configuration, RC-06).
  4. Implement WeightedScoreStrategy: normalised distance, average rating, expertise match; weights from configuration; unrated default from configuration (RC-06); tie-break rule (OQ-18).
  5. Implement NearestFirstStrategy.
  6. Build the simulated dataset (MVR Risk T1) with known ground truth cases (edge of radius, equal scores, unrated mechanics, wrong expertise, unavailable, Pending, Rejected).
  7. Unit tests TC-MAT-001 – TC-MAT-014 (see `Test_scenarios.md`).
  8. Tuning report: run the dataset with candidate weights; record the ranking outcome; propose values for supervisor approval.
- **Dependencies:** S0 decisions RC-06 (initial), OQ-18.
- **Prerequisites:** simulated dataset plan.
- **Expected deliverables:** matching module with both strategies; unit test suite; tuning report with proposed weights.
- **Acceptance criteria:** all filter rules exclude ineligible mechanics; distances match reference values within an agreed tolerance; ranking is deterministic for equal inputs; swapping the strategy needs no change outside M5; only distance, rating and expertise affect the score (NFR-014).
- **Definition of Done:** common DoD; tuning report reviewed by the supervisor.

---

#### S1A – Network & monitoring foundation lab [IT] (MIT-01, MIT-02 base)

- **Objectives:** build the segmented environment that every later sprint deploys into, so that no API, admin interface or document store is ever exposed without boundaries and monitoring.
- **Scope:** Lab N (3.10): zones, firewall, VPN, edge, Internal database isolation, empty Verification and Storage segments with rules ready, Monitoring with IDS, SIEM, Prometheus and Grafana. No application features.
- **Included components:** MIT-01 (ITR-NET-01 – 07), MIT-02 base (ITR-NET-05, 08), optional honeypot (ITR-NET-09, REC-11).
- **Required technologies:** pfSense or OPNsense; WireGuard or IPsec; NGINX or HAProxy; PostgreSQL; Suricata; Wazuh or ELK; Prometheus; Grafana; optional Cowrie (choices per OQ-22).
- **Tasks and subtasks:**
  1. Create one virtual network per zone (DMZ, Internal, Management, Monitoring, Storage, Verification segment; optional Honeypot) attached only to the firewall.
  2. Implement default-deny with rules R-01 – R-17 (PRO-13); log every deny to the SIEM.
  3. Configure the VPN on the firewall with per-user credentials; restrict firewall GUI, SSH, SIEM UI and Grafana to VPN clients (R-08); disable management on WAN.
  4. Deploy the edge in the DMZ with TLS, only 443/80 exposed, backends unreachable from outside, real client IP passed in a header the API trusts only from the edge.
  5. Deploy PostgreSQL in Internal with no Internet egress and only R-04 inbound.
  6. Deploy Suricata (on the firewall or a mirrored interface) and the SIEM; ship firewall, edge, host and VPN logs; synchronise clocks (needed for detection-time measurement).
  7. Deploy Prometheus and Grafana; create base dashboards (host CPU, memory, network, edge request rate and status codes).
  8. Configure automatic IP blocking from Monitoring to the firewall (R-11) in report-only mode until OQ-29 sets the policy.
  9. Controlled update path for IDS rules and later ClamAV signatures (TD-20).
  10. Record the as-built network diagram and rule table.
- **Prerequisites:** S0 approvals (zone model, PRO-13, tool choices or a provisional choice, TD-15 lab platform, SEC-68).
- **Dependencies:** none on application sprints.
- **Expected deliverables:** working Lab N; as-built diagram; rule table; VPN profiles per team member; SIEM receiving logs from every zone; base dashboards.
- **Acceptance criteria:** TC-NET-001 – TC-NET-015 pass; TC-SIEM-006 and TC-SIEM-008 pass for the base log sources; every denied inter-zone flow appears in the SIEM; management UIs unreachable without VPN.
- **Definition of Done:** common DoD (items 10 – 13); rule table approved; no "allow any" rule exists.
- **Related requirements and stories:** ITR-NET-01 – 09; NFR-001, NFR-002, NFR-015; FR-ADM-01 (prepares US-042).

---

#### S1B – AI document verification proof of concept [IT] (MIT-05, standalone)

- **Objectives:** prove each AI check on synthetic or consented documents and measure its error rates before integration, as S1 does for matching.
- **Scope:** standalone checks with no connection to the app, storage or real users.
- **Included components:** ITR-AI-02 – 07 (face match only if OQ-24 approves collecting selfies), ITR-AI-09.
- **Required technologies:** Tesseract or EasyOCR (Arabic); OpenCV; a perceptual hashing implementation; InsightFace or DeepFace; ELA with a small CNN or Random Forest; runtime per TD-18.
- **Tasks and subtasks:**
  1. Build the labelled evaluation set (GAP-33): synthetic Egyptian national IDs and driving licences, deliberately blurred/glared/cropped variants, duplicates and near-duplicates, edited variants; consented selfies only from volunteers who signed consent; record every item in the dataset register (SEC-67).
  2. OCR: extract the fields required by RC-04 in Arabic and English digits; measure field accuracy.
  3. National-ID rules: implement the documented 14-digit structure (birth date, governorate, gender, check digit if documented); compare with profile and OCR output.
  4. Duplicates: perceptual hash and similarity threshold; measure false matches between different documents.
  5. Image quality: blur, glare and incomplete-crop detectors with thresholds.
  6. Face match: pretrained model; score distribution for same/different persons; threshold proposal.
  7. Manipulation: ELA features + small CNN or Random Forest; measure on edited vs untouched synthetic images.
  8. Write an evaluation report: precision/recall (or false-positive and false-negative rates) per check; proposed thresholds; known weaknesses (photo of a photo, no liveness).
  9. Check licences of pretrained models and libraries (TH-83).
- **Prerequisites:** S0 data policy and dataset register; TD-18; OQ-24 for the face-match part.
- **Dependencies:** none on application sprints.
- **Expected deliverables:** PoC checks; evaluation report with measured error rates and proposed thresholds; model/library licence notes.
- **Acceptance criteria:** TC-AIV-001 – TC-AIV-013 executed on the PoC with results recorded (pass/fail against approved thresholds once GAP-32 is set); TC-AIV-018 and TC-AIV-020 pass (pinned models, data provenance).
- **Definition of Done:** common DoD; evaluation report reviewed by the supervisor; no real identity documents from the Internet anywhere in the repository or lab.
- **Related requirements and stories:** ITR-AI-01 – 09; prepares US-014, US-015.

---

#### S2 – Authentication, roles, consent and localisation shell

- **Objectives:** working onboarding and login for all roles, with RBAC enforced in the API and a bilingual app shell.
- **Scope:** G-01 – G-05, role gate routing, log out, consent record, language, FCM token registration, admin login (A-01) and an empty A-02 shell.
- **Included features:** F-01, F-20 (consent part), F-21, F-14 (device token registration only), F-19 (A-01).
- **Tasks and subtasks:**
  1. Backend: user registration (customer/mechanic) with server-side validation, uniqueness, bcrypt hashing; one transaction creating User + Consent (+ MechanicProfile Pending).
  2. Backend: login, JWT issue (id, role, expiry), auth middleware (signature, expiry, role), deny-by-default routing, generic login error.
  3. Backend: rate limiting and lockout on login/registration (GAP-02, SEC-08) once approved; password policy (GAP-01).
  4. Backend: admin login with admin role; admin tokens refused on mobile endpoints and vice versa (BR-29); admin seeding procedure (ASM-02).
  5. App: G-01 language choice, G-02, G-03 consent (blocks registration), G-04 role choice and form with inline validation, G-05 login, secure token storage, role-gate routing to C-01 / C-16 / M-02 / M-03 / M-01.
  6. App: log out from C-17 / M-10 placeholder screens (token removed; FCM token deregistered if GAP-03 approved).
  7. App: localisation framework, RTL mirroring, text scaling, screen-reader labels on all S2 controls; connection banner component.
  8. App: FCM token obtained at login and sent to the API (DeviceToken).
  9. G-06 password reset only if RC-02 is answered; otherwise hidden.
  10. Tests: TC-AUTH-*, TC-LOC-*, TC-PRIV-001 – 002, TC-ROLE-* for these screens, TC-SEC auth cases.
- **Dependencies:** S0.
- **Prerequisites:** RC-01, RC-15 (wording/version), RC-11 (admin creation) answered.
- **Major IT additions [IT]:**
  11. Deploy the API (single instance at this stage) in the Lab N DMZ behind the edge; the API trusts the client-IP header only from the edge.
  12. Admin panel exposure per OQ-23 (VPN-only or through the edge); management interfaces stay VPN-only (BR-36).
  13. Ship authentication events (failed logins, lockouts, token rejections, role-mismatch denials) to the SIEM; add a brute-force correlation rule (needed by TC-RVB-004/005).
  14. Expose API metrics to Prometheus (request count, status codes, latency).
- **Expected deliverables:** working registration/login/logout for customer and mechanic; admin login; bilingual shell; consent records.
- **Acceptance criteria:** US-001 – US-004, US-006 (AC1), US-007 acceptance criteria pass; NFR-001 – NFR-003 verified; a customer token cannot call admin endpoints and an admin token cannot call mobile endpoints; no partial account is created on failure.
- **Definition of Done:** common DoD.

---

#### S3 – Profiles, vehicles and file storage

- **Objectives:** customers and mechanics can manage their profiles; customers can manage vehicles; the file storage integration is in place for all later uploads.
- **Scope:** C-15, C-16, C-17, M-10 (profile, language, privacy section, log out), vehicle gate behaviour, photo upload.
- **Included features:** F-02, F-03, F-23.
- **Tasks and subtasks:**
  1. Storage adapter: upload, reference creation, per-category access control (profile photo, request photo, mechanic document admin-only), no broken references on failure.
  2. Upload validation: allowed types and sizes (RC-04 for documents; photos to be decided), metadata stripping (GAP-11) if approved.
  3. Profile: view/edit name, phone, photo; owner-only; role/status/rating not editable; phone change rules (GAP-31).
  4. Vehicles: add (make, model, year required; year range), list, edit, remove; owner-only; removal blocked while linked to an active request (definition OQ-04); multiple vehicles per RC-03.
  5. Vehicle gate: C-02, C-12, C-13 redirect to C-16 and return (placeholders until those screens exist).
  6. Privacy section in C-17 / M-10 showing consent notice.
  7. Tests: TC-PRF-*, TC-VEH-*, TC-FILE-*, related TC-SEC.
- **Dependencies:** S2.
- **Prerequisites:** RC-03, storage provider, OQ-17 (make/model list).
- **Major IT additions [IT]:**
  8. The storage adapter built here handles **profile and request photos only**; mechanic documents go to M11 from S3A onward (INC-20).
  9. Apply the magic-byte, size and dimension checks to photos; apply ClamAV to photos as well if OQ-31 extends "any file reaching the server" (IT p.4) to all uploads.
  10. Log rejected uploads to the SIEM.
- **Expected deliverables:** profile and vehicle management; storage adapter used by all later sprints.
- **Acceptance criteria:** US-005, US-008, US-009 (AC2 tested once requests exist in S5/S7); NFR-013 storage rule ready; an upload failure keeps the previous photo.
- **Definition of Done:** common DoD.

---

#### S3A – Secure document intake & encrypted storage [IT] (MIT-04)

- **Objectives:** make sure no mechanic document is ever stored or processed unless it is validated, malware-free, hashed and encrypted, and that every access is integrity-checked and logged.
- **Scope:** M11 service skeleton in the Verification segment with the file-security pipeline; Storage zone; hash store; key store; SIEM document events and alert rules. AI checks are not included (S4A).
- **Included components:** ITR-DOC-01 – 07, ITR-NET-06; SIEM rules ITR-DOC-06.
- **Required technologies:** ClamAV; magic-byte detection; SHA-256; AES-256; SIEM (Wazuh or ELK); runtime per TD-18.
- **Tasks and subtasks:**
  1. Deploy the M11 service in its segment; accept calls only from API replicas (R-05) over an authenticated, encrypted channel (PRO-14).
  2. Enforce maximum file size and image dimensions before decoding (values per RC-04).
  3. Validate the real type from magic bytes against the allow-list (RC-04 types); reject mismatches.
  4. Scan with ClamAV; reject infected files; emit SIEM events for every rejection (who, when, file name, reason, source IP).
  5. Compute SHA-256 at the point approved in PRO-15 (INC-19) and write it to the append-only hash store (separate from the files).
  6. Encrypt with AES-256; keep keys outside the Storage zone (TD-16); store the ciphertext in the Storage zone (R-06).
  7. Implement retrieval: decrypt, recompute and compare the hash, refuse on mismatch with a SIEM alert (procedure GAP-35), log open/download/delete with actor, time, document, IP.
  8. SIEM alert rules: one admin opens 50 documents in 5 minutes; any Storage access not from M11 (from firewall deny logs and storage logs); access at unusual hours (definition GAP-36).
  9. Controlled ClamAV signature updates (TD-20).
  10. Backup approach for encrypted files, keys and hash records (GAP-39).
- **Prerequisites:** S1A (segments, rules, SIEM); S3 (upload UX patterns); decisions INC-18/INC-19 (PRO-15), TD-16, TD-20, RC-04 limits.
- **Dependencies:** must finish before S4 starts accepting real (test) document uploads.
- **Expected deliverables:** working intake pipeline and storage; alert rules; documented key handling.
- **Acceptance criteria:** TC-DOC-001 – TC-DOC-014, TC-SIEM-001 – TC-SIEM-007, TC-NET-004 pass; no code path stores a document without hash and encryption.
- **Definition of Done:** common DoD; pipeline order approved and documented; mismatch procedure written.
- **Related requirements and stories:** ITR-DOC-01 – 07, ITR-NET-06; US-011, US-014 (extended); FR-VER-02, FR-VER-03; NFR-013.

---

#### S4 – Mechanic onboarding & admin verification

- **Objectives:** complete the trust chain up to Verified status (US-002 → US-011 → US-014).
- **Scope:** M-01, M-02, verification gate; A-02 (pending count), A-03, A-04; push on decision; audit log.
- **Included features:** F-04, F-05, F-19 (A-02 – A-04), F-14 (verification events).
- **Tasks and subtasks:**
  1. M-02 upload: multi-file selection, progress, retry, submit only when all succeed; documents stored admin-only.
  2. Verification status display on M-01 (Pending "Documents under review", Verified, Rejected with reason); gate M-03 – M-07 (and M-08/M-09 per INC-04 resolution).
  3. A-03 queue of Pending mechanics oldest first; A-04 review with profile details, document viewer (admin-only access), checklist (RC-04), approve/reject with required reason and confirmation dialog.
  4. Decision effects: status change, rejection reason, badge text, push to mechanic, audit log entry (PRO-03).
  5. Resubmission flow only if RC-04 defines it.
  6. A-02 counts of pending verifications.
  7. Tests: TC-VER-*, TC-ADM-001 – 004, TC-SEC document access cases.
- **Dependencies:** S2, S3.
- **Prerequisites:** RC-04 answered (document types, limits, checklist, rejection reasons, resubmission).
- **Major IT additions [IT]:**
  8. M-02 uploads go API → M11 (S3A pipeline); rejection reasons from M11 are shown on M-02 in Arabic and English.
  9. A-04 obtains documents only through M11 (hash-verified, SIEM-logged); no signed URLs to the Storage zone (PRO-08 applies to photos only).
  10. Verification decisions and checklist results go to the audit log and the SIEM.
  11. A-04 reserves space for the findings panel (filled in S4A); badge wording unchanged.
- **Expected deliverables:** end-to-end mechanic verification.
- **Acceptance criteria:** US-002, US-011, US-013, US-014, US-015 pass; non-admin access to documents is refused (NFR-013); Pending/Rejected mechanics cannot reach job screens or APIs.
- **Definition of Done:** common DoD.

---

#### S4A – AI verification integration [IT] (MIT-05 in M11 and A-04)

- **Objectives:** show advisory AI findings to the admin during review without giving the AI any decision power.
- **Scope:** integrate the S1B checks into the M11 pipeline after validation and before hashing/encryption (or per PRO-15); findings API; A-04 findings panel; audit of findings; degraded mode when M11 is down; selfie step on M-02 only if OQ-24 approves.
- **Included components:** ITR-AI-01 – 07, ITR-AI-09; extends US-014, US-015 (no change to their acceptance criteria).
- **Required technologies:** as S1B.
- **Tasks and subtasks:**
  1. Wire each approved check into M11 with configurable thresholds (GAP-32); store findings with the mechanic's verification record via the API.
  2. Perceptual-hash index across accounts for duplicate detection.
  3. A-04 "Assistant findings" panel: per-check status, confidence, short reason, wording "assistant warning – the admin decides" in Arabic and English (GAP-43).
  4. Ensure the decision endpoint ignores findings (no auto-approve/reject; BR-31); record which findings were displayed at decision time in the audit log.
  5. Degraded mode: M11 unavailable → panel shows "assistant unavailable"; decision rules per OQ-30.
  6. Selfie capture on M-02 with consent text only if OQ-24 and the legal check approve; otherwise face match stays disabled.
  7. Re-run the S1B evaluation through the integrated pipeline; compare error rates.
- **Prerequisites:** S1B report; S3A; S4; OQ-24; GAP-32 thresholds.
- **Dependencies:** none downstream except S9/S13 test rounds.
- **Expected deliverables:** integrated advisory checks; findings panel; evaluation report v2.
- **Acceptance criteria:** TC-AIV-001 – TC-AIV-020 pass; TC-VER-010 – TC-VER-017 still pass unchanged.
- **Definition of Done:** common DoD; supervisor confirms the findings panel cannot be mistaken for a decision.
- **Related requirements and stories:** ITR-AI-01 – 09; US-014, US-015; FR-VER-06, FR-VER-07; NFR-006.

---

#### S5 – Expertise, availability and service request creation

- **Objectives:** Verified mechanics can set what they do and when; customers can create a routine request with a confirmed location.
- **Scope:** M-08, availability switch on M-03 (placeholder dashboard), location reporting; C-01 (New request button, vehicle prompt), C-02, C-03, C-04; request saved as Submitted.
- **Included features:** F-06, F-07, F-22.
- **Tasks and subtasks:**
  1. M-08 expertise selection (≥1 service type from RC-14 list); availability switch; location permission required to be available.
  2. Mechanic location capture while available (frequency and idle behaviour RC-05 / INC-14).
  3. C-02 form: service type, vehicle, now / preferred time (future time only if RC-12 answered), description, photos.
  4. C-03: GPS pin, drag, manual address geocoded through the Maps adapter; location-denied path shows manual entry only.
  5. C-04 summary and confirm (BR-12); submit with idempotency key (PRO-06); offline queue and resend; photo failure → retry or submit without photos.
  6. Backend: validate and save ServiceRequest (Submitted) and RequestPhotos.
  7. Tests: TC-EXP-*, TC-REQ-001 – 016, TC-MAP-*, TC-PRIV-003 – 004.
- **Dependencies:** S3, S4.
- **Prerequisites:** RC-05, RC-14; OQ-16 (where geocoding runs); RC-12 if future time is included.
- **Expected deliverables:** request creation up to Submitted; mechanic availability data ready for matching.
- **Acceptance criteria:** US-012, US-016 (AC1 – AC4), US-017 pass; US-018 AC1 passes if RC-12 answered; location is stored but not exposed to mechanics.
- **Definition of Done:** common DoD.

---

#### S6 – Matching integration, mechanic selection & booking

- **Objectives:** connect the S1 matching engine to real requests and complete the booking handshake.
- **Scope:** matching on submission; C-05 results and empty state; C-06 profile (badge, expertise, rating, completed count, distance); C-07 awaiting; M-03 Incoming list; M-04 details with distance only; accept/decline; decline handling.
- **Included features:** F-08, F-09, F-18 (M-03, M-04), F-14 (new request, accepted, declined).
- **Tasks and subtasks:**
  1. Wire WeightedScoreStrategy into request submission (FS F-07 step 5); final RC-06 values from configuration.
  2. C-05 ranked list with mechanic card, "Accept best match", empty state "try later or change time"; ranking explanation (NFR-014, GAP-21).
  3. C-06 profile per FR-MAT-05; documents never included.
  4. Offer creation (RequestOffer Pending), status Awaiting acceptance, push to mechanic.
  5. Accept/decline with atomic assignment (GAP-05, PRO-05); unavailable mechanic cannot accept; decline returns customer to remaining list (or re-runs matching, GAP-13).
  6. Rules for pending offers, time-outs and cancellation per RC-08 (if answered) – otherwise documented limitation.
  7. M-03 Incoming/Active/Completed grouping; M-04 large Accept/Decline (NFR-009).
  8. Tests: TC-MAT-015 – 017, TC-INT-001 – 003, TC-BKG-*, TC-JOB-*, concurrency tests TC-SEC-020 – 022.
- **Dependencies:** S1, S5.
- **Prerequisites:** RC-06 final, RC-08, OQ-02, OQ-03.
- **Expected deliverables:** booking up to Accepted.
- **Acceptance criteria:** US-019 – US-021, US-023 (Incoming), US-024 – US-026 pass; exact location is never returned before acceptance (US-037 AC1); two concurrent accept attempts never produce two assigned mechanics.
- **Definition of Done:** common DoD.

---

#### S7 – Status tracking, real-time and notifications

- **Objectives:** live, reliable status from Accepted to Completed for both parties, with the push fallback and location rules.
- **Scope:** M-05 (map with customer location, status buttons), C-08 (four-step indicator, mechanic card), C-01 active card, C-11 lists, Socket.IO rooms, FCM fallback, deep links, completion effects.
- **Included features:** F-12, F-14 (status, completed), F-18 (M-05), F-20 (location reveal/hide), F-17 (service record and completed count written on Completed).
- **Tasks and subtasks:**
  1. Real-time hub: authenticated handshake, per-request rooms with membership check on join (PRO-07).
  2. Status endpoint for the assigned mechanic only; forward-only order; timestamp each change (status history, PRO-03); emit; push if offline.
  3. Client Observer: C-08 updates without refresh; reconnect and refresh latest status; connection banner; mechanic offline updates retried with idempotency.
  4. Location rules: exact location returned to the assigned mechanic only between Accepted and Completed; hidden after Completed (US-037).
  5. Completion effects: completed_count, vehicle service record entry, rating prompt hook (C-10 built in S10).
  6. C-11 active first then past newest first; C-01 active card; M-03 Active and Completed groups.
  7. Deep links per IA 4.2, including logged-out handling.
  8. Tests: TC-TRK-*, TC-NOT-*, TC-INT-004 – 007, TC-PRIV-005 – 008, TC-SEC location cases.
- **Dependencies:** S6.
- **Prerequisites:** IA-04 decision (live mechanic position on C-08 – default: not shown); PRO-03 approved.
- **Expected deliverables:** complete routine lifecycle.
- **Acceptance criteria:** US-022, US-023, US-034, US-035, US-037, US-038 (status-related AC) pass; NFR-005, NFR-011 verified.
- **Definition of Done:** common DoD.

---

#### S8 – Roadside emergency

- **Objectives:** one-tap emergency with nearest-first dispatch that continues into the standard lifecycle.
- **Scope:** Emergency button on C-01, C-12, weak-GPS path via C-03, NearestFirstStrategy wiring, emergency fan-out and acceptance, emergency marking on M-03/M-04, C-07/C-08 emergency variants.
- **Included features:** F-10 (US-027 – US-029).
- **Tasks and subtasks:**
  1. C-01 Emergency control: fixed, large, high-contrast, never in a menu; one tap opens C-12; one confirmation submits (NFR-008).
  2. Vehicle and service-type handling for emergencies per OQ-01 decision (INC-09).
  3. Emergency request creation with auto GPS; optional note/photo; idempotent submission (no double dispatch).
  4. Dispatch per RC-09: N nearest eligible mechanics, simultaneous or sequential, first valid acceptance wins atomically, other offers closed and those mechanics informed.
  5. No-mechanic-in-range behaviour and any escalation (GAP-14); service area check (GAP-15).
  6. Emergency push and in-app alert marked Emergency; M-03 highlighting.
  7. After acceptance: same lifecycle as S7; customer sees mechanic name, profile, status immediately (US-028 AC3).
  8. Tests: TC-RSA-*, TC-E2E-02, race tests.
- **Dependencies:** S7.
- **Prerequisites:** RC-09, OQ-01, RC-14 (emergency types).
- **Major IT additions [IT]:**
  9. Decide and implement the emergency rate policy (OQ-26): separate edge limit zone and application limits for emergency endpoints so that a legitimate emergency is never rejected by generic limits.
  10. Keep emergency endpoints stateless so they can run on three replicas in S8A (INC-24).
  11. Add Prometheus metrics for emergency requests (created, dispatched, accepted, latency).
- **Expected deliverables:** emergency flow end to end.
- **Acceptance criteria:** US-027, US-028, US-029 (except chat/parts if OQ-19 keeps them Should) pass; at most one assigned mechanic per emergency; tap count measured as 1 + 1.
- **Definition of Done:** common DoD.

---

#### S8A – Roadside Assistance availability under DoS [IT] (MIT-03)

- **Objectives:** keep the Roadside Assistance service available to legitimate users during a controlled single-source DoS and demonstrate it with three comparable experiments (ITR-AVL-01 – 09).
- **Scope:** Lab A (3.10) on one machine with Docker Compose; NGINX protections; three API replicas; shared PostgreSQL; Prometheus/Grafana; k6 and slowhttptest; result comparison; DDoS limitation write-up. Local only (ITR-AVL-07).
- **Included components:** MIT-03; uses M6 endpoints (US-027 – US-029).
- **Required technologies:** Docker, Docker Compose, NGINX (`limit_req`, `limit_conn`, `upstream` with `least_conn`), PostgreSQL, Prometheus, Grafana, k6, slowhttptest.
- **Tasks and subtasks:**
  1. Compose environment with switchable profiles: 1 replica without protection; 3 replicas with protection; identical seed data restored before each run.
  2. Separate containers (and IPs) for legitimate load and attack load (ITR-AVL-08).
  3. Test doubles for FCM and Google Maps (ASM-11); synthetic customer pool large enough that per-account limits (SEC-08, SEC-28) do not throttle the legitimate workload.
  4. NGINX: per-IP request limit zone (general) and a separate zone for emergency endpoints (OQ-26); per-IP connection limit; least-connections upstream with health checks; values per OQ-28.
  5. Prometheus scraping of NGINX, API replicas, PostgreSQL and containers (CPU, memory, connections); Grafana dashboard with legitimate vs attack traffic separated.
  6. k6 scripts: legitimate Roadside Assistance workload (create emergency, poll status, nearest-first matching); HTTP flood; slowhttptest Slowloris profile.
  7. Run experiment 1 (baseline), 2 (unprotected attack – flood; separate run Slowloris), 3 (protected attack – same profiles); equal durations (ASM-12) and identical legitimate load.
  8. Additional scenarios: rate-limit behaviour, connection-limit behaviour, load distribution, one replica killed during load, recovery after the attack stops, emergency requests during high traffic.
  9. Compute metrics on legitimate traffic only (BR-37); record 429 share for attack traffic; fill the comparison table (`Test_scenarios.md` 8.4).
  10. Write the limitation section: per-IP limits vs distributed DDoS; upstream CDN or scrubbing for production (REC-12); carrier-NAT effect (GAP-37).
  11. Optionally repeat experiment 3 inside Lab N so Suricata/SIEM detection and auto-block times are recorded (feeds S9).
- **Prerequisites:** S8 (endpoints, emergency rate policy); S1A (monitoring stack); OQ-27 (real-time handling with replicas); OQ-28 (values).
- **Dependencies:** MVP sign-off in S9 uses its results.
- **Expected deliverables:** reproducible lab definition; k6/slowhttptest scenario definitions; dashboards; results comparison table; limitation write-up.
- **Acceptance criteria:** TC-AVL-001 – TC-AVL-015 executed with evidence; in experiment 3 legitimate Roadside Assistance availability is at least the approved target (OQ-28; proposed: not worse than baseline by more than an agreed margin) while attack requests receive 429; results reproducible on a second run.
- **Definition of Done:** common DoD; experiments run only in Lab A/Lab N; supervisor reviewed the comparison table.
- **Related requirements and stories:** ITR-AVL-01 – 09; US-027, US-028, US-029; FR-RSA-01 – 03; NFR-008, NFR-011, NFR-016 (proposed).

---

#### S9 – MVP hardening & integration

- **Objectives:** make the Must scope release-ready for the MVP (SP2 Week 9).
- **Scope:** no new features; security review, end-to-end journeys, RTL/accessibility audit, device matrix, logging and backups.
- **Included features:** all Must features.
- **Tasks and subtasks:**
  1. Run E2E journeys TC-E2E-01 (routine), 02 (emergency), 03 (trust chain).
  2. Security review against `Security_issues.md` Must-level SEC items; fix findings.
  3. Accessibility audit (contrast, scaling, screen-reader labels) and full RTL review (NFR-007, NFR-010).
  4. Android device matrix (NFR-012) – devices and versions to be agreed.
  5. Operations: automated backups verified by a restore test (GAP-22), error and activity logging verified to contain no PII/tokens/locations.
  6. Performance smoke test against NFR-016 proposed targets if approved.
  7. Usability check of the emergency flow with users (NFR-008) – ethical testing rules (SRS 3.7).
- **Dependencies:** S2 – S8.
- **Prerequisites:** NFR-016 decision for any performance gate.
- **Major IT additions [IT] – Red Team vs Blue Team round 1 (MIT-06):**
  8. Pre-flight: confirm rules of engagement, isolation and target list (TC-RVB-001).
  9. Run TC-RVB-002 – TC-RVB-011 (Nmap, Hydra, Ettercap or Bettercap, hping3 or slowloris, auto-block, optional honeypot) against Lab N with the MVP deployed in the DMZ; Blue Team records detection and blocking times from the SIEM/IDS.
  10. Run the file-security attacks of ITR-DOC-08 (EICAR, wrong extension, modified stored document) as part of the exercise.
  11. Produce the results table (attack, detected, blocked, detection time, mitigation time, evidence); fix Critical/High findings and re-test.
- **Expected deliverables:** MVP build; test report; known-issues list.
- **Acceptance criteria:** all Must stories' acceptance criteria pass; no open Critical/High security finding; MVP acceptance checklist (`Test_scenarios.md` 9) passed; **[IT]** Red vs Blue round 1 results table complete with evidence; S8A comparison table reviewed.
- **Definition of Done:** common DoD; supervisor sign-off of MVP.

---

#### S10 – Chat, ratings and service history

- **Objectives:** complete trust and communication features.
- **Scope:** C-09, M-06; C-10; M-09; C-06 reviews; C-15 service record view.
- **Included features:** F-13, F-15, F-17.
- **Tasks and subtasks:**
  1. Chat thread per request after acceptance only, between the two parties only; real-time; push when closed; offline queue with sent/failed state; history on open; server-side validation; retention per RC-13.
  2. Rating prompt on Completed (C-10) and from C-11/C-08 later; rating scale per RC-11; one per request; average recomputation; used in matching.
  3. M-09 read-only reviews, average, completed services; C-06 reviews list.
  4. C-15 per-vehicle service record (newest first, Completed only).
  5. Tests: TC-CHT-*, TC-RAT-*, TC-HIS-*.
- **Dependencies:** S7.
- **Prerequisites:** RC-11 (scale, edit), RC-13.
- **Expected deliverables:** chat, rating, history.
- **Acceptance criteria:** US-010, US-036, US-039, US-040 pass.
- **Definition of Done:** common DoD.

---

#### S11 – Spare-parts marketplace

- **Objectives:** vehicle-compatible parts browsing and order requests linked to jobs.
- **Scope:** C-13, C-14, M-07; order request creation and display in request details.
- **Included features:** F-11.
- **Tasks and subtasks:**
  1. Load the curated sample catalogue (ASM-07) using the approved compatibility model (PRO-04 / INC-06).
  2. C-13 list filtered by selected vehicle; search within compatible parts; empty state explaining the sample catalogue.
  3. C-14 details and compatibility; "Order for this request" only with an Accepted request the user owns.
  4. M-07 pre-filtered by the job's vehicle; assigned mechanic only.
  5. Without an active request: ask to attach to a request; stand-alone orders only if RC-07 allows.
  6. Order request display to both parties; status screens only if IA-08/RC-07 answered.
  7. Tests: TC-PRT-*.
- **Dependencies:** S6, S7.
- **Prerequisites:** RC-07 (at least: stand-alone orders yes/no, catalogue maintenance); INC-06 resolved.
- **Expected deliverables:** parts marketplace (order request creation only).
- **Acceptance criteria:** US-030 – US-033 pass; an unassigned mechanic cannot create an order for a request.
- **Definition of Done:** common DoD.

---

#### S12 – Reporting & admin user management

- **Objectives:** complete moderation and account administration.
- **Scope:** C-18 report; A-05 users list/search/filter; A-06 details and actions; A-07 reports list; A-02 new reports count.
- **Included features:** F-16, F-19 (A-05 – A-07).
- **Tasks and subtasks:**
  1. C-18: report a mechanic (from C-06) or a review; reason required; confirmation; reporter identity never shown to the mechanic.
  2. A-05: list and search; filter by role and mechanic verification status.
  3. A-06: profile details (documents only via A-04); account actions per RC-11 with confirmation and audit log; effect on active requests per GAP-09.
  4. A-07: reports newest first with reporter, target, reason; report status if GAP-18 approved.
  5. Tests: TC-RPT-*, TC-ADM-005 – 013.
- **Dependencies:** S4, S10.
- **Prerequisites:** RC-11 (actions, reasons, report handling).
- **Expected deliverables:** moderation and user administration.
- **Acceptance criteria:** US-041 – US-045 pass; every admin action appears in the audit log.
- **Definition of Done:** common DoD.

---

#### S13 – Final hardening, performance & UAT

- **Objectives:** final product quality (SP2 Week 12), aligned with the testing window (SP2 Weeks 10–11).
- **Scope:** full regression, performance and reliability tests, security re-test, UAT with recruited users, documentation (user guides listed in SRS 2.6).
- **Tasks and subtasks:**
  1. Full regression of `Test_scenarios.md`.
  2. Performance and reliability scenarios (Section 8 of `Test_scenarios.md`) against approved targets.
  3. Security re-test of all High/Critical threats; dependency vulnerability scan.
  4. UAT sessions (customer, mechanic, admin) with informed consent and anonymised data.
  5. User documentation: Customer User Guide (AR/EN), Mechanic Quick Guide, Admin Guide, Installation Guide, in-app help and privacy notice (SRS 2.6).
- **Dependencies:** S9 – S12.
- **Major IT additions [IT]:**
  6. Red vs Blue round 2: full re-run of TC-RVB-* after all fixes; compare detection/mitigation times with round 1.
  7. Final run of the three availability experiments with the final code (TC-AVL-001 – 005) for the report.
  8. Final AI evaluation on the held-out synthetic set (TC-AIV-013).
  9. Security documentation for the report: zone diagram, rule matrix, Red vs Blue tables, DoS comparison, AI error rates, limitations (DDoS, no liveness, no advanced forgery detection).
- **Expected deliverables:** release candidate; final test report; guides.
- **Acceptance criteria:** all Must and Should stories pass or have an approved deferral; no open Critical/High security finding; approved performance targets met.
- **Definition of Done:** common DoD; supervisor and committee acceptance.

### 5.4 Common Definition of Done (applies to every sprint)

1. Every included story's acceptance criteria (US document, Given/When/Then) pass in the test environment, with the matching `Test_scenarios.md` cases executed and recorded.
2. Authorization is enforced in the API for every new endpoint and socket event (deny by default; role, ownership and assignment checks), with negative tests.
3. Server-side validation exists for every input (NFR-004); all SQL is parameterized.
4. No password, token, exact location, document content or full address appears in logs or notification payloads.
5. All new user-facing strings exist in Arabic and English; RTL layout checked; controls have screen-reader labels; text scales.
6. Errors and empty states explain what to do next (IA 6).
7. Code merged through a reviewed pull request; the PR checklist includes the security items in `Security_issues.md` Section 7.
8. Any newly discovered ambiguity is added to Section 9 instead of being decided in code.
9. Traceability updated: each implemented item references its F-, US-, FR- and screen IDs.
10. **[IT]** New components and endpoints are placed in the correct zone; any new inter-zone flow is added to the rule matrix (PRO-13) with approval – no ad-hoc firewall rules.
11. **[IT]** Security-relevant operations introduced in the sprint emit SIEM events (authentication failures, authorization denials, admin actions, rejected uploads, document access, rate-limit rejections).
12. **[IT]** New services expose Prometheus metrics; dashboards updated.
13. **[IT]** No attack, DoS or load test was run outside the isolated lab; all identity-document test data is synthetic or consented and listed in the dataset register.

---

## 6. Feature-Level Implementation Guidance

For each feature: description, related stories and requirements, expected behaviour, business logic, inputs and outputs, validation, dependencies, error and exceptional conditions, and acceptance criteria. Acceptance criteria restate the documented Given/When/Then criteria in condensed form; the User Stories document remains authoritative. Items marked **Blocked** cannot be implemented until the referenced question is answered.

### F-01 Registration and role-based authentication

| Field | Guidance |
|---|---|
| Description | Create customer and mechanic accounts; authenticate every user with a signed JWT whose role decides the interface and allowed endpoints. |
| Stories / FRs / screens | US-001, US-002, US-003, US-004 · FR-AUTH-01, 02, 03, 04, 06, FR-VER-01 · NFR-001 – 004 · G-02, G-03, G-04, G-05, G-06, C-17, M-10 · UC-A-1, UC-A-3, UC-A-4 |
| Expected behaviour | Register: consent (F-20) → role → name, phone, login identifier, password → server validates → account created (mechanics also get MechanicProfile Pending) → user logged in → customer to C-16, mechanic to M-02. Login: credentials → bcrypt compare → JWT (user id, role, expiry) → C-01 / M-03 / M-01 by role and status. Every protected call carries the JWT in the Authorization header and is checked for signature, expiry and role. Log out removes the token and returns to G-02. |
| Business logic | One role per account; identifier unique; password only as bcrypt hash; generic login error; Pending/Rejected mechanics cannot reach job features; no partial account. |
| Inputs | Role (customer/mechanic), name, phone, login identifier (**RC-01**: email or phone), password, consent. |
| Outputs | User row (+ Consent, + MechanicProfile); JWT; role-specific landing screen. |
| Validation | All fields required; identifier format per RC-01; phone format (Egyptian mobile format proposed, GAP-31); password policy (**GAP-01**); identifier uniqueness checked server-side; role restricted to customer or mechanic (admin cannot be self-registered). |
| Dependencies | F-20 (consent), F-04 (mechanic next step), F-14 (device token at login), F-21. |
| Errors and exceptions | Missing field → inline error, submission blocked. Duplicate identifier → "account already exists" + offer login. Network/server failure → retry message, nothing saved. Wrong credentials → generic "incorrect login details". Expired/tampered token → refused, back to G-05. Password reset → **Blocked RC-02**. Repeated failed logins → lockout/rate limit (**GAP-02**). |
| Acceptance criteria | (1) Valid customer registration creates role=customer, logs in, opens vehicle setup. (2) Valid mechanic registration creates role=mechanic, status Pending, opens M-02, never matched. (3) Password stored only as bcrypt hash. (4) Login returns a JWT with id and role; role-specific interface opens. (5) Protected endpoint without token, with expired/tampered token or with the wrong role is refused. (6) Log out removes the token; later protected calls from the device are refused. |

### F-02 Profile management

| Field | Guidance |
|---|---|
| Description | Customers and mechanics view and edit their own name, phone and profile photo. |
| Stories / FRs / screens | US-005 · FR-AUTH-05 · C-17, M-10 · UC-A-5 |
| Expected behaviour | C-17/M-10 load the profile; edits validated and saved; a new photo uploads to storage (F-23) and only its reference is saved; "Profile saved" confirmation. |
| Business logic | Owner only (JWT user id = profile id); role, verification status and rating are never editable by the user. |
| Inputs | Name, phone, profile photo (optional). |
| Outputs | Updated User; confirmation. |
| Validation | Name required, length limit (to define); phone format; photo type/size (to define, GAP-11); reject any attempt to send role, status or rating fields (mass-assignment protection, SEC). |
| Dependencies | F-01, F-23. |
| Errors and exceptions | Invalid phone → inline error. Upload failure → previous photo kept, retry offered. Phone change when phone is the login identifier → **GAP-31** (re-verification needed?). |
| Acceptance criteria | (1) Valid edit is stored. (2) New photo stored in cloud storage with only a reference in the DB. (3) Failed upload keeps the old photo. (4) A user cannot edit another user's profile or their own role/status/rating. |

### F-03 Vehicle management

| Field | Guidance |
|---|---|
| Description | Customers store vehicle make, model and year; the vehicle is required for requests and filters spare parts. |
| Stories / FRs / screens | US-008, US-009 · FR-VEH-01, FR-VEH-02 · C-15, C-16, C-01 prompt · UC-2-1 |
| Expected behaviour | C-16 add/edit with make, model, year; C-15 lists vehicles; remove blocked while linked to an active request; vehicle gate on C-02, C-12, C-13 sends the user to C-16 and back. |
| Business logic | Owner only; all three fields required; year valid; registry integration out of scope; multiple vehicles **RC-03** (design for many, INC-05). |
| Inputs | Make, model, year. |
| Outputs | Vehicle; availability in C-02, C-12, C-13. |
| Validation | Required fields; year within a valid range (range to define, e.g. a minimum year to the next model year – proposal); make/model from a controlled list or free text (**OQ-17**); ownership on edit/remove. |
| Dependencies | F-01; used by F-07, F-10, F-11, F-17. |
| Errors and exceptions | Missing field / invalid year → blocked. Remove with active request → refused with explanation. Edit while a request is active → behaviour not specified (**GAP-16**). |
| Acceptance criteria | (1) Saved vehicle is linked to the customer. (2) No vehicle → request start redirects to add a vehicle. (3) Marketplace filters by the vehicle (verified in F-11). (4) Edits affect future requests and searches. (5) Removal blocked while an active request uses the vehicle. (6) A customer cannot edit or remove another customer's vehicle. |

### F-04 Mechanic onboarding and document upload

| Field | Guidance |
|---|---|
| Description | Collect a new mechanic's qualification documents and show verification status until an admin decides. |
| Stories / FRs / screens | US-002, US-011, US-013 · FR-VER-01, 02, 03, 05 · NFR-013 · M-01, M-02 · UC-3-1, UC-3-2 |
| Expected behaviour | After registration → M-02; files upload to access-controlled storage with progress; submit only when all succeed; mechanic enters A-03 queue; M-01 shows Pending ("Documents under review", requests disabled), Verified (push, features unlock), or Rejected (reason). |
| Business logic | Documents never visible to customers or other mechanics; Pending/Rejected excluded from matching; job features locked until Verified. |
| Inputs | One or more document files (**RC-04**: types, sizes, required set). |
| Outputs | MechanicDocument references; Pending status displayed. |
| Validation | File type and size per RC-04 (server-side, by content not only extension – SEC); required documents present before submit (RC-04); uploader is the owning mechanic. |
| Dependencies | F-01, F-05, F-23, F-14. |
| Errors and exceptions | Upload failure → retry, no partial submission. Unsupported file → rejected with message. Rejected → reason shown; resubmission **Blocked RC-04**. |
| Acceptance criteria | (1) Submitted files are stored and linked; mechanic appears in the queue. (2) Any non-admin request for the documents is denied. (3) Pending mechanic sees "Documents under review" with requests disabled. (4) On approval a push arrives and request features unlock. (5) On rejection the status and reason are shown. |

### F-05 Mechanic verification review

| Field | Guidance |
|---|---|
| Description | Admin checks documents against a checklist and approves or rejects the mechanic. |
| Stories / FRs / screens | US-014, US-015 · FR-VER-06, FR-VER-07 · A-02, A-03, A-04 · UC-3-4 |
| Expected behaviour | A-03 lists Pending mechanics oldest first; A-04 shows profile and documents (admin-only access); admin completes checklist; Approve (confirmation) → Verified + badge; Reject (confirmation + required reason) → Rejected; decision saved, logged and pushed. |
| Business logic | Only admins change status; badge text "documents reviewed by admin" (not a guarantee); only Verified mechanics enter matching. |
| Inputs | Checklist results (**RC-04**), decision, rejection reason (required on reject). |
| Outputs | Updated status; rejection reason; audit entry; push to mechanic. |
| Validation | Reason non-empty on reject; checklist complete before approve (if RC-04 defines mandatory items); mechanic currently Pending (no decision on an already-decided mechanic unless re-review is defined); caller has admin role. |
| Dependencies | F-04, F-19, F-14, F-23, audit log (PRO-03). |
| Errors and exceptions | Documents fail to load → retry, decision disabled. Reject without reason → blocked. Two admins deciding simultaneously → last-write must not silently override (proposed conditional update, GAP-05 pattern). |
| Acceptance criteria | (1) Opening a mechanic shows documents and profile. (2) Approve sets Verified, shows badge, notifies, makes eligible. (3) Reject with reason sets Rejected, notifies with reason; never matched. (4) Non-admin tokens cannot change status. (5) Every decision is in the audit log. |

### F-06 Mechanic expertise and availability

| Field | Guidance |
|---|---|
| Description | Record the service types a mechanic offers and whether they are currently available. |
| Stories / FRs / screens | US-012 · FR-VER-04 · M-03 (switch), M-08, M-10 · UC-3-3 |
| Expected behaviour | M-08 lists service types; mechanic selects ≥1; availability switch on M-03/M-08; while available the current location is stored for distance; changes affect matching immediately. |
| Business logic | Unavailable → excluded from matching; expertise drives the service-type filter and the expertise score; location permission denied → cannot be available. |
| Inputs | Service types (list **RC-14**); availability; device location. |
| Outputs | MechanicProfile.expertise, availability, current_location. |
| Validation | ≥1 service type; service types exist; location coordinates valid and plausible (within/near service area – GAP-15, GAP-20); caller is the owning Verified mechanic. |
| Dependencies | F-04, F-05, F-08, F-22. |
| Errors and exceptions | No service type → blocked. Location denied → availability switch disabled with explanation. Stale location (app closed) → **RC-05 / INC-14**. Schedule-based availability → **Blocked RC-05**. |
| Acceptance criteria | (1) Selected expertise is used by the service-type filter. (2) Unavailable mechanic is excluded until available again. (3) While available, current location is used for distance. |

### F-07 Service request creation (on-demand booking)

| Field | Guidance |
|---|---|
| Description | Customer requests repair or maintenance at current location or home, at "now" or a preferred time. |
| Stories / FRs / screens | US-016, US-017, US-018 · FR-REQ-01, 02, 03, 04 · C-01, C-02, C-03, C-04 · UC-1-1, UC-1-2 |
| Expected behaviour | C-02 collects service type, vehicle, time, description, photos → C-03 GPS pin / drag / manual address (geocoded) → C-04 summary and confirm → API validates, saves Submitted, stores photos → matching runs (F-08) → C-05. |
| Business logic | Vehicle required; confirmation before submission; location stored on the request but hidden from mechanics until acceptance. |
| Inputs | Required: service type, vehicle, location. Optional: requested time (default now), description, photos. |
| Outputs | ServiceRequest (Submitted), RequestPhotos; ranked list. |
| Validation | Service type exists (RC-14); vehicle owned by the caller; coordinates valid and within service area (GAP-15); requested time not in the past and within a booking horizon (**RC-12**); description length limit (to define); photo type/size (to define); idempotency key present (PRO-06). |
| Dependencies | F-03, F-08, F-20, F-22, F-23. |
| Errors and exceptions | No vehicle → C-16. Location denied → manual address only. Geocoding fails / address not found → message, ask to adjust (not specified – proposed). Photo upload fails → retry or submit without photos. Offline → kept and resent once (no duplicates). Future time → **Blocked RC-12** (INC-11). |
| Acceptance criteria | (1) Service type and vehicle selection accepted. (2) GPS captured and shown on a pin. (3) Optional photos uploaded and linked. (4) Confirmation shown before sending. (5) Saved with status Submitted and matching runs. (6) Adjusted pin or geocoded address is used. (7) Offline submission is resent when the connection returns, exactly once. (8) "Now" or future time stored (future only after RC-12). |

### F-08 Location- and expertise-based matching

| Field | Guidance |
|---|---|
| Description | Filter and rank mechanics; WeightedScoreStrategy for routine, NearestFirstStrategy for emergency. |
| Stories / FRs / screens | US-024, US-025, US-026, US-028 · FR-MAT-01 – 05, FR-RSA-02 · NFR-014 · C-05, C-06 · UC-1-3, UC-1-5 |
| Expected behaviour | Step 1 filter (Verified, available, service type in expertise) → Step 2 Haversine distance, drop beyond radius → Step 3 score (normalised distance, average rating, expertise match) → Step 4 return top N to C-05. Emergency: nearest-first. |
| Business logic | Only stated criteria; no favouring; Pending/Rejected never appear; criteria explained to users; strategy swappable without changing other modules. |
| Inputs | Request location, service type, request type, requested time; mechanic data. |
| Outputs | Ordered list: id, name, photo, badge, rating, distance, expertise. |
| Validation | Request belongs to the caller; request in Submitted (or re-match state per RC-08); configuration values present (radius, weights, N, unrated default – **RC-06**). |
| Dependencies | F-05, F-06, F-15, F-22. |
| Errors and exceptions | No mechanic passes filters → empty state "try later or change time". Mechanic location missing → mechanic excluded (proposed). Ties → deterministic tie-break (**OQ-18**). Future-time availability → **Blocked RC-05/RC-12**. |
| Acceptance criteria | (1) Non-Verified, unavailable and wrong-expertise mechanics excluded. (2) Haversine distance computed; beyond-radius excluded. (3) Each remaining mechanic gets a combined score; results in descending order. (4) Strategy replaceable without changing other modules. (5) Only distance, rating and expertise affect order. (6) Profile shows name, photo, badge, expertise, average rating, reviews, completed services, distance; never documents. (7) Emergency uses nearest-first. |

### F-09 Mechanic selection and booking confirmation

| Field | Guidance |
|---|---|
| Description | Customer picks a mechanic or accepts the best match; the mechanic accepts or declines. |
| Stories / FRs / screens | US-019, US-020, US-021 · FR-REQ-05, 06, 07 · C-05, C-06, C-07, M-04, M-05 · UC-1-4, UC-1-6 |
| Expected behaviour | Choice → RequestOffer Pending, status Awaiting acceptance, push to mechanic → M-04 shows service type, vehicle, description, photos, distance → Accept: atomic assignment, status Accepted, customer updated live, exact location revealed to that mechanic → Decline: offer closed, customer informed and returned to remaining list. |
| Business logic | One assigned mechanic; only the offered mechanic can accept; chat, parts and location unlock only after acceptance; an unavailable mechanic cannot accept. |
| Inputs | Chosen mechanic or "best match"; Accept/Decline. |
| Outputs | Assigned mechanic and Accepted status, or a decline notice. |
| Validation | Chosen mechanic is in the request's current result list and still eligible; offer belongs to the caller; offer still Pending; request still Awaiting acceptance (conditional update). |
| Dependencies | F-08, F-12, F-14, F-20. |
| Errors and exceptions | Decline → back to list (re-run vs reuse **GAP-13**). No response → **Blocked RC-08**. Customer cancels → **Blocked RC-08**. Second offer while one pending → **OQ-02 / GAP-05**. Race between accept and cancel/time-out → server decides atomically. |
| Acceptance criteria | (1) Ranked list shows required fields in order. (2) Tapping opens the profile. (3) Choice sets Awaiting acceptance and sends to that mechanic. (4) Mechanic receives a push even with the app closed. (5) M-04 shows distance, not exact location. (6) Accept sets Accepted and notifies the customer in real time. (7) Decline informs the customer and offers the remaining mechanics. (8) Empty results show the "no available mechanics nearby" state. |

### F-10 GPS roadside assistance

| Field | Guidance |
|---|---|
| Description | One-tap emergency request sharing exact location, dispatched nearest-first, continuing into a normal repair. |
| Stories / FRs / screens | US-027, US-028, US-029 · FR-RSA-01, 02, 03 · NFR-008 · C-01, C-12, C-03, C-07, C-08, M-03, M-04, M-05 · UC-1-7 |
| Expected behaviour | Emergency button (C-01) → C-12 with auto GPS → one confirmation → request type Emergency → NearestFirstStrategy → nearest eligible mechanics get push + in-app alert marked Emergency → first acceptance assigns → customer sees mechanic name, profile, status → standard lifecycle. |
| Business logic | ≤ 1 tap + 1 confirmation; large high-contrast one-hand control; nearest-first replaces weighted ranking; exact location visible only to the accepting mechanic. |
| Inputs | Confirmation; location (auto or adjusted); optional note, photo. Vehicle and service type: **OQ-01 / INC-09**. |
| Outputs | Emergency ServiceRequest; offers; assigned mechanic. |
| Validation | Coordinates present and valid; idempotent submission; caller is a customer; no duplicate open emergency for the same customer (proposed, OQ-02). |
| Dependencies | F-03, F-08, F-12, F-14, F-20, F-22. |
| Errors and exceptions | Weak GPS → adjust pin or type address. Offline → resend once. No mechanic in range → message (escalation **GAP-14**). Two acceptances → **Blocked RC-09** (must be atomic whatever the rule). Customer outside service area → **GAP-15**. |
| Acceptance criteria | (1) Emergency control visible, large, high-contrast on C-01. (2) One tap + one confirmation creates an Emergency request with GPS attached. (3) Note/photo optional. (4) Weak GPS allows pin/address. (5) Nearest-first used. (6) Nearest eligible mechanics get a push and alert marked Emergency. (7) On acceptance the customer immediately sees name, profile, status. (8) Accepted emergency shows customer location with directions and follows the standard lifecycle (chat and parts per OQ-19). |

### F-11 Vehicle-linked spare-parts marketplace

| Field | Guidance |
|---|---|
| Description | Find parts compatible with the vehicle; submit an order request linked to a service request. |
| Stories / FRs / screens | US-030, US-031, US-032, US-033 · FR-PRT-01, 02, 03 · C-13, C-14, C-08, M-05, M-07 · UC-2-3, UC-2-4 |
| Expected behaviour | C-13 lists parts compatible with the selected vehicle; search within compatible parts; C-14 details and compatibility; "Order for this request" from an active request (C-08) or job (M-07) creates a PartOrderRequest visible to both parties. |
| Business logic | Always filtered by compatibility; order must link to a request the user owns or is assigned to; curated sample catalogue. |
| Inputs | Vehicle, search text, part, target request. |
| Outputs | Filtered list; PartOrderRequest. |
| Validation | Vehicle owned by caller (customer) or belongs to the caller's assigned job (mechanic); part compatible with the request's vehicle; request in Accepted/active state; search text length and characters bounded. |
| Dependencies | F-03, F-09, F-12. |
| Errors and exceptions | No compatible parts → empty state explaining the sample. No active request → ask to attach (stand-alone **Blocked RC-07**). Unassigned mechanic → refused. Fulfilment, price, status → **Blocked RC-07/RC-10**. |
| Acceptance criteria | (1) Only compatible parts listed by default. (2) Search limited to compatible parts. (3) Details show compatibility. (4) Order from an active request is linked and visible to both parties. (5) Unassigned mechanic cannot order. (6) Job parts pre-filtered by the job's vehicle. (7) Browsing works without a request; ordering asks to attach. |

### F-12 Request status tracking

| Field | Guidance |
|---|---|
| Description | Real-time status for customers; the assigned mechanic advances the status. |
| Stories / FRs / screens | US-022, US-023, US-034, US-035 · FR-TRK-01, 02, 03, FR-REQ-08, 09 · NFR-011 · C-01, C-08, C-11, M-03, M-05 · UC-1-8, UC-1-9, UC-1-11 |
| Expected behaviour | M-05 buttons advance Accepted → On the way → In progress → Completed; API validates, saves with timestamp, emits on the request room; FCM if closed; C-08 updates automatically; reconnect refreshes; Completed → service history and rating prompt; lists on C-11 and M-03. |
| Business logic | Only the assigned mechanic changes status; forward only, no skipping; every change time-stamped; both parties see the same status. |
| Inputs | Next-status action. |
| Outputs | New status; real-time event; push. |
| Validation | Caller is the assigned mechanic; requested status is exactly the next allowed status (conditional update on current status); idempotent retry. |
| Dependencies | F-09, F-14, Socket.IO, F-17, F-15. |
| Errors and exceptions | Socket drop → auto-reconnect, FCM fallback, refresh. Mechanic offline → retried when online (no double advance). Skip or backward → refused. Cancellation → **Blocked RC-08**. Customer disputes completion → **GAP-08**. |
| Acceptance criteria | (1) Order enforced; no skip; no backward move. (2) Change saved and pushed in real time (Socket.IO) or FCM when closed. (3) Completed adds to the service record and prompts rating. (4) Tracking screen updates without refresh; reconnect refreshes. (5) Four-step indicator. (6) Customer sees only own requests; mechanic only own jobs. |

### F-13 In-app chat

| Field | Guidance |
|---|---|
| Description | Customer and assigned mechanic message each other without sharing phone numbers. |
| Stories / FRs / screens | US-036 · FR-TRK-04 · C-08, C-09, M-05, M-06 · UC-1-10 |
| Expected behaviour | Thread per request; messages saved then delivered via Socket.IO; push if closed; history on open; offline queue; sent/failed state. |
| Business logic | Only after acceptance; only between the two parties; validated server-side. |
| Inputs | Message text (types **RC-13**). |
| Outputs | ChatMessage delivered. |
| Validation | Caller is the request's customer or assigned mechanic; request status allows chat (Accepted .. Completed? retention **RC-13**); body non-empty, max length (to define), plain text only (no HTML rendering); rate limit per sender (proposed). |
| Dependencies | F-09, F-14, Socket.IO. |
| Errors and exceptions | Not accepted → chat unavailable. Offline → queued and resent once. Failure → marked failed with retry. Abusive content → no report path (**GAP-28**). |
| Acceptance criteria | (1) After acceptance, a message appears for the other party in real time. (2) Closed app → push. (3) Not accepted → chat unavailable. (4) Third parties cannot read or post. |

### F-14 Push notifications

| Field | Guidance |
|---|---|
| Description | FCM notifications for defined events; fallback for live updates. |
| Stories / FRs / screens | US-038 · FR-NOT-01, FR-NOT-02 · deep links IA 4.2 |
| Expected behaviour | At login the app registers its FCM token; events trigger a localised message to the recipient's token(s); tapping opens the related screen (logged out → G-05 first). |
| Business logic | Event list fixed (Section 4.9); no sensitive data; only users entitled to the event's data receive it. |
| Inputs | Event, recipient. |
| Outputs | Device notification with deep link. |
| Validation | Recipient entitlement checked at send time; payload contains only IDs and localised text; deep-link target re-authorised by the API when opened. |
| Dependencies | FCM, F-01; used by F-04, F-05, F-09, F-10, F-12, F-13. |
| Errors and exceptions | Permission denied → in-app updates only. Invalid/expired token → removed, refreshed at next login. FCM unavailable → status still visible on reconnect/refresh. Logged-out device → should receive nothing (**GAP-03**). |
| Acceptance criteria | (1) Mechanic notified of new requests and emergencies. (2) Customer notified of acceptance, decline, each status change, chat messages, completion. (3) Mechanic notified of verification decisions. (4) Tap opens the related screen. (5) No exact location or other sensitive data in any notification. |

### F-15 Rating and review

| Field | Guidance |
|---|---|
| Description | Customer rates and reviews the mechanic after completion; ratings feed reputation and matching. |
| Stories / FRs / screens | US-039, US-040 · FR-RAT-01, FR-RAT-02 · C-08, C-10, C-11, C-06, M-09 · UC-4-1 |
| Expected behaviour | On Completed: C-10 opens or a push invites; rating + optional text; one Review per request; avg_rating recomputed and used by later matching; reviews on C-06 and read-only on M-09. |
| Business logic | Only the customer of a Completed request; once per request; mechanics cannot edit/delete; reviews reportable. |
| Inputs | Rating (scale **RC-11**, ASM-03), optional text. |
| Outputs | Review; updated average. |
| Validation | Request Completed, caller is its customer, no existing review (unique constraint); rating within scale; text length limit and stored as plain text. |
| Dependencies | F-12, F-08, F-16, F-17. |
| Errors and exceptions | Skip → rate later from C-11 (time window not specified, INC-15). Second attempt → refused. Not Completed → refused. Edit own review → **Blocked RC-11**. |
| Acceptance criteria | (1) Completed → star rating and optional text possible. (2) Average and review list update; used in later matching. (3) Not Completed → refused. (4) Already rated → refused. (5) Mechanic sees average, reviews, completed services, without edit/delete. |

### F-16 Reporting mechanics and reviews

| Field | Guidance |
|---|---|
| Description | Customers flag a mechanic or a fake/abusive review for admin investigation. |
| Stories / FRs / screens | US-041, US-045 · FR-RAT-03, FR-ADM-04 · C-06, C-18, A-02, A-07 · UC-4-2, UC-5-3 |
| Expected behaviour | From C-06 or a review → C-18 → reason → submit → "Report sent"; stored; appears on A-07 newest first with reporter, target, reason. |
| Business logic | Reports visible only to admins; reporter identity never shown to the mechanic. |
| Inputs | Target (mechanic or review), reason (list **RC-11**). |
| Outputs | Report; confirmation. |
| Validation | Target exists; reason non-empty and length-limited; caller is a customer (mechanic reporting **RC-11**); duplicate handling (**GAP-18**); rate limit (proposed). |
| Dependencies | F-15, F-19. |
| Errors and exceptions | Empty reason → blocked. Duplicate report → Not Specified. Admin follow-up actions → **Blocked RC-11**. |
| Acceptance criteria | (1) Report with reason is stored and sent to admins. (2) Confirmation shown. (3) A-07 lists reporter, target, reason, newest first. (4) Mechanics and other customers cannot read reports. |

### F-17 Service history (mechanic and vehicle)

| Field | Guidance |
|---|---|
| Description | Record of completed services on the mechanic profile and the customer's vehicle record. |
| Stories / FRs / screens | US-010, US-026, US-040 · FR-VEH-03, FR-MAT-05, FR-RAT-02 · C-06, C-15, M-09 · UC-2-2 |
| Expected behaviour | Completed increments completed_count; C-15 lists completed requests per vehicle (date, service type, mechanic, newest first); C-06/M-09 show completed services and reviews. |
| Business logic | Only Completed requests counted; history not editable by users. |
| Inputs | None (derived). |
| Outputs | Lists and counts. |
| Validation | Vehicle record visible only to the owning customer; mechanic summary public on profiles. |
| Dependencies | F-12, F-15. |
| Errors and exceptions | No history → empty state. Vehicle edited/removed later → history consistency (**GAP-16**). |
| Acceptance criteria | (1) Completed requests listed with date, service type, mechanic name, newest first. (2) Non-completed requests absent. (3) Counts on C-06 and M-09 match completed requests. |

### F-18 Mechanic job management

| Field | Guidance |
|---|---|
| Description | One place for mechanics to manage incoming, active and completed jobs. |
| Stories / FRs / screens | US-020, US-023, US-029 · FR-REQ-06, FR-REQ-09 · NFR-009 · M-03, M-04, M-05 · UC-1-6, UC-1-11 |
| Expected behaviour | M-03 groups Incoming, Active, Completed with emergencies highlighted and the availability switch; Incoming → M-04 accept/decline; Active → M-05 map, status buttons, chat, parts. |
| Business logic | Only jobs offered or assigned to the mechanic; large Accept/Decline, clear icons, minimal text. |
| Inputs | Accept/Decline, status updates, availability. |
| Outputs | Updated lists. |
| Validation | Mechanic Verified; job ownership on every call. |
| Dependencies | F-06, F-09, F-11, F-12, F-13. |
| Errors and exceptions | No jobs → empty state with availability reminder. Several active jobs at once → **OQ-03**. Directions in external app → Not Specified. |
| Acceptance criteria | (1) Jobs grouped Incoming, Active, Completed. (2) Active job gives status update, chat and customer location. (3) Mechanic sees only own offered/assigned jobs. (4) Accepted emergency shows location with directions. |

### F-19 Admin user management

| Field | Guidance |
|---|---|
| Description | Web admin panel: login, dashboard, users, account actions, reports. |
| Stories / FRs / screens | US-042, US-043, US-044, US-045 · FR-ADM-01 – 04 · A-01 – A-07 · UC-5-1, UC-5-2, UC-5-3 |
| Expected behaviour | A-01 issues admin JWT → A-02 counts (pending verifications, new reports) → A-05 list/search/filter → A-06 details and actions → A-07 reports; all actions logged. |
| Business logic | Admin endpoints refuse non-admin tokens; documents viewable only in A-04. |
| Inputs | Credentials, search terms, filters, account actions (**RC-11**). |
| Outputs | Lists, details, saved and logged actions. |
| Validation | Admin role on every call; search input bounded and parameterized; action allowed for target state (to define with RC-11); confirmation for destructive actions. |
| Dependencies | F-01, F-05, F-16, audit log. |
| Errors and exceptions | Invalid login → refused (lockout GAP-02/GAP-04). Session expiry → A-01. Account actions → **Blocked RC-11**; effect on active requests **GAP-09**. |
| Acceptance criteria | (1) Admin credentials → admin JWT → dashboard. (2) Customer/mechanic tokens refused on admin endpoints. (3) Users filterable by role and verification status. (4) User details shown; documents only on A-04. (5) Each account action saved and logged. (6) Reports listed newest first with reporter, target, reason. |

### F-20 Consent, privacy and location protection

| Field | Guidance |
|---|---|
| Description | Consent before processing, data minimisation, location only for the assigned mechanic during an active request. |
| Stories / FRs / screens | US-006, US-037 · FR-PRIV-01, FR-PRIV-02 · NFR-005, NFR-006, NFR-013 · G-03, C-02, C-12, M-08, M-04, M-05, C-17, M-10 · UC-A-2 |
| Expected behaviour | G-03 explains data use and records consent (version) before registration completes; permissions requested with explanation when first needed; before acceptance mechanics see distance only; after acceptance only the assigned mechanic sees exact location; after Completed it is hidden; documents admin-only; notifications carry no location. |
| Business logic | Enforced in the API by role and assignment, not only UI. |
| Inputs | Consent; permission choices. |
| Outputs | Consent record; enforced visibility. |
| Validation | Consent flag true and version recorded; every response serializer checks entitlement before including location fields. |
| Dependencies | F-01, F-09, F-12, F-23. |
| Errors and exceptions | Consent refused → registration cannot complete. Location refused → manual address (customer) / cannot be available (mechanic). Consent wording, retention, account deletion → **Blocked RC-15**. Re-consent when the notice version changes → not specified (GAP-17). |
| Acceptance criteria | (1) Registration blocked until consent. (2) Location permission asked with explanation; denial offers manual address. (3) Before acceptance only distance is visible. (4) After acceptance only the assigned mechanic sees exact location. (5) After Completed the location is no longer visible to the mechanic. (6) No exact location in notifications. |

### F-21 Localisation and accessibility

| Field | Guidance |
|---|---|
| Description | Arabic (full RTL) and English; WCAG 2.1/2.2 accessibility. |
| Stories / FRs / screens | US-007 · FR-LOC-01 · NFR-007, NFR-010 · G-01, C-17, M-10, all mobile screens · UC-A-5 |
| Expected behaviour | Language chosen on G-01, changeable in settings; Arabic mirrors layout, navigation, icons; WCAG contrast; text scales with phone setting; screen-reader labels on all controls; notification text in the user's language. |
| Business logic | All user-facing strings in both languages; RTL checked from the first prototype. |
| Inputs | Language choice. |
| Outputs | Localised interface; User.language and device preference. |
| Validation | Language value ar or en. |
| Dependencies | All screens. |
| Errors and exceptions | Missing translation → English fallback and logged as a defect. Mixed-direction content (Latin names, numbers, plate numbers in Arabic UI) must render correctly (proposed test). |
| Acceptance criteria | (1) Arabic → all screens RTL. (2) English → LTR. (3) Text scales with phone setting. (4) Contrast meets WCAG; all controls labelled for screen readers. |

### F-22 Maps and geolocation integration

| Field | Guidance |
|---|---|
| Description | Google Maps for maps, geocoding, distance display; device GPS for location. |
| Stories / FRs / screens | US-016, US-017, US-024, US-027, US-029 · FR-REQ-03 · C-03, C-12, M-05 |
| Expected behaviour | GPS read for customer (request) and mechanic (availability); C-03 and C-12 map with draggable pin; manual address converted to coordinates; M-05 shows customer location; list distances come from Haversine. |
| Business logic | Free-tier limits; map logic isolated so provider can be replaced. |
| Inputs | GPS coordinates, pin adjustments, address text. |
| Outputs | Coordinates on requests and mechanic profiles; rendered maps. |
| Validation | Latitude −90..90, longitude −180..180; plausibility vs service area (GAP-15); address text length bounded. |
| Dependencies | Google Maps Platform; F-07, F-08, F-10. |
| Errors and exceptions | Weak signal → pin adjust or manual address, accuracy hint, retry. Quota reached → degraded display (beyond that Not Specified). Geocoder returns several or no matches → not specified (proposed: let the user pick or adjust the pin). |
| Acceptance criteria | (1) Pin can be dragged and adjusted coordinates are used. (2) Manual address geocoded and used for matching. (3) M-05 shows the customer location after acceptance only. (4) Distances in lists match Haversine values. |

### F-23 Cloud file storage integration

| Field | Guidance |
|---|---|
| Description | Store mechanic documents, profile photos and service photos; DB keeps references only. |
| Stories / FRs / screens | US-005, US-011, US-016 · NFR-013 · C-02, C-12, C-17, M-02, M-10, A-04 |
| Expected behaviour | App uploads; storage returns a reference saved with the owning record; profile and service photos readable by the request's parties; documents readable only by admins. |
| Business logic | Documents never exposed to customers or other mechanics; types and sizes **RC-04**. |
| Inputs | Image or document files. |
| Outputs | Stored file; reference. |
| Validation | Type by content, size limit, image re-encoding/metadata strip (GAP-11), owner check, per-category access rule. |
| Dependencies | Storage provider (Not Specified); F-02, F-04, F-05, F-07, F-10. |
| Errors and exceptions | Upload failure → retry; no record with a broken reference. Orphaned files (uploaded but never attached) → clean-up not specified (proposed). |
| Acceptance criteria | (1) Upload stored and linked by reference. (2) Non-admin request for a mechanic document refused. (3) Request photos readable only by the request's customer, offered/assigned mechanic(s) and admins (proposal for the admin part – GAP-27). (4) Failed upload never leaves a broken reference. |

### 6.23A Impact of the IT document on existing features [IT]

No acceptance criterion of an existing feature is changed. The table lists what each affected feature must additionally respect; conflicts are recorded in Appendix A.2.

| Feature | Additional requirement from IT | Effect on v1 guidance | Conflict / decision |
|---|---|---|---|
| F-01 | Authentication events to SIEM; brute-force detection; API behind the edge | Adds logging and deployment constraints | – |
| F-04 | Documents pass the MIT-04 pipeline; rejection reasons from M11 | Upload path changes from "cloud storage" to M11 → Storage zone | INC-20, INC-22 (selfie), OQ-24 |
| F-05 | A-04 shows advisory findings; documents read only through M11 with hash check and SIEM logging | Review UI gains a panel; decision rules unchanged | GAP-43, OQ-30, INC-21 |
| F-10 | Emergency endpoints protected and measured under DoS | Adds rate policy and statelessness | INC-24, INC-26, OQ-26 |
| F-12 / F-13 | Socket.IO must work with three API replicas | Real-time design must support replicas | INC-24, OQ-27 |
| F-19 | Admin access possibly VPN-only; document access alerts | Deployment and monitoring constraints | OQ-23 |
| F-20 | Biometric and national-ID processing must be covered by consent and minimisation | Consent text and data inventory grow | INC-22, Security L-13 – L-15 |
| F-23 | Scan and type validation for all uploads (if OQ-31); documents no longer in generic cloud storage | Storage adapter scope narrows to photos | INC-20, OQ-31 |

### 6.24 MIT-01 Network segmentation and secure access [IT]

| Field | Guidance |
|---|---|
| Objective | Separate the platform into five zones (plus the Verification segment and optional honeypot) behind one firewall, expose only the edge, and restrict management to VPN. |
| Scope | Lab N in S1A; production mapping is a separate decision (OQ-25). |
| Required technologies | pfSense or OPNsense; WireGuard or IPsec; NGINX or HAProxy (OQ-22). |
| Requirements | ITR-NET-01 – 07, ITR-NET-09 (optional); NFR-001, NFR-002, NFR-015. |
| Prerequisites | S0: zone model, rule matrix (PRO-13), tool choice, lab platform (TD-15). |
| Dependencies | Required by every later sprint that deploys a component. |
| Implementation tasks | S1A tasks 1 – 5, 9 – 10; S2 tasks 11 – 12. |
| Expected behaviour | Only R-01 – R-12 flows succeed; all other flows are dropped and logged; management UIs answer only VPN clients. |
| Validation | Rule table reviewed against PRO-13; no "any" rules; WAN management disabled. |
| Errors and exceptions | VPN down → no management access (by design); emergency access procedure to the firewall console documented (proposed). |
| Expected deliverables | As-built diagram, rule table, VPN profiles. |
| Acceptance criteria | TC-NET-001 – TC-NET-015 pass. |
| Definition of Done | Common DoD items 10 – 13; supervisor review of the rule table. |
| Security / tests | Security TH-61 – TH-66, TH-69; SEC-39 – SEC-45. |

### 6.25 MIT-02 Security monitoring (IDS, SIEM, metrics, automatic blocking) [IT]

| Field | Guidance |
|---|---|
| Objective | Collect logs from every zone, detect attacks and abnormal document access, alert, and block attacking IPs; collect performance metrics for experiments. |
| Scope | Monitoring zone in Lab N; Prometheus/Grafana also in Lab A. |
| Required technologies | Suricata; Wazuh or ELK; Prometheus; Grafana; optional Cowrie. |
| Requirements | ITR-NET-05, 08, 09; ITR-DOC-05, 06; ITR-AVL-03, 06; NFR-015; SEC-19, SEC-20, SEC-36. |
| Prerequisites | S1A network; clock synchronisation. |
| Dependencies | Every sprint ships its security events (DoD item 11); S3A adds document rules; S8A adds availability dashboards. |
| Implementation tasks | S1A tasks 6 – 8; S2 task 13; S3A task 8; S8A task 5. |
| Expected behaviour | Scans, brute force, floods and abnormal document access create alerts with timestamps; auto-block acts per OQ-29; dashboards show legitimate vs attack traffic. |
| Validation | Each alert rule has a positive and a negative test (TC-SIEM-001 – 005). |
| Errors and exceptions | Log pipeline failure raises its own alert (TC-SIEM-006); auto-block false positive → time-limited block and manual unblock. |
| Expected deliverables | Alert rules; dashboards; response notes (who responds – GAP-36). |
| Acceptance criteria | TC-SIEM-001 – TC-SIEM-008 pass; TC-RVB detection columns can be filled from SIEM evidence. |
| Definition of Done | Common DoD; no document content or full national-ID numbers in SIEM events. |
| Security / tests | TH-67, TH-68, TH-90 – TH-92; SEC-45 – SEC-47, SEC-64, SEC-65. |

### 6.26 MIT-03 Roadside Assistance availability under DoS [IT]

| Field | Guidance |
|---|---|
| Objective | Keep Roadside Assistance available to legitimate users during a controlled single-source DoS and measure the effect of protection. |
| Scope | Lab A (local only); production DDoS protection only as a recommendation. |
| Required technologies | Docker, Docker Compose, NGINX (`limit_req`, `limit_conn`, `least_conn`), PostgreSQL, Prometheus, Grafana, k6, slowhttptest. |
| Requirements | ITR-AVL-01 – 09; US-027 – US-029; FR-RSA-01 – 03; NFR-008, NFR-011, NFR-016 (proposed). |
| Prerequisites | S8 endpoints and emergency rate policy (OQ-26); S1A monitoring; OQ-27, OQ-28. |
| Dependencies | S9 MVP sign-off uses the results; S13 final re-run. |
| Implementation tasks | S8A tasks 1 – 11; S8 tasks 9 – 11. |
| Expected behaviour | Experiment 3 keeps legitimate availability close to baseline while attack requests receive HTTP 429 and slow connections are cut; experiment 2 shows the degradation without protection. |
| Validation | Equal durations and identical legitimate load across experiments; legitimate and attack traffic measured separately; availability = 2xx ÷ legitimate requests. |
| Errors and exceptions | A replica fails → traffic continues on the others; database saturation → recorded as a limitation (TH-76, TH-77). |
| Expected deliverables | Comparison table; dashboards; limitation write-up (DDoS, carrier NAT). |
| Acceptance criteria | TC-AVL-001 – TC-AVL-015 executed with evidence; targets per OQ-28. |
| Definition of Done | Common DoD; supervisor review of the comparison table. |
| Security / tests | TH-71 – TH-77; SEC-49 – SEC-54. |

### 6.27 MIT-04 Document file security [IT]

| Field | Guidance |
|---|---|
| Objective | Protect uploaded documents as files: reject malicious or disguised files, prevent tampering, encrypt at rest, restrict and log access. |
| Scope | M11 intake and retrieval; Storage zone; hash store; key store; SIEM rules. |
| Required technologies | ClamAV, magic-byte detection, SHA-256, AES-256, SIEM. |
| Requirements | ITR-DOC-01 – 07, ITR-NET-06; FR-VER-02, FR-VER-03; NFR-013. |
| Prerequisites | S1A; PRO-15 (order), TD-16 (keys), TD-20 (updates), RC-04 (types, limits). |
| Dependencies | Required before S4 and S4A. |
| Implementation tasks | S3A tasks 1 – 10; S3 tasks 8 – 10 (photos); S4 tasks 8 – 10. |
| Expected behaviour | Invalid or infected files are rejected before any parsing, with a SIEM event; accepted documents are hashed, encrypted and stored; every access verifies the hash and is logged. |
| Validation | Type by magic bytes against the allow-list; size and dimension limits; hash comparison on every access. |
| Errors and exceptions | ClamAV unavailable → uploads refused (fail closed – proposed); hash mismatch → access blocked, alert, restore per GAP-35; key unavailable → no access, alert. |
| Expected deliverables | Pipeline; alert rules; key-handling description; backup approach. |
| Acceptance criteria | TC-DOC-001 – TC-DOC-014, TC-SIEM-001 – 003 pass. |
| Definition of Done | Common DoD; no plaintext document at rest anywhere (including temporary files – proposed). |
| Security / tests | TH-23 (expanded), TH-17 (expanded), TH-84 – TH-89; SEC-58, SEC-60 – SEC-63, SEC-70. |

### 6.28 MIT-05 AI document verification assistant (M11) [IT]

| Field | Guidance |
|---|---|
| Objective | Give the admin reliable warnings about documents (unreadable, inconsistent ID number, duplicate, low quality, face mismatch, possible editing) without deciding for them. |
| Scope | S1B PoC; S4A integration; S13 final evaluation. |
| Required technologies | Tesseract or EasyOCR; OpenCV; perceptual hashing; InsightFace or DeepFace; ELA with a small CNN or Random Forest; runtime per TD-18. |
| Requirements | ITR-AI-01 – 09; US-014, US-015; FR-VER-06, FR-VER-07; NFR-006. |
| Prerequisites | Data policy (SEC-67); OQ-24 for face match; GAP-32 thresholds; S3A for integration. |
| Dependencies | A-04 (S4); MIT-04 pipeline. |
| Implementation tasks | S1B tasks 1 – 9; S4A tasks 1 – 7; S13 task 8. |
| Expected behaviour | Findings appear on A-04 with confidence and reason; decision buttons behave exactly as in v1. |
| Validation | Each check's error rates measured on a labelled set before its warnings are enabled. |
| Errors and exceptions | Check fails to run → "unable to check" (not "pass"); M11 down → "assistant unavailable" (OQ-30); OCR uncertain → low confidence shown. |
| Expected deliverables | Evaluation reports (PoC and integrated); findings panel; model licence notes. |
| Acceptance criteria | TC-AIV-001 – TC-AIV-020 pass; TC-VER-010 – TC-VER-017 unchanged. |
| Definition of Done | Common DoD; supervisor confirms advisory wording. |
| Security / tests | TH-78 – TH-83, TH-93 – TH-95; SEC-55 – SEC-59, SEC-66, SEC-67. |

### 6.29 MIT-06 Red Team vs Blue Team security testing [IT]

| Field | Guidance |
|---|---|
| Objective | Attack the project's own environment and measure detection and blocking. |
| Scope | Lab N only; S9 round 1, S13 round 2; DoS attacks for availability are in S8A. |
| Required technologies | Kali Linux; Nmap; Hydra; Ettercap or Bettercap; hping3 or slowloris; EICAR test file. |
| Requirements | ITR-RVB-01 – 03; ITR-DOC-08. |
| Prerequisites | SEC-68 rules of engagement signed; controls under test implemented (S1A, S2, S3A, S8A); synchronised clocks. |
| Dependencies | MIT-02 evidence for detection times. |
| Implementation tasks | S9 tasks 8 – 11; S13 task 6. |
| Expected behaviour | Each attack is either detected and/or blocked, or recorded honestly as not detected with a follow-up action. |
| Validation | Pre-flight isolation check before every session (TC-RVB-001). |
| Errors and exceptions | Any sign that traffic left the lab → stop the session and report (SEC-68). |
| Expected deliverables | Results table; evidence archive (packet captures, SIEM screenshots/exports, tool output); remediation list. |
| Acceptance criteria | TC-RVB-001 – TC-RVB-012 executed and recorded. |
| Definition of Done | Common DoD; supervisor reviewed the results table. |
| Security / tests | TH-69, TH-70, TH-73, TH-96; SEC-68. |

---

## 7. Data & Integration Considerations

> This section describes entities, relationships and ownership at a conceptual level. It is **not** a database schema. The final ERD is an SP1 Week 12 deliverable (S0 task 3). Data types in SRS Appendix A are marked "proposed" by the SRS itself.

### 7.1 Main data entities (15, from FS 2.1 / SRS 3.3; 17 from v3)

> **[v3] Data model changes (decided).** Add **StatusHistory** (request id, from, to, actor, reason, time) and **AuditLog** (actor, action, target, reason, details such as AI findings shown, IP, time) – 17 entities. ServiceRequest: statuses Cancelled and Expired, vehicle snapshot, cancel reason, confirmed_at. ServiceType: price_min, price_max. MechanicProfile: car makes, roadside opt-in, location_updated_at, resubmission count. MechanicDocument: document type, SHA-256, HMAC of ID number, AI findings, delete_after. PartOrderRequest: status Requested / Acknowledged / Cancelled. Part compatibility as rows (part, make, model, year from, year to). Report: target types mechanic / customer / review / request, status New / Under review / Resolved. User: verified phone (unique), optional email, auth provider, admin level, account status.

| Entity | Purpose | Owner (who may write) | Readers | Sensitivity |
|---|---|---|---|---|
| User | Account, role, identity, language, photo ref | The user (own profile fields); system (role, created_at); admin (account actions RC-11) | Self; counterparty sees a subset (OQ-05); admin | High (PII, credentials hash) |
| Consent | Accepted notice version and time | System at registration | Self; admin (proposed) | Medium (legal evidence) |
| DeviceToken | FCM token per device | System on login | System only | Medium |
| Vehicle | Make, model, year | Owning customer | Owner; offered/assigned mechanic sees vehicle on M-04/M-05; admin | Low–Medium |
| MechanicProfile | Status, reason, expertise, availability, current location, avg rating, completed count | Mechanic (expertise, availability, location); admin via M3 (status, reason); system (rating, count) | Customers see public subset (C-05/C-06); matching; admin | High (current location) |
| MechanicDocument | Qualification file references | Mechanic (upload) | **Admins only** | High (identity documents likely – RC-04) |
| ServiceType | Service catalogue incl. is_emergency | Team/admin (maintenance not specified) | All | Low |
| ServiceRequest | Request, location, time, status, assignment | Customer (create); M4 state machine; assigned mechanic (status) | Customer; offered mechanic (without exact location); assigned mechanic (with location while active); admin | High (location, home address) |
| RequestPhoto | Photo references | Customer | Customer; offered/assigned mechanic; admin (GAP-27) | Medium–High (may reveal location) |
| RequestOffer | Which mechanics received the request and their response | System (M4/M6); offered mechanic (response) | Customer (outcome); that mechanic; admin | Low |
| ChatMessage | Messages per request | Customer and assigned mechanic | Those two; admin (GAP-27) | High (free text, may contain PII) |
| Part | Catalogue entry with compatibility | Team (seed data; maintenance RC-07) | All authenticated users | Low |
| PartOrderRequest | Part linked to a request | Customer or assigned mechanic | Both parties; admin | Low |
| Review | Rating and text per completed request | Customer (create; edit RC-11) | Public on profiles; mechanic (read-only); admin | Medium (reputation, UGC) |
| Report | Flag on a mechanic or review | Customer | Admins only | Medium (reporter identity) |

**Entities required by the documents but not in the 15 (INC-07):** status-change history (FR-TRK-01 "every change is time-stamped") and admin action / activity log (FR-ADM-03, FS F-05, F-19, NFR-015). **[Proposed PRO-03]**: add a StatusHistory entity (request, from, to, actor, timestamp) and an AuditLog entity (actor, action, target, timestamp, details without sensitive content).

### 7.2 Relationships [Confirmed – FS 2.2, SRS Figure 2]

- User (customer) 1 — 0..* Vehicle; 1 — 0..* ServiceRequest; 1 — 0..* Review (as author); 1 — 0..* Report (as reporter).
- User (mechanic) 1 — 0..1 MechanicProfile; MechanicProfile 1 — 0..* MechanicDocument.
- User 1 — 1 Consent; User 1 — 0..* DeviceToken.
- ServiceRequest: belongs to 1 customer, 1 Vehicle, 1 ServiceType; 0..1 assigned mechanic; 0..* RequestOffer, RequestPhoto, ChatMessage, PartOrderRequest; 0..1 Review.
- Part 1 — 0..* PartOrderRequest; PartOrderRequest links 1 Part to 1 ServiceRequest.
- Report targets 1 mechanic **or** 1 Review (polymorphic target_type/target_id).

### 7.3 Data ownership and integrity considerations

1. **Denormalised aggregates.** `avg_rating` and `completed_count` are stored on MechanicProfile but derived from Review and Completed requests. They must be updated in the same transaction as the source change, or recomputed, to avoid drift that would distort ranking.
2. **RequestOffer identity.** The documented attributes (request_id, mechanic_id, response, responded_at) have no id and no "sent at" time. Time-outs (RC-08) and sequential emergency dispatch (RC-09) need a sent timestamp; repeated offers to the same mechanic after re-matching need either an id or a uniqueness rule (proposal for the ERD).
3. **Part compatibility (INC-06).** Separate lists of compatible makes, models and years produce false matches (a part for Toyota Corolla 2015 and Hyundai Elantra 2018 would also match "Toyota Elantra 2015"). **[Proposed PRO-04]**: model compatibility as rows of (make, model, year-from, year-to) per part.
4. **Expertise storage.** SRS proposes an array of service-type ids on MechanicProfile; a link table is the usual alternative. This is an ERD decision for S0, not made here.
5. **Status enum.** Must allow for future Cancelled / Expired states (RC-08) without breaking clients; clients should tolerate unknown statuses.
6. **Historical integrity (GAP-16).** Service record entries reference the vehicle and mechanic; if a vehicle is edited or removed, or a mechanic account is deleted (RC-11, RC-15), history must remain meaningful. Options (snapshot fields vs soft delete) are an S0 decision.
7. **Location precision.** SRS proposes DECIMAL(9,6) for request coordinates (~0.1 m); mechanic current_location as POINT. Precision beyond what matching needs increases privacy risk; retention (RC-15) matters more than precision.
8. **File references.** Store opaque references, not public URLs; access is granted per request through the API (PRO-08).
9. **Time.** All timestamps in UTC; Africa/Cairo for display and for interpreting customer-chosen times (PRO-11, GAP-30).
10. **Single role.** `role` is immutable after registration except by an approved admin action (RC-11); a user wanting both roles needs two accounts (BR-01) – identifier uniqueness then prevents using the same phone/email twice (OQ-20).

### 7.4 Data dependencies

| Consumer | Needs | From | Freshness requirement |
|---|---|---|---|
| Matching (M5) | status, availability, expertise, current_location, avg_rating | M3, M9 | Current at matching time; location staleness RC-05 |
| Request creation (M4) | vehicle, service types | M2, ServiceType | Current |
| Parts filter (M7) | vehicle make/model/year; part compatibility | M2, Part | Current; vehicle edits affect future searches only |
| Service record (M2/F-17) | Completed requests with date, type, mechanic | M4 | On Completed |
| Mechanic profile (C-06, M-09) | badge, expertise, rating, reviews, completed count | M3, M9 | Updated on review / completion |
| Notifications | DeviceToken, user language | M1 | Token refreshed at login |
| Admin dashboard | count of Pending mechanics, count of new reports | M3, M9 | Near-real-time; "new" needs a report status (GAP-18) |

### 7.5 External integration requirements

| Integration | Required capability | Data sent out | Data received | Notes |
|---|---|---|---|---|
| Google Maps Platform | Map rendering on device; geocoding of manual address | Address text; map tile requests from device with coordinates | Coordinates; map tiles | Minimise calls (free tier); isolate behind adapter; terms of service compliance (SRS 3.7) |
| FCM | Send to device tokens | Token, localised title/body, deep-link IDs | Delivery errors (invalid token) | Never include location, address, document data |
| Cloud file storage | Upload, controlled read | File bytes | Reference | Provider Not Specified; region and cross-border implications to verify (`Security_issues.md` 9) |
| Device OS | GPS, camera, gallery, secure storage, notification permission | – | – | Permission denial paths documented (F-20) |

### 7.6 Potential synchronisation challenges

| Challenge | Where | Risk | Handling (proposed unless stated) |
|---|---|---|---|
| Live status vs push vs refresh | F-12 | Client shows stale or out-of-order status | Server is source of truth; each event carries status and timestamp/sequence; client ignores older events; refresh on reconnect **[Confirmed: refresh on reconnect]** |
| Offline resend | F-07, F-10, F-12, F-13 | Duplicate requests, double emergency dispatch, duplicate messages, double status advance | Idempotency key per client action (PRO-06) |
| Concurrent acceptance | F-09, F-10 | Two mechanics assigned | Conditional update "set assigned if none and offer Pending" (PRO-05); RC-09 decides the product rule |
| Accept vs availability change | F-09 | Unavailable mechanic accepts | Re-check availability inside the accept transaction **[Confirmed rule: offer cannot be accepted]** |
| Accept vs cancel/time-out | F-09 (RC-08) | Conflicting final states | Single state machine with conditional transitions |
| Rating average drift | F-15 | Ranking uses wrong average | Update in the same transaction or recompute |
| Mechanic location staleness | F-06, F-08 | Wrong distance, wrong ranking | Location timestamp; exclude or deprioritise stale locations (RC-05) |
| Vehicle edit during active request | F-03, F-11 | Parts filter/job vehicle change mid-job | Lock or snapshot (GAP-16) |
| Socket rooms across server instances | F-12, F-13 | Events not delivered if scaled out | Single instance for prototype; adapter needed if scaled (decision 9.2) |
| Language change | F-21 | Notifications in old language | Read user.language at send time |

### 7.7 Data introduced by the IT document [IT] (conceptual, not a schema)

| Data | Purpose | Location (proposed) | Owner / writer | Readers | Sensitivity |
|---|---|---|---|---|---|
| Encrypted document file | Stored mechanic document (replaces "cloud file storage" for documents – INC-20) | Storage zone | M11 only | M11 (for admins via A-04) | Critical |
| Document hash record | SHA-256 per document version, append-only | Separate append-only store (PRO-15) | M11 (append only) | M11; auditors | High (integrity evidence) |
| Encryption keys | AES-256 keys | Outside Storage zone (TD-16) | Key custodian (team) | M11 only | Critical |
| Perceptual hash index | Duplicate detection across accounts | M11 segment | M11 | M11 | Medium |
| Verification findings | Per-check status, confidence, reason, model version | PostgreSQL via the API (proposed) | M11 → API | Admins (A-04) | High |
| OCR-extracted fields (incl. national-ID number) | Consistency checks; shown to admin | Encrypted; minimal retention (SEC-66) | M11 | Admins (A-04) | Critical (personal data) |
| Selfie and face embedding | Face match (only if OQ-24) | Encrypted in Storage zone; embedding retention open (GAP-40) | M11 | M11; admin sees score only (proposed) | Critical (biometric) |
| SIEM events | Security monitoring and alerts | Monitoring zone | All zones (append) | Team operators via VPN | High |
| Metrics | Availability and performance | Monitoring zone / Lab A | Prometheus | Team | Low |
| Experiment results | DoS and Red vs Blue evidence | Project repository (no personal data) | Team | Team, supervisor | Low |
| Dataset register | Provenance and consent of every test identity document | Project repository (restricted) | Team | Team, supervisor | High |

Relationships: one MechanicDocument → one encrypted file → one or more hash records (versions) → zero or one findings set per check run; one mechanic → zero or one selfie (OQ-24). The existing MechanicDocument entity (FS 2.1) keeps its reference; what the reference points to changes (INC-20).

**Additional synchronisation and consistency challenges [IT]:**

| Challenge | Risk | Handling (proposed) |
|---|---|---|
| Hash record vs stored file | A restore from backup brings back an older file whose hash no longer matches the latest record | Version hash records; back up files, hashes and keys together (GAP-39) |
| Findings vs document version | Findings shown for a file later replaced | Findings keyed by document hash |
| Three API replicas and Socket.IO | Events emitted on one replica not seen by clients on another | OQ-27 (sticky sessions or adapter) |
| Edge rate counters vs replicas | Limits enforced per edge instance only | Single edge in the lab; production design open |
| SIEM time vs app time | Wrong detection-time measurements | Synchronised clocks in all zones |

---

## 8. Implementation Constraints

Future developers and AI models must respect the following. Items 1–20 come directly from the input documents; items 21–30 are process rules for this plan.

**Product and data rules (from the documents)**

1. **[v4]** Roles are Guest, Customer, Mechanic, Vendor and Admin; one role per account (BR-01 as amended in Revision 4). Earlier text: do not add roles. Exactly Guest, Customer, Mechanic, Admin; one role per account (BR-01). A seller or towing-provider role requires an approved scope change (INC-01).
2. Do not add payment, pricing, quotes, checkout or delivery. They are RC-10 / RC-07.
3. Do not implement any behaviour marked RC or OQ by guessing. Leave it out, keep it configurable, or stop and ask.
4. Enforce every visibility rule in the API (role, ownership, assignment). Hiding a screen is never sufficient (IA 7, FS F-20).
5. Never expose a customer's exact location to anyone except the assigned mechanic between acceptance and completion; never in notifications or logs.
6. Never expose mechanic documents outside A-04 and the admin role.
7. Matching may use only distance, rating and expertise (NFR-014); no hidden boosts.
8. Show verification only as "documents reviewed by admin" (FR-VER-07).
9. Keep the status order Accepted → On the way → In progress → Completed, forward only, assigned mechanic only.
10. Keep the emergency flow at one tap plus one confirmation (NFR-008). Any added step (for example a vehicle picker) needs approval (INC-09).
11. Confirm before every request submission (BR-12).
12. Store passwords only as bcrypt hashes; never log them.
13. Use parameterized queries only; validate every input on the server.
14. HTTPS/TLS for all traffic including WebSockets.
15. Files go to cloud storage; the database stores references only.
16. Use only the confirmed stack (Flutter MVVM; Node.js/Express with Repository, Observer, Strategy; Socket.IO; PostgreSQL; Google Maps; FCM; JWT; bcrypt). Choices left open in Section 9.2 need approval.
17. Stay within free tiers; isolate map, notification and storage providers behind adapters.
18. Arabic and English for every user-facing string; RTL; WCAG 2.1/2.2.
19. Use only simulated or consented data in development and tests (SRS 3.7); the parts catalogue is labelled as prototype data.
20. Respect out-of-scope items: no workshop operations, video calls, registry or IoT integration, advanced analytics.

**Process rules (this plan)**

21. Do not modify the four input documents; record changes as decisions in Section 9.
22. Keep identifiers stable (US-, F-, FR-, screen, RC-); new items use the families in 0.2.
23. Make radius, weights, result count, emergency fan-out, time-outs, file limits, rate limits and token lifetimes configuration values.
24. Every PR references the F-/US- IDs it implements and passes the PR security checklist.
25. A sprint may not start while one of its listed blockers is open, unless the blocked part is explicitly descoped.
26. Do not finalise a schema, API contract or infrastructure choice inside a feature task; those are S0 decisions.
27. Tests in `Test_scenarios.md` are the acceptance gate; changing an expected result requires a recorded decision.
28. Security requirements marked Must in `Security_issues.md` are part of the Definition of Done.
29. Legal statements about Egyptian law in these documents are unverified flags, not legal advice; do not implement "compliance" claims without review (Security 9).
30. Handoff procedures are intentionally not defined yet (no `Handoff.md` at this stage).

**[IT] Constraints added by the IT integration**

31. Do not deploy any component outside its zone, and do not add a firewall rule that is not in the approved matrix (PRO-13).
32. Do not expose any management interface (firewall, VPN admin, SIEM, Grafana, SSH, database administration) except through the VPN.
33. Do not parse, display or process an uploaded file before it has passed the size/dimension, magic-byte and ClamAV checks.
34. Do not store a mechanic document unencrypted, or without a SHA-256 record, or anywhere but the Storage zone; do not store keys in the Storage zone.
35. Do not give the AI module any power to change verification status; never label a mechanic "AI verified".
36. Do not use real identity documents collected from the Internet; use synthetic or explicitly consented documents only, and register each one.
37. Do not run any attack, scan, brute-force, MITM, DoS or load test outside the isolated lab, or against cloud, public or third-party systems.
38. Do not treat the Docker Compose lab (one machine, three replicas) as the production architecture, and do not copy its limit values to production without approval.
39. Do not count attack requests rejected with HTTP 429 as availability failures; compute availability from legitimate traffic only.
40. Do not choose between alternatives named by IT (pfSense/OPNsense, WireGuard/IPsec, NGINX/HAProxy, Wazuh/ELK, Tesseract/EasyOCR, InsightFace/DeepFace, CNN/Random Forest, Ettercap/Bettercap, hping3/slowloris) inside a feature task; record the decision under OQ-22.
41. Do not introduce extra infrastructure (for example a message broker, a cache or a Socket.IO adapter) to make replicas work without recording the decision (OQ-27, TD-07).

---

## 9. Unresolved Decisions

> **[v3] Status.** Every item in this section is decided in the completed register; the seven conflicts found afterwards are settled in "Revision 3" at the top of this plan. The tables below are kept as the record of what was open.

### 9.1 Functional decisions (blocking unless noted)

Existing open questions from the input documents (RC-01 – RC-16, IA-01 – IA-08) remain open and are listed first with the sprint they block. New questions found in this analysis follow (OQ-01 onward).

| ID | Question | Source | Blocks | Impact if unresolved |
|---|---|---|---|---|
| RC-01 | Login identifier (email or phone), phone OTP, token lifetime, session persistence | US, FS, SRS | S2 | Cannot finalise registration/login; affects fake-account risk |
| RC-02 | Password reset and account recovery | US, IA (G-06, IA-02) | S2 (G-06 only) | Users locked out permanently; support burden |
| RC-03 | Multiple vehicles; extra vehicle fields (see INC-05) | US, IA-05 | S3 | Vehicle selector design, emergency vehicle choice |
| RC-04 | Document types, file limits, checklist, rejection reasons, resubmission | US, FS | S4 | Verification cannot be built or tested |
| RC-05 | Availability model (switch/schedule); idle location capture | US, FS | S5 | Stale distances; future bookings impossible |
| RC-06 | Radius, weights, unrated default, number of results | US, FS | S1 (initial), S6 (final) | Matching untestable against expected results |
| RC-07 | Parts order fulfilment, catalogue maintenance, stand-alone orders (IA-08) | US, FS | S11 | Order request has no outcome |
| RC-08 | Cancellation, response time-outs, re-matching (IA-03) | US, FS | S6 | Requests stuck in Awaiting acceptance; no exit for customers |
| RC-09 | Emergency: number alerted, simultaneous/sequential, two acceptances | US, FS | S8 | Emergency dispatch cannot be built |
| RC-10 | Pricing, quotes, payment | US, SRS | Scope decision (INC-02) | Price transparency (a stated problem) not addressed |
| RC-11 | Admin accounts, user-management actions, report handling, rating scale, review editing (IA-07) | US, FS | S2 (admin creation), S10, S12 | Moderation and account control undefined |
| RC-12 | Future-time scheduling model | US | S5 (future time only) | US-018 AC2 cannot be implemented (INC-11) |
| RC-13 | Chat message types; retention after completion | US | S10 | Privacy and storage policy unclear |
| RC-14 | Service-type and emergency-type lists | US | S5 | Forms and matching filter cannot be completed |
| RC-15 | Consent wording, data retention, account deletion | US | S2 (wording), S13 (retention/deletion) | Legal and privacy exposure |
| RC-16 | Performance targets (NFR-016 proposed in SRS) | US, SRS | S9, S13 gates | No measurable performance acceptance |
| IA-01 | Confirm tab bar and sidebar in Figma | IA | S2 | Navigation rework |
| IA-04 | Live mechanic position on C-08 | IA | S7 | Customer expectation; mechanic location privacy |
| IA-06 | In-app notification centre | IA | Not blocking | Missed notifications cannot be reviewed |
| OQ-01 | Emergency requests: which vehicle (gate applied? default vehicle?), which service type, and how the expertise filter applies (INC-09) | This analysis | S8 | Emergency flow conflicts with one-tap rule or with required fields |
| OQ-02 | May a customer have several open/active requests at once, or send a new offer while one is pending? | This analysis | S6 | Duplicate assignments; spam requests |
| OQ-03 | May a mechanic hold more than one active job, and receive offers while busy? | This analysis | S6 | Overbooking; customer waiting |
| OQ-04 | Which statuses count as "active" for vehicle removal (US-009) and other rules (ASM-05)? | This analysis | S3 | Inconsistent gate behaviour |
| OQ-05 | Which profile fields does each party see (phone number? photo?) given chat exists to avoid sharing numbers (INC-16) | This analysis | S3, S6 | Privacy |
| OQ-06 | Should the customer confirm completion or be able to dispute it? (GAP-08) | This analysis | S7 | Fake completions inflate reputation |
| OQ-07 | Service area boundary and behaviour outside it (highways) (GAP-15) | This analysis | S5, S8 | Requests nobody can serve |
| OQ-08 | Minimum user age | This analysis | S2 | Consent validity for minors (verify under law) |
| OQ-09 | Are spare-parts sellers and towing providers in scope as roles? (INC-01) | Brief vs documents | Scope | Problem statement partly unaddressed |
| OQ-10 | May admins read chat messages, request photos and location history? (GAP-27) | This analysis | S12 | Insider-access policy |
| OQ-11 | May mechanics rate or report customers? (GAP-19) | This analysis | S10/S12 | Mechanic safety |
| OQ-12 | After a decline, reuse the original ranked list or re-run matching? (GAP-13) | This analysis | S6 | Stale availability |
| OQ-13 | What does "View only" for Verified mechanics on M-01/M-02 mean (IA 7), and may Pending mechanics reach M-08/M-09 (INC-04)? | IA | S4 | Gate implementation |
| OQ-14 | Admin panel language(s) and accessibility level (GAP-23) | This analysis | S4 | Admin UX |
| OQ-16 | Where geocoding runs (device vs backend) | This analysis | S5 | API key exposure, quota control |
| OQ-17 | Vehicle make/model: controlled list or free text? | This analysis | S3 | Parts compatibility filter reliability |
| OQ-18 | Distance normalisation, definition of expertise match, tie-break rule | This analysis | S1 | Non-deterministic ranking |
| OQ-19 | Priority conflicts (INC-08): promote chat/parts for emergencies and US-043/044 timing, or accept reduced MVP scope? | This analysis | S8, S9 | MVP scope mismatch |
| OQ-20 | May one person hold a customer and a mechanic account (two identifiers)? | This analysis | S2 | Self-dealing on ratings |
| OQ-21 | **[IT]** Priority of the Major IT components relative to Must/Should stories: are MIT-01 – MIT-06 required for the MVP (SP2 Week 9) or only for the final product? IT p.1 calls network security "the heart of the project". | IT | S0 (sequence of S1A, S1B, S4A, S8A) | Sprint scope and MVP checklist |
| OQ-22 | **[IT]** Choice between alternatives named by IT: pfSense/OPNsense; WireGuard/IPsec; NGINX/HAProxy (network view – the availability lab already names NGINX); Wazuh/ELK; Tesseract/EasyOCR; InsightFace/DeepFace; small CNN/Random Forest; Ettercap/Bettercap; hping3/slowloris | IT | S0/S1A/S1B | Lab build cannot start without at least a provisional choice |
| OQ-23 | **[IT]** Is the admin web panel reachable only through the Management VPN, or through the public edge like the mobile API? (IT: Management = "admin devices", VPN only; SRS: admin uses desktop browsers, no VPN mentioned) | IT vs SRS 2.4 (INC-21) | S2 | Admin usability vs exposure of the most privileged interface |
| OQ-24 | **[IT]** Collect a selfie and national-ID/driving-licence images from mechanics (needed for face match and ID checks)? This changes US-011, M-02, the consent text (RC-15) and the data inventory (NFR-006). | IT vs US/IA (INC-22) | S0, S1B, S4A | Biometric processing; legal check |
| OQ-25 | **[IT]** How are the zones realised in production on free-tier cloud hosting (or is production a demo only)? | IT vs SRS 2.5 (INC-23) | Before production deployment | Production security posture |
| OQ-26 | **[IT]** How are emergency requests treated by rate limiting: separate higher limit, exemption for authenticated customers, or queueing? | IT vs NFR-008 (INC-26) | S8 | A stranded customer could receive HTTP 429 |
| OQ-27 | **[IT]** How does Socket.IO work across three API replicas (sticky sessions, shared adapter, or real-time excluded from the experiment)? | IT vs SRS 3.5.4 (INC-24) | S7/S8A | Live tracking may break under load balancing |
| OQ-28 | **[IT]** Limit values (`limit_req` rate and burst, `limit_conn`), legitimate traffic level, attack intensity, experiment duration (IT example 5 minutes), and the availability target for experiment 3 | IT | S8A | Experiments cannot be compared or judged |
| OQ-29 | **[IT]** Automatic IP blocking policy: which alerts block, for how long, allow-lists, manual unblock, who is notified | IT diagram | S1A/S9 | Blocking legitimate users (shared IPs) |
| OQ-30 | **[IT]** May the admin decide when M11 is unavailable? Should mechanics get immediate quality feedback ("photo blurry, retake") from M11 at upload time? | IT (not covered) | S4A | Verification backlog; mechanic UX |
| OQ-31 | **[IT]** Pipeline order (ClamAV vs magic bytes first – INC-18), hash timing (INC-19), and whether ClamAV and magic-byte checks apply to profile and request photos too ("any file reaching the server", IT p.4) | IT p.4 vs p.5 vs request brief | S3/S3A | Security of photo uploads; consistency |

### 9.2 Technical decisions not made by the documents

| ID | Decision | Options to evaluate (none chosen) | Needed by |
|---|---|---|---|
| TD-01 | Cloud hosting provider and region | To evaluate against free-tier limits and data-location requirements (Security 9) | S0 |
| TD-02 | Cloud file storage provider and region | Same | S0/S3 |
| TD-03 | Admin panel web framework | To evaluate | S0 |
| TD-04 | Flutter state management and local persistence for the offline queue | To evaluate (must fit MVVM) | S0 |
| TD-05 | ORM / query builder (must produce parameterized SQL) | To evaluate | S0 |
| TD-06 | Background jobs / scheduler (time-outs, notification retries) | Needed once RC-08/RC-09 answered | S6 |
| TD-07 | Socket.IO deployment (single instance vs adapter) | v1: single instance proposed. **[IT] Update:** IT requires three API replicas for the availability experiment, so a single instance is no longer sufficient there – see OQ-27, INC-24 | S7 / S8A |
| TD-08 | Geospatial approach (plain lat/lng + Haversine in app code vs database spatial extension) | Haversine is mandated for distance; pre-filtering method open | S1 |
| TD-09 | CI/CD and environments (staging? PRO-12) | To evaluate | S0 |
| TD-10 | Logging, monitoring and alerting tooling | **[IT] Partly specified:** Prometheus + Grafana (metrics), Suricata (IDS), Wazuh or ELK (SIEM). Application log format and shipping agent still open | S0 |
| TD-11 | Secrets management (JWT secret, Maps/FCM keys, DB credentials) | To evaluate | S0 |
| TD-12 | SMS/email provider if RC-01/RC-02 require OTP or reset links | Only if needed | S2 |
| TD-13 | Admin token storage and CSRF approach | See `Security_issues.md` TH-07 | S2 |
| TD-14 | Malware scanning for uploads | **[IT] Specified: ClamAV** (ITR-DOC-01). Remaining: deployment location (M11 segment), signature updates (TD-20), behaviour when ClamAV is down (fail closed proposed) | S3A |
| TD-15 | **[IT]** Virtualisation platform and hardware for Lab N (VMs per zone, virtual networks, firewall VM) | Not specified by IT | S0 |
| TD-16 | **[IT]** Key management for AES-256 (where keys live "away from the files", who holds them, rotation) | Not specified by IT; options include a separate key file/secret store in another segment or a dedicated key service | S3A |
| TD-17 | **[IT]** SIEM product: Wazuh or ELK (resource-heavy; lab sizing GAP-38) | Alternatives named by IT | S1A |
| TD-18 | **[IT]** Runtime for M11: the named OCR/vision/face libraries are Python libraries; the confirmed backend is Node.js. A separate Python service is implied by IT's "isolated service", but adding a language runtime needs approval | Implied by IT | S0 |
| TD-19 | **[IT]** Interface between the API and M11 (synchronous internal HTTPS vs job queue) and its authentication (mutual TLS proposed, PRO-14) | Not specified | S3A |
| TD-20 | **[IT]** Controlled update path for ClamAV signatures, IDS rules and model files into zones without Internet access (internal mirror or proxy) | Not specified | S1A/S3A |

### 9.3 Assumptions introduced by this plan (require approval)

| ID | Assumption | Why it is needed |
|---|---|---|
| ASM-01 | The SRS v2 (30 Nov 2026) is the consolidated baseline; where it adds detail beyond the other three documents (NFR-016, TLS for WebSockets), the addition is treated as the latest team position but still needs supervisor approval. | Four documents, one is newer |
| ASM-02 | Admin accounts are created only by the team through a controlled, logged procedure; there is no admin self-registration (SRS 2.7 states creation by the team; the method is RC-11). | Needed for S2 |
| ASM-03 | Rating scale is integer 1–5 stars (stated as "assumed" in US/FS/SRS) – used only to design test data until RC-11 is answered. | Test design |
| ASM-04 | The matching PoC runs standalone on simulated data and its strategy code is reused unchanged in S6. | Sprint order |
| ASM-05 | "Active request" means Accepted, On the way or In progress (location visibility, chat, parts ordering). Whether Submitted/Awaiting count for vehicle removal is OQ-04. | Consistent gates |
| ASM-06 | Payment remains out of the MVP and final product unless RC-10 changes scope. | Scope |
| ASM-07 | The prototype parts catalogue is seeded by the team (no admin UI for catalogue maintenance) until RC-07 is answered. | S11 |
| ASM-08 | Each mechanic registers individually with their own phone; workshops with several mechanics register each one separately. | Role model |
| ASM-09 | **[IT]** The IT document is an approved team document. Tools it names as single choices (ClamAV, Docker/Docker Compose, NGINX in the availability lab, k6, slowhttptest, Prometheus, Grafana, Suricata, OpenCV, perceptual hashing, SHA-256, AES-256, Kali, Nmap, Hydra) are treated as specified; where it gives alternatives, no choice is assumed (OQ-22). | Tool status |
| ASM-10 | **[IT]** Where the Arabic IT document and the English integration request differ (pipeline order INC-18, manipulation method INC-27, "blocked or not" column), both readings are recorded and the IT document is treated as the source until the team decides. | Source precedence |
| ASM-11 | **[IT]** In the availability lab, "the Roadside Assistance service" means the emergency endpoints of M6 (create emergency request, nearest-first matching, offer/accept, status read). FCM and Google Maps are replaced by test doubles. | Experiment design |
| ASM-12 | **[IT]** Each of the three experiments lasts 5 minutes (IT p.2 example) with identical legitimate load, until OQ-28 sets the final parameters. | Experiment design |

### 9.4 Proposals made in this plan (require approval)

| ID | Proposal | Addresses |
|---|---|---|
| PRO-01 | Modular monolith organised by M1–M10 | Architecture (3.2) |
| PRO-02 | Adapter interfaces for maps, notifications and storage (shape to design) | SRS 2.5(6) |
| PRO-03 | StatusHistory and AuditLog entities | INC-07 |
| PRO-04 | Part compatibility as (make, model, year range) rows | INC-06 |
| PRO-05 | Single server-side state machine with atomic conditional transitions | GAP-05 |
| PRO-06 | Idempotency keys on client-retried writes | GAP-06 |
| PRO-07 | Socket.IO: authenticate handshake, one room per request, membership check on join | Security |
| PRO-08 | Files served via short-lived authorised access, never public URLs | NFR-013 |
| PRO-09 | Rounded distance on M-04 before acceptance (granularity to decide) | Location privacy |
| PRO-10 | Stable error-code catalogue localised on the client | F-21 |
| PRO-11 | Store UTC, display and interpret Africa/Cairo | GAP-30 |
| PRO-12 | Add a staging/test environment in addition to dev and production | NFR-015 |
| PRO-13 | **[IT]** Inter-zone rule matrix R-01 – R-17 (3.8), default deny, all denies logged | ITR-NET-01 – 07 |
| PRO-14 | **[IT]** API ↔ M11 over an authenticated, encrypted internal channel (mutual TLS); M11 accepts calls only from API replicas | ITR-AI-01, ITR-NET-06 |
| PRO-15 | **[IT]** Pipeline resolution for approval: (1) size/dimension limits, (2) magic bytes, (3) ClamAV – all before any decoder runs; (4) SHA-256 of the file **as received**, recorded immediately (meets "at upload", ITR-DOC-03); (5) AI checks; (6) AES-256 encryption and storage; (7) hash verified on every access. Hash store kept outside the Storage zone's file area | INC-18, INC-19 |
| PRO-16 | **[IT]** Separate edge limit zones for general API and emergency endpoints; application per-account limits stay in place (layered limits) | INC-26, ITR-AVL-02 |
| PRO-17 | **[IT]** Findings panel on A-04 with "assistant warning – the admin decides" wording; findings displayed at decision time stored in the audit log | ITR-AI-01, FR-VER-06 |
| PRO-18 | **[IT]** Real client IP taken only from the edge's header; the API ignores client-supplied forwarding headers | TH-75 |
| PRO-19 | **[IT]** Fail closed: if ClamAV, the hash store or keys are unavailable, uploads and document access are refused (not bypassed) | ITR-DOC-01 – 04 |
| PRO-20 | **[IT]** Two labs (Lab N network security, Lab A availability) documented separately, with the option to run experiment 3 inside Lab N for detection timing | ITR-AVL-07, ITR-RVB-03 |

### 9.5 Recommended enhancements (not requirements)

| ID | Recommendation | Rationale |
|---|---|---|
| REC-01 | Show official emergency numbers and safety tips on C-12 / C-07 while waiting | Night/highway safety (problem statement) |
| REC-02 | Let the customer share trip status with a trusted contact | Safety |
| REC-03 | Customer confirmation of completion before it counts toward reputation | Review integrity (GAP-08) |
| REC-04 | Mechanic-side report/rating of customers | Mechanic safety (GAP-19) |
| REC-05 | Report a chat message | Abuse handling (GAP-28) |
| REC-06 | Price estimate ranges per service type (informational) | Price transparency (INC-02) without payment |
| REC-07 | Forced app update / minimum supported version check | Ability to ship security fixes |
| REC-08 | In-app notification centre (IA-06) | Missed pushes |
| REC-09 | Document expiry dates and periodic re-verification | Trust over time (GAP-10) |
| REC-10 | Arabic as the default admin panel language option | Operator usability (GAP-23) |
| REC-11 | **[IT]** Optional Cowrie SSH honeypot VLAN (named as optional by IT) | Early warning of scanning and brute force |
| REC-12 | **[IT]** Upstream DDoS protection (CDN or traffic-scrubbing service) for production | ITR-AVL-09: per-IP limits do not stop distributed attacks |
| REC-13 | **[IT]** Liveness detection for selfies (out of scope now: deepfakes excluded by ITR-AI-08) | Photo-of-a-photo attacks on face match |
| REC-14 | **[IT]** Dedicated key management service or hardware-backed key storage for production | Key separation beyond the lab |
| REC-15 | **[IT]** Per-admin behavioural baselines in the SIEM in addition to fixed thresholds | Low-and-slow document browsing evades the 50-in-5-minutes rule |

---

## Appendix A – Cross-Document Analysis Register

### A.1 Scope of the analysis

The four documents were compared field by field: modules, roles, 45 functional stories, 15 NFRs, 23 features, 41 screens, FR identifiers, entities, business rules, navigation gates, notification events and deep links, dependencies, priorities and open questions. The project brief's problem context was also compared against the documented scope. The documents are highly consistent in identifiers (all 45 stories map to features, FRs and screens; the RC list is identical in US, FS and SRS); the issues below are the exceptions.

### A.2 Inconsistencies (INC) – not resolved here

| ID | Description | Documents | Impact | Proposed handling |
|---|---|---|---|---|
| INC-01 | The project brief names "service providers", "roadside assistance providers" and "spare-parts sellers" as stakeholders and asks for payment security analysis. The documents define only Customer, Mechanic, Admin; no seller or towing role (RC-07 notes sellers are a stakeholder without a role); no payment. | Brief vs US 2, SRS 2.3 | Planning scope differs from the brief; seller-side and payment features cannot be planned | Decision OQ-09; until then plans follow the documents |
| INC-02 | The brief lists "understand service prices" as a core problem; pricing is deferred (RC-10) and no feature shows prices. | Brief vs SRS 1.2 | A stated problem is unaddressed in the MVP | Scope decision; REC-06 as an option |
| INC-03 | FS 8.1 states request statuses "match in all three" documents, but US and IA name only the four statuses from Accepted onward; FS 8.2 and SRS C.2 themselves list Submitted and Awaiting acceptance as additions. | FS 8.1 vs FS 8.2, US, IA | Self-contradictory consistency claim; risk that the two statuses are treated as confirmed | Confirm the two statuses (already listed in SRS C.2) |
| INC-04 | Verification gate: IA 4.4 locks M-03 – M-07 for non-Verified mechanics; IA 7 access matrix says M-03 – M-09 "No" for Pending/Rejected; M-08 is reached from M-10, which Pending mechanics may open. M-01/M-02 are "View only" for Verified with no definition. | IA 4.4 vs IA 7 | Gate implementation ambiguous; Pending mechanics might set expertise | OQ-13 |
| INC-05 | Multiple vehicles are open (RC-03), but IA designs a vehicle list (C-15), a vehicle selector (C-13) and FS/SRS model 0..* vehicles per customer. | US RC-03 vs IA 3.2, FS 2.2 | UI and data designed for an undecided rule | Answer RC-03 |
| INC-06 | Part compatibility is described as "make/model/year combinations" (FS 2.2) but modelled as three independent lists (FS 2.1, SRS JSONB fields), which cannot express combinations. | FS 2.1 vs 2.2; SRS App. A | False "compatible" results – defeats the purpose of F-11 | PRO-04 |
| INC-07 | "Every status change is time-stamped" and "all admin actions are logged" are required, but no entity stores status history or admin actions (ServiceRequest has only created_at, completed_at). | FR-TRK-01, FS F-05/F-19, FR-ADM-03 vs FS 2.1 | Requirements cannot be met with the documented model | PRO-03 |
| INC-08 | Must items depend on Should items: US-029 / FR-RSA-03 (Must) require chat (US-036 Should) and parts ordering (US-031 Should); US-034 AC3 (Must) prompts rating (US-039 Should); US-025/US-026 (Must) use ratings and reviews (F-15 Should). | US 6.1, SRS C.1 | MVP cannot fully pass Must acceptance criteria | OQ-19 |
| INC-09 | Emergency: IA vehicle gate covers C-12 and FS F-10 requires a vehicle, but US-027 precondition is only "logged in" and NFR-008 limits the flow to one tap + one confirmation. ServiceRequest requires vehicle_id and service_type_id, and the matching filter needs a service type, yet C-12 collects neither. | IA 4.4, FS F-10, US-027, NFR-008, FS 2.1, F-08 | Either the one-tap rule or data integrity is broken | OQ-01 |
| INC-10 | Performance targets: US says Not Specified (RC-16); SRS NFR-016 proposes concrete numbers "to be confirmed". | US 5 vs SRS 3.4 | Unclear whether targets are binding | Treat as proposed until approved |
| INC-11 | US-018 AC2 requires offering only mechanics "available at that time", but availability is a current boolean with a current location; no schedule exists. | US-018 vs FS 2.1, F-06 | Future bookings cannot be matched as specified | RC-05, RC-12 |
| INC-12 | Circular dependency: US-002 depends on US-011, and US-011 depends on US-002. | US 4.1, 4.3, 6.1 | Minor planning confusion | Treat US-002 → US-011 as the order (registration first) |
| INC-13 | C-07 "Request summary and chosen mechanic" is also reached from C-12, where no mechanic is chosen and several may be alerted (RC-09). | IA 3.2 vs IA 5.3 | Screen content undefined for emergencies | Design C-07 emergency variant after RC-09 |
| INC-14 | Mechanic location capture is worded three ways: "when the app is open or a request is active" (US-012 AC3), "while available" (FS F-06, SRS FR-VER-04). | US vs FS/SRS | Background location tracking unclear (battery, privacy, Android permissions) | RC-05 |
| INC-15 | FS F-15 says a customer who skips rating "can rate later from C-11"; IA reaches C-10 only from C-08 or a notification; no time window is defined anywhere. | FS F-15 vs IA 3.2 | Minor navigation gap; unlimited rating window | Confirm path (C-11 → C-08 → C-10) and window |
| INC-16 | US-005 says profile details should be "correct for the other party" (implying the counterparty sees them), while US-036 says chat exists so parties coordinate "without sharing personal numbers". Which fields the other party sees is not stated. | US-005 vs US-036 | Possible phone number exposure | OQ-05 |
| INC-17 | When permissions are requested: IA G-03 includes location and notification permission prompts during registration; US-006 AC2 / FS F-20 say location is requested when the user starts a request ("when first needed"). | IA 3.1 vs US-006, F-20 | Inconsistent permission UX; Android best practice favours in-context requests | Decide in Figma (IA-01) |
| INC-18 | **[IT]** Pipeline order: the integration request says ClamAV → magic bytes; IT p.5 says magic bytes → ClamAV; IT p.4 says ClamAV scans "before anything". | IT p.4 vs p.5 vs request | Minor security and cost difference (cheap type check first vs scan everything first) | PRO-15; OQ-31 |
| INC-19 | **[IT]** Hash timing: IT p.4 says SHA-256 is computed "at upload"; the p.5 journey places it after the AI check. | IT p.4 vs p.5 | A file processed before its integrity baseline exists could be altered in between | PRO-15 |
| INC-20 | **[IT]** Document storage: FS F-23, NFR-013 and SRS say documents go to "cloud file storage" (provider not specified) accessed by the backend; IT puts them in a dedicated encrypted Storage zone reachable only by the verification service. | FS F-23, SRS vs IT p.1, p.4 | Different storage, access path and production design | OQ-25; S0 decision; FS unchanged until approved |
| INC-21 | **[IT]** Admin access: SRS 2.4 describes an admin panel used from desktop browsers; IT says the Management zone (admin devices) is reachable only through VPN. Also FR-VER-03 lets the backend serve documents to admins, while IT allows only the verification service to reach storage. | SRS 2.4, FR-VER-03 vs IT p.1 | Admin panel exposure; document view path | OQ-23; document path solved by routing through M11 (3.9) |
| INC-22 | **[IT]** New personal data: face matching needs a selfie and ID checks need national-ID/driving-licence images. No story, screen (M-02) or consent text includes a selfie; RC-04 leaves document types open; NFR-006 requires every stored field to map to a feature. | US-011, IA M-02, RC-04, NFR-006 vs IT p.4 | Biometric processing without a documented requirement or consent | OQ-24; legal check (Security L-13 – L-15) |
| INC-23 | **[IT]** SRS constraint: free tiers only for cloud hosting; IT's firewall appliance, VPN, IDS and SIEM may not fit a free-tier production deployment. | SRS 2.5(6) vs IT p.1 | Production cannot simply copy the lab | OQ-25 (lab is local, so no conflict there) |
| INC-24 | **[IT]** SRS 3.5.4 and TD-07: Socket.IO with one channel per request on a single instance; IT: three replicas behind least-connections balancing. Socket.IO needs session affinity or a shared adapter across processes. | SRS 3.5.4, TD-07 vs IT p.2 | Live tracking and chat may fail under the protected configuration | OQ-27 |
| INC-25 | **[IT]** IT lists five zones but also places the AI module in "its own VLAN" and shows an optional honeypot VLAN, so the real number of segments is six or seven; where M11 sits relative to the five zones is not stated. | IT p.1 vs p.3 | Rule matrix completeness | Treated as a sixth segment (3.8); confirm in S0 |
| INC-26 | **[IT]** Per-IP rate limiting (ITR-AVL-02) can reject legitimate emergency requests (FR-RSA-01, NFR-008), especially for users behind carrier NAT who share an IP. | IT p.2 vs FR-RSA-01, NFR-008 | A stranded customer may be refused | OQ-26; PRO-16 |
| INC-27 | **[IT]** Manipulation detection: IT p.4 says "Error Level Analysis with a small CNN or Random Forest"; the integration request lists "small CNN, Random Forest, or ELA" as three alternatives. | IT p.4 vs request | Minor method difference | ASM-10 (IT reading) |
| INC-28 | **[IT]** IT says nobody from outside reaches the Monitoring zone, while its diagram has Monitoring trigger automatic IP blocking on the firewall, and operators need to view dashboards. | IT p.1 text vs diagram | Rule matrix needs explicit one-way exceptions | R-08, R-11 in PRO-13 |
| INC-29 | **[IT]** IT places the Kali machine on the Internet/attacker side, but ARP spoofing / MITM only works inside the victim's layer-2 segment. | IT p.1 diagram vs p.2 | MITM tests cannot run as drawn | GAP-42 |

### A.3 Gaps (GAP) – requirements missing for a complete, reliable system

| ID | Gap | Affected | Why it matters |
|---|---|---|---|
| GAP-01 | Password policy (length, complexity, breached-password check) | F-01 | Weak passwords → account takeover |
| GAP-02 | Rate limiting / lockout on login, registration, OTP, reset | F-01, F-19 | Brute force, enumeration, SMS cost abuse |
| GAP-03 | Server-side session revocation; refresh tokens; FCM token removal at logout | F-01, F-14 | Stolen token stays valid; pushes reach logged-out devices |
| GAP-04 | Admin authentication strength (MFA), admin session timeout, admin roles | F-19 | Admin compromise exposes all data |
| GAP-05 | Concurrency rules for offers and acceptance (routine and emergency) | F-09, F-10 | Double assignment |
| GAP-06 | Idempotency for offline resends | F-07, F-10, F-12, F-13 | Duplicate requests and dispatches |
| GAP-07 | Status history and audit log storage (see INC-07) | F-12, F-19 | Requirements unmet; no forensic trail |
| GAP-08 | Customer confirmation/dispute of completion | F-12, F-15, F-17 | Fake completions inflate reputation |
| GAP-09 | Effect of account suspension/deletion on active requests, offers, reviews | F-19 | Orphaned jobs, misleading profiles |
| GAP-10 | Re-verification, document expiry, resubmission history | F-04, F-05 | Trust decays over time |
| GAP-11 | Upload hardening: type by content, size, malware scan, image re-encoding, EXIF/GPS metadata removal | F-02, F-04, F-07, F-10, F-23 | Malware, location leakage through photos |
| GAP-12 | Mechanic location privacy (retention, visibility, when captured) | F-06, F-08, IA-04 | Mechanic tracking; stalking risk |
| GAP-13 | Re-matching after decline vs reusing the stale list | F-09 | Offering unavailable mechanics |
| GAP-14 | Emergency escalation when nobody accepts (time-out, wider radius, guidance) | F-10 | Stranded customer left without help |
| GAP-15 | Service area boundary and out-of-area handling | F-07, F-10 | Unserviceable requests; highway breakdowns |
| GAP-16 | Vehicle edits/removal vs active requests and history | F-03, F-11, F-17 | Wrong parts; corrupted history |
| GAP-17 | Retention and deletion for locations, chats, photos, documents (incl. rejected mechanics), logs; re-consent on notice change | F-20, RC-13, RC-15 | Privacy exposure |
| GAP-18 | Report status/workflow ("new" reports on A-02), duplicate reports | F-16, F-19 | Dashboard count undefined; report spam |
| GAP-19 | Mechanics cannot report or rate customers; mechanic safety at customer homes | F-15, F-16 | One-sided trust model |
| GAP-20 | Location spoofing / mock-location by mechanics to rank higher; coordinate plausibility | F-06, F-08 | Unfair ranking |
| GAP-21 | Where and how ranking criteria are explained to users (NFR-014) | F-08, C-05 | NFR cannot be verified |
| GAP-22 | Backup restore testing, recovery objectives, monitoring and alerting | NFR-015 | Backups unproven |
| GAP-23 | Admin panel accessibility and language | F-19, NFR-007 | Unclear requirement |
| GAP-24 | Notification templates and localisation; push for order events Not Specified | F-14, F-11 | Inconsistent messages |
| GAP-25 | Rating display rules (minimum count, unrated display), removal of reported reviews and effect on average | F-15, F-08 | Ranking manipulation, misleading profiles |
| GAP-26 | Expiry of never-accepted and future-time requests | F-07, F-09 | Stale requests and offers |
| GAP-27 | Admin data access scope (chat, photos, locations) | F-19 | Insider misuse |
| GAP-28 | Reporting abusive chat messages | F-13 | Harassment without recourse |
| GAP-29 | API/app versioning and minimum app version | All | Cannot force security fixes |
| GAP-30 | Time zone handling (Africa/Cairo, daylight saving) | F-07, F-12 | Wrong booking times |
| GAP-31 | Phone number validation and change rules (especially if phone is the login identifier) | F-01, F-02 | Account takeover via phone change |
| GAP-32 | **[IT]** Thresholds and output schema for AI checks (blur, glare, crop, face-match score, ELA/classifier score, OCR confidence) and the authoritative description of the 14-digit national-ID structure | MIT-05 | Findings cannot be tested or tuned |
| GAP-33 | **[IT]** Labelled evaluation dataset (synthetic IDs/licences, consented selfies), its size and ground truth | MIT-05 | Error rates cannot be measured |
| GAP-34 | **[IT]** Acceptable false-positive and false-negative rates per check | MIT-05 | No acceptance criterion for AI quality |
| GAP-35 | **[IT]** Procedure when a hash mismatch is detected (block, alert, investigate, restore) | MIT-04 | Tampering detected but not handled |
| GAP-36 | **[IT]** Who receives and responds to SIEM alerts; definition of "unusual time"; response playbooks | MIT-02 | Alerts without response |
| GAP-37 | **[IT]** Effect of per-IP limits on users behind carrier-grade NAT (many users, one IP) | MIT-03 | Legitimate users throttled in production |
| GAP-38 | **[IT]** Lab hardware sizing (SIEM, IDS, VMs, three replicas, load generators on one machine) | MIT-01 – 03 | Lab may not run or may distort measurements |
| GAP-39 | **[IT]** Backup and restore of encrypted documents, keys and hash records together | MIT-04 | Unrecoverable documents or false mismatches after restore |
| GAP-40 | **[IT]** Retention and deletion of selfies, face embeddings, OCR output and findings | MIT-05, F-20 | Biometric data kept indefinitely |
| GAP-41 | **[IT]** False-positive handling for automatic IP blocking and unblock procedure | MIT-02 | Legitimate users or the team blocked |
| GAP-42 | **[IT]** Placement of the Kali host for MITM tests and a written rules-of-engagement document | MIT-06 | Tests impossible or unsafe |
| GAP-43 | **[IT]** A-04 has no element for AI findings in the IA; design of the findings panel | MIT-05, F-05 | Findings could look like decisions |
| GAP-44 | **[IT]** Selfie capture UX on M-02 and protection against photo-of-a-photo (no liveness) | MIT-05 | Weak face match |

### A.4 Duplicated functionality

No harmful duplication was found. Two intentional overlaps should stay single implementations: (1) the availability switch appears on both M-03 and M-08 – one backend operation; (2) parts browsing from C-13 and from a job (M-07, C-08 → C-14) – one catalogue query with a vehicle source parameter. Request lists (C-11 and M-03) are separate views over the same request data with different ownership filters.

### A.5 Incomplete user journeys

| Journey | Missing piece | Reference |
|---|---|---|
| Customer waits for acceptance | No time-out, cancel or automatic re-match | RC-08 |
| Customer forgets password | No recovery | RC-02 |
| Rejected mechanic | Cannot resubmit (undefined) | RC-04 |
| Parts order after submission | No status, no fulfilment, no notification | RC-07, IA-08 |
| Emergency with no acceptance | Only "try again" | GAP-14 |
| Report after submission | No admin action or outcome for the reporter | RC-11 |
| Account deletion | Not defined | RC-15 |
| Completion dispute | Not defined | GAP-08 |
| **[IT]** Admin views a document when M11 is unavailable | Not defined | OQ-30 |
| **[IT]** Hash mismatch found on access | Not defined | GAP-35 |
| **[IT]** Mechanic told a document is low quality | Only after admin rejection (RC-04); immediate feedback not defined | OQ-30 |
| **[IT]** Legitimate user blocked by automatic IP blocking | No unblock path | OQ-29, GAP-41 |

---

## Appendix B – Requirements Traceability Matrix (stories → features → FRs → screens → sprint → tests)

| Story | Priority | Feature(s) | FR | Screens | Sprint | Test cases (`Test_scenarios.md`) |
|---|---|---|---|---|---|---|
| US-001 | Must | F-01 | FR-AUTH-01, 02 | G-03, G-04, C-16 | S2 | TC-AUTH-001 – 007 |
| US-002 | Must | F-01, F-04 | FR-AUTH-01, FR-VER-01 | G-04, M-02, M-01 | S2/S4 | TC-AUTH-008 – 010 |
| US-003 | Must | F-01 | FR-AUTH-03, 04 | G-05 | S2 | TC-AUTH-011 – 017 |
| US-004 | Must | F-01 | FR-AUTH-06 | C-17, M-10 | S2 | TC-AUTH-018 – 019 |
| US-005 | Must | F-02 | FR-AUTH-05 | C-17, M-10 | S3 | TC-PRF-001 – 006 |
| US-006 | Must | F-20 | FR-PRIV-01 | G-03, C-02, C-03 | S2/S5 | TC-PRIV-001 – 004 |
| US-007 | Must | F-21 | FR-LOC-01 | G-01, C-17, M-10 | S2 | TC-LOC-001 – 006 |
| US-008 | Must | F-03 | FR-VEH-01 | C-16, C-01 | S3 | TC-VEH-001 – 006 |
| US-009 | Should | F-03 | FR-VEH-02 | C-15, C-16 | S3 | TC-VEH-007 – 010 |
| US-010 | Should | F-17 | FR-VEH-03 | C-15 | S10 | TC-HIS-001 – 003 |
| US-011 | Must | F-04 | FR-VER-02, 03 | M-02 | S4 | TC-VER-001 – 006 |
| US-012 | Must | F-06 | FR-VER-04 | M-03, M-08 | S5 | TC-EXP-001 – 006 |
| US-013 | Must | F-04 | FR-VER-05 | M-01 | S4 | TC-VER-007 – 009 |
| US-014 | Must | F-05 | FR-VER-06, 07 | A-03, A-04 | S4 | TC-VER-010 – 014 |
| US-015 | Must | F-05 | FR-VER-06, 01 | A-04 | S4 | TC-VER-015 – 017 |
| US-016 | Must | F-07 | FR-REQ-01, 02 | C-01, C-02, C-04 | S5 | TC-REQ-001 – 009 |
| US-017 | Must | F-07, F-22 | FR-REQ-03 | C-03 | S5 | TC-REQ-010 – 013, TC-MAP-* |
| US-018 | Should | F-07 | FR-REQ-04 | C-02 | S5 | TC-REQ-014 – 016 |
| US-019 | Must | F-09 | FR-REQ-05 | C-05, C-06, C-07 | S6 | TC-BKG-001 – 004 |
| US-020 | Must | F-09, F-18 | FR-REQ-06 | M-04, M-05 | S6 | TC-BKG-005 – 010 |
| US-021 | Must | F-09 | FR-REQ-07 | C-07, C-05 | S6 | TC-BKG-011 – 013 |
| US-022 | Must | F-12, F-17 | FR-REQ-08 | C-11 | S7 | TC-TRK-010 – 012 |
| US-023 | Must | F-18 | FR-REQ-09 | M-03 | S6/S7 | TC-JOB-001 – 004 |
| US-024 | Must | F-08 | FR-MAT-01, 02 | C-05 | S1/S6 | TC-MAT-001 – 008 |
| US-025 | Must | F-08 | FR-MAT-03, 04 | C-05 | S1/S6 | TC-MAT-009 – 014 |
| US-026 | Must | F-08, F-17 | FR-MAT-05 | C-06 | S6 | TC-MAT-015 – 017 |
| US-027 | Must | F-10 | FR-RSA-01 | C-01, C-12, C-03 | S8 | TC-RSA-001 – 006 |
| US-028 | Must | F-10, F-08 | FR-RSA-02 | M-03, M-04 | S8 | TC-RSA-007 – 011 |
| US-029 | Must | F-10, F-18 | FR-RSA-03 | M-05 | S8 | TC-RSA-012 – 014 |
| US-030 | Should | F-11 | FR-PRT-01 | C-13, C-14 | S11 | TC-PRT-001 – 004 |
| US-031 | Should | F-11 | FR-PRT-02 | C-14, C-08, M-07 | S11 | TC-PRT-005 – 009 |
| US-032 | Should | F-11 | FR-PRT-03 | M-07 | S11 | TC-PRT-010 – 011 |
| US-033 | Should | F-11 | FR-PRT-01 | C-13, C-14 | S11 | TC-PRT-012 – 013 |
| US-034 | Must | F-12 | FR-TRK-01, 02 | M-05 | S7 | TC-TRK-001 – 006 |
| US-035 | Must | F-12 | FR-TRK-03 | C-08, C-01 | S7 | TC-TRK-007 – 009 |
| US-036 | Should | F-13 | FR-TRK-04 | C-09, M-06 | S10 | TC-CHT-001 – 008 |
| US-037 | Must | F-20 | FR-PRIV-02 | M-04, M-05 | S6/S7 | TC-PRIV-005 – 008 |
| US-038 | Must | F-14 | FR-NOT-01, 02 | deep links | S2 – S8 | TC-NOT-001 – 010 |
| US-039 | Should | F-15 | FR-RAT-01 | C-10 | S10 | TC-RAT-001 – 007 |
| US-040 | Should | F-15, F-17 | FR-RAT-02 | M-09 | S10 | TC-RAT-008 – 009 |
| US-041 | Should | F-16 | FR-RAT-03 | C-06, C-18 | S12 | TC-RPT-001 – 005 |
| US-042 | Must | F-19 | FR-ADM-01 | A-01, A-02 | S2 | TC-ADM-001 – 004 |
| US-043 | Must | F-19 | FR-ADM-02 | A-05, A-06 | S12 (see OQ-19) | TC-ADM-005 – 008 |
| US-044 | Must | F-19 | FR-ADM-03 | A-06 | S12 (see OQ-19) | TC-ADM-009 – 011 |
| US-045 | Should | F-16, F-19 | FR-ADM-04 | A-07, A-02 | S12 | TC-ADM-012 – 013 |

Features F-21, F-22 and F-23 are cross-cutting and are traced through TC-LOC-*, TC-MAP-* and TC-FILE-* respectively. NFR traceability is in `Test_scenarios.md` Section 2.3.

## Appendix C – Major IT Traceability Matrix [IT]

| Component | ITR requirements | Related existing requirements / stories | Sprint(s) | Threats (`Security_issues.md`) | Security requirements | Test cases (`Test_scenarios.md`) |
|---|---|---|---|---|---|---|
| MIT-01 Network segmentation and secure access | ITR-NET-01 – 07, 09 | NFR-001, NFR-002, NFR-015; FR-ADM-01; US-042 | S0, S1A, S2 | TH-61 – TH-66, TH-69 | SEC-39 – SEC-44 | TC-NET-001 – 016 |
| MIT-02 Security monitoring | ITR-NET-05, 08, 09; ITR-DOC-05, 06 | NFR-015; FR-ADM-03 | S1A, S2, S3A, S8A | TH-67, TH-68, TH-90 – TH-92 | SEC-45 – SEC-47, SEC-64, SEC-65, SEC-69 | TC-SIEM-001 – 008; TC-RVB detection columns |
| MIT-03 Roadside availability under DoS | ITR-AVL-01 – 09 | US-027 – US-029; FR-RSA-01 – 03; NFR-008, NFR-011, NFR-016 | S8, S8A, S13 | TH-71 – TH-77 | SEC-49 – SEC-54 | TC-AVL-001 – 015 |
| MIT-04 Document file security | ITR-DOC-01 – 07; ITR-NET-06 | US-011, US-014; FR-VER-02, 03; NFR-013 | S3, S3A, S4 | TH-17, TH-23 (expanded), TH-84 – TH-89 | SEC-58, SEC-60 – SEC-63, SEC-70 | TC-DOC-001 – 014; TC-SIEM-001 – 003 |
| MIT-05 AI document verification (M11) | ITR-AI-01 – 09 | US-014, US-015; FR-VER-06, 07; NFR-006 | S1B, S4A, S13 | TH-78 – TH-83, TH-93 – TH-95 | SEC-55 – SEC-59, SEC-66, SEC-67 | TC-AIV-001 – 020 |
| MIT-06 Red Team vs Blue Team | ITR-RVB-01 – 03; ITR-DOC-08 | NFR-001, NFR-002 | S9, S13 | TH-69, TH-70, TH-73, TH-96 | SEC-68 | TC-RVB-001 – 012 |

*End of Implementation.md*
