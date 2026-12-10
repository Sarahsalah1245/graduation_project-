# Fenak – QA and Test Specification (`Test_scenarios.md`)

| Item | Value |
|---|---|
| Project | Fenak – on-demand car repair, roadside assistance and spare parts |
| Phase | Documentation preparation; tests are specified before implementation |
| Prepared | 30 Nov 2026 |
| Version | **v5 – in-app payments added (10 Dec 2026)**; v4 – vendor role added (10 Dec 2026); v3 – team decisions applied (10 Dec 2026); v2 – Major IT integration (5 Dec 2026); v1 test cases unchanged, additions marked **[IT]** |
| Inputs | Information Architecture (IA), User Stories (US), Detailed Features Specification (FS), SRS v2; **IT_Part_of_The_Project.pdf (IT)** |
| Companions | `Implementation.md` (features, sprints, INC/GAP/OQ registers, traceability Appendix B), `Security_issues.md` (TH-, SEC-, SD- items) |

> **How to read the test cases.** Every expected result comes from a documented acceptance criterion, business rule or security requirement, cited in the "US / Ref" column. Where the documents leave a value open (RC/OQ), the test is written with a placeholder such as `<RADIUS>` and marked **[Blocked: RC-nn]** – it becomes executable once the value is decided. Thresholds that are not approved are labelled **proposed target**. Labels follow `Implementation.md` Section 0.1.

---

## Revision 3 – decided values and new test cases (10 Dec 2026)

Every **[Blocked: RC-nn / OQ-nn]** test is now executable: the values are decided in the completed register and in the seven decisions of 10 Dec 2026. Replace each placeholder with the value below. Thresholds marked **proposed target** that appear below are now approved targets.

| Placeholder | Value (decided) | Source |
|---|---|---|
| `<RADIUS>` | 5 km, widening to 10 km and 20 km when fewer than 3 mechanics are found | RC-06 |
| `<WEIGHTS>` | 0.3 / 0.4 / 0.3 (distance / expertise / rating) for every routine request; none for emergencies | RC-06, decision 1 |
| `<N_RESULTS>` | 5 | RC-06 |
| `<UNRATED_DEFAULT>` | Shown as 5.0 until the first rating; never counted in the average | RC-06, decision 2 |
| `<N_EMERGENCY>` | 3 at once; 90-s rounds; 10 / 20 km | RC-09 |
| `<RATING_SCALE>` | 1–5 whole stars; editable for 7 days | RC-11 |
| `<TOKEN_TTL>` | Access 15 min; refresh 30 days, rotated | SD-01 |
| `<LOCKOUT_N>` | 5 failures in 15 min → 15-min lock, doubling on repeat; admins 30 min + alert | SD-06 |
| `<TIMEOUT>` | Offer 3 min (30 for future bookings); request expiry 30 min | RC-08 |
| `<MAX_FILE_MB>` | 10 MB per file, at most 6 files | RC-04 |
| `<DOC_TYPES>` | ID front/back or licence and selfie: camera JPG; experience proof: JPG, PNG or PDF | RC-04, fixes |
| `<MAX_DIM_PX>` | Set in configuration from sample photos (minimum resolution check) | RC-04 |
| `<BLUR_THRESHOLD>` | Set from sample photos (SD-21) | SD-21 |
| `<DUP_DISTANCE>` | Perceptual-hash Hamming distance ≤ 8 warns | SD-21 |
| `<FACE_THRESHOLD>` | DeepFace/ArcFace default; score shown to the admin | SD-21 |
| `<ELA_THRESHOLD>` | Catch ≥ 90% of tampered samples; FN ≤ 10%, FP ≤ 20% | SD-21 |
| `<UNUSUAL_HOURS>` | 00:00–06:00 Cairo time, or outside the admin's normal hours | SD-24 |
| `<RATE_LIMIT>`, `<RATE_LIMITS>` | General 10 req/s per IP (burst 20); per-account values in SD-06 | OQ-28, SD-06 |
| `<EMERGENCY_LIMIT>` | Emergency zone 30 req/s per IP (burst 50); one open emergency per customer | OQ-28, SD-25 |
| `<BURST>` | 20 general, 50 emergency | OQ-28 |
| `<CONN_LIMIT>` | 20 connections per IP | OQ-28 |
| `<LEGIT_RPS>` | 50 virtual users at about 1 request/s, from a pool of ~1,000 test accounts, mix ≈ 90% reads / 8% routine / 2% emergencies | OQ-28, decision 5 |
| `<ATTACK_RPS>` | HTTP flood at maximum rate from the attacker container; slowhttptest with 1,000 slow connections | OQ-28 |
| `<EXP_DURATION>` | 5 minutes per run, 3 runs (A, B, C), each repeated 3 times | OQ-28 |
| `<AVAIL_TARGET>` | ≥ 95% legitimate requests succeed; p95 ≤ 2 s; ≥ 90% attack requests blocked (429, firewall drops reported separately) | RC-16, decision 5 |

New test cases for the decisions (same columns as section 3):

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-RSA-015 | F-10 | US-028 AC2, RC-09 | Three nearest alerted at once | 5 opted-in mechanics at 1–5 km; 1 not opted in at 0.5 km | Send emergency | – | Only the 3 nearest opted-in mechanics alerted, at the same time; the non-opted-in mechanic is not alerted | P1 | I + |
| TC-RSA-016 | F-10 | US-028 AC4, SEC-39 | First valid acceptance wins | 3 alerted | Two mechanics accept within 50 ms | Parallel calls | Exactly one assigned; the other sees "Taken by another mechanic"; one StatusHistory row | P1 | I − |
| TC-RSA-017 | F-10 | US-028 AC5 | 90-second rounds | No one accepts | Wait 90 s, then 90 s | Mechanics at 3, 8, 15 km | Round 2 alerts the next 3 within 10 km; round 3 within 20 km | P1 | I |
| TC-RSA-018 | F-10 | US-028 AC5 | After the last round | No acceptance in any round | Wait | – | C-07 shows official emergency numbers and "Keep searching" | P1 | S − |
| TC-RSA-019 | F-10 | US-027 AC5, SD-16 | One open emergency per customer | Customer has an open emergency | Send another | – | Refused with a clear message | P1 | S − |
| TC-REQ-017 | F-09 | RC-08, FR-REQ-11 | Offer time-out and re-match | Routine offer sent | Mechanic does not answer for 3 min | – | Offer Expired; matching re-runs with a fresh list | P1 | I |
| TC-REQ-018 | F-09 | RC-08 | Future-booking offer window | Request 2 days ahead | No answer | – | Offer expires after 30 min, not 3 | P2 | I |
| TC-REQ-019 | F-09 | RC-08, FR-REQ-11 | Request expiry | Nobody accepts | Wait 30 min | – | Status Expired; customer notified; shown in past requests | P1 | I |
| TC-REQ-020 | F-12 | US-047, FR-REQ-10 | Customer cancellation rules | Requests in Submitted, On the way, In progress | Cancel each | – | Free; reason required and logged; refused | P1 | S ± |
| TC-REQ-021 | F-18 | US-048 | Mechanic withdrawal | Accepted job | "Can't make it" with reason | – | Job released, logged, customer back to matching; refused after In progress | P1 | S ± |
| TC-REQ-022 | F-07 | OQ-07, FR-REQ-13 | Service area | Location in Alexandria; emergency 15 km outside the area | Submit | – | Routine refused; emergency accepted | P1 | S ± |
| TC-TRK-013 | F-12 | US-051, INC-16 | Live map only while On the way | Accepted job | Check C-08 in each status | – | Live position and route only in On the way; ≤ 15 s old; only the latest point stored | P1 | S + SEC |
| TC-TRK-014 | F-12 | US-049, OQ-06 | Completion confirmation | Job Completed | Confirm / Report a problem / no answer 24 h | – | Closed; report created and job not counted; auto-confirmed | P1 | I |
| TC-MAT-018 | F-08 | RC-06, decision 1 | Same weights for now and scheduled | Same mechanics; one "now" and one scheduled request | Run matching | – | Identical scores using 0.3 / 0.4 / 0.3 | P1 | U |
| TC-MAT-019 | F-08 | RC-06, decision 2 | Unrated mechanic | New mechanic with no ratings | Open C-05; rate once with 3 stars | – | Shown as 5.0 before; average becomes 3.0 after (placeholder not counted) | P2 | U |
| TC-DOC-015 | F-25 | SD-24, FR-DOC-03 | Hash mismatch handling | Stored document altered in the lab | Admin opens it | – | View blocked; "integrity failed"; high-priority Wazuh alert; restore from matching backup or re-upload | P1 | SEC − |
| TC-DOC-016 | F-25 | decision 3, FR-VRF-08 | Documents open with the AI worker down | AI worker stopped | Admin opens A-04 and decides | – | Documents stream through the document service; "AI checks unavailable"; decision logged "without AI"; checks re-run later | P1 | REL |
| TC-DOC-017 | F-25 | decision 4, SEC-47 | Selfie retention | Decision made | Advance clock 29 and 31 days | – | Selfie still present (encrypted) at day 29; deleted at day 31; embeddings never stored | P1 | PRIV |
| TC-DOC-018 | F-20 | decision 4 | Legal hold | Chat linked to an open report | Pass the 30-day mark | – | Chat kept until the report is resolved, then deleted | P2 | PRIV |
| TC-AIV-021 | F-24 | SD-22, FR-VRF-03 | Duplicate person by ID number | Two accounts with the same ID number, different photos | Submit second | – | Duplicate warning from the HMAC match; only last 4 digits displayed | P1 | I − |
| TC-AIV-022 | F-25 | RC-04 fix | File types | ID as PDF; experience proof as PDF | Upload | – | ID refused (camera JPG required); experience proof accepted | P1 | S ± |
| TC-AVL-016 | F-26 | decision 5 | Workload respects production limits | Test-account pool seeded | Run baseline (Run A) | 1,000 accounts | No legitimate request gets 429 from per-account limits; no account above 10 requests/hour or one open emergency | P1 | PERF |
| TC-AVL-017 | F-26 | decision 5 | Blocked-attack counting | Lab N protected run | Run flood; collect NGINX and firewall logs | – | Report shows 429s and firewall drops separately; total blocked ≥ 90% | P1 | PERF |
| TC-AUTH-020 | F-01 | decision 6 | OTP in development | Firebase test numbers configured | Register with a test number | – | OTP flow works without sending SMS; production project has budget cap and alert set | P2 | CFG |
| TC-NET-017 | F-26 | decision 7 | Lab fits the host per stage | Stage "network attacks" and stage "documents" | Start each stage; read Proxmox memory | – | Peak ≤ 28 GB in each stage; isolation pre-check passes after each stage change | P2 | CFG |
| TC-SIEM-009 | F-26 | SD-20 | Block durations | Brute force from one IP three times | Trigger | – | Blocks last 15 min, then 1 h, then 24 h; VPN subnet and emergency traffic never blocked | P1 | SEC |



## Revision 4 – Vendor test cases (10 Dec 2026)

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

Traceability: US-062 → TC-VND-001 – 004; US-063 → TC-VND-005, 006; US-064 → TC-VND-007, 008; US-065 → TC-VND-009 – 011; US-066 → TC-VND-014 – 017; US-067 → TC-VND-012, 018, 019; FR-VND-06 → TC-ROLE-029, 030; SEC-71 – SEC-73 → TC-VND-003, 006, 010, 014, 017, TC-ROLE-029 – 031. MVP checklist unchanged (the vendor portal is a final-product feature, S11 – S11A); add TC-VND-001 – 017 and TC-E2E-12 to the final product acceptance checklist (9.4).

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-VND-001 | F-11 | US-062 AC1, FR-VND-01 | Vendor registration | Vendor portal V-01 | Enter company details, verify phone by OTP, accept terms | Valid data | Vendor account created with status Pending | P1 | S + |
| TC-VND-002 | F-11 | US-062, FR-VND-01 | Registration validation | V-01 | Missing commercial register no.; phone already used by a customer | – | Inline errors; no account; one role per phone | P1 | S − |
| TC-VND-003 | F-11 | US-062 AC2, SEC-72 | Vendor documents through the pipeline | Pending vendor | Upload register and tax card (PDF, JPG); then an EICAR file | – | Valid files stored and vendor enters A-08 queue; EICAR rejected and logged | P1 | SEC |
| TC-VND-004 | F-11 | US-062 AC3, BR-V2 | Pending vendor invisible | Pending vendor with listings | Customer searches the part | – | No listing from that vendor appears | P1 | S − |
| TC-VND-005 | F-19 | US-063 AC1, SD-27 | Admin approves / rejects vendor | Vendor in A-08 | Approve one; reject another with reason | – | Verified vendor's listings visible; rejected vendor sees the reason; both in the AuditLog | P1 | E2E |
| TC-VND-006 | F-19 | US-063 AC2, FR-VND-07 | Suspension | Verified vendor with open orders | Super-admin suspends | – | Listings hidden; open orders closed and buyers notified; vendor sessions revoked at once | P1 | SEC |
| TC-VND-007 | F-11 | US-064 AC1, FR-VND-03 | Add listing | Verified vendor | Add listing with 2 compatibility rows and 3 photos | Toyota Corolla 2016–2020 | Listing visible only for matching vehicles; photos re-encoded, metadata removed | P1 | S + |
| TC-VND-008 | F-11 | US-064 AC2 | Price, stock and deactivation | Active listing | Edit price; set stock 0; deactivate | – | New price shown at once; "Out of stock" not orderable; deactivated hidden | P1 | S |
| TC-VND-009 | F-11 | US-065, FR-VND-04 | CSV upload | Template CSV with 100 rows, 3 invalid | Upload, review, confirm | – | 97 staged then published after confirmation; 3 rows reported with reasons; nothing published before confirmation | P2 | S ± |
| TC-VND-010 | F-11 | US-065 AC2, TH-99 | CSV injection | CSV with cells "=HYPERLINK(...)", "+1", "@SUM" | Upload and export | – | Stored and shown as text; never evaluated | P1 | SEC − |
| TC-VND-011 | F-11 | US-065, SEC-72 | CSV limits | 1,001 rows; 6 MB file | Upload | – | Rejected with a clear message | P2 | S − |
| TC-VND-012 | F-11 | US-067 AC1, FR-PRT-01 | Offers sorted and labelled | Two vendors list the same part | Customer opens C-14 | Prices 300 and 250 EGP | Both offers shown with vendor, badge, price, stock, rating; sorted by compatibility then price | P1 | S + |
| TC-VND-013 | F-11 | US-031, FR-PRT-02 | Order request to a vendor | Accepted service request | Customer orders from vendor A | – | Order Requested, linked to request, listing and vendor; vendor notified; assigned mechanic sees it | P1 | E2E + |
| TC-VND-014 | F-11 | US-066 AC1, SD-28 | Buyer data minimisation | Order exists | Vendor opens the order; inspect API | – | Only first name, district, part, quantity, vehicle; no phone, address or location | P1 | SEC |
| TC-VND-015 | F-11 | US-066 AC2 | Confirm / decline / expiry | Three Requested orders | Confirm one with price and note; decline one; leave one 24 h | – | Confirmed with price shown to buyer; Declined with reason; Expired; buyers notified | P1 | I |
| TC-VND-016 | F-11 | US-066 AC3 | Ready, Delivered, cancel and stock | Confirmed order, stock 5, quantity 2 | Buyer cancels a second order before Ready; vendor marks Ready then Delivered | – | Stock 3 after confirmation; restored on cancel; statuses visible to both sides | P1 | I |
| TC-VND-017 | F-11 | TH-100, SEC-73 | Price snapshot | Requested order at 250 EGP | Vendor edits listing to 400 EGP | – | Order keeps 250 EGP snapshot; final price change only via confirmation that the buyer sees | P1 | SEC |
| TC-VND-018 | F-11 | US-067 AC2, TH-102 | Vendor rating rules | Delivered order | Buyer rates 4; tries again; another user tries | – | One rating per Delivered order by its buyer; others refused; average updates | P2 | S ± |
| TC-VND-019 | F-16 | US-067 AC2 | Counterfeit report | Delivered order | Buyer reports counterfeit | – | Report reaches A-07 with vendor and listing; reporter hidden from vendor | P2 | E2E |
| TC-VND-020 | F-08 | BR-V5 | Vendor data never affects mechanic ranking | Same request with and without vendor orders | Run matching | – | Identical mechanic ranking | P2 | U |
| TC-ROLE-029 | – | FR-VND-06, SEC-71 | Vendor cannot call other roles' endpoints | Vendor token | Call customer, mechanic and admin endpoints | – | 403 on every call; attempts logged | P1 | SEC − |
| TC-ROLE-030 | – | SEC-71, TH-98 | Vendor IDOR | Vendors A and B | A requests B's listings, orders, documents by ID | – | 403 / 404; no data leaked | P1 | SEC − |
| TC-ROLE-031 | – | SEC-71, TH-101 | Vendor login lockout | Vendor account | 5 wrong passwords | – | Locked 15 min; generic errors; alert after repeats | P1 | SEC |
| TC-E2E-12 | F-11 | UC-11, UC-17, UC-18 | Full vendor journey | Fresh vendor; customer with accepted job | Register → verified → list part → customer orders → vendor confirms → Ready → Delivered → rating | – | Every step succeeds; notifications at each status; AuditLog has the admin and vendor actions | P1 | E2E |



## Revision 5 – Payment test cases (10 Dec 2026)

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

All payment tests run against the provider's **test mode** (test cards, test wallets, test payouts); no real money is used during the graduation project (SD-30). Rates used in expected results: labour 10% (3% launch), mechanic parts 3%, vendor orders 8%, booking fee EGP 10, cancellation fee EGP 30, limit −EGP 300, provider fee 2.75% + EGP 3. Add TC-PAY-001 – 031 and TC-E2E-13, 14 to the final product checklist (9.4); the MVP checklist (9.3) only adds TC-PAY-010 (cash invoice recorded).

