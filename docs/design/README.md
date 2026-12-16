# Design diagrams (Milestone 6)

Sources for the figures in *06CSAI – Milestone 6: Initial System Design, Proof of Concept & Work Division*.
The PNGs in `png/` are the rendered images used in the document.

| File | Figure |
|---|---|
| `01_architecture.html` | Fig. 1 – system architecture, components C-01 … C-14 and network zones |
| `02a_erd_accounts.mmd` … `02f_erd_reports_audit.mmd` | Fig. 2a – 2f – ERD: all 23 tables and 30 foreign keys, generated from `backend/prisma/schema.prisma` |
| `03a_use_case_customer_mechanic.mmd`, `03b_use_case_admin_vendor_security.mmd` | Fig. 3a / 3b – use cases UC-01 … UC-18 |
| `04_sd01_register.mmd`, `05_sd02_routine_request.mmd`, `06_sd03_verification.mmd` | Fig. 4a – 4c – sequence diagrams SD-01 … SD-03 |
| `07a_class_backend.mmd`, `07b_class_mobile.mmd` | Fig. 5a / 5b – class diagrams: back end, mobile app |
| `07c_class_domain_accounts.mmd`, `07d_class_domain_requests.mmd` | Fig. 5c / 5d – domain classes, the same entities as the ERD |
| `08_ai_pipeline.mmd` | Fig. 6 – AI document-quality pipeline |
| `09_gantt.mmd` | Fig. 9 – Gantt chart (SP2 week 1 assumed 7 Feb 2027) |

## Re-rendering

The Mermaid files render in any Mermaid viewer (GitHub shows them in a ` ```mermaid ` block). To regenerate the PNGs
with the same theme and size, from this folder:

```sh
npm install --no-save mermaid@11
node render.cjs ../../web/node_modules/playwright-core          # all diagrams
node render.cjs ../../web/node_modules/playwright-core 05_sd02  # only files starting with 05_sd02
```

Do not edit the ERD files by hand. After a schema change, regenerate them and render again:

```sh
python gen_erd.py ../../backend/prisma/schema.prisma .
```

`01_architecture.html` is laid out by hand: open it in a browser, or screenshot its `#fig` element with Playwright.
Keep names and IDs identical to the Milestone 5 SRS and the code; update the diagram when the design changes.
