# Real Estate ERP — Module-wise structure

Ekta `index.html` (login) + protita module er nijer folder. Protita module folder e
**html + css + js ek sathe** thake.

```
index.html                     <- shudhu login page
assets/
  css/app.css                  <- shared design system, sidebar/navbar/login
  js/shell.js                  <- shared page shell (sidebar, navbar, footer, session guard)
  js/core/                     <- auth, permissions, storage, notifications, routes.js
  js/components/               <- navbar, footer, notification panel

dashboard/      dashboard.html  dashboard.css  dashboard.js
administration/ team.html       team.css       team.js
                branches.html   branches.css   branches.js
                roles.html      roles.css      roles.js
                approvals.html  approvals.css  approvals.js
                notifications.html  audit.html  documents.html   (placeholder, js/css pore add hobe)
hrms/           employees.html attendance.html leave.html payroll.html ... + hrms.js hrms.css
crm/            leads.html lead-pipeline.html customers.html ... + crm.js crm.css
legal/          legal-verification.html documents-review.html + legal-verification.js legal.css
procurement/    procurement.html vendors.html purchase-orders.html + procurement.js procurement.css
finance/ analytics/ projects/ inventory/ sales/   (placeholder pages)
settings/       settings.html
```

## Kivabe kaj kore
- Protita module page e ekta chhoto `<script type="module">` ache:
  `bootPage("roles", initRolesModule)` — eta login check kore, sidebar/navbar mount kore,
  permission check kore, tarpor module er JS chalay.
- Sidebar e click korle `assets/js/core/routes.js` er map onujayi oi module er page e jay.
- Notun module add korte: folder e `x.html` + `x.js` + `x.css` banao, `routes.js` e entry dao,
  `permissions.js` er `PAGE_MODULES` e add koro.

## Run
ES modules lage, tai `file://` e double-click kaj korbe na. VS Code Live Server diye
`index.html` open koro (ba `python3 -m http.server`).


## Updated module organization (December 2026)

The following previously placeholder areas now have dedicated module folders. Each
folder contains its own HTML entry page with module-specific CSS and a small
Vanilla JavaScript initializer; shared behaviour is in
`assets/js/modules/workspace-module.js`.

```
analytics/reports/reports.html
projects/project-management/project-management.html
projects/project-milestones/project-milestones.html
projects/architect-portal/architect-portal.html + architect-portal.js + architect-portal.css
inventory/inventory-management/inventory-management.html
sales/sales-bookings/sales-bookings.html
sales/land-sales.html
```

The route registry in `assets/js/core/routes.js` points to these canonical pages.
The previous flat HTML paths remain as lightweight compatibility redirects.
The Architect Portal uses a dedicated design-control workflow rather than the
generic workspace CRUD module.

These workspace modules support browser-local prototype records, add/edit/delete,
search, status filtering, record details and CSV export where permitted by the
existing role permission matrix. Inventory has a dedicated workflow for stores
and storekeepers, item batches, GRN stock posting, approval-based material issue
notes, FIFO/weighted-average valuation, asset maintenance and stock analytics.
Demo inventory and procurement GRN records are seeded on first use. These
modules are not connected to a production API. The shared visual accent is warm
orange.

## Project Part A workflows

The Project Management and Project Milestones routes use
`projects/project-management/project-workflows.js` and
`projects/project-management/project-workflows.css`. The browser-local workflow
covers project setup, construction milestone templates and scope progress, task
dependencies/work orders, contractor profiles and measurement bills, photo-backed
daily site updates, issue/risk ownership, Inventory-linked BOQ actual usage, and
the sequential Engineer → Project Manager → Management milestone approval gate.
Land parcels advance in order from Lead through Sold. Sales users can access that
workflow through the dedicated, permission-guarded Land Sale Progress route.

Project finance links to the shared accounting engine: cost postings carry
project, tower, phase, unit and budget-head dimensions into the append-only
Financial Log; budget actuals are matched by project, tower, head and period;
revenue recognition uses the configured booking/installment/handover policy.
Financial statement summaries include P&L, Balance Sheet, Cash Flow and project
profitability. New project workflow dialogs are fixed and centered in the viewport.
Project, finance and photo records remain browser-local prototype data.

## Architect Portal design control

Architect drawings and material specification sheets are stored as metadata in
the shared Document Vault, with their binaries in its IndexedDB file store.
Revisions restart the configured approval chain (Project Manager →
Management → Procurement); only the final approved revision is released to
site. Engineers can download only the currently released revision and can add
comments or change requests. A change request blocks site download until a
replacement revision completes approval. Material specs record unit type,
material, brand and finish. These client-side permissions and browser-local
records are for prototype use, not production access control.

## Shared permission-driven dashboard

Every role uses the same `dashboard/dashboard.html` and
`dashboard/dashboard.js`. The dashboard reads the authenticated user's role,
checks the configured permission matrix for each widget and action, and only
loads data for permitted modules. The module widgets use existing browser-local
records, the shared Notification Service, the shared audit trail and active
approval workflow configurations. Approval decisions remain in their owning
modules; the dashboard only links to those workflows. Charts are rendered with
Vanilla JavaScript and CSS/SVG. Date, project and permitted branch/company
filters scope applicable records. Dashboard data and client-side permission
checks remain prototype-only; production use requires server-side access
control and data services.