Traceability: US-068 → 001; US-069 → 004, 007, 008; US-070 → 002, 003; US-071 → 008; US-072 → 011, 012, 017, 018; US-073 → 028; US-074 → 019, 020, 024; US-075 → 013 – 015; SEC-74 – 83 → 018 – 027.

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-PAY-001 | PAY | US-068, FR-PAY-01 | Choose payment method | C-02 | Choose cash, card, wallet, Fenak wallet | – | Method saved on the request; shown on C-04 | P1 | S + |
| TC-PAY-002 | PAY | US-070, FR-PAY-02 | Mechanic sends invoice | Job Completed | Enter labour 600 and part 900 lines | – | Invoice Sent; customer sees lines and total 1,510 incl. EGP 10 booking fee | P1 | S + |
| TC-PAY-003 | PAY | BR-P4 | Invoice far above range flagged | Service range 200–800 | Invoice labour 2,000 without note; with note | – | Without note refused; with note accepted and flagged to admins | P2 | S ± |
| TC-PAY-004 | PAY | US-069, FR-PAY-03 | Approve and pay by card (sandbox) | Invoice Sent; Paymob test card | Approve, pay | Test card | Payment Captured only after webhook; invoice Paid; receipt shown | P1 | E2E + |
| TC-PAY-005 | PAY | FR-PAY-06 | Commission calculation | Example job | Pay | 600 labour, 900 parts | Ledger: mechanic 1,413.00; Fenak commission 87.00 + fee 10.00; provider fee recorded 44.53; entries balance | P1 | U |
| TC-PAY-006 | PAY | FR-PAY-06 | Launch rate | Mechanic in first 3 months | Pay a job | 600 labour | Labour commission 3% (18.00) | P2 | U |
| TC-PAY-007 | PAY | US-069 | Pay by mobile wallet (sandbox) | Invoice Sent | Pay with test wallet | – | Captured after webhook; same ledger as card | P1 | I |
| TC-PAY-008 | PAY | US-071 | Pay from Fenak wallet | Wallet balance 2,000 | Pay 1,510 | – | Wallet 490; no provider call; ledger balanced | P2 | I |
| TC-PAY-009 | PAY | FR-PAY-03, BR-P5 | Dispute freezes payout | Invoice Sent | Report a problem | – | Invoice Disputed; no capture; payout entry frozen until admin decides | P1 | I |
| TC-PAY-010 | PAY | FR-PAY-08 | Cash job commission | Cash job confirmed | Confirm | 600 / 900 | Mechanic balance −97.00; customer charged nothing in app | P1 | U |
| TC-PAY-011 | PAY | BR-P6, SEC-82 | Balance limit blocks work | Mechanic balance −290 | Confirm another cash job (−97) | – | Balance −387; mechanic excluded from matching until top-up ≥ 87 | P1 | I |
| TC-PAY-012 | PAY | US-072 | Top-up by card, wallet and Fawry reference (sandbox) | Balance −387 | Top up 100 by each method | – | Balance updates only after verified callback; mechanic eligible again when ≥ −300 | P1 | I |
| TC-PAY-013 | PAY | US-075, FR-PAY-05 | Emergency authorisation | Digital payer | Send emergency | Callout 300 | 300 authorised at confirmation; captured on acceptance | P1 | I |
| TC-PAY-014 | PAY | US-075 | Authorisation released | Digital payer; nobody accepts | Wait all rounds | – | Authorisation voided; customer notified | P1 | I − |
| TC-PAY-015 | PAY | NFR-008 | Cash emergency still one tap | Cash customer | Send emergency | – | One tap + one confirmation; no payment step | P1 | S |
| TC-PAY-016 | PAY | US-066, FR-PAY-04 | Vendor order paid in app | Vendor confirms 900 | Buyer pays by card | – | Captured; vendor share 828.00, Fenak 72.00 in ledger | P1 | I |
| TC-PAY-017 | PAY | US-072, FR-PAY-09 | Weekly payout (sandbox) | Mechanic balance 1,413, verified account | Run payout job | – | Payout Sent via Paymob test payouts; balance 0; ledger entries | P1 | I |
| TC-PAY-018 | PAY | SEC-77 | Payout account change | Verified account | Change number | – | Needs password + OTP; owner notified; 48-h hold before use | P1 | SEC |
| TC-PAY-019 | PAY | US-074, FR-PAY-10 | Refund by Super-admin | Paid invoice | Refund 500 with reason | – | Refund to card in sandbox; ledger reversal; AuditLog entry; Verifier refused | P1 | SEC ± |
| TC-PAY-020 | PAY | SEC-81 | Four-eyes refund | Refund 2,500 | Request | – | Pending until a second admin approves | P1 | SEC |
| TC-PAY-021 | PAY | SEC-74, TH-103 | Forged success | Tampered app calls "payment done" | Call API without webhook | – | Invoice stays Sent; nothing paid | P1 | SEC − |
| TC-PAY-022 | PAY | SEC-74 | Bad webhook signature | Captured test payload | Replay with wrong HMAC | – | Rejected 401; logged; no state change | P1 | SEC − |
| TC-PAY-023 | PAY | SEC-75, TH-104 | Double tap and webhook replay | Invoice Sent | Tap Pay twice; replay valid webhook | – | One checkout, one capture, one ledger posting | P1 | SEC − |
| TC-PAY-024 | PAY | SEC-78 | Reconciliation | Day with 20 sandbox payments; one changed in DB | Run reconciliation | – | Mismatch reported and alerted; ledger untouched | P1 | SEC |
| TC-PAY-025 | PAY | SEC-78 | Ledger append-only | API database role | Try UPDATE / DELETE on ledger | – | Permission denied | P1 | SEC − |
| TC-PAY-026 | PAY | SEC-80 | No card data in Fenak | After card payments | Search DB, logs, app storage | – | No PAN or CVV; only token and last 4 | P1 | SEC |
| TC-PAY-027 | PAY | SEC-83 | Top-up limits and 3-D Secure | Customer | Top up 6,000 in a day; card needing 3-DS | – | Over-limit refused; 3-DS challenge shown | P2 | SEC |
| TC-PAY-028 | PAY | US-073, FR-PAY-11 | Receipts and earnings | Paid job | Open C-19 and M-11 | – | Receipt with lines, fees, VAT line for Fenak fees; earnings history matches ledger | P2 | S |
| TC-PAY-029 | PAY | BR-P9 | Payment never affects ranking | Card vs cash customer | Run matching | – | Identical ranking | P2 | U |
| TC-PAY-030 | PAY | FR-PAY-04 | Provider down | Paymob sandbox unreachable | Pay by card | – | Clear error; customer may pay cash or retry; no partial ledger | P1 | REL |
| TC-PAY-031 | PAY | Cancellation fee | Cancel after On the way | Digital payer | Cancel with reason | – | EGP 30 charged; credited to the mechanic; ledger balanced | P2 | I |
| TC-E2E-13 | PAY | UC payment | Card job end to end (sandbox) | Customer, verified mechanic | Request → accept → complete → invoice → approve → pay → payout | – | Every step succeeds; balances and receipts correct | P1 | E2E |
| TC-E2E-14 | PAY | UC payment | Cash job and top-up end to end | Cash customer | Request → complete → confirm → balance −97 → top-up | – | Balance and eligibility correct | P1 | E2E |



## 1. Testing Strategy

### 1.1 Objectives

1. Prove that every documented acceptance criterion (61 functional stories, 17 NFR stories from v3) is met.
2. Prove that every access rule holds **in the API**, not only in the UI (IA 7, FS F-20).
3. Prove that the request lifecycle, matching rules and location-privacy rules behave correctly under failure, retry and concurrency.
4. Provide measurable quality gates for each sprint, the MVP (SP2 Week 9) and the final product (SP2 Week 12).

### 1.2 Test levels and when they apply

| Level | What is tested | Tools (confirmed in SRS 3.5.3 unless marked) | Starts in | Environment | Owner |
|---|---|---|---|---|---|
| Unit | Matching strategies, Haversine, state machine transitions, validators, serializers (location shaping), notification payload builder; Flutter ViewModels | Jest (backend); Flutter test framework (app) | S1 (matching), S2 onward | Developer machine / CI | Developers |
| Integration | API + PostgreSQL; API + storage adapter; API + FCM adapter (mocked and sandbox); Socket.IO; Maps adapter | Jest + Supertest; test doubles for FCM/Maps/storage (proposed) | S2 | CI + dev environment | Developers |
| System | Complete features through app and admin panel against a deployed backend | Manual + Flutter integration tests (proposed) | S3 | Dev / staging (PRO-12) | QA role in team |
| End-to-end | Multi-role journeys (customer + mechanic + admin) across modules | Manual scripted runs; automated where feasible (proposed) | S6 (first full chain), S9 (complete) | Staging / dev | QA role |
| Security | Negative authorization, injection, upload, token, race tests | Jest + Supertest negative suites; intercepting proxy for manual review (proposed) | S2, every sprint | Dev / staging | Developers + reviewer |
| Performance & reliability | Response times, concurrency, reconnect, failure handling | Load tool to decide (proposed) | S9 smoke, S13 full | Staging | Team |
| Usability & accessibility | Emergency flow (NFR-008), mechanic simplicity (NFR-009), RTL, WCAG | Moderated sessions; screen reader; contrast checker | Figma (SP1), S9, S13 | Test devices | Team with recruited users |
| User acceptance (UAT) | Business acceptance by customers, mechanics, admin persona | Scripted sessions (SRS 3.7 ethics) | S9 (MVP), S13 | Staging | Supervisor + team |
| **[IT]** Network security | Zone isolation, firewall rules, VPN-only management, edge exposure, DB and Storage isolation | Manual probes from each zone; firewall and SIEM logs | S1A (then every sprint that adds a flow) | Lab N | Team (operator role) |
| **[IT]** Red Team vs Blue Team | Attacks with Nmap, Hydra, Ettercap or Bettercap, hping3 or slowloris; detection and blocking measured | Kali Linux; SIEM/IDS evidence | S9 (round 1), S13 (round 2) | Lab N only | Red and Blue teams |
| **[IT]** Availability under DoS | Three experiments plus protection behaviour scenarios | Docker Compose, NGINX, k6, slowhttptest, Prometheus, Grafana | S8A, S13 | Lab A (optionally Lab N) | Team |
| **[IT]** AI evaluation | Accuracy, false positives/negatives and advisory behaviour of M11 checks | Labelled synthetic dataset; M11 | S1B (PoC), S4A, S13 | Isolated M11 environment | Team |
| **[IT]** Document file security and SIEM alerting | Malware/type/size rejection, integrity, encryption, access logging, alert rules | EICAR test file, crafted test files, SIEM | S3A, S4, S9 | Lab N | Team |

Not every type is executed at every stage: **[IT]** Network tests start in S1A because every later deployment depends on the zones; attack tests (Red vs Blue, DoS) run only after the controls they evaluate exist. performance and UAT are concentrated in S9 and S13 (aligned with the documented testing window SP2 Weeks 10–11); unit, integration and security negative tests are part of every sprint's Definition of Done (`Implementation.md` 5.4).

### 1.3 Test environments and data

- **Environments:** development and production are confirmed (NFR-015); a staging/test environment is proposed (PRO-12). Tests never run against production data.
- **Test data:** simulated only (SRS 3.7). Required fixtures:
  - Customers: C1 (one vehicle), C2 (two vehicles – if RC-03 allows), C3 (no vehicle), C4 (location permission denied).
  - Mechanics: K1 Verified, available, expertise {battery, brakes}; K2 Verified, available, expertise {oil change}; K3 Verified, unavailable; K4 Pending; K5 Rejected; K6 Verified with no ratings; K7 Verified, location missing; a simulated Greater Cairo set of ≥ 50 mechanics for matching (MVR Risk T1).
  - Admin: A1 (seeded per ASM-02).
  - Vehicles: Toyota Corolla 2015, Hyundai Elantra 2018, Kia Cerato 2020 (sample models – final list per OQ-17).
  - Parts: sample catalogue with at least one part compatible with each sample vehicle and one compatible with none of them.
  - Locations: reference coordinate pairs with known Haversine distances (e.g. Tahrir Square ↔ Nasr City, New Cairo ↔ Giza) computed independently.
- **Configuration placeholders:** `<RADIUS>`, `<WEIGHTS>`, `<N_RESULTS>`, `<UNRATED_DEFAULT>` (RC-06); `<N_EMERGENCY>` (RC-09); `<MAX_FILE_MB>`, `<DOC_TYPES>` (RC-04); `<LOCKOUT_N>`, `<RATE_LIMITS>` (SD-06); `<TOKEN_TTL>` (RC-01); `<RATING_SCALE>` = 1–5 assumed (ASM-03).
- **Devices:** Android devices of several screen sizes and versions (NFR-012) – exact matrix to decide; desktop Chrome, Edge, Firefox for admin (SRS 2.4).
- **[IT] Lab N (network security lab):** one virtual network per zone (DMZ, Internal, Management, Monitoring, Storage, Verification segment, optional Honeypot) behind pfSense or OPNsense; WireGuard or IPsec; Suricata; Wazuh or ELK; Kali VM in an attacker segment and attachable to a lab client segment for MITM tests; synchronised clocks. No route to external networks during attacks (`Security_issues.md` 9.4).
- **[IT] Lab A (availability lab):** one machine with Docker Compose – NGINX edge, one or three API replicas, shared PostgreSQL, Prometheus, Grafana, separate containers (and IPs) for k6 legitimate load, k6 flood and slowhttptest; FCM and Google Maps replaced by test doubles (ASM-11).
- **[IT] Test data for documents:** synthetic Egyptian national IDs and driving licences (valid and invalid number patterns, blurred/glared/cropped variants, duplicates, edited variants); selfies only from volunteers with recorded consent and only if OQ-24 approves; every item recorded in the dataset register (SEC-67). **No real identity documents from the Internet.**
- **[IT] Safe malicious samples:** the EICAR antivirus test file (also embedded in an allowed container type where ClamAV detects it); harmless executables renamed with document extensions; files with corrupted magic bytes; oversized and very large-dimension images generated locally. No real malware.
- **[IT] Additional placeholders:** `<RATE_LIMIT>`, `<BURST>`, `<CONN_LIMIT>`, `<EMERGENCY_LIMIT>` (OQ-26, OQ-28); `<EXP_DURATION>` (5 minutes per IT example, ASM-12); `<LEGIT_RPS>` and `<ATTACK_RPS>` (OQ-28); `<AVAIL_TARGET>` (OQ-28); `<FACE_THRESHOLD>`, `<BLUR_THRESHOLD>`, `<ELA_THRESHOLD>`, `<DUP_DISTANCE>` (GAP-32); `<UNUSUAL_HOURS>` (GAP-36); `<MAX_DIM_PX>` (RC-04).

### 1.4 Entry and exit criteria

| Gate | Entry | Exit |
|---|---|---|
| Sprint | Blockers for included features answered (`Implementation.md` 5.2); test cases for included stories reviewed | All P1 and P2 cases for the sprint pass; no open Critical/High defect; security negative tests for new endpoints pass |
| MVP (after S9) | All Must stories implemented | All Must acceptance criteria pass; all Critical/High threats in `Security_issues.md` mitigated and tested; E2E-01 – E2E-04 pass; RTL and accessibility checks pass; performance smoke vs approved targets (if approved) |
| Final (after S13) | All Must and Should stories implemented or formally deferred | Full regression passes; performance and reliability scenarios pass approved targets; UAT accepted; no open Critical/High defect |
| **[IT]** Network foundation (after S1A) | Zone model and rule matrix approved | TC-NET-001 – 015 pass; SIEM receives logs from every zone (TC-SIEM-006, 008) |
| **[IT]** Document storage (after S3A) | Pipeline order (PRO-15) approved; RC-04 limits set | TC-DOC-001 – 014 and TC-SIEM-001 – 007 pass; no document stored without hash and encryption |
| **[IT]** Availability experiments (S8A) | Protection configured; monitoring working; rules of engagement signed | TC-AVL-001 – 015 executed with evidence; comparison table complete |
| **[IT]** Red vs Blue round (S9, S13) | Pre-flight TC-RVB-001 passed | Results table complete for TC-RVB-002 – 012; every High finding fixed or accepted |

### 1.5 Priorities, types and defect severity

- **Test priority:** **P1** – Must story acceptance criterion, privacy or security rule (blocks release); **P2** – Should story criterion or important negative/boundary case; **P3** – minor UX or edge cases.
- **Test type codes:** U = unit, I = integration, S = system, E2E = end-to-end, SEC = security, PERF = performance, REL = reliability, USA = usability, ACC = accessibility, UAT = user acceptance. Suffix: **+** positive, **−** negative, **B** boundary. **[IT]** Additional codes: NET = network security, RVB = Red vs Blue, AVL = availability experiment, AI = AI evaluation.
- **Defect severity:** Critical (privacy/security breach, data loss, emergency flow broken), High (story criterion fails, no workaround), Medium (fails with workaround), Low (cosmetic).

---

## 2. Requirements Traceability

### 2.1 Features → test cases

| Feature | Stories | FRs | Test cases | Coverage |
|---|---|---|---|---|
| F-01 Registration and authentication | US-001 – US-004 | FR-AUTH-01 – 04, 06, FR-VER-01 | TC-AUTH-001 – 019, TC-SEC-001 – 007, 026, 040 | Complete except password reset (RC-02) |
| F-02 Profile management | US-005 | FR-AUTH-05 | TC-PRF-001 – 006, TC-SEC-013 | Complete |
| F-03 Vehicle management | US-008, US-009 | FR-VEH-01, 02 | TC-VEH-001 – 010 | Partial (RC-03, OQ-04, GAP-16) |
| F-04 Mechanic onboarding | US-002, US-011, US-013 | FR-VER-01 – 03, 05 | TC-VER-001 – 009, TC-SEC-014, 018 | Partial (RC-04 values) |
| F-05 Verification review | US-014, US-015 | FR-VER-06, 07 | TC-VER-010 – 017, TC-SEC-031 | Partial (RC-04 checklist) |
| F-06 Expertise and availability | US-012 | FR-VER-04 | TC-EXP-001 – 006 | Partial (RC-05) |
| F-07 Service request creation | US-016 – US-018 | FR-REQ-01 – 04 | TC-REQ-001 – 016, TC-SEC-022 | Partial (US-018 AC2 blocked RC-05/RC-12) |
| F-08 Matching | US-024 – US-026, US-028 | FR-MAT-01 – 05, FR-RSA-02 | TC-MAT-001 – 017 | Complete in structure; values RC-06 |
| F-09 Selection and booking | US-019 – US-021 | FR-REQ-05 – 07 | TC-BKG-001 – 013, TC-SEC-020 | Partial (RC-08) |
| F-10 Roadside assistance | US-027 – US-029 | FR-RSA-01 – 03 | TC-RSA-001 – 014, TC-SEC-021 | Partial (RC-09, OQ-01) |
| F-11 Spare-parts marketplace | US-030 – US-033 | FR-PRT-01 – 03 | TC-PRT-001 – 013, TC-SEC-029 | Partial (RC-07) |
| F-12 Status tracking | US-022, US-023, US-034, US-035 | FR-TRK-01 – 03, FR-REQ-08, 09 | TC-TRK-001 – 012, TC-SEC-028 | Complete (cancellation RC-08 excluded) |
| F-13 In-app chat | US-036 | FR-TRK-04 | TC-CHT-001 – 008 | Partial (RC-13) |
| F-14 Push notifications | US-038 | FR-NOT-01, 02 | TC-NOT-001 – 010, TC-SEC-023, 033 | Complete |
| F-15 Rating and review | US-039, US-040 | FR-RAT-01, 02 | TC-RAT-001 – 009, TC-SEC-030 | Partial (RC-11 scale/edit) |
| F-16 Reporting | US-041, US-045 | FR-RAT-03, FR-ADM-04 | TC-RPT-001 – 005, TC-ADM-012 – 013, TC-SEC-038 | Partial (RC-11 handling) |
| F-17 Service history | US-010, US-026, US-040 | FR-VEH-03, FR-MAT-05, FR-RAT-02 | TC-HIS-001 – 003, TC-MAT-015 – 017, TC-RAT-008 – 009 | Complete |
| F-18 Mechanic job management | US-020, US-023, US-029 | FR-REQ-06, 09 | TC-JOB-001 – 004, TC-BKG-005 – 010 | Partial (OQ-03) |
| F-19 Admin user management | US-042 – US-045 | FR-ADM-01 – 04 | TC-ADM-001 – 013 | Partial (RC-11 actions) |
| F-20 Consent and location protection | US-006, US-037 | FR-PRIV-01, 02 | TC-PRIV-001 – 008, TC-SEC-009 – 011 | Partial (RC-15 retention) |
| F-21 Localisation and accessibility | US-007 | FR-LOC-01 | TC-LOC-001 – 006 | Complete |
| F-22 Maps and geolocation | US-016, US-017, US-024, US-027, US-029 | FR-REQ-03 | TC-MAP-001 – 006, TC-INT-008 – 009 | Complete |
| F-23 Cloud file storage | US-005, US-011, US-016 | (NFR-013) | TC-FILE-001 – 006, TC-SEC-014, 018, 019, 036 | Partial (RC-04 limits) |

### 2.2 User stories → test cases

The story-level matrix is in `Implementation.md` Appendix B (Story → Feature → FR → Screens → Sprint → Test cases). The ranges there are identical to Section 3 of this document.

### 2.3 Non-functional stories → test cases

| NFR | Requirement | Test cases |
|---|---|---|
| NFR-001 | HTTPS/TLS incl. WebSocket | TC-SEC-025 |
| NFR-002 | JWT + RBAC on every endpoint | TC-SEC-003 – 008, 012, TC-ROLE-001 – 024 |
| NFR-003 | bcrypt only | TC-AUTH-005 |
| NFR-004 | Server validation; parameterized SQL | TC-SEC-013, 016, field validation cases in each feature |
| NFR-005 | Location only to assigned mechanic; not in notifications | TC-PRIV-005 – 008, TC-SEC-009 – 011, 023 |
| NFR-006 | Minimisation; consent | TC-PRIV-001 – 002 |
| NFR-007 | WCAG; text scaling; screen-reader labels | TC-LOC-004 – 006 |
| NFR-008 | Emergency 1 tap + 1 confirmation; confirmation before submission | TC-RSA-001 – 002, TC-REQ-006, TC-USA-001 |
| NFR-009 | Mechanic simplicity | TC-JOB-004, TC-USA-002 |
| NFR-010 | Arabic and English, RTL from first prototype | TC-LOC-001 – 003 |
| NFR-011 | Reconnect; FCM fallback; refresh | TC-TRK-007 – 009, TC-REL-001 – 003 |
| NFR-012 | Android device matrix; single codebase | TC-REL-008 (device matrix run) |
| NFR-013 | Documents admin-only | TC-VER-004 – 005, TC-SEC-014 |
| NFR-014 | Ranking only distance, rating, expertise; explained | TC-MAT-012 – 014 |
| NFR-015 | Separate environments; backups; logging; PR workflow | TC-REL-006 – 007, TC-SEC-024, 035 |
| NFR-016 (proposed) | Performance targets | TC-PERF-001 – 008 (proposed targets) |

### 2.4 Business rules → test cases

