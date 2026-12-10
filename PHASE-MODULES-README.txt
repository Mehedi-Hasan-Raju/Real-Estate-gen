REAL ESTATE ERP — MODULE ADDITIONS

Added modules:
- HRMS: Employee Master, Attendance, Leave, Payroll, Recruitment,
  Onboarding, Performance & KPI, Employee Self Service, Petty Cash,
  Meeting Room Booking, Internal Chat & Notices.
- Legal Verification: seller listing draft, property-type checklist,
  Legal -> Compliance -> Management -> Approved -> Published stages,
  risk hold, internal/website visibility setting, re-approval after edits.
- Procurement: Vendors, Item/BOQ Catalog, PR, RFQ, PO, GRN,
  Vendor Bills/Invoice calculation, Payment Requests, Vendor Ledger-ready
  records and Procurement Analytics summary.

Structure:
assets/js/modules/hrms/hrms.js
assets/js/modules/legal/legal-verification.js
assets/js/modules/procurement/procurement.js

Integration:
- app.js module loaders added for the new routes.
- Existing PAGE_MODULES and shared permission engine are reused.
- Existing storage.logActivity() is used for audit entries.
- Existing app.css color and typography tokens are reused; only shared
  module-specific layout rules were appended.

Important prototype limits:
- LocalStorage only; not multi-user or secure.
- Actual device/geo attendance, bank payroll, Vault file uploads, live
  chat, real approval task routing, external listing publication, bank
  payments and accounting ledger posting are not connected.
- Procurement tax fields calculate a simple preview: subtotal + VAT -
  AIT - TDS - other deduction. Validate tax treatment with Accounts.
- Legal documents are Vault references/notes, not uploaded secure files.
- Approval buttons simulate stage changes and do not invoke a server.
- Do not use this prototype for real sensitive personal or financial data.

Run:
Open index.html using VS Code Live Server. Sign in using the demo role
selector. HR role sees HRMS pages, Legal sees Legal Verification,
Procurement sees Procurement pages. Admin can access all pages.


GENESYS GREEN VISUAL UPDATE
- Applied the supplied Genesys green palette globally.
- Replaced the previous navy/gold palette; body backgrounds are soft sage,
  surfaces are white, and green is reserved for accent/action states.
- Sidebar is now 260px, white/light-sage gradient, with Dashboard direct,
  parent menus collapsed by default, and nested sub-items with SVG icons.
- Only one sidebar parent group can stay open at a time; opening another
  closes the previous group.
- Parent open/closed state persists under LocalStorage key erp-sidebar-open.
- Active sub-item forces its parent open and receives green active styling.
- Mobile <=820px uses a drawer with a scrim; the menu button toggles it.
- Settings is a direct link to a prototype-only settings information page.


WORKSPACE COMPLETION UPDATE
- Added dedicated nested module folders and functional vanilla-JS pages for
  Reports, Project Management, Project Milestones, Architect Portal,
  Inventory Management and Sales & Bookings.
- Updated route registry to use the nested module paths.
- Added reusable browser-local CRUD/search/filter/detail/CSV-export engine.
- Added descriptive SVG navigation icons for all registered sidebar modules.
- Applied the requested warm orange visual accent (shared app.css already
  defines the orange palette).
- Prototype records remain in LocalStorage. This is not production security,
  server persistence, or a live multi-user application.
