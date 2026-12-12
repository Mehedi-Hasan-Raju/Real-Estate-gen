
/* =========================================================
   ROUTES — module id -> page file
========================================================= */

export const MODULE_ROUTES = {
  dashboard: "dashboard/dashboard.html",
  "hrms-overview": "hrms/hrms.html",

<<<<<<< HEAD
=======
  // Administration
>>>>>>> 7249f9c (create real-estate inventory)
  team: "administration/team.html",
  branches: "administration/branches.html",
  roles: "administration/roles.html",
  approvals: "administration/approvals.html",
  esign: "administration/esign.html",
  notifications: "administration/notifications.html",
  audit: "administration/audit.html",
  documents: "administration/documents.html",

<<<<<<< HEAD
=======
  // HRMS
>>>>>>> 7249f9c (create real-estate inventory)
  employees: "hrms/employees.html",
  attendance: "hrms/attendance.html",
  leave: "hrms/leave.html",
  payroll: "hrms/payroll.html",
  recruitment: "hrms/recruitment.html",
  onboarding: "hrms/onboarding.html",
  performance: "hrms/performance.html",
  "employee-self-service": "hrms/employee-self-service.html",
  "petty-cash": "hrms/petty-cash.html",
  "meeting-rooms": "hrms/meeting-rooms.html",
  "internal-chat": "hrms/internal-chat.html",
  "hr-analytics": "hrms/hr-analytics.html",

<<<<<<< HEAD
=======
  // CRM
>>>>>>> 7249f9c (create real-estate inventory)
  leads: "crm/leads.html",
  "lead-pipeline": "crm/lead-pipeline.html",
  customers: "crm/customers.html",
  "seller-intake": "crm/seller-intake.html",
  visits: "crm/visits.html",

<<<<<<< HEAD
=======
  // Legal
>>>>>>> 7249f9c (create real-estate inventory)
  "legal-verification": "legal/legal-verification.html",
  "documents-review": "legal/documents-review.html",
  "document-checklist": "legal/document-checklist.html",
  "legal-approvals": "legal/approvals.html",
  "risk-management": "legal/risk-management.html",
<<<<<<< HEAD
=======

  // Analytics
>>>>>>> 7249f9c (create real-estate inventory)
  "analytics-overview": "analytics/analytics.html",
  "finance-analytics": "analytics/analytics.html?page=finance",
  "sales-analytics": "analytics/analytics.html?page=sales",
  "project-analytics": "analytics/analytics.html?page=projects",
  "custom-reports": "analytics/analytics.html?page=reports",

<<<<<<< HEAD
  procurement: "procurement/procurement.html",
  vendors: "procurement/vendors.html",
  "purchase-orders": "procurement/purchase-orders.html",

=======
  // Procurement
  // Legacy route retained for existing dashboard actions.
  procurement: "procurement/procurement.html",
  "procurement-overview": "procurement/procurement.html",
  "procurement-analytics": "procurement/procurement.html?area=analytics",
  vendors: "procurement/vendors.html",
  catalog: "procurement/catalog.html",
  requisitions: "procurement/requisitions.html",
  rfq: "procurement/rfq.html",
  comparison: "procurement/comparison.html",
  "purchase-orders": "procurement/purchase-orders.html",
  grn: "procurement/grn.html",
  bills: "procurement/bills.html",
  "payment-requests": "procurement/payments.html",
  "vendor-ledger": "procurement/ledger.html",

  // Accounting
>>>>>>> 7249f9c (create real-estate inventory)
  accounts: "finance/journal-entries.html",
  payments: "finance/accounts-payable.html",
  invoices: "finance/accounts-receivable.html",
  "journal-entries": "finance/journal-entries.html",
  "accounts-payable": "finance/accounts-payable.html",
  "accounts-receivable": "finance/accounts-receivable.html",
  "financial-log": "finance/financial-log.html",
<<<<<<< HEAD
=======

  // Finance
>>>>>>> 7249f9c (create real-estate inventory)
  "project-costing": "finance/project-costing.html",
  budgets: "finance/budgets.html",
  "revenue-recognition": "finance/revenue-recognition.html",
  "financial-statements": "finance/financial-statements.html",

<<<<<<< HEAD
  reports: "analytics/reports/reports.html",
  projects: "projects/overview/overview.html",
  "project-setup": "projects/project-setup/project-setup.html",
  milestones: "projects/project-milestones/project-milestones.html",
  tasks: "projects/tasks/tasks.html",
  contractors: "projects/contractors/contractors.html",
  "daily-updates": "projects/daily-updates/daily-updates.html",
  "project-issues": "projects/issues/issues.html",
  boq: "projects/boq/boq.html",
  "project-land-sales": "projects/land-sales/land-sales.html",
  "project-financials": "projects/financials/financials.html",
  "project-reports": "projects/reports/reports.html",
  "approval-gate": "projects/approval-gate/approval-gate.html",
  architect: "projects/architect-portal/architect-portal.html",
  inventory: "inventory/inventory-management/inventory-management.html",
  "land-sales": "sales/land-sales.html",
  "sales-bookings": "sales/sales-bookings/sales-bookings.html",
  "contractor-portal": "portals/contractor-portal.html",

=======
  // Reports and Projects
  reports: "analytics/reports/reports.html",
  projects: "projects/project-management/project-management.html",
  milestones: "projects/project-milestones/project-milestones.html",
  architect: "projects/architect-portal/architect-portal.html",

  // Inventory
  inventory: "inventory/inventory-management/inventory-management.html",

  // Sales
  "land-sales": "sales/land-sales.html",
  "sales-bookings": "sales/sales-bookings/sales-bookings.html",

  // Settings
>>>>>>> 7249f9c (create real-estate inventory)
  settings: "settings/settings.html"
};

const ROOT = new URL("../../../", import.meta.url);

export const INDEX_URL = new URL("index.html", ROOT).href;

export function routeUrl(moduleId) {
  const path = MODULE_ROUTES[moduleId];
<<<<<<< HEAD
  return path ? new URL(path, ROOT).href : INDEX_URL;
=======

  return path
    ? new URL(path, ROOT).href
    : INDEX_URL;
>>>>>>> 7249f9c (create real-estate inventory)
}