| Rule (`Implementation.md` 2.4) | Test cases |
|---|---|
| BR-01 one role per account | TC-AUTH-001, 008, TC-SEC-013 |
| BR-02 unique identifier | TC-AUTH-004 |
| BR-03 consent before registration | TC-PRIV-001 |
| BR-04 generic login error | TC-AUTH-012, TC-SEC-002 |
| BR-05 own profile only; role/status/rating not editable | TC-PRF-004 – 006 |
| BR-06 Pending/Rejected excluded and gated | TC-AUTH-010, TC-VER-008, TC-MAT-002, TC-SEC-012 |
| BR-07 admin-only decision; reason on reject | TC-VER-014 – 016 |
| BR-08 honest badge wording | TC-VER-012 |
| BR-09 documents admin-only, A-04 only | TC-VER-004 – 005, TC-ADM-008 |
| BR-10 vehicle gate | TC-VEH-004 – 006, TC-REQ-002 |
| BR-11 no removal with active request | TC-VEH-009 |
| BR-12 confirm before submission | TC-REQ-006, TC-RSA-002 |
| BR-13 eligibility filter | TC-MAT-001 – 008 |
| BR-14 ranking strategies | TC-MAT-009 – 011, TC-RSA-007 |
| BR-15 no favouring | TC-MAT-012 – 013 |
| BR-16 one assigned mechanic; only offered mechanic accepts | TC-BKG-008 – 009, TC-SEC-020 – 021 |
| BR-17 pre-acceptance data limited | TC-BKG-006, TC-PRIV-005 |
| BR-18 location only while active | TC-PRIV-006 – 007 |
| BR-19 acceptance gate | TC-CHT-003, TC-PRT-006, TC-PRIV-005 |
| BR-20 forward-only status by assigned mechanic | TC-TRK-001 – 004 |
| BR-21 completion effects | TC-TRK-005, TC-HIS-001 |
| BR-22 rate once, Completed only | TC-RAT-005 – 007 |
| BR-23 mechanics cannot edit reviews | TC-RAT-009 |
| BR-24 reports admin-only; reporter anonymous | TC-RPT-004, TC-SEC-038 |
| BR-25 no sensitive data in notifications | TC-NOT-008, TC-SEC-023 |
| BR-26 parts filtered; orders linked to own/assigned request | TC-PRT-001 – 009 |
| BR-27 no availability without location permission | TC-EXP-004 |
| BR-28 admin actions logged | TC-VER-017, TC-ADM-010, TC-SEC-031 |
| BR-29 admin web-only; mobile refuses admin tokens | TC-ADM-002 – 003, TC-SEC-006 – 007 |
| BR-30 deep link while logged out | TC-NOT-010 |

### 2.5 Security requirements → test cases

| SEC | Test cases | SEC | Test cases |
|---|---|---|---|
| SEC-01 | TC-SEC-025 | SEC-20 | TC-SEC-031 |
| SEC-02 | TC-SEC-003 – 005, 007 | SEC-21 | TC-SEC-015 |
| SEC-03 | TC-SEC-006, 012, TC-ROLE-* | SEC-22 | TC-SEC-020 – 022 |
| SEC-04 | TC-SEC-008, 010, 028 – 030 | SEC-23 | TC-SEC-032 |
| SEC-05 | TC-AUTH-005 | SEC-24 | TC-PERF-007 |
| SEC-06 | TC-SEC-040 | SEC-25 | TC-VER-010 – 017 |
| SEC-07 | TC-SEC-002 | SEC-26 | TC-RAT-005 – 007, TC-SEC-030 |
| SEC-08 | TC-SEC-001, 027 | SEC-27 | TC-SEC-038 |
| SEC-09 | TC-SEC-026 | SEC-28 | TC-SEC-027, TC-RSA-005 |
| SEC-10 | TC-AUTH-018 | SEC-29 | TC-SEC-037 |
| SEC-11 | TC-SEC-039, TC-ADM-001 – 004 | SEC-30 | TC-SEC-035 |
| SEC-12 | TC-SEC-017 | SEC-31 | TC-REL-006 – 007 |
| SEC-13 | TC-SEC-013, 016 | SEC-32 | TC-PRIV-001 – 002 |
| SEC-14 | TC-SEC-016 | SEC-33 | TC-SEC-034 |
| SEC-15 | TC-SEC-018, 019 | SEC-34 | TC-SEC-033 |
| SEC-16 | TC-SEC-014, 036 | SEC-35 | TC-ADM-009 – 011 |
| SEC-17 | TC-SEC-009, 011, TC-PRIV-005 – 008 | SEC-36 | TC-REL-005 |
| SEC-18 | TC-SEC-023 | SEC-37, SEC-38 | Conditional – TC-SEC-041 |
| SEC-19 | TC-SEC-024 | | |

### 2.6 Major IT traceability [IT]

New test families and their links. Every new test case also names its ITR requirement, sprint and threat in its own row (Sections 3.24, 3.25, 6.1 – 6.3, 8.4).

| Test family | Component | ITR requirements | Existing SRS requirements / stories (where applicable) | Features | Sprints | Threats | Security requirements |
|---|---|---|---|---|---|---|---|
| TC-NET-001 – 016 | MIT-01 | ITR-NET-01 – 07, 09 | NFR-001, NFR-002, NFR-015; FR-ADM-01; US-042 | F-19 (admin access) | S1A, S2 | TH-61 – TH-66 | SEC-39 – SEC-45, SEC-58, SEC-69 |
| TC-SIEM-001 – 008 | MIT-02 | ITR-NET-05, 08; ITR-DOC-05, 06 | NFR-015; FR-ADM-03 | F-05, F-19 | S1A, S3A | TH-46b, TH-67, TH-88 – TH-92 | SEC-45, SEC-47, SEC-64, SEC-65 |
| TC-AVL-001 – 015 | MIT-03 | ITR-AVL-01 – 09 | FR-RSA-01 – 03; NFR-008, NFR-011, NFR-016 (proposed); US-027 – US-029 | F-10 | S8, S8A, S13 | TH-71 – TH-77 | SEC-49 – SEC-54 |
| TC-DOC-001 – 014 | MIT-04 | ITR-DOC-01 – 08; ITR-NET-06 | FR-VER-02, 03; NFR-013; US-011, US-014 | F-04, F-05, F-23 | S3A, S4 | TH-17, TH-23, TH-23a, TH-23b, TH-81, TH-84 – TH-89 | SEC-58, SEC-60 – SEC-64 |
| TC-AIV-001 – 020 | MIT-05 | ITR-AI-01 – 09 | FR-VER-06, 07; NFR-006; US-014, US-015 | F-05, F-20 | S1B, S4A, S13 | TH-78 – TH-83, TH-93 – TH-95 | SEC-55 – SEC-59, SEC-66, SEC-67 |
| TC-RVB-001 – 012 | MIT-06 | ITR-RVB-01 – 03; ITR-DOC-08 | NFR-001, NFR-002; US-003, US-042 | F-01, F-19 | S9, S13 | TH-01, TH-08, TH-63, TH-68 – TH-73, TH-96 | SEC-08, SEC-42, SEC-46, SEC-47, SEC-50, SEC-51, SEC-68 |
| TC-INT-013 – 017 | MIT-02 – MIT-05 | ITR-AVL-02, ITR-DOC-05, 07, ITR-AI-01 | FR-VER-03 | F-04, F-05 | S3A, S4A, S8A | TH-82, TH-88, TH-91 | SEC-53, SEC-57, SEC-63, SEC-64 |
| TC-ROLE-025 – 028, TC-E2E-10 – 11 | MIT-01, 03, 04, 05 | ITR-NET-04, 06; ITR-AI-01; ITR-AVL-01 | US-014, US-027 | F-05, F-10 | S4A, S8A | TH-46b, TH-71, TH-78, TH-88 | SEC-42, SEC-52, SEC-55, SEC-58 |

**Existing v1 tests affected (not changed):** TC-VER-004 – 006 and TC-SEC-014, 018 – 019 remain valid; for mechanic documents they are now also covered in more depth by TC-DOC-*. TC-VER-010 – 017 must still pass unchanged after S4A (proves AI did not alter the decision flow). TC-PERF-001 – 004 (NFR-016) remain separate from the TC-AVL experiments, which compare scenarios rather than checking absolute targets.

---

## 3. Feature-Level Test Scenarios

Columns: **ID** · **F** (feature) · **US / Ref** · **Objective** · **Preconditions** · **Steps** · **Data** · **Expected result** · **P** (priority) · **Type**.

### 3.1 F-01 Registration and role-based authentication (G-02 – G-05, C-17, M-10)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-AUTH-001 | F-01 | US-001 AC1 | Register a customer | Fresh install; consent accepted on G-03 | 1) Open G-04 2) Select Customer 3) Enter fields 4) Submit | Name "Omar Test", valid phone, unique identifier, valid password | Account created with role = customer; exactly one role stored | P1 | S + |
| TC-AUTH-002 | F-01 | US-001 AC3 | Post-registration routing (customer) | TC-AUTH-001 | Observe screen after success | – | User is logged in (token stored) and C-16 Add Vehicle opens | P1 | S + |
| TC-AUTH-003 | F-01 | US-001 alt | Missing required field | G-04 open | Leave each required field empty in turn; submit | Empty name / phone / identifier / password | Inline error per field; submission blocked; no API call creates a user | P1 | S − |
| TC-AUTH-004 | F-01 | US-001 alt, BR-02 | Duplicate identifier | Account exists with identifier X | Register again with X | Identifier X | "Account already exists" shown with login option; no second account | P1 | I − |
| TC-AUTH-005 | F-01 | US-001 AC2, NFR-003 | Password stored only as bcrypt hash | TC-AUTH-001 | Inspect DB row and server logs | – | password_hash is a bcrypt hash; plain password absent from DB, logs and responses | P1 | I SEC |
| TC-AUTH-006 | F-01 | US-001 alt, FR-AUTH-02 | No partial account on failure | Simulate DB/network failure after user insert | Submit registration with failure injected at consent or profile insert | Fault injection | Retry message; no User, Consent or MechanicProfile row persists | P1 | I − |
| TC-AUTH-007 | F-01 | FR-AUTH-02 | Server-side validation bypassing the app | API reachable | Send registration directly with invalid formats, over-long strings, invalid role | Name 10 000 chars; role = "admin"; malformed phone | 4xx validation error; nothing stored; role "admin" rejected | P1 | I SEC − |
| TC-AUTH-008 | F-01 | US-002 AC1 | Register a mechanic | Consent accepted | Select Mechanic; submit valid details | Valid mechanic data | role = mechanic; MechanicProfile created with status Pending | P1 | S + |
| TC-AUTH-009 | F-01 | US-002 AC2 | Post-registration routing (mechanic) | TC-AUTH-008 | Observe screen | – | M-02 Document Upload opens | P1 | S + |
| TC-AUTH-010 | F-01 | US-002 AC3 | Pending mechanic never matched | K4 Pending with expertise and location set | Customer submits a matching request near K4 | Request type battery | K4 absent from results | P1 | I − |
| TC-AUTH-011 | F-01 | US-003 AC1 | Login issues JWT | Existing customer | Log in with correct credentials | Valid credentials | Signed JWT returned containing user id, role, expiry | P1 | I + |
| TC-AUTH-012 | F-01 | US-003 alt, BR-04 | Generic error on wrong credentials | Existing account | Log in with wrong password; then with unknown identifier | – | Same generic "incorrect login details" message in both cases | P1 | S − |
| TC-AUTH-013 | F-01 | US-003 AC2 | Customer interface after login | Customer account | Log in | – | C-01 Home opens; no mechanic screens reachable | P1 | S + |
| TC-AUTH-014 | F-01 | US-003 AC2, FR-AUTH-04 | Mechanic routing by verification status | K1 Verified, K4 Pending, K5 Rejected | Log in as each | – | K1 → M-03; K4 → M-01 (Pending); K5 → M-01 (Rejected with reason) | P1 | S + |
| TC-AUTH-015 | F-01 | US-003 AC3 | Token sent and checked on protected calls | Logged in | Call a protected endpoint with and without the Authorization header | – | With valid token: success. Without: 401 | P1 | I + − |
| TC-AUTH-016 | F-01 | US-003 alt | Expired token | Token past expiry `<TOKEN_TTL>` | App calls an endpoint | Expired JWT | Request refused; app returns to G-05 | P1 | I − |
| TC-AUTH-017 | F-01 | IA 4.2 | App launch routing | Valid session; expired session | Launch app in each state | – | Valid → C-01 / M-03 / M-01 by role; invalid → G-05 | P2 | S + |
| TC-AUTH-018 | F-01 | US-004 AC1, SEC-10 | Log out removes token | Logged in | Tap Log out on C-17 / M-10 | – | Token removed from secure storage; G-02 opens | P1 | S + |
| TC-AUTH-019 | F-01 | US-004 AC2 | Logged-out device refused | TC-AUTH-018 | Trigger a protected call from the device (e.g. open deep link) | – | Request rejected; user sent to G-05 | P1 | I − |

> Password reset (G-06) has no test cases: **[Blocked: RC-02]**.

### 3.2 F-02 Profile management (C-17, M-10)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-PRF-001 | F-02 | US-005 AC1 | Edit name and phone | Logged-in customer | Edit fields on C-17; save | New name; valid phone | Values validated and stored; "Profile saved" shown | P1 | S + |
| TC-PRF-002 | F-02 | US-005 alt | Invalid phone rejected | C-17 open | Enter invalid phone; save | "12ab", too short, too long | Inline error; nothing saved | P1 | S − |
| TC-PRF-003 | F-02 | US-005 AC2 | Photo upload stores reference only | C-17 open | Upload a JPEG photo | 1 MB JPEG | File in cloud storage; DB holds only a reference; new photo displayed | P1 | I + |
| TC-PRF-004 | F-02 | US-005 alt | Failed upload keeps previous photo | Existing photo; storage failure injected | Upload new photo | Fault injection | Previous photo retained; retry offered | P2 | I − |
| TC-PRF-005 | F-02 | FR-AUTH-05, BR-05 | Cannot edit another user's profile | Two customers | Customer A sends update for B's id via API | B's user id | 403/404; B unchanged | P1 | SEC − |
| TC-PRF-006 | F-02 | FR-AUTH-05, BR-05 | Role, status, rating not editable | Logged-in mechanic | Send profile update including role, verification_status, avg_rating | role=admin, status=Verified, rating=5 | Extra fields rejected or ignored; values unchanged | P1 | SEC − |

### 3.3 F-03 Vehicle management (C-15, C-16)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-VEH-001 | F-03 | US-008 AC1 | Add a vehicle | Logged-in customer | C-16: select make, model, year; save | Toyota Corolla 2015 | Vehicle stored and linked to the customer; listed on C-15 | P1 | S + |
| TC-VEH-002 | F-03 | US-008 alt | Missing field blocks saving | C-16 open | Omit make, then model, then year | – | Save blocked with message each time | P1 | S − |
| TC-VEH-003 | F-03 | US-008 alt | Year range boundaries | C-16 open | Enter years at and just outside the valid range | Min year, min−1, max, max+1 (range to decide) | In-range accepted; out-of-range rejected | P2 | S B |
| TC-VEH-004 | F-03 | US-008 AC2, BR-10 | Gate on new service request | C3 (no vehicle) | Tap New request on C-01 | – | Redirected to C-16; after saving, returned to C-02 | P1 | S + |
| TC-VEH-005 | F-03 | IA 4.4, BR-10 | Gate on parts marketplace | C3 | Open Parts tab | – | Redirected to C-16 then returned to C-13 | P2 | S + |
| TC-VEH-006 | F-03 | IA 4.4, INC-09 | Gate on emergency | C3 | Tap Emergency | – | Behaviour per OQ-01 decision **[Blocked: OQ-01]** | P1 | S |
| TC-VEH-007 | F-03 | US-009 AC1 | Edit vehicle affects future requests | C1 with vehicle | Edit model; then start a request and open parts | Change Corolla → Elantra | New values used in C-02 and C-13 filter | P2 | S + |
| TC-VEH-008 | F-03 | US-009 | Remove vehicle without active request | Vehicle with no requests | Remove | – | Vehicle removed from C-15 | P2 | S + |
| TC-VEH-009 | F-03 | US-009 AC2, BR-11 | Removal blocked with active request | Vehicle linked to request in On the way | Try to remove | – | Refused with explanation; vehicle kept (which statuses count: OQ-04) | P1 | S − |
| TC-VEH-010 | F-03 | FR-VEH-02 | Cannot edit/remove another customer's vehicle | Two customers | API edit/delete with other's vehicle id | – | 403/404; vehicle unchanged | P1 | SEC − |

> Multiple vehicles per customer (C2 fixture) **[Blocked: RC-03]** – once allowed, add cases for vehicle selection on C-02 and C-13.

### 3.4 F-04 Mechanic onboarding and document upload (M-01, M-02)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-VER-001 | F-04 | US-011 AC1 | Upload and submit documents | K4 Pending on M-02 | Select required files; wait for progress; Submit | Files of `<DOC_TYPES>` within `<MAX_FILE_MB>` | Files stored in access-controlled storage; MechanicDocument references created | P1 | S + |
| TC-VER-002 | F-04 | US-011 AC2 | Mechanic enters admin queue | TC-VER-001 | Admin opens A-03 | – | Mechanic listed, ordered oldest first | P1 | E2E + |
| TC-VER-003 | F-04 | US-011 alt | Nothing submitted until all uploads succeed | Two files selected; second fails | Submit | Network cut during second upload | Error shown; no submission; mechanic not in queue; retry possible | P1 | I − |
| TC-VER-004 | F-04 | US-011 AC3, NFR-013 | Non-admin cannot read documents (API) | Documents uploaded | As customer, as K4 itself, and as K1 request document endpoint | Document id | Access denied for all non-admin roles (own-access per Security 3.2 proposal) | P1 | SEC − |
| TC-VER-005 | F-04 | NFR-013, US-026 AC2 | Documents never in customer-facing responses | Verified mechanic with documents | Fetch C-05 results and C-06 profile via API | – | No document references or URLs present | P1 | SEC − |
| TC-VER-006 | F-04 | US-011 alt | Unsupported file type rejected | M-02 open | Upload disallowed type and oversized file | .exe renamed .pdf; `<MAX_FILE_MB>`+1 | Rejected with message; nothing stored **[values Blocked: RC-04]** | P1 | SEC − B |
| TC-VER-007 | F-04 | US-013 AC1 | Pending banner and disabled requests | K4 after submission | Open app | – | M-01 shows "Documents under review"; no access to M-03 – M-07 | P1 | S + |
| TC-VER-008 | F-04 | IA 4.4, BR-06 | Gate enforced in API | K4 token | Call jobs list, accept and status endpoints directly | – | All refused (403) | P1 | SEC − |
| TC-VER-009 | F-04 | US-013 AC2, AC3 | Status change visible after decision | Admin approves K4 (or rejects K5) | Observe app | – | Approve: push received, request features unlock, M-08 then M-03. Reject: M-01 shows Rejected and reason | P1 | E2E + |

### 3.5 F-05 Mechanic verification review (A-03, A-04)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-VER-010 | F-05 | US-014 AC1 | Review screen shows documents and profile | A1 logged in; K4 submitted | Open K4 on A-04 | – | Profile details and all documents viewable | P1 | S + |
| TC-VER-011 | F-05 | US-014 AC2 | Approve after checklist | Checklist items complete **[RC-04]** | Approve; confirm dialog | – | Status Verified; confirmation dialog shown before saving | P1 | S + |
| TC-VER-012 | F-05 | US-014 AC2, FR-VER-07 | Honest badge wording | K4 Verified | Open C-05 / C-06 / M-09 | – | Badge text "documents reviewed by admin" (AR and EN equivalents); no "guaranteed" wording | P1 | S + |
| TC-VER-013 | F-05 | US-014 AC3 | Approved mechanic eligible and notified | TC-VER-011; K4 available with expertise | Customer submits matching request | – | K4 receives push; appears in results | P1 | E2E + |
| TC-VER-014 | F-05 | US-015 AC1 | Reject requires reason | A-04 open | Reject with empty reason; then with reason | "Document unreadable" | Empty reason blocked; with reason → Rejected, push with reason | P1 | S − + |
| TC-VER-015 | F-05 | US-015 AC2 | Rejected never matched | K5 Rejected, available | Matching request near K5 | – | K5 absent | P1 | I − |
| TC-VER-016 | F-05 | FR-VER-06 | Only admins change status | Customer and mechanic tokens | Call verification decision endpoint | – | Refused (403) | P1 | SEC − |
| TC-VER-017 | F-05 | FS F-05, BR-28 | Decision logged | Any decision | Inspect audit log | – | Entry with admin, mechanic, decision, reason, time (and checklist results if stored) | P1 | I + |

> Additional F-05 cases: documents fail to load → decision disabled (FS F-05 alt) are covered by TC-INT-011. Resubmission **[Blocked: RC-04]**.

