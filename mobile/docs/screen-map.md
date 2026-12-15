# Fenak Flutter app – screen map (customer, mechanic, guest)

**Visual reference:** Figma `8LRJr1CFforcN0jiD9GtHL` (https://www.figma.com/design/8LRJr1CFforcN0jiD9GtHL). Frames are Arabic RTL.
"No Figma frame" means the screen is built from the design system (`mobile/lib/core/theme`, `core/widgets`) and the spec.

**Where things come from:**
- Behaviour and data: the register and `docs/spec/`.
- Screen names: Master Prompt §9.
- Navigation: register IA-01.
  - Customer tabs: Home, My Requests, Parts, Account.
  - Verified mechanic tabs: Jobs, Profile, Account.
  - Pending or Rejected mechanic: one gated screen.

The admin and vendor screens are in `web/docs/screen-map.md`.

Phone check of the S2 screens (Galaxy A17, against the local stack, 15 Dec 2026): `mobile/docs/screenshots/s2/`.
Phone check of the S3 screens (same phone and stack, 15 Dec 2026): `mobile/docs/screenshots/s3/`.

Status: **Not Started** · **In Progress** · **Implemented** · **Tested** (widget + golden tests in AR and EN, and the phone check done).

| Screen | Figma frame (name, node id) | Spec section | Sprint | Status |
|---|---|---|---|---|
| Style guide (debug builds only) | Foundations `2:10`, Components `2:3` | Master §7 | pre-S2 approval | Not Started |
| G-01 Language | no Figma frame | M1, NFR-010 | S2 | Tested |
| G-02 Welcome | no Figma frame | M1 | S2 | Tested |
| G-03 Consent | no Figma frame | M1, F-20 | S2 | Tested |
| G-04 Registration | no Figma frame | M1, INC-09 (→ C-16) | S2 | Tested (DEV OTP; Firebase on hold) |
| G-05 Login | no Figma frame | M1, IMP-33 | S2 | Tested (DEV Google; Firebase on hold) |
| G-06 Password recovery | no Figma frame | RC-02, IA-02 | S2 | Tested (DEV OTP) |
| Update required (`UPDATE_REQUIRED`) | no Figma frame | IMP-34 | S2 | Not Started |
| C-01 Home | "C-01 Customer Home — Arabic" `12:2` (English draft `2:77`, archived) | M4, M6, IA-01 | S2 shell · S5 · S8 | In Progress (S2 shell: tabs, Account = C-17) |
| C-02 Service request | "C-02 — إنشاء طلب خدمة" `15:16` | M4 F-07, BR-10 | S5 | Not Started |
| C-03 Location | "C-03 — تحديد الموقع" `16:16` | M4, F-22 | S5 | Not Started |
| C-04 Review and confirm | "C-04 — مراجعة الطلب" `16:28` | M4 | S5 | Not Started |
| C-05 Matching results | "C-05 — نتائج المطابقة" `16:51` | M5 F-08 | S5 / S6 | Not Started |
| C-06 Mechanic profile | "C-06 — ملف الميكانيكي" `16:86` | M5, F-15 | S6 | Not Started |
| C-07 Booking confirmation | "C-07 — تأكيد الحجز" `16:103` | M4 F-09 | S6 | Not Started |
| C-08 Active request | "C-08 — متابعة الطلب النشط" `15:37` | M7 F-12 | S7 (orders S11A) | Not Started |
| C-09 Chat | no Figma frame | M7 F-13 | S7 | Not Started |
| C-10 Rating | "C-10 — تقييم الخدمة" `16:116` | F-15 | S9 | Not Started |
| C-11 History | "C-11 — سجل الطلبات" `16:129` | F-12 / F-17 | S10 | Not Started |
| C-12 Emergency | "C-12 — الطوارئ / Decision-gated" `16:72`: built to INC-09 **without** the block notice (AL-06) | M6 F-10, INC-09 | S8 | Not Started |
| C-13 Parts catalogue | "C-13 — كتالوج قطع الغيار" `16:146` | M8, M12 | S11 | Not Started |
| C-14 Part details and vendor offers | "C-14 — تفاصيل القطعة وعروض الموردين" `16:165` | M8, M12 | S11 / S11A | Not Started |
| C-15 Vehicles and service history | no Figma frame | M2 F-03, AL-07 | S3 (history S10) | Tested (list, default car, edit, remove, limit 5; history S10) |
| C-16 Add / edit vehicle | no Figma frame | M2 F-03, INC-09 | S3 | Tested (also the gate after registration) |
| C-17 Profile and settings | no Figma frame | M1 F-02 | S2 · S3 | Tested (S3: photo, phone change, My cars) |
| C-18 Reports | no Figma frame | F-16 | S10 | Not Started |
| C-19 Wallet and receipts | no Figma frame | Revision 5 (payments) | S11B – **Blocked** (Paymob sandbox keys) | Not Started |
| M-01 Verification status | "M-01 — حالة التحقق" `16:184` | M3 F-04 | S4 | Not Started |
| M-02 Onboarding and documents | "M-02 — رفع مستندات الميكانيكي" `16:199` | M3, M11 | S4 | Not Started |
| M-03 Dashboard | "M-03 — لوحة الميكانيكي" `15:60` | F-18 | S5 / S6 (lists S7) | Not Started |
| M-04 Incoming request | "M-04 — طلب وارد" `15:82` | M4 F-09, M6 | S6 / S8 | Not Started |
| M-05 Active job | "M-05 — تنفيذ الخدمة" `15:99` | M7 F-12 | S7 (orders S11A) | Not Started |
| M-06 Chat | no Figma frame | M7 F-13 | S7 | Not Started |
| M-07 Parts for job | no Figma frame | M8, M12 | S11 | Not Started |
| M-08 Expertise, availability, location | "M-08 — التخصص والتوفر" `16:218` | M3 F-06, INC-09 opt-in | S5 | Not Started |
| M-09 Reviews and history | "M-09 — التقييمات وسجل الخدمة" `16:238` | F-15, F-17 | S10 | Not Started |
| M-10 Profile and settings | no Figma frame | M1 F-02 | S2 · S3 | Tested (S3: photo, phone change) |
| M-11 Earnings and wallet | no Figma frame | Revision 5 (payments) | S11B – **Blocked** (keys) | Not Started |

## Figma differences to report to the designer

- **Customer tabs:** C-01 shows "My Cars" (سياراتي); register IA-01 says "Parts". The register is followed.
- **C-12:** marked "Decision-gated", with a block notice and a disabled submit. INC-09 is decided, so the screen is built without the block.
- **No frames** for G-01 – G-06, C-09, C-15 – C-19, M-06, M-07, M-10, M-11.
