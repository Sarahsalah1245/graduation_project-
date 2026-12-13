# Fenak web apps – screen map (Admin Dashboard and Vendor Portal)

**Stack:** React + TypeScript. Register TD-03; IMP-39 Proposed for the libraries.

**Apps:**
- `web/admin/` – the Admin Dashboard.
- `web/vendor/` – the Vendor Portal.
- `web/packages/` – shared tokens and components (Emerald design system, RTL, Arabic default).

IMP-38 (vendor in Flutter web) is Withdrawn.

**Visual reference:** Figma `8LRJr1CFforcN0jiD9GtHL`, pages `04 — Admin Dashboard` and `05 — Vendor Portal`. The frames are 1440 × 960, Arabic RTL, with a right-hand sidebar.

**Navigation:**
- Admin: sidebar with Dashboard, Verification, Users and Reports (register IA-01). The vendor queue is added in S11.
- Vendor: sidebar, as in the Figma frames.

Status: **Not Started** · **In Progress** · **Implemented** · **Tested** (Vitest + Playwright in AR and EN).

| Screen | Figma frame (name, node id) | Spec section | Sprint | Status |
|---|---|---|---|---|
| A-01 Login (password + TOTP MFA) | no Figma frame | M10, IMP-08, admin cookies + CSRF | S2 | Tested (Vitest, Playwright, real stack) |
| A-02 Dashboard | "A-02 — لوحة تحكم الإدارة" `15:118` | M10 | S2 shell | In Progress (shell Tested: IA-01 sidebar, counts) |
| A-03 Mechanic queue | "A-03 — قائمة التحقق من الميكانيكيين" `15:171` | M3 F-05 | S4A | Not Started |
| A-04 Document review (AI findings panel) | "A-04 — مراجعة مستندات الميكانيكي" `15:226` | M3, M11, SEC-55 | S4A | Not Started |
| A-05 Users | no Figma frame | US-043 (list / search moved to S4), F-19 | S4A · S12 | Not Started |
| A-06 User details and actions | no Figma frame | F-19, US-044 | S12 | Not Started |
| A-07 Reports and disputes | no Figma frame | F-16 | S12 | Not Started |
| A-08 Vendor queue | "A-08 — قائمة مراجعة الموردين" `16:344` | M10, M12 | S11 | Not Started |
| A-09 Payments, refunds, disputes | no Figma frame | Revision 5 | S11B – **Blocked** (Paymob sandbox keys) | Not Started |
| A-10 Reconciliation | no Figma frame | Revision 5 | S11B – **Blocked** | Not Started |
| V-01 Sign up and login (password + OTP) | "V-01 / V-02 — تسجيل المورد وملف الشركة" `16:254` | M12 | S11 | Not Started |
| V-02 Company profile and documents | `16:254` (shared with V-01) | M12, M11 pipeline | S11 | Not Started |
| V-03 Verification status | no Figma frame | M12, BR-V2 | S11 | Not Started |
| V-04 Listings | "V-04 — إدارة المنتجات" `15:259` | M12 | S11 | Not Started |
| V-05 Add / edit listing | "V-05 — إضافة / تعديل منتج" `16:286` | M12 | S11 | Not Started |
| V-06 CSV upload and report | "V-06 — استيراد CSV" `16:322` | M12 (S11A per the spec; the Master Prompt says S11, AL-21) | S11A | Not Started |
| V-07 Order requests | "V-07 — طلبات الشراء" `15:308` | M12, Revision 4 statuses | S11A | Not Started |
| V-08 Earnings and payouts | no Figma frame | Revision 5 | S11B – **Blocked** | Not Started |

## Figma differences

- **A-04** shows "Request more" next to Approve / Reject. The register's re-upload flow (`document:reupload_required`) exists. Confirm that this button maps to it before building.
- **Admin sidebar:** 8 items in Figma, against 4 groups in IA-01. The IA-01 groups are followed; extra items appear only when their sprint ships.