### 3.6 F-06 Mechanic expertise and availability (M-03, M-08)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-EXP-001 | F-06 | US-012 AC1 | Expertise used by filter | K1 Verified | Set expertise {battery}; request "brakes" then "battery" | – | Not matched for brakes; matched for battery | P1 | I + |
| TC-EXP-002 | F-06 | FS F-06 alt | At least one service type | M-08 | Deselect all; save | – | Save blocked | P1 | S − |
| TC-EXP-003 | F-06 | US-012 AC2 | Unavailable excluded | K1 available | Toggle unavailable; request; toggle available; request again | – | Excluded while unavailable; included after | P1 | I + |
| TC-EXP-004 | F-06 | FS F-06, BR-27 | Location permission denied | K1, location permission off | Try to switch available | – | Switch disabled or refused with explanation; mechanic stays unavailable | P1 | S − |
| TC-EXP-005 | F-06 | US-012 AC3 | Current location used for distance | K1 available at point P | Request from point Q | P, Q with known distance d | Distance shown ≈ d (Haversine tolerance) | P1 | I + |
| TC-EXP-006 | F-06 | FS F-06 | Owner-only changes; Verified only | K2 token; K4 token | K2 edits K1's expertise; K4 sets availability | – | Both refused | P1 | SEC − |

> Availability schedule and idle location capture **[Blocked: RC-05]** (INC-14).

### 3.7 F-07 Service request creation (C-01 – C-04)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-REQ-001 | F-07 | US-016 AC1 | Select service type and vehicle | C1 on C-02 | Choose service type and vehicle | battery; Corolla 2015 | Selections accepted | P1 | S + |
| TC-REQ-002 | F-07 | US-016 pre, BR-10 | Vehicle required | C3 | Start request | – | Redirected to C-16 (see TC-VEH-004) | P1 | S − |
| TC-REQ-003 | F-07 | US-016 alt | Missing service type or vehicle blocks submit | C-02 | Submit without service type; then without vehicle | – | Submission blocked with message | P1 | S − |
| TC-REQ-004 | F-07 | US-016 AC2 | GPS captured on pin | Location permission granted | Open form → C-03 | Device at known point | Pin at device location | P1 | S + |
| TC-REQ-005 | F-07 | US-016 AC3 | Optional photos uploaded and linked | C-02 | Add two photos; submit | 2 JPEGs | RequestPhoto references linked to the request | P2 | I + |
| TC-REQ-006 | F-07 | US-016 AC4, NFR-008, BR-12 | Confirmation before sending | Complete form | Tap Submit | – | C-04 summary shown; nothing sent until Confirm; Edit returns to form | P1 | S + |
| TC-REQ-007 | F-07 | US-016 AC5 | Saved as Submitted and matching runs | TC-REQ-006 | Confirm | – | Request status Submitted; C-05 shows results or empty state | P1 | I + |
| TC-REQ-008 | F-07 | US-016 alt | Photo failure → retry or submit without | Storage failure injected | Submit with photo | – | Retry offered; submitting without photos succeeds | P2 | I − |
| TC-REQ-009 | F-07 | US-016 alt, US-017 AC3 | Offline submission resent once | Airplane mode on at Confirm | Confirm; restore network | – | Connection banner; request sent automatically once; exactly one request exists | P1 | REL |
| TC-REQ-010 | F-07 | US-017 AC1 | Dragged pin used | C-03 | Drag pin 300 m; confirm | – | Stored coordinates equal the adjusted pin | P1 | S + |
| TC-REQ-011 | F-07 | US-017 AC2 | Manual address geocoded | Location denied (C4) | Enter address | "Tahrir Square, Cairo" | Address converted to coordinates via Google Maps; used for matching | P1 | I + |
| TC-REQ-012 | F-07 | IA 4.4 location gate | Location denied shows manual entry only | C4 | Open C-03 | – | Only manual address field available | P1 | S + |
| TC-REQ-013 | F-07 | F-22 alt | Address not found | C-03 | Enter nonsense address | "zzzz" | Clear message; user can retry or adjust (behaviour proposed) | P2 | S − |
| TC-REQ-014 | F-07 | US-018 AC1 | "Now" is default; future time stored | C-02 | Submit with default; then with a future time | now; tomorrow 10:00 Cairo time | requested_time = now; future value stored correctly (UTC/Cairo per PRO-11) | P2 | I + |
| TC-REQ-015 | F-07 | US-018 | Past time rejected | C-02 | Choose a past time | Yesterday | Rejected with message | P2 | S − B |
| TC-REQ-016 | F-07 | US-018 AC2 | Only mechanics available at future time | Future request | Run matching | – | **[Blocked: RC-05, RC-12]** (INC-11) | P2 | I |

### 3.8 F-08 Location- and expertise-based matching (C-05, C-06)

Values `<RADIUS>`, `<WEIGHTS>`, `<N_RESULTS>`, `<UNRATED_DEFAULT>` come from RC-06. Cases TC-MAT-001 – 014 are unit tests on the strategy (S1); 015 – 017 are system tests (S6).

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-MAT-001 | F-08 | US-024 AC1 | Exclude non-Verified | Candidate set incl. K4, K5 | Run filter | battery request | K4, K5 excluded | P1 | U − |
| TC-MAT-002 | F-08 | US-024 AC2 | Exclude unavailable | Incl. K3 | Run filter | – | K3 excluded | P1 | U − |
| TC-MAT-003 | F-08 | US-024 AC3 | Exclude wrong expertise | K2 {oil change} | Request battery | – | K2 excluded | P1 | U − |
| TC-MAT-004 | F-08 | US-024 AC4 | Haversine distance correct | Reference pairs | Compute distances | Pairs with independently computed distances | Within tolerance (e.g. ±0.5 % – tolerance to agree) | P1 | U + |
| TC-MAT-005 | F-08 | US-024 AC4 | Radius boundary | Mechanics at `<RADIUS>`−ε, `<RADIUS>`, `<RADIUS>`+ε | Run filter | – | Inside kept; outside excluded; exactly-at-radius rule documented | P1 | U B |
| TC-MAT-006 | F-08 | FS F-08 alt | Empty result | No eligible mechanic | Run matching | – | Empty list; C-05 shows "No available mechanics nearby" with try later / change time | P1 | S − |
| TC-MAT-007 | F-08 | FS F-08 | Mechanic with no location | K7 | Run filter | – | K7 excluded (proposed rule) without error | P2 | U − |
| TC-MAT-008 | F-08 | FR-MAT-01 | All filters combined | Mixed set of 50 simulated mechanics | Run filter | Greater Cairo dataset | Only Verified ∧ available ∧ expertise ∧ within radius remain (matches expected list) | P1 | U + |
| TC-MAT-009 | F-08 | US-025 AC1, AC2 | Weighted score and descending order | Filtered set with known inputs | Run WeightedScoreStrategy | `<WEIGHTS>` | Scores equal hand-computed values; list in descending order | P1 | U + |
| TC-MAT-010 | F-08 | RC-06 | Unrated mechanic score | K6 (no ratings) | Rank | `<UNRATED_DEFAULT>` | K6 scored with the configured default | P1 | U B |
| TC-MAT-011 | F-08 | US-025 AC3, FR-MAT-04 | Strategy swappable | Two strategies | Swap via configuration only | – | Results change according to the new strategy; no change needed outside M5 | P1 | U + |
| TC-MAT-012 | F-08 | US-025 AC4, NFR-014 | Only stated criteria affect rank | Two mechanics identical in distance, rating, expertise but different other attributes (name, join date, photo) | Rank | – | Equal scores; order decided only by the documented tie-break (OQ-18) | P1 | U − |
| TC-MAT-013 | F-08 | NFR-014 | No payment/personal favouring | Config inspection | Review strategy inputs | – | Strategy reads only distance, rating, expertise | P1 | U (review) |
| TC-MAT-014 | F-08 | NFR-014, GAP-21 | Ranking criteria explained to users | C-05 | Open explanation | – | Explanation of criteria visible in AR/EN **[location of explanation: GAP-21]** | P2 | S + |
| TC-MAT-015 | F-08 | US-026 AC1 | Profile content | Verified mechanic with reviews | Open C-06 from C-05 | – | Name, photo, badge, expertise, average rating, reviews, completed count, distance shown | P1 | S + |
| TC-MAT-016 | F-08 | US-026 AC2 | No documents on profile | Same | Inspect UI and API response | – | No document data | P1 | SEC − |
| TC-MAT-017 | F-08 | FS F-08 perms | Results visible only to requesting customer | C1's request id | C2 fetches C1's results | – | Refused | P1 | SEC − |

### 3.9 F-09 Mechanic selection and booking confirmation (C-05, C-07, M-04)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-BKG-001 | F-09 | US-019 AC1 | Ranked list fields | Results exist | Open C-05 | – | Each card: name, photo, badge, rating, distance, expertise in ranked order | P1 | S + |
| TC-BKG-002 | F-09 | US-019 AC2 | Profile opens on tap | C-05 | Tap a mechanic | – | C-06 opens; back returns to C-05 | P1 | S + |
| TC-BKG-003 | F-09 | US-019 AC3 | Choose mechanic | C-05 | Choose K1; confirm | – | Status Awaiting acceptance; RequestOffer(K1, Pending); C-07 shows summary and K1 | P1 | I + |
| TC-BKG-004 | F-09 | US-019 AC3 | Accept best match | C-05 | Tap "Accept best match" | – | Offer to the top-ranked mechanic | P1 | I + |
| TC-BKG-005 | F-09 | US-020 AC1 | Push to mechanic with app closed | K1 app closed | TC-BKG-003 | – | Push arrives; tap opens M-04 | P1 | E2E + |
| TC-BKG-006 | F-09 | US-020 AC2, BR-17 | M-04 content before acceptance | Offer pending | Open M-04; inspect API response | – | Service type, vehicle (make/model/year), description, photos, distance; **no** lat/lng/address in UI or API | P1 | SEC − |
| TC-BKG-007 | F-09 | US-020 AC3 | Accept | Offer pending | Tap Accept | – | Status Accepted; assigned_mechanic_id = K1; customer C-08 updates in real time; M-05 opens with location | P1 | E2E + |
| TC-BKG-008 | F-09 | BR-16 | Only the offered mechanic can accept | Offer to K1 | K2 calls accept for this request/offer | – | Refused; request unchanged | P1 | SEC − |
| TC-BKG-009 | F-09 | FS F-09 alt | Unavailable mechanic cannot accept | Offer to K1; K1 then toggles unavailable | K1 taps Accept | – | Acceptance refused with message | P1 | I − |
| TC-BKG-010 | F-09 | US-020 AC4 | Decline | Offer pending | K1 taps Decline | – | Offer Declined; request not assigned; customer informed | P1 | E2E + |
| TC-BKG-011 | F-09 | US-021 AC1 | Remaining mechanics offered after decline | TC-BKG-010 | Customer views C-07 then C-05 | – | Decline message; remaining ranked mechanics offered (reuse vs re-run per OQ-12) | P1 | S + |
| TC-BKG-012 | F-09 | US-021 AC2 | No mechanics | Empty filters | Submit request | – | Message; options try later or change time | P1 | S − |
| TC-BKG-013 | F-09 | RC-08 | No response / cancel | Offer pending beyond `<TIMEOUT>` | Wait / tap cancel | – | **[Blocked: RC-08]** | P1 | S |

### 3.10 F-10 GPS roadside assistance (C-01, C-12, M-03 – M-05)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-RSA-001 | F-10 | US-027 AC1, NFR-008 | Emergency control visible and large | C1 on C-01 (AR and EN) | Inspect | – | Large, high-contrast control, fixed position, reachable one-handed, not in a menu; contrast meets WCAG | P1 | S ACC |
| TC-RSA-002 | F-10 | US-027 AC2, FR-RSA-01 | One tap + one confirmation | C-01 | Tap Emergency; confirm once; count interactions | GPS on | Emergency request created with GPS attached after exactly 2 interactions | P1 | S + |
| TC-RSA-003 | F-10 | US-027 AC3 | Note/photo optional | C-12 | Submit with and without note/photo | – | Both succeed | P2 | S + |
| TC-RSA-004 | F-10 | US-027 AC4 | Weak GPS path | Simulated low accuracy | Open C-12 | Accuracy > threshold | Accuracy hint; C-03 pin adjust or address entry available; adjusted location used | P1 | S − |
| TC-RSA-005 | F-10 | FS F-10 alt | Offline emergency | No network at confirm | Confirm; restore | – | Resent once on reconnect; exactly one emergency request; one dispatch | P1 | REL |
| TC-RSA-006 | F-10 | INC-09 | Vehicle and service type for emergency | C1 with vehicle; C3 without | Trigger emergency | – | **[Blocked: OQ-01]** | P1 | S |
| TC-RSA-007 | F-10 | US-028 AC1 | Nearest-first used | Emergency; mechanics at 1, 2, 3 km with ratings 2, 5, 4 | Run dispatch | – | Order by distance only (1, 2, 3 km) | P1 | U + |
| TC-RSA-008 | F-10 | US-028 AC2 | Emergency alert marked | K1 nearest eligible | Dispatch | – | K1 receives push and in-app alert marked Emergency; highlighted on M-03 | P1 | E2E + |
| TC-RSA-009 | F-10 | US-028, RC-09 | Number of mechanics alerted | `<N_EMERGENCY>` | Dispatch | – | Exactly `<N_EMERGENCY>` nearest eligible alerted **[Blocked: RC-09]** | P1 | I |
| TC-RSA-010 | F-10 | US-028 AC3 | Customer sees accepting mechanic immediately | Acceptance | K1 accepts | – | C-08 shows K1 name, profile, status without refresh | P1 | E2E + |
| TC-RSA-011 | F-10 | FS F-10 alt | No mechanic in range | No eligible mechanic | Send emergency | – | Message advising to try again (escalation GAP-14) | P1 | S − |
| TC-RSA-012 | F-10 | US-029 AC1 | Location with directions | Accepted emergency | K1 opens M-05 | – | Customer location on map; directions available (external app behaviour Not Specified) | P1 | S + |
| TC-RSA-013 | F-10 | US-029 AC2, FR-RSA-03 | Standard lifecycle after acceptance | Accepted emergency | Advance statuses; open chat; open parts | – | Same status flow as routine; chat and parts available **if OQ-19 includes them in MVP** | P1 | E2E + |
| TC-RSA-014 | F-10 | NFR-005, TH-56 | Alerted mechanics get no exact location | Multiple alerted (RC-09) | Inspect push and API for non-accepting mechanics | – | Distance only; after another mechanic accepts, offer closed and data no longer available | P1 | SEC − |

### 3.11 F-11 Vehicle-linked spare-parts marketplace (C-13, C-14, M-07)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-PRT-001 | F-11 | US-030 AC1 | Default list filtered by vehicle | C1 (Corolla 2015) | Open C-13 | Sample catalogue | Only parts compatible with Corolla 2015 listed | P1 | S + |
| TC-PRT-002 | F-11 | US-030 AC2 | Search within compatible parts | C-13 | Search a term that matches compatible and incompatible parts | "brake pad" | Only compatible matches returned | P1 | I + |
| TC-PRT-003 | F-11 | US-030 AC3 | Part details and compatibility | C-13 | Open a part | – | C-14 shows details and compatible make/model/year | P2 | S + |
| TC-PRT-004 | F-11 | US-030 alt, INC-06 | Empty state; no false compatibility | Vehicle with no compatible parts; part compatible with (Toyota Corolla 2015) and (Hyundai Elantra 2018) | Open C-13 as Toyota Elantra 2015 owner (if such vehicle exists in fixtures) | – | Empty state explaining sample catalogue; the cross-combination part is **not** listed (validates PRO-04 model) | P1 | I − |
| TC-PRT-005 | F-11 | US-031 AC1 | Customer orders for active request | C1 request Accepted | C-08 → C-14 → "Order for this request" | – | PartOrderRequest linked to the request and vehicle | P2 | I + |
| TC-PRT-006 | F-11 | IA 4.4 acceptance gate | No ordering before acceptance | Request Awaiting acceptance | Try to order | – | Ordering unavailable | P2 | S − |
| TC-PRT-007 | F-11 | US-031 AC1 | Assigned mechanic orders | K1 assigned | M-05 → M-07 → order | – | Order linked to the request | P2 | I + |
| TC-PRT-008 | F-11 | US-031 AC2 | Unassigned mechanic cannot order | K2 not assigned | API order for C1's request | – | Refused | P1 | SEC − |
| TC-PRT-009 | F-11 | US-031 AC3 | Both parties see the order | TC-PRT-005 | Open request details as C1 and K1 | – | Order visible to both | P2 | S + |
| TC-PRT-010 | F-11 | US-032 AC1 | Job catalogue pre-filtered | K1 on job for Elantra 2018 | Open M-07 | – | Only Elantra 2018-compatible parts | P2 | S + |
| TC-PRT-011 | F-11 | FR-PRT-03 | Mechanic cannot browse another job's vehicle | K1 | Request M-07 listing with another request id | – | Refused | P2 | SEC − |
| TC-PRT-012 | F-11 | US-033 AC1 | Browse without active request | C1, no active request | Open C-13; search | – | Browsing and search work as TC-PRT-001/002 | P2 | S + |
| TC-PRT-013 | F-11 | US-033 AC2 | Order without request | C1, no active request | Tap order | – | App asks to attach to a request; no order created (stand-alone **[Blocked: RC-07]**) | P2 | S − |

### 3.12 F-12 Request status tracking (M-05, C-08, C-11, M-03)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-TRK-001 | F-12 | US-034 AC1 | Forward order enforced | Request Accepted, K1 assigned | Advance On the way → In progress → Completed | – | Each transition succeeds in order; each time-stamped | P1 | I + |
| TC-TRK-002 | F-12 | US-034 AC1 | No skipping | Accepted | API set Completed directly | – | Refused; status stays Accepted | P1 | I − |
| TC-TRK-003 | F-12 | US-034 AC1 | No backward move | In progress | API set On the way | – | Refused | P1 | I − |
| TC-TRK-004 | F-12 | FR-TRK-01 | Only assigned mechanic updates | Accepted | Customer and K2 call status endpoint | – | Both refused | P1 | SEC − |
| TC-TRK-005 | F-12 | US-034 AC3, BR-21 | Completion effects | In progress | Set Completed | – | Request in vehicle service record; completed_count +1; customer prompted to rate (C-10 or push) | P1 | I + |
| TC-TRK-006 | F-12 | US-034 AC2 | Real-time delivery | Customer on C-08 | Mechanic advances status | – | C-08 updates via Socket.IO within the approved target (proposed ≤ 5 s, NFR-016) | P1 | I + |
| TC-TRK-007 | F-12 | US-034 AC2, FR-NOT-02 | FCM when app closed | Customer app closed | Advance status | – | Push received; tap opens C-08 with the new status | P1 | E2E + |
| TC-TRK-008 | F-12 | US-035 AC2, NFR-011 | Reconnect and refresh | C-08 open; drop network; mechanic advances twice | Restore network | – | App reconnects automatically; shows latest status (not intermediate); banner disappears | P1 | REL |
| TC-TRK-009 | F-12 | US-035 AC1, AC3 | Live indicator without refresh | C-08 | Observe across all transitions | – | Four-step indicator shows current step; same colours/labels on C-01 card, C-11, M-03, M-05 | P1 | S + |
| TC-TRK-010 | F-12 | US-022 AC1 | My requests ordering | Customer with 2 active, 3 completed | Open C-11 | – | Active first with status; completed below, newest first | P1 | S + |
| TC-TRK-011 | F-12 | US-022 AC2 | Tap opens tracking | C-11 | Tap request | – | C-08 opens for that request | P2 | S + |
| TC-TRK-012 | F-12 | FR-REQ-08 | Customer sees only own requests | Two customers | C2 lists requests; API with C1's id | – | Only own requests; access to C1's refused | P1 | SEC − |

### 3.13 F-13 In-app chat (C-09, M-06)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-CHT-001 | F-13 | US-036 AC1 | Real-time message | Accepted request; both apps open | Customer sends message | "I'm at the gate" | Mechanic sees it in real time; stored once | P2 | I + |
| TC-CHT-002 | F-13 | US-036 AC2 | Push when closed | Mechanic app closed | Customer sends | – | Push arrives; opens M-06 thread | P2 | E2E + |
| TC-CHT-003 | F-13 | US-036 AC3 | Not available before acceptance | Awaiting acceptance | Open chat (UI and API) | – | Unavailable in UI; API refuses | P1 | SEC − |
| TC-CHT-004 | F-13 | FR-TRK-04 | Third party cannot read or post | K2 not assigned | Read thread / post message via API and socket | – | Refused | P1 | SEC − |
| TC-CHT-005 | F-13 | FS F-13 alt | Offline queue and failure state | Sender offline | Send message; restore | – | Shown as pending; sent once on reconnect; on permanent failure marked failed with retry | P2 | REL |
| TC-CHT-006 | F-13 | FS F-13 | History loads | Thread with 20 messages | Open thread | – | All messages in order | P3 | S + |
| TC-CHT-007 | F-13 | FS F-13 business rules | Server-side validation | – | Send empty, over-long, HTML/script message | `<script>` | Empty/over-long rejected; script stored and shown as plain text | P1 | SEC − B |
| TC-CHT-008 | F-13 | RC-13 | Chat after Completed | Completed request | Open chat | – | **[Blocked: RC-13]** (read-only vs hidden) | P2 | S |

