# Changelog — Final Project Module Update

## Contractor Master and Portal Update
- `projects/project-management/project-workflows.js` — Converted contractors to central master records with duplicate-safe creation, phone/email split, project assignments, one-time exact-name-and-phone migration, assignment-level totals and bills, master-only task contractor dropdown, and PM measurement-bill approval posting.
- `projects/contractors/contractors.html` — Uses the shared Project workflow to render the central Contractor Management register.
- `projects/tasks/tasks.html` — Uses the shared Project workflow for master-only contractor work-order dropdowns.
- `projects/project-management/project-workflows.js` — Added Project Setup contractor assignment entry and assignment/bill actions.
- `assets/js/core/login.js` — Reads active central contractor master records and supports external Contractor role login.
- `assets/js/core/permissions.js` — Keeps Contractor as an external role with only `contractor-portal` view/create permission and internal modules denied.
- `assets/js/core/routes.js` — Routes the external Contractor role to the separate portal page.
- `portals/contractor-portal.html` / `portals/contractor-portal.js` — Added the thin external Contractor Portal for own work orders, progress submissions, and measurement bills only.
- `CHANGELOG.md` — Documented the contractor master and portal changes.

## BOQ Dynamic Fields Update
- `projects/project-management/project-workflows.js` — Connected BOQ item codes to the shared Inventory store, added live inventory item details and 0-stock handling, linked Phase to Project Milestones, migrated legacy phase spellings and milestone IDs once, added BOQ amount/rate display, and fixed the Add/Edit BOQ cascades and validation.
- `projects/boq/boq.html` — Uses the shared BOQ workflow and updated dynamic form/table rendering.
- `CHANGELOG.md` — Documented BOQ dynamic field behavior and migration.

## Summary
Completed the final Project Management module split, role & permission expansion (Civil Engineer & Site Engineer), functional fixes across Approval Gate, Tasks, Templates, Budgets, Late Milestones, BOQ/Procurement, and Land Sales, plus consistent Genesys green 900px forms and dedicated sidebar pages.

## Files Changed
- `assets/js/core/permissions.js` — Added `civil_engineer` and `site_engineer` roles, added all 13 Projects sidebar modules in exact order (`projects`, `project-setup`, `milestones`, `tasks`, `contractors`, `daily-updates`, `project-issues`, `boq`, `project-land-sales`, `project-financials`, `project-reports`, `approval-gate`, `architect`), updated permission matrix for all 3 engineer roles, Project Manager, Management, Accounts, Architect, and Procurement, and added `migrateProjectFinalPermissions()`.
- `assets/js/core/routes.js` — Mapped every new Projects sidebar module ID to its dedicated HTML page.
- `assets/js/shell.js` — Added sidebar SVG icons for every new Projects module ID.
- `assets/css/app.css` — Increased `.erp-sidebar__submenu.is-open` `max-height` so all 13 Projects sidebar items display without clipping.
- `assets/js/core/demo-data.js` — Added `ensureTeamSeeds()` so Active Civil Engineer, Site Engineer, Generic Engineer, Project Manager, Storekeeper, and branch records are seeded cleanly alongside existing demo data.
- `administration/team.js` — Added Civil Engineer, Site Engineer, Engineer, and Storekeeper to `FALLBACK_ROLES` and `DEMO_MEMBERS`; wired `permissions.getRoles()` so new roles appear in Team Management dropdowns and filters.
- `administration/roles.js` — Fixed Role Management modal permission reading/saving (`readModalPermissions`, `handleSubmit`) so editing roles and toggling permissions persists cleanly for all roles and modules.
- `administration/approvals.js` — Added seeded workflows for `Purchase Order` (Procurement → Accounts → Management), `Vendor Bill` (Accounts → Management), and `Payment Request` (Accounts → Management) with migration for existing storage.
- `dashboard/dashboard.js` — Updated `WIDGET_ACCESS.projects` and `collectApprovals()` so pending milestone gate approvals are counted accurately for Civil Engineer, Site Engineer, Engineer, Project Manager, Management, and Admin, and link to `approval-gate`.
- `procurement/procurement.js` — Added automatic fallback workflow creation/persistence (`ensureFallbackWorkflow`) so Submit never fails with "Workflow unavailable", and updated `openForm(record, prefill)` so BOQ-prefilled draft PRs (`estatepro_boq_pr_prefill`) open as Create instead of Edit.
- `finance/accounting.js` — Added Budget row editing and bidirectional sync so creating/editing the `Project Budget` head in Finance syncs back to `project.budget` in `estatepro_project_part_a_v1`.
- `inventory/inventory-management/inventory.js` — Scoped `site_engineer` creation to Material Issue Notes and added support for `estatepro_boq_issue_prefill` from BOQ Tracking.
- `projects/architect-portal/architect-portal.js` — Wired `civil_engineer` (view/create/edit/upload) and `site_engineer` (released download + site feedback) permissions.
- `projects/project-management/project-workflows.css` — Restyled Project pages in the Genesys green theme (`#EAF3E6`, `#FFFFFF`, `#7AB648`, `#558B2F`, `#E6F2DC`, `#E3EDE0`, `#1E2B1E`, `#6B7D6B`), added 900px centered modals with sticky Save/Cancel footer, toast notifications, filter bars, hub cards, and desktop responsive tables without horizontal scrolling.
- `projects/project-management/project-workflows.js` — Removed the 11-tab bar; added dedicated rendering for all split sidebar pages, Project Overview hub cards & Late Milestones panel, sequential Approval Gate modal with comment/reason, `storage.logActivity()` Audit Trail entries, Project completion sync, milestone-linked Tasks (`milestoneId` required, task completion drives milestone %), Load Construction Template modal (`+14/+45/+75/+105/+135/+165` days), `BUD-SETUP-<projectId>` single-source-of-truth budget sync, live BOQ vs approved Inventory Material Issue Notes + `Raise PR` / `Request issue` actions, real team-member dropdowns for PM/Engineers/Owners, Total Area `katha`/`acre` unit conversion (`1 katha = 0.0165 acre`), and UI + action-level permission enforcement.

## New & Updated Project Pages
- `projects/overview/overview.html` — Project Overview hub page.
- `projects/project-management/project-management.html` — Updated to render Project Overview hub (no 11-tab bar).
- `projects/project-setup/project-setup.html` — Dedicated Project Setup page.
- `projects/project-milestones/project-milestones.html` — Upgraded Project Milestones page on shared store.
- `projects/tasks/tasks.html` — Dedicated Tasks & Work Orders page.
- `projects/contractors/contractors.html` — Dedicated Contractors page.
- `projects/daily-updates/daily-updates.html` — Dedicated Daily Site Updates page.
- `projects/issues/issues.html` — Dedicated Issue / Risk Register page.
- `projects/boq/boq.html` — Dedicated BOQ Tracking page.
- `projects/land-sales/land-sales.html` — Dedicated Projects > Land Sales page sharing `state.parcels` with Sales > Land Sale Progress.
- `projects/financials/financials.html` — Dedicated Project Financials page.
- `projects/reports/reports.html` — Dedicated Project Reports page.
- `projects/approval-gate/approval-gate.html` — Dedicated Approval Gate queue page.
- `sales/land-sales.html` — Fixed relative `assets/css/app.css` and `assets/js/shell.js` paths (`../assets/...`) and theme color so Sales > Land Sale Progress loads the shared store cleanly.