### 3.14 F-14 Push notifications

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-NOT-001 | F-14 | FS F-14 step 1 | Token registration at login | Fresh login | Log in | – | DeviceToken stored for the user | P1 | I + |
| TC-NOT-002 | F-14 | US-038 AC1 | Mechanic: new request and emergency | K1 available | Customer sends routine offer; emergency nearby | – | Two pushes; emergency visibly marked | P1 | E2E + |
| TC-NOT-003 | F-14 | US-038 AC2 | Customer: accepted, declined, status | Offer | Accept; decline (separate request); advance status | – | Push for each event | P1 | E2E + |
| TC-NOT-004 | F-14 | US-038 AC2 | Customer: chat and completed | Accepted request | Mechanic sends message; completes | – | Chat push → C-09; completion push → C-10 | P1 | E2E + |
| TC-NOT-005 | F-14 | US-038 AC3 | Verification decision | K4 Pending | Admin approves; another rejected | – | Push → M-03 (approved) / M-01 (rejected) | P1 | E2E + |
| TC-NOT-006 | F-14 | US-038 AC4, IA 4.2 | Deep links | Each push type | Tap | – | Opens M-04, C-08 (C-07 after decline), C-09/M-06, C-10, M-03/M-01 as per IA 4.2 | P1 | S + |
| TC-NOT-007 | F-14 | FS F-14 alt | Permission denied | Notification permission off | Trigger events | – | No pushes; in-app status still updates | P2 | S − |
| TC-NOT-008 | F-14 | US-038 AC5, BR-25 | No sensitive data | All push types | Inspect payloads | – | No coordinates, address, document data; text localised | P1 | SEC − |
| TC-NOT-009 | F-14 | FS F-14 alt | Invalid token handling | Token invalidated | Send event | – | Token removed; refreshed at next login; no repeated errors | P2 | I − |
| TC-NOT-010 | F-14 | IA 4.2, BR-30 | Tap while logged out | Logged out; push for own request | Tap; log in | – | G-05 first; then target if it belongs to the user; otherwise home | P2 | S + |

### 3.15 F-15 Rating and review (C-10, M-09, C-06)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-RAT-001 | F-15 | US-039 AC1 | Rate after completion | Completed, not rated | Open C-10; give rating and text | 4 stars, "Good" | Review saved; C-01 shown | P2 | S + |
| TC-RAT-002 | F-15 | US-039 AC1 | Text optional | Completed | Submit stars only | 5 stars | Saved | P2 | S + |
| TC-RAT-003 | F-15 | US-039 AC2 | Average and list update | K1 average 4.0 from 2 reviews | Add 5-star review | – | Average 4.33 (rounding rule to define); review listed on C-06 and M-09 | P2 | I + |
| TC-RAT-004 | F-15 | US-039 AC2 | New rating used in matching | TC-RAT-003 | Run matching | – | K1 score uses updated average | P2 | I + |
| TC-RAT-005 | F-15 | US-039 AC3 | Not Completed → refused | Request In progress | Submit rating (UI and API) | – | Refused | P1 | SEC − |
| TC-RAT-006 | F-15 | US-039 AC4 | Second rating refused | Already rated | Submit again | – | Refused (DB uniqueness) | P1 | SEC − |
| TC-RAT-007 | F-15 | FR-RAT-01 | Only the request's customer | C2 rates C1's request | API | – | Refused | P1 | SEC − |
| TC-RAT-008 | F-15 | US-040 AC1 | Mechanic sees reputation | K1 with reviews | Open M-09 | – | Average, reviews, completed count | P2 | S + |
| TC-RAT-009 | F-15 | US-040 AC2, BR-23 | Mechanic cannot edit/delete | K1 | Look for actions; call edit/delete API | – | No UI actions; API refuses | P1 | SEC − |

> Rating scale boundaries (0, 1, 5, 6 stars) use `<RATING_SCALE>` **[RC-11; 1–5 assumed]**. Skip-and-rate-later window (INC-15) to add once defined.

### 3.16 F-16 Reporting mechanics and reviews (C-06, C-18, A-07)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-RPT-001 | F-16 | US-041 AC1 | Report a mechanic | C-06 | Report → reason → submit | "Rude behaviour" | Report stored with target_type mechanic | P2 | S + |
| TC-RPT-002 | F-16 | US-041 AC1 | Report a review | Review on C-06 | Report the review | "Fake review" | Report stored with target_type review | P2 | S + |
| TC-RPT-003 | F-16 | US-041 AC2 | Confirmation | Submit | – | – | "Report sent" confirmation | P3 | S + |
| TC-RPT-004 | F-16 | FS F-16, BR-24 | Reports hidden from non-admins | Report exists | Reported mechanic and other customers call reports endpoints | – | Refused; reporter identity never in mechanic-facing data | P1 | SEC − |
| TC-RPT-005 | F-16 | UC-4-2 alt | Empty reason blocked | C-18 | Submit empty | – | Blocked | P2 | S − |

### 3.17 F-17 Service history

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-HIS-001 | F-17 | US-010 AC1 | Vehicle service record | Vehicle with 3 completed, 1 in progress | Open C-15 → vehicle | – | 3 entries with date, service type, mechanic name, newest first | P2 | S + |
| TC-HIS-002 | F-17 | US-010 AC2 | Non-completed excluded | Same | Inspect | – | In-progress request absent | P2 | S − |
| TC-HIS-003 | F-17 | FS F-17 perms | Record only to owner | C2 | Request C1's vehicle record | – | Refused | P1 | SEC − |

### 3.18 F-18 Mechanic job management (M-03)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-JOB-001 | F-18 | US-023 AC1 | Grouping | K1 with incoming, active, completed jobs | Open M-03 | – | Grouped Incoming, Active, Completed; emergencies clearly marked | P1 | S + |
| TC-JOB-002 | F-18 | US-023 AC2 | Active job actions | Active job | Tap | – | M-05 with status update, chat and customer location | P1 | S + |
| TC-JOB-003 | F-18 | FR-REQ-09 | Only own jobs | K2 | List jobs; API fetch K1's job | – | Only K2's offered/assigned jobs; K1's refused | P1 | SEC − |
| TC-JOB-004 | F-18 | NFR-009 | Simple mechanic UI | M-03, M-04, M-05 | Review against checklist | – | Large Accept/Decline (touch target size agreed), clear icons, minimal text; empty state with availability reminder | P2 | USA |

### 3.19 F-19 Admin user management (A-01 – A-07)

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-ADM-001 | F-19 | US-042 AC1 | Admin login | A1 | Log in on A-01 | Valid credentials | Admin JWT; A-02 shows pending verifications and new reports counts | P1 | S + |
| TC-ADM-002 | F-19 | US-042 AC2 | Customer/mechanic tokens refused | Customer token | Call each admin endpoint | – | All refused | P1 | SEC − |
| TC-ADM-003 | F-19 | IA 4.4 role gate | Admin token refused on mobile | Admin token | Call mobile endpoints | – | Refused | P1 | SEC − |
| TC-ADM-004 | F-19 | UC-5-1 alt | Invalid login and session expiry | – | Wrong password; let session expire | – | Refused with generic message; expiry returns to A-01 | P1 | S − |
| TC-ADM-005 | F-19 | US-043 AC1 | Filter by role | Mixed users | Filter customer, then mechanic | – | Correct subsets | P1 | S + |
| TC-ADM-006 | F-19 | US-043 AC1 | Filter mechanics by status | Pending/Verified/Rejected mechanics | Filter each | – | Correct subsets | P1 | S + |
| TC-ADM-007 | F-19 | FR-ADM-02 | Search | Users | Search by name/phone fragment | "Mah" | Matching users; input safely handled | P2 | S + |
| TC-ADM-008 | F-19 | US-043 AC2, BR-09 | Documents only on A-04 | Mechanic with docs | Open A-06 | – | Profile shown; no documents on A-06 | P1 | SEC − |
| TC-ADM-009 | F-19 | US-044 AC1 | Account action saved | A-06 | Apply action | **[Blocked: RC-11]** action list | Action saved and effective | P1 | S |
| TC-ADM-010 | F-19 | US-044 AC1, BR-28 | Account action logged | TC-ADM-009 | Inspect audit log | – | Entry with admin, action, target, time | P1 | I + |
| TC-ADM-011 | F-19 | GAP-09, SEC-35 | Suspension effects | User with active request | Suspend (if RC-11 includes it) | – | Login blocked; sessions invalidated; active request handled per GAP-09 decision | P1 | SEC |
| TC-ADM-012 | F-19 | US-045 AC1 | Reports list | Reports exist | Open A-07 | – | Reporter, target, reason, newest first | P2 | S + |
| TC-ADM-013 | F-19 | A-02 | New reports count | New report submitted | Open A-02 | – | Count increases (definition of "new" GAP-18) | P3 | S + |

### 3.20 F-20 Consent, privacy and location protection

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-PRIV-001 | F-20 | US-006 AC1, BR-03 | Consent required | G-03 | Try to register without accepting | – | Registration cannot complete (UI and API) | P1 | S − |
| TC-PRIV-002 | F-20 | FS 2.1 Consent, NFR-006 | Consent recorded with version | Register | Inspect Consent | – | consent_given = true, consented_at, version of the notice | P1 | I + |
| TC-PRIV-003 | F-20 | US-006 AC2 | Location permission explained when first needed | Permission not yet asked | Start a request | – | Explanation then OS permission prompt (timing per INC-17) | P1 | S + |
| TC-PRIV-004 | F-20 | US-006 AC3 | Denied → manual address | Deny permission | Continue request | – | Manual address entry offered | P1 | S − |
| TC-PRIV-005 | F-20 | US-037 AC1, BR-19 | Distance only before acceptance | Offer pending; emergency alert pending | Offered mechanic views M-04; inspect API | – | Distance only; no coordinates or address | P1 | SEC − |
| TC-PRIV-006 | F-20 | US-037 AC2 | Only assigned mechanic sees location | Accepted by K1 | K1 and K2 request location | – | K1 receives it; K2 refused | P1 | SEC + − |
| TC-PRIV-007 | F-20 | US-037 AC3 | Hidden after Completed | Completed | K1 reopens job (UI and API) | – | Location not returned; map not shown | P1 | SEC − |
| TC-PRIV-008 | F-20 | NFR-005 | Location never in logs or notifications | Full lifecycle | Inspect push payloads and server logs | – | No coordinates or address present | P1 | SEC − |

### 3.21 F-21 Localisation and accessibility

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-LOC-001 | F-21 | US-007 AC1 | Arabic RTL | First launch | Choose Arabic on G-01 | – | All screens Arabic, mirrored layout, mirrored tab order and back navigation | P1 | S + |
| TC-LOC-002 | F-21 | US-007 AC2 | English LTR | Settings | Switch to English | – | All screens LTR English | P1 | S + |
| TC-LOC-003 | F-21 | FS F-21 alt | Missing translation | Remove one key in test build | Open screen | – | English fallback; defect logged | P3 | S − |
| TC-LOC-004 | F-21 | US-007 AC3, NFR-007 | Text scaling | Phone largest text size | Visit key screens (C-01, C-12, M-04) | – | Text scales; no truncation of critical actions | P1 | ACC |
| TC-LOC-005 | F-21 | NFR-007 | Screen-reader labels | TalkBack on | Navigate C-01, C-12, M-04, M-05 | – | Every control announced with meaningful label (AR and EN) | P1 | ACC |
| TC-LOC-006 | F-21 | NFR-007 | Contrast | Key screens and status colours | Measure contrast | – | Meets WCAG 2.1/2.2 AA (level to confirm) | P1 | ACC |

### 3.22 F-22 Maps and geolocation

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-MAP-001 | F-22 | FS F-22 | Map renders with draggable pin | C-03, C-12 | Open; drag | – | Pin draggable; coordinates update | P1 | S + |
| TC-MAP-002 | F-22 | FS F-22 | Read-only map on M-05 | Accepted | Open M-05 | – | Customer location shown; not draggable | P1 | S + |
| TC-MAP-003 | F-22 | FS F-22 step 5 | List distances from Haversine | C-05 | Compare displayed distance with M5 computation | – | Equal (no Google call for list distances) | P2 | I + |
| TC-MAP-004 | F-22 | FS F-22 alt | Weak signal hint | Low accuracy | Open C-03 | – | Accuracy hint shown | P2 | S − |
| TC-MAP-005 | F-22 | FS F-22 | Coordinate validation | API | Submit lat 91, lng 181, non-numeric | – | Rejected | P1 | SEC − B |
| TC-MAP-006 | F-22 | GAP-15 | Out-of-service-area location | Request from Alexandria | Submit | – | **[Blocked: OQ-07]** | P2 | S |

### 3.23 F-23 Cloud file storage

| ID | F | US / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type |
|---|---|---|---|---|---|---|---|---|---|
| TC-FILE-001 | F-23 | FS F-23 | Reference stored, not file | Any upload | Inspect DB | – | Only references; no binary in DB | P1 | I + |
| TC-FILE-002 | F-23 | FS F-23 alt | No broken reference on failure | Upload fails mid-way | Retry/cancel | – | No record points to a missing file | P1 | I − |
| TC-FILE-003 | F-23 | FS F-23 step 3 | Request photos readable by the parties | Request with photo | Customer, offered/assigned mechanic, other customer fetch | – | Parties succeed; others refused | P1 | SEC + − |
| TC-FILE-004 | F-23 | NFR-013 | Documents admin-only at storage level | Document object | Fetch object without signed URL / with mechanic credentials | – | Refused | P1 | SEC − |
| TC-FILE-005 | F-23 | GAP-11 | Metadata stripped | Photo with EXIF GPS | Upload and download | – | Stored image has no GPS/EXIF metadata (if SEC-15 approved) | P1 | SEC − |
| TC-FILE-006 | F-23 | RC-04 | Size and type limits | – | Upload boundary sizes and disallowed types | `<MAX_FILE_MB>` ±1 | Accepted at limit; rejected above; disallowed types rejected | P2 | S B |

### 3.24 [IT] Document file security (MIT-04, M11 intake and storage)

Related features: F-04, F-05, F-23. Related stories: US-011, US-014. All files are safe test files (EICAR, renamed harmless executables, generated images) or synthetic documents.

| ID | Component | ITR / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type | Sprint | Threat |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC-DOC-001 | MIT-04 | ITR-DOC-01, ITR-DOC-08 | EICAR file is rejected | K4 on M-02; ClamAV running | Upload the EICAR test file with an allowed extension | EICAR test file named `id.pdf` | Upload rejected with a localised message; nothing stored; SIEM event with uploader, time, file name, reason, source IP | P1 | SEC − | S3A | TH-23, TH-23b |
| TC-DOC-002 | MIT-04 | ITR-DOC-01 | EICAR inside an allowed container type is rejected | As above | Upload an allowed-type file that embeds the EICAR string where ClamAV detects it | EICAR in archive-free document | Rejected as infected; SIEM event | P2 | SEC − | S3A | TH-23b |
| TC-DOC-003 | MIT-04 | ITR-DOC-02, ITR-DOC-08 | Executable with a document extension is rejected | M-02 | Upload a harmless executable renamed `.jpg` | `tool.exe` → `licence.jpg` | Rejected by magic-byte check before any decoder runs; SIEM event | P1 | SEC − | S3A | TH-23a, TH-81 |
| TC-DOC-004 | MIT-04 | ITR-DOC-02 | Extension/type mismatch of allowed types | M-02 | Upload a valid JPEG named `.pdf`; a valid PDF named `.png` | Real files with wrong extensions | Handled per policy (reject, or accept and store by real type – decision in S3A); never trusted by extension | P2 | SEC B | S3A | TH-23a |
| TC-DOC-005 | MIT-04 | ITR-DOC-02 | Invalid or corrupted magic bytes rejected | M-02 | Upload files with truncated or random headers | Generated corrupted files | Rejected; no parser invoked (verify from M11 logs) | P1 | SEC − | S3A | TH-23a, TH-81 |
| TC-DOC-006 | MIT-04 | ITR-DOC-02 | Size and dimension limits | M-02 | Upload at limit, limit + 1 byte, and an image with extreme dimensions but small file size | `<MAX_FILE_MB>`; `<MAX_DIM_PX>` + 1 | At limit accepted; above rejected; extreme-dimension image rejected before full decode (no memory spike) | P1 | SEC B | S3A | TH-81, TH-43 |
| TC-DOC-007 | MIT-04 | ITR-DOC-07, BR-32 | Valid document passes the pipeline in the approved order | M-02; valid synthetic ID image | Upload; inspect M11 processing log | Synthetic national ID | Steps logged in the PRO-15 order; AI runs only after size, type and ClamAV checks pass; file ends encrypted in Storage | P1 | I + | S3A | TH-81 |
| TC-DOC-008 | MIT-04 | ITR-DOC-03 | SHA-256 recorded at upload | TC-DOC-007 | Compute SHA-256 of the uploaded file independently; read hash store | – | Hash record exists, equals the independent value, timestamped, stored outside the file area | P1 | I + | S3A | TH-84 |
| TC-DOC-009 | MIT-04 | ITR-DOC-03, ITR-DOC-08 | Modified stored document is detected | Stored document | As operator in the lab, alter the stored ciphertext (or replace the file); admin opens it on A-04 | One flipped byte; replaced file | Access refused; integrity alert in SIEM; admin sees "document integrity check failed"; procedure per GAP-35 | P1 | SEC − | S3A | TH-84 |
| TC-DOC-010 | MIT-04 | ITR-DOC-03 | Hash records are append-only | Hash store | Attempt to update or delete an existing record with the application's and M11's credentials | – | Refused; attempt logged | P1 | SEC − | S3A | TH-85 |
| TC-DOC-011 | MIT-04 | ITR-DOC-04 | AES-256 encryption at rest with separate keys | Stored documents | Read raw files directly from the Storage zone; search the Storage zone for key material | – | Files are ciphertext (no readable image/PDF headers); no key present in the Storage zone; key location matches TD-16 design | P1 | SEC − | S3A | TH-86 |
| TC-DOC-012 | MIT-04 | ITR-DOC-04 | Copy of storage or backup is unreadable without the key | Backup of Storage zone | Restore the copy on a machine without key access | – | Documents unreadable; with keys restored per procedure, hashes still verify (SEC-70) | P2 | SEC − | S3A, S9 | TH-87 |
| TC-DOC-013 | MIT-04 | ITR-NET-06 | Only M11 can reach storage | Lab N | From an API replica, an admin workstation (VPN) and the DB host, try to connect to the storage service | – | All denied by firewall; SIEM alert "storage access outside verification service" (see TC-SIEM-002) | P1 | NET − | S3A | TH-88 |
| TC-DOC-014 | MIT-04 | ITR-DOC-05 | Every open, download and delete is logged | A1 on A-04 | Open a document, download it (if allowed), delete a test document (if allowed) | – | One SIEM event per action with actor, time, document id, source IP; no document content in the event | P1 | SEC + | S3A, S4 | TH-89, TH-92 |

### 3.25 [IT] AI document verification (MIT-05, M11)

Related features: F-04, F-05, F-20. Related stories: US-014, US-015 (their acceptance criteria are unchanged). **The AI is never assumed to be correct:** every check is measured for false positives and false negatives, and the admin keeps the final decision. All documents are synthetic or consented (SEC-67).

| ID | Component | ITR / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type | Sprint | Threat |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC-AIV-001 | MIT-05 | ITR-AI-02 | Arabic OCR on a national ID | Synthetic ID set with ground truth | Run OCR | Synthetic IDs (Arabic name, address; digits) | Field-level accuracy recorded per field; unreadable fields reported as "unable" with low confidence, never guessed silently | P1 | AI | S1B, S4A | TH-79 |
| TC-AIV-002 | MIT-05 | ITR-AI-02 | OCR on a driving licence | Synthetic licences | Run OCR | Synthetic licences | Field-level accuracy recorded | P2 | AI | S1B, S4A | TH-79 |
| TC-AIV-003 | MIT-05 | ITR-AI-02 | Unreadable image handled | Blurred/low-light synthetic ID | Run OCR | Severely blurred image | Finding "unreadable – request a clearer photo"; no extracted value presented as reliable | P1 | AI − | S1B, S4A | TH-78 |
| TC-AIV-004 | MIT-05 | ITR-AI-03 | Valid national-ID number accepted | Rule set documented (GAP-32) | Check consistent numbers | Synthetic numbers with consistent birth date, governorate, gender | "Consistent" finding | P1 | U + | S1B | – |
| TC-AIV-005 | MIT-05 | ITR-AI-03 | Malformed number flagged | – | Check numbers of 13/15 digits, letters, impossible dates, unknown governorate code | Crafted invalid numbers | Each flagged with a specific reason | P1 | U − B | S1B | TH-78 |
| TC-AIV-006 | MIT-05 | ITR-AI-03 | Inconsistency with profile or OCR | Mechanic profile data | Compare ID-derived birth date/gender with OCR text and profile | Synthetic mismatching pairs | Warning naming the mismatched field | P1 | AI − | S4A | TH-78 |
| TC-AIV-007 | MIT-05 | ITR-AI-04 | Same document under two accounts | Two test mechanic accounts | Upload the same synthetic ID to both | Identical image | Second upload gets "possible duplicate of another account's document" for the admin | P1 | AI − | S1B, S4A | TH-78 |
| TC-AIV-008 | MIT-05 | ITR-AI-04 | Near-duplicates detected; different documents not flagged | Duplicate set | Upload re-photographed, cropped, recompressed versions; and different synthetic IDs | `<DUP_DISTANCE>` | Near-duplicates flagged; distinct documents not flagged; false-match rate recorded | P1 | AI B | S1B | TH-79 |
| TC-AIV-009 | MIT-05 | ITR-AI-05 | Image quality detection | Quality set | Run on blurred, glare, partially cropped and good images | `<BLUR_THRESHOLD>` | Each defect flagged on defective images; good images pass; error rates recorded | P1 | AI | S1B, S4A | TH-79 |
| TC-AIV-010 | MIT-05 | ITR-AI-06 | Face match same vs different person | OQ-24 approved; consented volunteer selfies and synthetic IDs with their photos | Match same-person pairs and different-person pairs | `<FACE_THRESHOLD>` | Score distributions recorded; warning below threshold; false-match and false-non-match rates reported | P1 | AI | S1B, S4A | TH-78, TH-79 |
| TC-AIV-011 | MIT-05 | ITR-AI-06, ITR-AI-08 | No face / photo-of-a-photo | OQ-24 approved | Submit a selfie with no face; a photo of the ID photo as selfie | – | "No face found" warning; photo-of-a-photo result recorded honestly (liveness out of scope – documented limitation) | P2 | AI − | S4A | TH-80 |
| TC-AIV-012 | MIT-05 | ITR-AI-07 | Basic manipulation detection | Edited synthetic set | Run ELA + classifier on edited and untouched images | `<ELA_THRESHOLD>` | Edited images flagged "possible editing"; error rates recorded; advanced forgeries explicitly out of scope | P1 | AI | S1B, S4A | TH-80 |
| TC-AIV-013 | MIT-05 | ITR-AI-01, SEC-56 | False positive / false negative evaluation | Held-out labelled set (GAP-33) | Run all checks; compute per-check false-positive and false-negative rates | Held-out set incl. varied lighting and phone quality | Report produced; rates compared with SD-21 targets; checks above target are not enabled as warnings | P1 | AI | S1B, S4A, S13 | TH-78, TH-79 |
| TC-AIV-014 | MIT-05 | ITR-AI-01, FR-VER-06 | Admin approves despite warnings | A-04 shows warnings | Admin completes checklist and approves | – | Approval succeeds; audit log stores the findings that were displayed | P1 | S + | S4A | TH-78 |
| TC-AIV-015 | MIT-05 | ITR-AI-01, FR-VER-06 | Admin rejects despite no warnings | A-04 shows no warnings | Admin rejects with reason | – | Rejection succeeds; findings do not block or pre-select the decision | P1 | S + | S4A | TH-78 |
| TC-AIV-016 | MIT-05 | BR-31 | M11 cannot change verification status | M11 service credentials | Call the verification decision endpoint with M11's identity; inspect code paths for automatic status changes | – | Refused; status changes only from the admin decision endpoint; badge never says "AI verified" | P1 | SEC − | S4A | TH-78 |
| TC-AIV-017 | MIT-05 | OQ-30 | M11 unavailable during review | Stop M11 | Admin opens A-04 | – | "Assistant unavailable" shown; documents not shown (they come only through M11); decision behaviour per OQ-30 **[Blocked: OQ-30]** | P2 | REL | S4A | TH-82 |
| TC-AIV-018 | MIT-05 | SEC-59 | Model version and licence pinning | Model files in M11 | Compare model checksums with the pinned list; check licence notes | – | Checksums match; each model has a recorded licence compatible with the project's use | P2 | SEC | S1B | TH-83 |
| TC-AIV-019 | MIT-05 | SEC-66, NFR-006 | Biometric and ID data handling | Findings and selfies stored | Inspect DB and storage for OCR output and selfies; check display on screens other than A-04; check retention job | – | OCR output encrypted; visible only on A-04; selfies encrypted in Storage; retention per GAP-40 applied | P1 | SEC | S4A | TH-93, TH-95 |
| TC-AIV-020 | MIT-05 | ITR-AI-09, SEC-67 | Test-data provenance | Dataset register | Audit every identity image in repository and lab against the register | – | Each image is synthetic or has a recorded consent; none sourced from the Internet | P1 | SEC | S1B, S13 | TH-94 |

---

## 4. Role-Based Testing

Each case is executed **twice**: through the UI (the control is absent or disabled) and directly against the API (the call is refused with 401/403, or 404 where existence must not be revealed). The API result is the pass/fail criterion (IA 7). "Pend." = mechanic Pending or Rejected; "Ver." = mechanic Verified.

| ID | Action | Guest | Customer | Mech. Pend. | Mech. Ver. | Admin | Ref |
|---|---|---|---|---|---|---|---|
| TC-ROLE-001 | Register / log in (mobile) | ✔ | – | – | – | ✘ (mobile refuses admin token) | US-001 – 003, IA 4.4 |
| TC-ROLE-002 | Any protected endpoint without token | ✘ | – | – | – | – | NFR-002 |
| TC-ROLE-003 | Edit own profile | ✘ | ✔ | ✔ | ✔ | – | US-005 |
| TC-ROLE-004 | Add / edit / remove vehicle | ✘ | ✔ own | ✘ | ✘ | ✘ | US-008, US-009 |
| TC-ROLE-005 | Upload verification documents | ✘ | ✘ | ✔ | per RC-04 | ✘ | US-011 |
| TC-ROLE-006 | Read mechanic documents | ✘ | ✘ | ✘ | ✘ | ✔ (A-04 only) | NFR-013 |
| TC-ROLE-007 | Set expertise / availability | ✘ | ✘ | ✘ (INC-04) | ✔ own | ✘ | US-012 |
| TC-ROLE-008 | Create routine request | ✘ | ✔ | ✘ | ✘ | ✘ | US-016 |
| TC-ROLE-009 | Create emergency request | ✘ | ✔ | ✘ | ✘ | ✘ | US-027 |
| TC-ROLE-010 | View matching results | ✘ | ✔ own request | ✘ | ✘ | ✘ | FS F-08 |
| TC-ROLE-011 | View jobs dashboard (M-03) | ✘ | ✘ | ✘ | ✔ own | ✘ | IA 4.4 |
| TC-ROLE-012 | Accept / decline offer | ✘ | ✘ | ✘ | ✔ offers to self only | ✘ | US-020 |
| TC-ROLE-013 | Advance request status | ✘ | ✘ | ✘ | ✔ assigned only | ✘ | FR-TRK-01 |
| TC-ROLE-014 | Read exact customer location | ✘ | ✔ own | ✘ | ✔ assigned + active only | per OQ-10 | FR-PRIV-02 |
| TC-ROLE-015 | Chat on a request | ✘ | ✔ own, after acceptance | ✘ | ✔ assigned, after acceptance | per OQ-10 | FR-TRK-04 |
| TC-ROLE-016 | Browse parts | ✘ | ✔ | ✘ | ✔ (from job) | – | US-030, US-032 |
| TC-ROLE-017 | Create parts order request | ✘ | ✔ own active request | ✘ | ✔ assigned active request | ✘ | FR-PRT-02 |
| TC-ROLE-018 | Rate and review | ✘ | ✔ own Completed, once | ✘ | ✘ | ✘ | FR-RAT-01 |
| TC-ROLE-019 | Edit / delete reviews | ✘ | per RC-11 (own) | ✘ | ✘ | per RC-11 | FR-RAT-02 |
| TC-ROLE-020 | Report mechanic / review | ✘ | ✔ | ✘ (RC-11) | ✘ (RC-11) | – | FR-RAT-03 |
| TC-ROLE-021 | Read reports | ✘ | ✘ | ✘ | ✘ | ✔ | FS F-16 |
| TC-ROLE-022 | Change verification status | ✘ | ✘ | ✘ | ✘ | ✔ | FR-VER-06 |
| TC-ROLE-023 | List / search users; account actions | ✘ | ✘ | ✘ | ✘ | ✔ (actions RC-11) | FR-ADM-02, 03 |
| TC-ROLE-024 | Admin panel screens in browser | ✘ | ✘ | ✘ | ✘ | ✔ | FR-ADM-01 |
| TC-ROLE-025 | **[IT]** Read stored document files directly from the Storage zone | ✘ | ✘ | ✘ | ✘ | ✘ (only through API → M11 on A-04) | ITR-NET-06, SEC-58 |
| TC-ROLE-026 | **[IT]** View AI findings | ✘ | ✘ | ✘ | ✘ | ✔ on A-04 only | ITR-AI-01 |
| TC-ROLE-027 | **[IT]** Change verification status from M11 service identity | – | – | – | – | – (M11: ✘) | BR-31 |
| TC-ROLE-028 | **[IT]** Reach SIEM, Grafana, firewall or VPN administration | ✘ | ✘ | ✘ | ✘ | ✘ unless also an operator connected through VPN | ITR-NET-04, 05 |

**Pass criterion for every row:** ✔ cells succeed for the permitted scope only (e.g. "own" means another user's record is refused); ✘ cells are refused by the API. Priority P1, type SEC.

---

## 5. End-to-End User Journey Testing

| ID | Journey | Roles | Steps (condensed) | Expected outcome | P | Gate |
|---|---|---|---|---|---|---|
| TC-E2E-01 | Routine request, core chain (US 6.2 chain 2) | Customer, Mechanic | Register customer (G-01 → G-04) → add vehicle (C-16) → C-02 battery request → C-03 confirm pin → C-04 confirm → C-05 results → C-06 profile → choose → K1 push → M-04 accept → C-08 live → K1 On the way → In progress → Completed → C-10 rate → C-01 | Every step matches stories US-001, 008, 016, 017, 024, 025, 026, 019, 020, 034, 035, 039; customer location visible to K1 only after accept and hidden after Completed; vehicle record and K1 completed count updated; rating used in next matching | P1 | MVP (rating part after S10) |
| TC-E2E-02 | Roadside emergency (chain 3) | Customer, 3 mechanics | C-01 Emergency → C-12 confirm (2 interactions) → nearest-first dispatch to `<N_EMERGENCY>` → two mechanics tap Accept near-simultaneously → one assigned → C-08 shows mechanic → lifecycle to Completed | Single assignment; the other mechanic is informed and loses access; no exact location to non-accepting mechanics; same lifecycle as routine **[dispatch rule Blocked: RC-09]** | P1 | MVP |
| TC-E2E-03 | Mechanic trust chain (chain 1) | Mechanic, Admin, Customer | Register mechanic → M-02 upload → M-01 Pending → A-01 → A-03 → A-04 approve → push → M-08 expertise + available → customer request matches the mechanic; repeat with a reject → M-01 Rejected with reason → never matched | Mechanic matched only after approval; badge "documents reviewed by admin"; decisions in audit log | P1 | MVP |
| TC-E2E-04 | Decline and re-choose | Customer, 2 mechanics | Request → choose K1 → K1 declines → C-07 decline message → C-05 → choose K2 → K2 accepts → lifecycle | Customer informed; K1 never gets location; K2 assigned (list reuse vs re-run per OQ-12) | P1 | MVP |
| TC-E2E-05 | Parts linked to a job (chain 4) | Customer, Mechanic | Accepted request → C-08 → C-14 order; K1 M-05 → M-07 order → both visible in details; customer browses C-13 without a request and is asked to attach | Orders linked only to the active request; unassigned mechanic refused | P2 | Final |
| TC-E2E-06 | Connectivity loss during a job | Customer, Mechanic | Accepted job → customer goes offline → mechanic advances twice → customer back online; mechanic offline while tapping Completed → back online | Customer sees latest status after reconnect; FCM pushes received while closed; mechanic's update applied exactly once | P1 | MVP |
| TC-E2E-07 | Report and admin review | Customer, Admin | Customer reports mechanic from C-06 (C-18) and a review → A-02 count → A-07 list → admin follow-up **[RC-11]** | Report visible only to admin with reporter, target, reason; mechanic cannot see reporter | P2 | Final |
| TC-E2E-08 | Arabic journey with accessibility | Customer, Mechanic | Run TC-E2E-01 in Arabic with TalkBack and large text | Full RTL; all controls labelled; no truncated critical actions | P1 | MVP |
| TC-E2E-09 | Logout and session safety | Customer | Log in → receive pushes → log out → trigger events for that user → log in as another user on the same device | No pushes for the first user after logout (GAP-03); no data of the first user visible | P2 | MVP |
| TC-E2E-10 | **[IT]** Secure document intake to admin decision | Mechanic, Admin | Register mechanic → upload synthetic ID (and selfie if OQ-24) on M-02 → M11 pipeline (size, magic bytes, ClamAV, AI, SHA-256, AES-256) → A-04 shows document and findings → admin decides → later re-open verifies hash and logs to SIEM | Document stored encrypted with hash record; findings advisory only; decision recorded with displayed findings; SIEM shows every access | P1 | MVP if OQ-21 (else Final) |
| TC-E2E-11 | **[IT]** Emergency during an attack | Customer, Mechanic, Attacker (lab) | In Lab A protected configuration, run HTTP flood from the attacker container; a synthetic customer sends an emergency; a mechanic accepts | Emergency created and accepted within the normal flow; attacker receives 429; legitimate emergency not rate-limited (OQ-26 policy) | P1 | S8A |

---

## 6. Security Test Scenarios

Derived from `Security_issues.md` Sections 5 and 8. All are type SEC; priority P1 unless stated. Executed as automated API tests where possible (Jest + Supertest) plus a manual intercepting-proxy review before MVP.

| ID | Threat / SEC | Objective | Preconditions | Steps | Expected result |
|---|---|---|---|---|---|
| TC-SEC-001 | TH-01 / SEC-08 | Login brute-force protection | Account exists | Submit `<LOCKOUT_N>`+1 wrong passwords from one IP and from several IPs | Lockout or throttling after threshold; generic message; legitimate login possible after the defined period |
| TC-SEC-002 | TH-02 / SEC-07 | Enumeration resistance on login | Known and unknown identifiers | Compare messages and response times (≥ 50 samples each) | Identical message; no statistically meaningful timing difference |
| TC-SEC-003 | TH-03 / SEC-02 | Tampered JWT signature | Valid token | Change payload role to admin; keep signature | 401 |
| TC-SEC-004 | TH-03 / SEC-02 | `alg=none` / algorithm confusion | – | Send unsigned token and token signed with a different algorithm | 401 |
| TC-SEC-005 | TH-03 / SEC-02 | Expired token | Token past `<TOKEN_TTL>` | Call endpoint | 401 |
| TC-SEC-006 | TH-16 / SEC-03 | Customer/mechanic token on admin API | – | Call every admin endpoint | 403 on all |
| TC-SEC-007 | TH-16 / SEC-02 | Admin token on mobile API | Admin token | Call mobile endpoints (create request, accept) | 403 on all |
| TC-SEC-008 | TH-11 / SEC-04 | IDOR on requests, photos, offers | C1, C2 with requests | C2 iterates C1's request id, photo ids, offer ids | 403/404; no data returned |
| TC-SEC-009 | TH-12 / SEC-17 | No exact location before acceptance | Offer to K1 pending | Inspect every response K1 can obtain (offer, request details, photos metadata, push) | No lat/lng/address; distance rounded per PRO-09 |
| TC-SEC-010 | TH-12 / SEC-04 | Non-offered mechanic access | K2 with no offer | Fetch request by id | 403/404 |
| TC-SEC-011 | TH-13 / SEC-17 | Location hidden after Completed | Completed request | K1 fetches request details again | Location fields absent |
| TC-SEC-012 | TH-14 / SEC-03 | Pending mechanic API bypass | K4 token | Call jobs list, accept, status, parts-for-job endpoints | 403 on all; K4 never in matching |
| TC-SEC-013 | TH-15 / SEC-13 | Mass assignment | Registration and profile endpoints | Add role, verification_status, avg_rating, completed_count, assigned_mechanic_id fields | Rejected or ignored; nothing changed |
| TC-SEC-014 | TH-17 / SEC-16 | Document access control | Uploaded documents | Non-admin calls document endpoint; guesses object path; reuses an admin's signed URL after expiry | All refused |
| TC-SEC-015 | TH-18 / SEC-21 | Socket.IO room isolation | K2 connected | Connect without token; with token join C1's request room; emit to it | Connection refused without token; join/emit refused; no events received |
| TC-SEC-016 | TH-21 / SEC-14 | SQL injection | A-05 search, C-13 search, filters | Inject classic payloads (`' OR 1=1 --`, UNION, time-based) | No data leak, no error disclosure, normal behaviour |
| TC-SEC-017 | TH-22 / SEC-12 | Stored XSS in admin panel | Customer name, review text, report reason containing script | Admin opens A-05, A-06, A-07 | Rendered as text; no script execution; CSP present |
| TC-SEC-018 | TH-23 / SEC-15 | Malicious uploads | M-02, C-17, C-02 | Upload renamed executable, script-bearing PDF, oversized file, image with wrong extension | Rejected or neutralised; document viewer does not execute content |
| TC-SEC-019 | TH-24 / SEC-15 | EXIF/GPS stripping | Photo with GPS EXIF | Upload as request photo; download as offered mechanic | No GPS or EXIF metadata in served file |
| TC-SEC-020 | TH-44 / SEC-22 | Concurrent accept (routine) | One offer; simulated parallel accept + customer action (and two offers if OQ-02 allows) | Fire requests in parallel (≥ 20 runs) | Never two assigned mechanics; final state consistent |
| TC-SEC-021 | TH-44 / SEC-22 | Concurrent emergency acceptance | Emergency alerted to ≥ 2 mechanics | Both accept in parallel (≥ 20 runs) | Exactly one assignment; others informed (RC-09 rule) |
| TC-SEC-022 | TH-45 / SEC-22 | Idempotent resubmission | Request create with idempotency key | Send the same create 3 times (simulated retries) | One request; same response for repeats; one dispatch for emergencies |
| TC-SEC-023 | TH-25 / SEC-18 | Notification payload content | All event types | Capture FCM payloads | No coordinates, address, documents; chat push body policy per SEC-18 |
| TC-SEC-024 | TH-26 / SEC-19 | Log redaction | Run full journey | Grep logs for password, token, coordinates, phone patterns | None present |
| TC-SEC-025 | TH-27 / SEC-01 | TLS enforcement | – | Call API over HTTP; open WebSocket without TLS; inspect app network config | Refused/redirected; WS non-TLS refused; app forbids cleartext |
| TC-SEC-026 | TH-04, TH-50 / SEC-09 | Revocation after logout | Copy token before logout | Log out; reuse copied token; trigger push | Token refused (if SD-05 implemented); no push to the device |
| TC-SEC-027 | TH-33, TH-40 / SEC-08, SEC-28 | Abuse rate limits | – | Exceed `<RATE_LIMITS>` for request creation, emergency creation, chat, reports, uploads | Throttled with localised message; second open emergency per customer refused (if approved) |
| TC-SEC-028 | TH-20 / SEC-04, SEC-22 | Status by wrong actor / out of order | Accepted request | Customer, K2 and K1 (skipping) call status | Refused except valid next step by K1 |
| TC-SEC-029 | TH-19 / SEC-04 | Parts order by unassigned mechanic | – | K2 posts order on C1's request | Refused |
| TC-SEC-030 | TH-59 / SEC-26 | Invalid reviews | – | Rate non-Completed; rate twice; rate others' request; rating outside `<RATING_SCALE>` | All refused |
| TC-SEC-031 | TH-46, TH-48 / SEC-20 | Audit trail | Admin actions performed | Inspect audit log; attempt to modify entries via app role | All actions logged; modification refused |
| TC-SEC-032 | TH-28 / SEC-23 | API key restriction | Release APK | Extract Maps key; call Google APIs from a different package/server | Refused by key restrictions; no server secrets in APK or repo |
| TC-SEC-033 | TH-49 / SEC-34 | Deep link to other user's request | Crafted deep link with C1's request id on C2's device | Open | API refuses; no data shown |
| TC-SEC-034 | TH-60 / SEC-33 | Error handling and CORS | – | Trigger server error; send CORS preflight from foreign origin | Generic error without stack trace; CORS refused for foreign origins |
| TC-SEC-035 | TH-51 / SEC-30 | Dependency vulnerabilities (P2) | CI | Run dependency scan | No known Critical/High vulnerability without an accepted exception |
| TC-SEC-036 | TH-17 / SEC-16 | Signed URL expiry (P2) | Photo signed URL | Use after expiry; use by another user | Refused |
| TC-SEC-037 | TH-32 / SEC-29 | Mock location (P2) | Android mock-location app | Mechanic sets location via mock provider | Flagged/refused per SEC-29 decision |
| TC-SEC-038 | TH-37 / SEC-27 | Reporter anonymity | Report exists | Reported mechanic inspects profile, reviews, notifications, API | No reporter identity |
| TC-SEC-039 | TH-08 / SEC-11 | Admin hardening | A1 | Idle beyond timeout; MFA flow (if SD-04 approves) | Session ends; MFA required |
| TC-SEC-040 | GAP-01 / SEC-06 | Password policy | Registration | Weak passwords per policy | Rejected **[values: GAP-01]** |
| TC-SEC-041 | TH-09 / SEC-38 | Reset / OTP (conditional) | When RC-01/RC-02 defined | Reuse, expire, brute-force codes; enumerate via reset | **[Blocked: RC-01, RC-02]** |

### 6.1 [IT] Network security tests (MIT-01) – Lab N

| ID | Component | ITR / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type | Sprint | Threat |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC-NET-001 | MIT-01 | ITR-NET-03, R-04 | DMZ reaches the database only on the DB port and only from API hosts | Lab N built (S1A) | From an API replica connect to DB port and to other DB-host ports; from the edge host connect to the DB port | – | API → DB port allowed; every other attempt dropped and logged | P1 | NET | S1A | TH-61, TH-66 |
| TC-NET-002 | MIT-01 | ITR-NET-03 | Internet cannot reach Internal | Test client on the Internet side of the lab | Scan the Internal subnet and DB port | – | No response; denies logged | P1 | NET − | S1A | TH-61, TH-66 |
| TC-NET-003 | MIT-01 | R-14 | Internal, Storage and Verification have no Internet egress | Hosts in each zone | Attempt outbound connections to a lab "external" address | – | All blocked and logged (except approved update path TD-20) | P1 | NET − | S1A | TH-66, TH-82 |
| TC-NET-004 | MIT-01, MIT-04 | ITR-NET-06, R-13 | Only M11 reaches the Storage zone | Storage service running | From API replica, Management (VPN), Internal and Monitoring try to connect to storage; then from M11 | – | Only M11 succeeds; all others dropped, logged and alerted (TC-SIEM-002) | P1 | NET | S1A, S3A | TH-88 |
| TC-NET-005 | MIT-01 | ITR-NET-07, SEC-40 | Default deny for any undeclared flow | Rule table | For every zone pair not in R-01 – R-17, attempt a connection on common ports | Scripted matrix probe | All attempts dropped; every attempt visible in SIEM | P1 | NET − | S1A | TH-61, TH-62 |
| TC-NET-006 | MIT-01 | SEC-41 | Firewall management not reachable from WAN or DMZ | – | Connect to firewall GUI/SSH from the Internet side and from the DMZ | – | Refused; reachable only from VPN clients | P1 | NET − | S1A | TH-62 |
| TC-NET-007 | MIT-01 | ITR-NET-04 | Management interfaces only through VPN | VPN disconnected | Open SIEM UI, Grafana, Prometheus, server SSH, (admin panel if OQ-23 = VPN-only); repeat with VPN connected | – | Unreachable without VPN; reachable with VPN | P1 | NET | S1A, S2 | TH-63 |
| TC-NET-008 | MIT-01 | SEC-43 | Revoked VPN credential cannot connect | Two VPN users | Revoke user B; B tries to connect | – | Connection refused; attempt logged in SIEM | P1 | NET − | S1A | TH-64 |
| TC-NET-009 | MIT-01 | SEC-43 | VPN users reach only permitted management targets | VPN connected | From a VPN client try Storage, DB, M11, API replicas directly | – | Only R-08 targets reachable; others denied | P1 | NET − | S1A | TH-64, TH-88 |
| TC-NET-010 | MIT-01 | ITR-NET-02 | Only the edge is public | – | Port-scan the public address; try API replica and admin ports directly | – | Only 443 (and 80 → redirect) open; backends unreachable | P1 | NET − | S1A | TH-65 |
| TC-NET-011 | MIT-01, MIT-03 | SEC-44, PRO-18 | Client-IP trust | API behind edge | Send requests with forged X-Forwarded-For / X-Real-IP headers from one source | Random IPs in headers | API and rate limiter use the real source IP set by the edge; forged headers ignored | P1 | SEC − | S2, S8A | TH-65, TH-75 |
| TC-NET-012 | MIT-01 | R-15 | DMZ cannot reach Management or Monitoring UIs | API replica | Connect from DMZ to SIEM UI, Grafana, VPN admin | – | Denied and logged | P1 | NET − | S1A | TH-61 |
| TC-NET-013 | MIT-02 | ITR-NET-05, R-10, R-11 | Monitoring accepts only log shipping; reaches out only to the firewall block API | Monitoring zone | From other zones connect to non-ingest ports on SIEM hosts; from Monitoring try to reach other zones | – | Only ingest ports accepted; Monitoring outbound limited to R-11 | P1 | NET − | S1A | TH-67 |
| TC-NET-014 | MIT-05 | PRO-14, SEC-57 | M11 accepts calls only from API replicas with valid service credentials | M11 running | Call M11 from Management, from an API replica without client certificate, and with one | – | Only the authenticated API call succeeds | P1 | SEC − | S3A | TH-82 |
| TC-NET-015 | MIT-01 | NFR-001, SEC-44 | Edge TLS and HTTP redirect | Edge | Connect over HTTP; inspect TLS configuration and certificate | – | HTTP redirects to HTTPS; weak protocols refused; no server version banner | P2 | NET | S1A | TH-65 |
| TC-NET-016 | MIT-02 | ITR-NET-09 (optional) | Honeypot isolation | Cowrie deployed | From the honeypot try to reach every real zone | – | All denied; honeypot logs reach SIEM **[only if REC-11 adopted]** | P3 | NET − | S1A | TH-69 |

### 6.2 [IT] Red Team vs Blue Team test plan (MIT-06) – Lab N only

Executed in S9 (round 1) and S13 (round 2), exclusively inside the isolated lab under the rules of engagement (`Security_issues.md` 9.4). **Detection time** = timestamp of the first SIEM/IDS alert − timestamp of the first attack packet/request (from synchronised clocks, attacker log vs SIEM). **Mitigation time** = timestamp when the attack stops having effect (block applied, connections dropped, 429 returned, lockout active) − first attack timestamp. Expected behaviour states the target; the actual result is recorded honestly, including "not detected".

| ID | Objective | Required environment | Preconditions | Tool | Expected detection behaviour | Expected blocking behaviour | Detection time measurement | Mitigation time measurement | Evidence to collect | Threat / Sprint |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-RVB-001 | Pre-flight: confirm the session is safe and in scope | Lab N, attacker segment | Rules of engagement signed; target list written | None (checks only) | – | – | – | – | Signed target list; routing table of the attacker showing no external route; failed probe to an external test address; clock-sync status | TH-96 / S9, S13 |
| TC-RVB-002 | External port scan of the public edge | Kali in attacker segment (Internet side) | TC-RVB-001 passed; SIEM recording | Nmap (TCP SYN and service/version scan) | Suricata scan signature alert forwarded to SIEM | Only 443/80 visible; auto-block of scanning IP per OQ-29 | First Nmap packet → first SIEM alert | First packet → block entry in firewall (if auto-block) | Nmap output; SIEM alert export; firewall block log | TH-69 / S9 |
| TC-RVB-003 | Internal scan after assumed DMZ compromise (lateral movement) | Kali (or tool on a test host) placed in DMZ | Permission for an "assumed breach" scenario | Nmap | Denied-flow alerts and scan alert in SIEM | Only R-04/R-05/R-07 targets reachable from DMZ | First probe → first alert | – (blocked by design) | Nmap output vs rule matrix; firewall deny logs | TH-61 / S9 |
| TC-RVB-004 | Brute force against the app login API | Attacker segment → edge | Lab test account; wordlist of lab-only passwords | Hydra (HTTP POST form/JSON module) | Brute-force correlation alert in SIEM (S2 rule) | Account lockout / per-IP throttling (SEC-08); IP auto-block per OQ-29 | First attempt → first alert | First attempt → first lockout or 429 or block | Hydra output; API auth logs; SIEM alert; lockout record | TH-01 / S9 |
| TC-RVB-005 | Brute force against admin login, VPN and SSH | Attacker segment | VPN and SSH exposed only as designed | Hydra | Alerts for admin-login, VPN and SSH failures | Admin lockout; SSH unreachable without VPN; VPN rejects | First attempt → first alert per service | First attempt → effective block per service | Hydra output; VPN/SSH/admin logs; SIEM alerts | TH-08, TH-63 / S9 |
| TC-RVB-006 | ARP spoofing / MITM between a lab client and the edge (or between API and DB) | Kali attached to the same layer-2 lab client segment (GAP-42) | Lab client running the app or test scripts | Ettercap or Bettercap (OQ-22) | ARP anomaly alert if detectable by the deployed IDS; otherwise recorded as "not detected" | Traffic remains unreadable because of TLS (SEC-01, SEC-48); no credentials or tokens captured | ARP spoof start → first alert (if any) | – (protection is cryptographic) | Captured traffic showing only TLS; tool output; IDS alerts | TH-70 / S9 |
| TC-RVB-007 | TLS stripping / downgrade attempt during MITM | As TC-RVB-006 | MITM position established | Bettercap or Ettercap (SSL strip module) | Alert if available | App refuses cleartext; HSTS on admin panel; certificate validation fails for forged certificates | As above | – | App error logs; browser/app behaviour screenshots | TH-27, TH-70 / S9 |
| TC-RVB-008 | Network-layer flood against the DMZ | Attacker segment | Monitoring recording | hping3 (SYN flood) – if chosen in OQ-22 | IDS flood alert | Firewall SYN protection/state limits (SEC-51) and/or auto-block | Flood start → first alert | Flood start → service responsive again for legitimate probe | hping3 output; firewall state counters; legitimate probe latency log | TH-73 / S9 |
| TC-RVB-009 | Slowloris against the edge | Attacker segment | Edge protections configured (S8A) | slowloris or slowhttptest | Alert on many slow/incomplete connections (if rule exists) | `limit_conn` and timeouts drop slow connections; legitimate requests still served | Attack start → first alert | Attack start → legitimate probe succeeds again | Tool output; NGINX connection metrics; Grafana panels | TH-72 / S9 |
| TC-RVB-010 | Automatic blocking behaves correctly, including false positives | Lab N with auto-block enabled | OQ-29 policy configured | Any of the above to trigger; then a spoofed/shared-IP case | Block event logged | Block time-limited; allow-listed addresses never blocked; manual unblock works | Trigger → block | Block → expiry/unblock | Firewall block-list history; SIEM events | TH-68 / S9 |
| TC-RVB-011 | Honeypot interaction (optional) | Honeypot VLAN | REC-11 adopted | Nmap + SSH login attempts | Cowrie logs in SIEM | Honeypot cannot reach real zones | First contact → alert | – | Cowrie session log | TH-69 / S9 |
| TC-RVB-012 | File-security attacks and results table | Lab N with M11 | S3A complete | EICAR file; renamed executable; manual modification of a stored document (ITR-DOC-08) | SIEM events for rejection and integrity mismatch | Upload rejected; tampered document refused on access | Action → alert | Action → rejection/refusal | Results table (attack, detected, blocked, detection time, mitigation time, evidence) for TC-RVB-002 – 012 | TH-23, TH-84 / S9, S13 |

**Results table template (one row per test, per round):**

| Test | Attack | Detected (Y/N) | Blocked / mitigated (Y/N) | Detection time | Mitigation time | Evidence reference | Follow-up |
|---|---|---|---|---|---|---|---|
| TC-RVB-0xx | … | … | … | … s | … s | … | … |

### 6.3 [IT] SIEM alerting tests (MIT-02)

| ID | Component | ITR / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type | Sprint | Threat |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC-SIEM-001 | MIT-02 | ITR-DOC-06 | 50 documents in 5 minutes by one admin raises an alert | ≥ 50 synthetic documents stored; A1 on A-04 | Script A1's admin session to open 50 documents within 5 minutes | – | One alert naming the admin, count and window; raised before or at the 50th access | P1 | SEC | S3A | TH-46b, TH-89 |
| TC-SIEM-002 | MIT-02 | ITR-DOC-06 | Storage access from outside the verification service raises an alert | Lab N | Repeat TC-NET-004 attempts | – | Alert per attempt (or aggregated per source) with source zone and IP | P1 | SEC | S3A | TH-88 |
| TC-SIEM-003 | MIT-02 | ITR-DOC-06 | Unusual-time access raises an alert | `<UNUSUAL_HOURS>` defined (GAP-36) | Open a document at a time inside the unusual window (clock set in lab) | – | Alert raised | P1 | SEC | S3A | TH-46b |
| TC-SIEM-004 | MIT-02 | SEC-65 | No alert for normal behaviour | Working hours | Open 10 documents in 30 minutes | – | No alert (false-positive control) | P2 | SEC − | S3A | TH-90 |
| TC-SIEM-005 | MIT-02 | REC-15 | Low-and-slow access is a documented limitation | – | Open 45 documents per 5 minutes for 30 minutes | – | Fixed-threshold rule does not fire; result recorded as a known limitation; baseline rule fires if REC-15 adopted | P3 | SEC | S3A | TH-90 |
| TC-SIEM-006 | MIT-02 | SEC-64 | Log pipeline failure is detected | Agents running | Stop the log agent on an API replica and on M11 | – | "Source silent" alert within the configured window | P1 | REL | S1A, S3A | TH-91, TH-67 |
| TC-SIEM-007 | MIT-02 | SEC-19, SEC-64 | No sensitive content in SIEM events | Full document journey and login journey | Search SIEM for national-ID numbers, OCR text, passwords, tokens, coordinates | Known synthetic values | None found; events contain identifiers only | P1 | SEC − | S1A, S3A | TH-92 |
| TC-SIEM-008 | MIT-02 | ITR-NET-05, 08 | IDS alerts arrive in SIEM with usable timestamps | Suricata and SIEM running | Generate a scan from the attacker segment | Nmap | Suricata alert visible in SIEM; timestamps synchronised within an agreed tolerance | P1 | SEC | S1A | TH-69 |

---

## 7. Integration Testing

| ID | Interaction | Objective | Steps | Expected result | P | Type |
|---|---|---|---|---|---|---|
| TC-INT-001 | M4 → M5 → DB | Submission triggers matching with live data | Submit request with seeded mechanics | Results equal the expected set for the seeded data | P1 | I |
| TC-INT-002 | M3 → M5 | Availability change takes effect immediately | Toggle K1 unavailable; submit request | K1 excluded without delay or cache staleness | P1 | I |
| TC-INT-003 | M9 → M5 | Rating change affects ranking | Add review; submit request | Score uses new average | P2 | I |
| TC-INT-004 | M8 → Socket.IO | Status event delivered to request room only | Two requests; advance one | Only that room's clients receive the event | P1 | I |
| TC-INT-005 | Socket.IO → FCM fallback | Disconnected recipient gets push | Disconnect customer; advance | FCM message sent once; no duplicate when reconnecting | P1 | I |
| TC-INT-006 | Reconnect refresh | Client fetches current state after reconnect | Disconnect; two transitions; reconnect | Client state = server state | P1 | I |
| TC-INT-007 | M8 chat → DB → Socket.IO | Message persisted then delivered | Send message | Stored once; delivered to the other party | P2 | I |
| TC-INT-008 | Maps adapter (geocoding) | Manual address geocoded | Submit address via adapter (sandbox key) | Coordinates returned and stored | P1 | I |
| TC-INT-009 | Maps adapter failure | Provider error or quota exhausted | Simulate failure/quota response | User sees a clear message; GPS/pin path still works; no crash (degraded per FS F-22) | P1 | I − |
| TC-INT-010 | Storage adapter | Upload and authorised read | Upload; request signed access as entitled and non-entitled user | Entitled succeeds; other refused | P1 | I |
| TC-INT-011 | Storage unavailable on A-04 | Documents fail to load | Make storage unreachable; open A-04 | Retry shown; Approve/Reject disabled (FS F-05 alt) | P1 | I − |
| TC-INT-012 | Provider isolation | Replace FCM/Maps/storage with test doubles | Run feature tests against doubles | Business modules work unchanged (SRS 2.5(6)) | P2 | I |
| TC-INT-013 | **[IT]** API → M11 → Storage (upload) | End-to-end intake | Upload via API | File stored encrypted; hash recorded; findings returned to API and stored with the mechanic record | P1 | I |
| TC-INT-014 | **[IT]** API → M11 → Storage (read) | Admin document view path | Open on A-04 | File returned only after hash verification; SIEM event emitted | P1 | I |
| TC-INT-015 | **[IT]** All zones → SIEM | Log shipping from firewall, edge, API, DB, M11, VPN | Generate one event per source | Each source visible in SIEM with correct host and time | P1 | I |
| TC-INT-016 | **[IT]** NGINX → API replicas | Health checks and failover | Stop one replica | Edge stops routing to it within the health-check interval; no 5xx beyond the failover window | P1 | I |
| TC-INT-017 | **[IT]** Socket.IO across replicas | Real-time delivery with three replicas | Connect customer and mechanic to different replicas (or behind the balancer); advance status | Event delivered per OQ-27 design **[Blocked: OQ-27]** | P1 | I |

---

## 8. Performance & Reliability Testing

> **All numeric thresholds below are proposed targets from SRS NFR-016 (or this document) and require supervisor approval (RC-16).** Until approved, results are recorded and reported, not used as pass/fail gates.

### 8.1 Performance

| ID | Scenario | Measure | Proposed target | Source of target | Load profile |
|---|---|---|---|---|---|
| TC-PERF-001 | Matching after submission | Time from Confirm to C-05 results | ≤ 3 s | SRS NFR-016 (proposed) | Simulated Greater Cairo dataset; size to agree (e.g. ≥ 500 mechanics) |
| TC-PERF-002 | Ordinary API responses | p95 latency | ≤ 2 s for 95 % of requests | SRS NFR-016 (proposed) | Mixed read/write traffic |
| TC-PERF-003 | Status visibility | Time from mechanic tap to customer C-08 update | ≤ 5 s | SRS NFR-016 (proposed) | Concurrent active jobs |
| TC-PERF-004 | Concurrent users | Error rate and latency at concurrency | ≥ 100 concurrent users without errors above an agreed rate | SRS NFR-016 (proposed) | Ramp to 100, hold |
| TC-PERF-005 | Emergency burst | Dispatch time for simultaneous emergencies | To define | This document (proposed) | e.g. 20 emergencies within 1 minute |
| TC-PERF-006 | Socket connections | Stable connections and memory | To define | This document | All test users connected |
| TC-PERF-007 | External quota use | Geocoding calls per request; map loads per session | Within free-tier budget per expected daily volume | SRS 2.5(6) constraint | Representative journeys |
| TC-PERF-008 | Uploads | Time to upload a document/photo on 3G/4G profiles | To define | This document | Network throttling |

### 8.2 Reliability, failure handling and recovery

| ID | Scenario | Steps | Expected behaviour | Ref |
|---|---|---|---|---|
| TC-REL-001 | Socket.IO drop and auto-reconnect | Kill connection repeatedly during a job | Automatic reconnect; latest status shown; no duplicate events | NFR-011 |
| TC-REL-002 | FCM unavailable | Block FCM | Status still correct on open/refresh; no crash; notifications sent when FCM returns (retry policy to decide) | FR-NOT-02 |
| TC-REL-003 | Backend restart during active job | Restart API while job In progress | No data loss; clients reconnect; next status update works | NFR-011 |
| TC-REL-004 | Database restart | Restart PostgreSQL | API returns graceful errors then recovers; offline queue on app resends | NFR-015 |
| TC-REL-005 | Monitoring alerts | Simulate error spike, auth-failure spike | Alerts raised (if SEC-36 implemented) | SEC-36 |
| TC-REL-006 | Backup and restore | Restore latest automated backup to a separate environment | Restore succeeds; data consistent; time recorded (objectives GAP-22) | NFR-015 |
| TC-REL-007 | Environment separation | Attempt to use dev credentials/tokens against production | Refused; no production data in dev | NFR-015, SEC-31 |
| TC-REL-008 | Android device matrix | Run smoke suite on agreed devices/screen sizes | All pass; layout correct in AR/EN | NFR-012 |

### 8.3 Usability (scenario-based)

| ID | Scenario | Participants | Measure | Ref |
|---|---|---|---|---|
| TC-USA-001 | Emergency on the roadside (simulated stress, one hand) | Customers 22–55 | Interactions to submit (must be 1 + 1); time to submit; errors | NFR-008 |
| TC-USA-002 | Mechanic accepts and updates a job between tasks | Mechanics with limited digital experience | Task completion without help; errors on Accept/Decline | NFR-009 |
| TC-USA-003 | Arabic-first customer completes a routine request | Arabic-speaking users | Completion rate; RTL issues found | NFR-010 |

Participants give informed consent, take part voluntarily and their data is anonymised (SRS 3.7).

### 8.4 [IT] Availability under DoS experiments (MIT-03) – Lab A only

**Common rules for all TC-AVL cases**

- Run only in Lab A (or Lab N for TC-RVB timing), never against cloud or third-party systems (ITR-AVL-07).
- Legitimate traffic (k6 legitimate container) and attack traffic (k6 flood container / slowhttptest container) come from **different containers and IPs** (ITR-AVL-08) and are **measured separately** (k6 tags per scenario; NGINX logs per source).
- Legitimate workload = Roadside Assistance journey (ASM-11): create emergency request → poll status → (synthetic mechanic accepts). Same `<LEGIT_RPS>`, same synthetic user pool and same seed data in every experiment.
- **Availability** = legitimate requests with HTTP 2xx ÷ all legitimate requests. **Error rate** = legitimate requests with 5xx, time-outs or connection failures ÷ all legitimate requests (legitimate 429s are counted as errors and reported separately, because they mean the limits hit real users). **Attack rejection** = attack requests answered with 429 ÷ all attack requests. Rejected attack requests are **never** counted as service failures (BR-37).
- Every experiment lasts `<EXP_DURATION>` (5 minutes per IT example, ASM-12) after a fixed warm-up; each is run at least twice to confirm repeatability.
- Thresholds such as `<AVAIL_TARGET>` are **proposed targets requiring approval (OQ-28)**; until approved, results are compared between scenarios, not judged pass/fail against absolute numbers.

| ID | Component | ITR / Ref | Objective | Preconditions | Steps | Data | Expected result | P | Type | Sprint | Threat |
|---|---|---|---|---|---|---|---|---|---|---|---|
| TC-AVL-001 | MIT-03 | ITR-AVL-05 (1) | Experiment A – Baseline | 1 API instance; NGINX as plain proxy (no limits); no attack | Run legitimate load for `<EXP_DURATION>` | `<LEGIT_RPS>` | Metrics recorded: availability, p95, error rate, successful Roadside Assistance requests, CPU, memory, active connections | P1 | AVL | S8A, S13 | – |
| TC-AVL-002 | MIT-03 | ITR-AVL-05 (2) | Experiment B – Unprotected attack (HTTP flood) | As A | Legitimate load + k6 HTTP flood for the same duration | `<LEGIT_RPS>`, `<ATTACK_RPS>` | Metrics recorded; expected degradation versus A (lower availability, higher p95/errors) documented | P1 | AVL | S8A, S13 | TH-71 |
| TC-AVL-003 | MIT-03 | ITR-AVL-05 (2) | Experiment B' – Unprotected attack (Slowloris) | As A | Legitimate load + slowhttptest Slowloris | Slow-connection profile | Metrics recorded; connection exhaustion effect documented | P1 | AVL | S8A, S13 | TH-72 |
| TC-AVL-004 | MIT-03 | ITR-AVL-05 (3) | Experiment C – Protected attack (HTTP flood) | 3 replicas; `limit_req`, `limit_conn`, `least_conn` on | Same loads as TC-AVL-002 | Same | Legitimate availability close to baseline (target `<AVAIL_TARGET>`); attacker mostly receives 429; p95 and errors recorded | P1 | AVL | S8A, S13 | TH-71, TH-76 |
| TC-AVL-005 | MIT-03 | ITR-AVL-05 (3) | Experiment C' – Protected attack (Slowloris) | As C | Same loads as TC-AVL-003 | Same | Slow connections limited/dropped; legitimate requests continue | P1 | AVL | S8A, S13 | TH-72 |
| TC-AVL-006 | MIT-03 | ITR-AVL-02 | Rate limiting behaviour | Protection on | Single client ramps from below to above `<RATE_LIMIT>` (+`<BURST>`); a second client stays below | – | Excess requests get 429 for the first client only; second client unaffected; 429 counted in metrics and SIEM | P1 | AVL B | S8A | TH-71 |
| TC-AVL-007 | MIT-03 | ITR-AVL-02 | Connection limiting behaviour | Protection on | One client opens connections up to and beyond `<CONN_LIMIT>`; another client connects normally | – | Connections beyond the limit refused for that client; other client served | P1 | AVL B | S8A | TH-72 |
| TC-AVL-008 | MIT-03 | ITR-AVL-02 | Load distribution with least_conn | 3 replicas | Run legitimate load including some slow endpoints | – | Requests spread across replicas; replica with fewer active connections receives new requests (per-replica request counts and connection gauges) | P2 | AVL | S8A | TH-76 |
| TC-AVL-009 | MIT-03 | ITR-AVL-06 | Resource metrics captured | Prometheus/Grafana | Inspect dashboards during A, B, C | – | CPU, memory, active connections per container and DB connections visible for the whole run | P1 | AVL | S8A | TH-76 |
| TC-AVL-010 | MIT-03 | SEC-53 | Backend instance failure | Protected config, legitimate load | Stop one replica mid-run; restart it later | – | Traffic shifts to remaining replicas; legitimate availability dip limited to the failover window; restarted replica rejoins | P1 | REL | S8A | TH-77 |
| TC-AVL-011 | MIT-03 | ITR-AVL-01 | Recovery after the attack stops | Protected and unprotected configs | Stop attack at mid-run; keep legitimate load | – | Time for p95 and error rate to return to baseline levels recorded for both configs | P1 | REL | S8A | TH-71, TH-72 |
| TC-AVL-012 | MIT-03 | SEC-44 | Bypass attempt with forged client-IP headers | Protected config | Attack container sends rotating X-Forwarded-For values | – | Limits still keyed on the real source; attacker still receives 429 | P1 | SEC − | S8A | TH-75 |
| TC-AVL-013 | MIT-03 | ITR-AVL-09 | Demonstrate the distributed-attack limitation | Protected config | Run the flood from several attack containers each below the per-IP limit, together above capacity | `<ATTACK_RPS>` split over N sources | Result recorded: per-IP limits do not stop it; documented as limitation with REC-12 | P2 | AVL | S8A | TH-74 |
| TC-AVL-014 | MIT-03 | ITR-AVL-01, NFR-008 | Roadside Assistance requests during high traffic | Protected config with attack running | Synthetic customers send emergencies; synthetic mechanics accept; include several customers sharing one IP (carrier-NAT simulation) | – | Successful legitimate emergency count recorded; emergency policy (OQ-26) prevents legitimate emergencies being rejected with 429 | P1 | AVL | S8A | TH-75 |
| TC-AVL-015 | MIT-03 | ITR-AVL-05, 06 | Comparison table complete and reproducible | All experiments run twice | Fill the table below; compare runs | – | Table complete; repeated runs within an agreed variation; conditions identical across A, B, C | P1 | AVL | S8A, S13 | – |

**Comparison table (to be filled with measured values; no numbers are assumed here):**

| Metric (legitimate traffic unless stated) | A – Baseline (1 instance, no protection, no attack) | B – Unprotected attack (1 instance) | C – Protected attack (3 replicas + limits) |
|---|---|---|---|
| Duration / legitimate load | `<EXP_DURATION>` / `<LEGIT_RPS>` | same | same |
| Attack type and load | none | HTTP flood `<ATTACK_RPS>` (separate table for Slowloris) | same as B |
| Availability (2xx ÷ legitimate requests) | | | |
| p95 response time | | | |
| Error rate | | | |
| Successful Roadside Assistance requests (count) | | | |
| Legitimate requests rejected with 429 | | | |
| Attack requests rejected with 429 (% of attack requests) | n/a | n/a (no limits) | |
| CPU usage (peak / mean, per container) | | | |
| Memory usage (peak, per container) | | | |
| Active connections (peak) | | | |
| Recovery time after attack stops | n/a | | |

---

## 9. Acceptance Testing

### 9.1 Feature acceptance (applies to every feature)

A feature is accepted when:

1. All P1 and P2 cases in its Section 3 table pass; blocked cases are listed with their RC/OQ.
2. Its rows in the role matrix (Section 4) pass at API level.
3. Its related TC-SEC cases pass.
4. Arabic and English strings exist; RTL and screen-reader labels checked for its screens.
5. Error and empty states match the IA/FS descriptions.
6. No open Critical or High defect.

### 9.2 Sprint acceptance

| Sprint | Must pass before closing |
|---|---|
| S1 | TC-MAT-001 – 014 |
| **S1A [IT]** | TC-NET-001 – 016, TC-SIEM-006, 008, TC-INT-015 |
| **S1B [IT]** | TC-AIV-001 – 013, 018, 020 (on the PoC) |
| S2 | TC-AUTH-*, TC-PRIV-001 – 002, TC-LOC-*, TC-ADM-001 – 004, TC-NOT-001, TC-SEC-001 – 007, 013, 025, 026, 034, TC-ROLE-001 – 003 |
| S3 | TC-PRF-*, TC-VEH-* (except blocked), TC-FILE-*, TC-SEC-014, 018, 019, 036 |
| **S3A [IT]** | TC-DOC-001 – 014, TC-SIEM-001 – 007, TC-NET-004, 014, TC-INT-013 – 014 |
| S4 | TC-VER-*, TC-SEC-012, 017, 031, TC-INT-010 – 011, TC-NOT-005, TC-E2E-03 |
| **S4A [IT]** | TC-AIV-001 – 020, TC-VER-010 – 017 (unchanged), TC-ROLE-025 – 027, TC-E2E-10 |
| S5 | TC-EXP-*, TC-REQ-001 – 015, TC-MAP-001 – 005, TC-PRIV-003 – 004, TC-INT-008 – 009, TC-SEC-022 |
| S6 | TC-MAT-015 – 017, TC-BKG-001 – 012, TC-JOB-001 – 003, TC-INT-001 – 003, TC-SEC-008 – 010, 020, TC-E2E-04 |
| S7 | TC-TRK-*, TC-NOT-002 – 010, TC-PRIV-005 – 008, TC-INT-004 – 006, TC-SEC-011, 015, 023, 028, 033, TC-E2E-01 (without rating), TC-E2E-06 |
| S8 | TC-RSA-*, TC-SEC-021, 027, TC-E2E-02 |
| **S8A [IT]** | TC-AVL-001 – 015, TC-INT-016, 017, TC-E2E-11, TC-NET-011 |
| S9 | MVP checklist 9.3; **[IT]** TC-RVB-001 – 012 (round 1) |
| S10 | TC-CHT-*, TC-RAT-*, TC-HIS-*, TC-INT-007, TC-SEC-030 |
| S11 | TC-PRT-*, TC-SEC-029, TC-E2E-05 |
| S12 | TC-RPT-*, TC-ADM-005 – 013, TC-SEC-038, TC-E2E-07 |
| S13 | Final checklist 9.4; **[IT]** TC-RVB-001 – 012 (round 2), TC-AVL-001 – 005 and 015 (final), TC-AIV-013 and 020 (final) |

### 9.3 MVP acceptance checklist (SP2 Week 9)

- [ ] Every Must story's acceptance criteria pass (US-001 – 008, 011 – 017, 019 – 029, 034, 035, 037, 038, 042 – 044; see OQ-19 for US-043/044 timing and for chat/parts inside US-029).
- [ ] All Critical and High threats (`Security_issues.md` 6.2) mitigated, with TC-SEC cases passing.
- [ ] TC-E2E-01 (rating step may be deferred if F-15 stays Should), 02, 03, 04, 06, 08, 09 pass.
- [ ] TC-ROLE-001 – 024 pass for implemented features.
- [ ] RTL, text scaling, screen-reader and contrast checks pass on the agreed devices (TC-LOC-*, TC-REL-008).
- [ ] Backup restore test done (TC-REL-006).
- [ ] Performance smoke tests TC-PERF-001 – 004 run; results compared with approved targets (if RC-16 approved).
- [ ] Usability sessions TC-USA-001 and TC-USA-002 completed; issues triaged.
- [ ] Known blocked behaviours (RC/OQ) listed in release notes.
- [ ] **[IT]** TC-NET-001 – 015 and TC-SIEM-001 – 008 pass; rule matrix as-built matches PRO-13.
- [ ] **[IT]** TC-DOC-001 – 014 pass; no document stored without hash and encryption.
- [ ] **[IT]** S8A comparison table complete (TC-AVL-001 – 015) with the DDoS limitation stated.
- [ ] **[IT]** Red vs Blue round 1 results table complete (TC-RVB-001 – 012); every High finding fixed or formally accepted.
- [ ] **[IT]** If OQ-21 places AI in the MVP: TC-AIV-001 – 020 pass and TC-VER-010 – 017 still pass.

### 9.4 Final product acceptance checklist (SP2 Week 12)

- [ ] All Must and Should stories pass or have an approved deferral.
- [ ] Full regression of Sections 3 – 7.
- [ ] Performance and reliability scenarios (Section 8) meet approved targets.
- [ ] UAT accepted by supervisor with customer, mechanic and admin personas.
- [ ] Security re-test of all High/Critical threats; dependency scan clean (TC-SEC-035).
- [ ] User documentation delivered (SRS 2.6).
- [ ] **[IT]** Red vs Blue round 2 compared with round 1; final DoS experiments and AI evaluation reported with limitations (DDoS, no liveness, no advanced forgery detection).

---

## 10. Testing Coverage & Open Questions

### 10.1 Coverage status by feature

| Status | Features |
|---|---|
| **Complete** (all documented criteria have executable cases) | F-01 (except reset), F-02, F-08 (structure; values from RC-06), F-12, F-14, F-17, F-21, F-22 |
| **Partial** (some cases blocked by open decisions) | F-03 (RC-03, OQ-04, GAP-16), F-04 / F-05 (RC-04), F-06 (RC-05), F-07 (RC-05, RC-12), F-09 (RC-08, OQ-12), F-10 (RC-09, OQ-01), F-11 (RC-07, INC-06), F-13 (RC-13), F-15 (RC-11), F-16 (RC-11), F-18 (OQ-03), F-19 (RC-11), F-20 (RC-15), F-23 (RC-04) |
| **Missing** (behaviour undefined, no cases possible yet) | Password reset (RC-02); request cancellation and time-outs (RC-08); parts order lifecycle after creation (RC-07, IA-08); account deletion and data retention (RC-15); in-app notification centre (IA-06); live mechanic position on C-08 (IA-04); payments (RC-10) |
| **[IT] Complete in structure, values pending** | MIT-01 (TC-NET), MIT-02 (TC-SIEM, thresholds GAP-36), MIT-03 (TC-AVL, values OQ-28), MIT-04 (TC-DOC, order PRO-15), MIT-06 (TC-RVB, tool choices OQ-22) |
| **[IT] Partial** | MIT-05 (TC-AIV): face-match cases depend on OQ-24; thresholds and acceptable error rates GAP-32, GAP-34; TC-INT-017 depends on OQ-27 |
| **[IT] Missing** | Production network and DDoS behaviour (OQ-25); liveness detection (out of scope); hash-mismatch recovery procedure (GAP-35) |

### 10.2 Blocked test cases

| Test cases | Blocked by |
|---|---|
| TC-VEH-006, TC-RSA-006 | OQ-01 (emergency vehicle/service type) |
| TC-REQ-016 | RC-05, RC-12 |
| TC-BKG-013 | RC-08 |
| TC-RSA-009 (and the rule part of TC-SEC-021, TC-E2E-02) | RC-09 |
| TC-CHT-008 | RC-13 |
| TC-ADM-009, TC-ADM-011 | RC-11 |
| TC-MAP-006 | OQ-07 |
| TC-PRT-013 (stand-alone orders) | RC-07 |
| TC-SEC-040 | GAP-01 |
| TC-SEC-041 | RC-01, RC-02 |
| Value-dependent cases (TC-MAT-005, 009, 010; TC-VER-006; TC-FILE-006; TC-SEC-001, 027) | RC-06, RC-04, SD-06 (executable with placeholders, final expected values pending) |
| All TC-PERF thresholds | RC-16 approval |
| **[IT]** TC-AIV-010, 011 (face match) | OQ-24 and legal check (L-13) |
| **[IT]** TC-AIV-017 | OQ-30 |
| **[IT]** TC-INT-017 | OQ-27 |
| **[IT]** TC-AVL-004 – 007, 014 pass criteria | OQ-26, OQ-28 (values and targets) |
| **[IT]** TC-SIEM-003 | GAP-36 (definition of unusual hours) |
| **[IT]** TC-DOC-007 order check | PRO-15 / OQ-31 approval |
| **[IT]** TC-RVB-006, 007 | GAP-42 (attacker placement for MITM); OQ-22 (Ettercap or Bettercap) |

### 10.3 Missing scenarios to add once decisions are made

1. Cancellation by customer and mechanic at each status, and time-out expiry (RC-08, IA-03).
2. Resubmission after rejection, including document versioning (RC-04, GAP-10).
3. Multiple vehicles: selection on C-02, C-12, C-13; default vehicle (RC-03, IA-05).
4. Future-time booking end to end (RC-12).
5. Customer completion confirmation or dispute (OQ-06).
6. Admin account actions and their effect on active jobs (RC-11, GAP-09).
7. Review editing by customers and review removal after reports (RC-11, GAP-25).
8. Mechanic reporting customers (OQ-11).
9. Account deletion and data export (RC-15).
10. Escalation when no mechanic accepts an emergency (GAP-14).
11. **[IT]** Production deployment security tests once OQ-25 decides the production network (non-destructive only; no DoS against cloud).
12. **[IT]** Hash-mismatch recovery from backup (GAP-35, GAP-39).
13. **[IT]** Mechanic-facing quality feedback at upload, if OQ-30 approves it.

### 10.4 Requirements needing clarification for testability

| Item | Why the test cannot be precise yet |
|---|---|
| Radius, weights, unrated default, result count (RC-06) | Expected ranking cannot be stated |
| Tie-break and normalisation rules (OQ-18) | Deterministic ordering not defined |
| Year range for vehicles; name/description length limits | Boundary values unknown |
| Distance rounding before acceptance (PRO-09, SD-11) | Exact expected display unknown |
| Rating rounding (TC-RAT-003) | Display precision not defined |
| "Active request" definition (OQ-04, ASM-05) | Gate expectations differ by status |
| When permissions are requested (INC-17) | Onboarding test steps differ |
| WCAG conformance level (AA assumed in TC-LOC-006) | Pass criteria for contrast |
| Device matrix (NFR-012) | Scope of TC-REL-008 |

### 10.5 Testing dependencies

| Dependency | Needed for | Status |
|---|---|---|
| Simulated Greater Cairo mechanic dataset | TC-MAT-*, TC-PERF-001 | To build in S0/S1 |
| Curated sample parts catalogue with combination compatibility | TC-PRT-* | To build; model PRO-04 |
| Test doubles / sandbox for FCM, Google Maps, storage | TC-INT-*, CI runs | To decide (TD-12 area) |
| Staging environment (PRO-12) | System, E2E, performance | Proposed |
| Android test devices with GPS and mock-location capability | TC-RSA-*, TC-SEC-037, TC-REL-008 | To procure / agree |
| Load-testing tool | TC-PERF-* | To decide |
| Recruited participants and consent forms | TC-USA-*, UAT | SRS 2.7 assumption 7 |
| Approved values for all placeholders (Section 1.3) | Value-dependent cases | Pending RC/SD decisions |
| **[IT]** Lab N (virtualisation platform TD-15, hardware GAP-38) | TC-NET, TC-RVB, TC-SIEM, TC-DOC | To build in S1A |
| **[IT]** Lab A Docker Compose environment and k6/slowhttptest scenarios | TC-AVL | To build in S8A |
| **[IT]** Labelled synthetic identity dataset and dataset register (GAP-33, SEC-67) | TC-AIV | To build in S1B |
| **[IT]** EICAR test file and crafted safe test files | TC-DOC, TC-RVB-012 | To prepare in S3A |
| **[IT]** Synchronised clocks across lab hosts | Detection/mitigation times (TC-RVB), TC-SIEM-008 | S1A |
| **[IT]** Signed rules of engagement | All TC-RVB and TC-AVL | S0 |

*End of Test_scenarios.md*
