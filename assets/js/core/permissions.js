
/* =========================================================
   REAL ESTATE ERP — CORE PERMISSION ENGINE
   Frontend prototype only. Not server-side security.
========================================================= */

export const ROLES = [
  { id: "admin", label: "Admin" },
  { id: "hr", label: "HR" },
  { id: "sales", label: "Sales" },
  { id: "procurement", label: "Procurement" },
  { id: "accounts", label: "Accounts" },
  { id: "legal", label: "Legal" },
  { id: "architect", label: "Architect" },
  { id: "engineer", label: "Engineer" },
  { id: "civil_engineer", label: "Civil Engineer" },
  { id: "site_engineer", label: "Site Engineer" },
  { id: "project_manager", label: "Project Manager" },
  { id: "storekeeper", label: "Storekeeper" },
  { id: "contractor", label: "Contractor" },
  { id: "management", label: "Management" }
];

export const ROLE_LABELS = Object.fromEntries(
  ROLES.map(role => [role.id, role.label])
);

export const ACTIONS = ["view", "create", "edit", "approve", "export"];

export const ACTION_LABELS = {
  view: "View",
  create: "Create",
  edit: "Edit",
  approve: "Approve",
  export: "Export"
};

export const PAGE_MODULES = [
  { id: "dashboard", label: "Dashboard", group: "Overview" },

  { id: "team", label: "Team Management", group: "Administration" },
  { id: "branches", label: "Branch Management", group: "Settings" },
  { id: "roles", label: "Role & Permission Management", group: "Settings" },
  { id: "notifications", label: "Notifications", group: "Administration" },
  { id: "audit", label: "Audit Trail", group: "Administration" },
  { id: "documents", label: "Document Vault", group: "Administration" },
  { id: "templates", label: "Templates", group: "Administration" },
  { id: "import-export", label: "Import / Export", group: "Administration" },

  // Approval parent menu
  { id: "esign", label: "E-sign", group: "Approval" },
  { id: "approvals", label: "Approval Workflows", group: "Approval" },

  { id: "hrms-overview", label: "Overview", group: "HRMS" },
  { id: "employees", label: "Employees", group: "HRMS" },
  { id: "attendance", label: "Attendance", group: "HRMS" },
  { id: "leave", label: "Leave Management", group: "HRMS" },
  { id: "payroll", label: "Payroll", group: "HRMS" },
  { id: "recruitment", label: "Recruitment", group: "HRMS" },
  { id: "onboarding", label: "Onboarding", group: "HRMS" },
  { id: "performance", label: "Performance & KPI", group: "HRMS" },
  { id: "employee-self-service", label: "Employee Self Service", group: "HRMS" },
  { id: "petty-cash", label: "Petty Cash", group: "HRMS" },
  { id: "meeting-rooms", label: "Meeting Rooms", group: "HRMS" },
  { id: "internal-chat", label: "Chat & Notices", group: "HRMS" },

  { id: "leads", label: "Lead Management", group: "CRM" },
  { id: "followups", label: "Follow-ups", group: "CRM" },
  { id: "communication-log", label: "Communication Log", group: "CRM" },
  { id: "lead-scoring", label: "Lead Scoring", group: "CRM" },
  { id: "quotations", label: "Quotations & Offers", group: "CRM" },
  { id: "customers", label: "Customers", group: "CRM" },
  { id: "seller-intake", label: "Seller Listing Intake", group: "CRM" },
  { id: "visits", label: "Site Visits", group: "CRM" },

  { id: "legal-verification", label: "Legal Verification", group: "Legal" },
  { id: "document-checklist", label: "Document Checklist", group: "Legal" },
  { id: "legal-approvals", label: "Approvals", group: "Legal" },
  { id: "risk-management", label: "Risk Management", group: "Legal" },

  // Legacy entry retained for existing procurement navigation and permissions.
  { id: "procurement", label: "Procurement", navLabel: "Purchase", group: "Procurement" },
  // Procurement pages
  { id: "procurement-overview", label: "Procurement Overview", group: "Procurement" },
  { id: "procurement-analytics", label: "Procurement Analytics", group: "Procurement" },
  { id: "vendors", label: "Vendor Management", group: "Procurement" },
  { id: "catalog", label: "Item / BOQ Catalog", group: "Procurement" },
  { id: "requisitions", label: "Purchase Requisitions", group: "Procurement" },
  { id: "rfq", label: "RFQ & Quotations", group: "Procurement" },
  { id: "comparison", label: "Quotation Comparison", group: "Procurement" },
  { id: "purchase-orders", label: "Purchase Orders", group: "Procurement" },
  { id: "grn", label: "Goods Receipt (GRN)", group: "Procurement" },
  { id: "bills", label: "Vendor Bills / Invoices", group: "Procurement" },
  { id: "payment-requests", label: "Payment Requests", group: "Procurement" },
  { id: "vendor-ledger", label: "Vendor Ledger", group: "Procurement" },

  // Accounting parent
  { id: "journal-entries", label: "Journal / Contra Entries", group: "Accounting" },
  { id: "accounts-payable", label: "Accounts Payable (AP)", group: "Accounting" },
  { id: "accounts-receivable", label: "Accounts Receivable (AR)", group: "Accounting" },
  { id: "financial-log", label: "Financial Log", group: "Accounting" },

  // Finance parent
  { id: "project-costing", label: "Project Costing", group: "Finance" },
  { id: "budgets", label: "Budget vs Actual", group: "Finance" },
  { id: "revenue-recognition", label: "Revenue Recognition", group: "Finance" },
  { id: "financial-statements", label: "Financial Statements", group: "Finance" },

  { id: "reports", label: "Reports", group: "Analytics" },
  { id: "analytics-overview", label: "Overview", group: "Analytics" },
  { id: "finance-analytics", label: "Finance Analytics", group: "Analytics" },
  { id: "sales-analytics", label: "Sales Analytics", group: "Analytics" },
  { id: "project-analytics", label: "Project Analytics", group: "Analytics" },
  { id: "custom-reports", label: "Custom Reports", group: "Analytics" },
  { id: "projects", label: "Project Overview", group: "Projects" },
  { id: "project-setup", label: "Project Setup", group: "Projects" },
  { id: "milestones", label: "Project Milestones", group: "Projects" },
  { id: "tasks", label: "Tasks & Work Orders", group: "Projects" },
  { id: "contractors", label: "Contractors", group: "Projects" },
  { id: "daily-updates", label: "Daily Site Updates", group: "Projects" },
  { id: "project-issues", label: "Issue / Risk Register", group: "Projects" },
  { id: "boq", label: "BOQ Tracking", group: "Projects" },
  { id: "project-land-sales", label: "Land Sales", group: "Projects" },
  { id: "project-financials", label: "Financials", group: "Projects" },
  { id: "project-reports", label: "Project Reports", group: "Projects" },
  { id: "approval-gate", label: "Approval Gate", group: "Projects" },
  { id: "architect", label: "Architect Portal", group: "Projects" },
  { id: "contractor-portal", label: "Contractor Portal", group: "Projects" },

  { id: "inventory", label: "Inventory", group: "Inventory" },
  { id: "land-sales", label: "Land Sale Progress", group: "Sales" },
  { id: "sales-units", label: "Unit Inventory", group: "Sales" },
  { id: "sales-pricing", label: "Price Book & Discounts", group: "Sales" },
  { id: "sales-bookings", label: "Bookings", group: "Sales" },
  { id: "sales-installments", label: "Installment Plans", group: "Sales" },
  { id: "sales-receipts", label: "Receipts & Collections", group: "Sales" },
  { id: "sales-documents", label: "Customer Documents", group: "Sales" },
  { id: "sales-handover", label: "Handover", group: "Sales" }
];

export const MODULE_LABELS = Object.fromEntries(
  PAGE_MODULES.map(module => [module.id, module.label])
);

const STORAGE_KEY = "saas-permission-matrix";
const CUSTOM_ROLES_KEY = "saas-custom-roles";
const ROLE_OVERRIDES_KEY = "saas-role-overrides";
const ARCHITECT_WORKFLOW_PERMISSION_MIGRATION = "estatepro_architect_workflow_permissions_v1";
const HR_WORKFLOW_PERMISSION_MIGRATION = "estatepro_hr_workflow_permissions_v1";
const LEGAL_ANALYTICS_PERMISSION_MIGRATION = "estatepro_legal_analytics_permissions_v1";
const PROJECT_FINAL_PERMISSION_MIGRATION = "estatepro_project_final_permissions_v1";
const CONTRACTOR_PORTAL_PERMISSION_MIGRATION = "estatepro_contractor_portal_permissions_v1";
const AP_APPROVAL_PERMISSION_MIGRATION = "estatepro_ap_management_approval_permissions_v1";
const TEMPLATES_PERMISSION_MIGRATION =
  "estatepro_templates_permission_migration_v1";

const IMPORT_EXPORT_PERMISSION_MIGRATION =
  "estatepro_import_export_permission_migration_v1";

function createEmptyMatrix(roleList = ROLES) {
  const matrix = {};

  roleList.forEach(role => {
    matrix[role.id] = {};

    PAGE_MODULES.forEach(module => {
      matrix[role.id][module.id] = {
        view: false,
        create: false,
        edit: false,
        approve: false,
        export: false
      };
    });
  });

  return matrix;
}


function createDefaultMatrix(roleList = ROLES) {
  const matrix = createEmptyMatrix(roleList);

  // Admin receives full permissions.
  PAGE_MODULES.forEach(module => {
    ACTIONS.forEach(action => {
      if (matrix.admin?.[module.id]) {
        matrix.admin[module.id][action] = true;
      }
    });
  });

  const grants = {
    hr: {
      dashboard: ["view"],
      "hrms-overview": ["view", "export"],
      team: ["view", "create", "edit", "export"],
      documents: ["view", "create", "edit", "export"],
      templates: ["view", "create", "edit", "export"],
      employees: ["view", "create", "edit", "export"],
      attendance: ["view", "create", "edit", "export"],
      leave: ["view", "create", "edit", "approve", "export"],
      payroll: ["view", "create", "edit", "approve", "export"],
      recruitment: ["view", "create", "edit", "approve"],
      onboarding: ["view", "create", "edit"],
      performance: ["view", "create", "edit", "approve"],
      "employee-self-service": ["view"],
      "petty-cash": ["view", "create", "edit"],
      "meeting-rooms": ["view", "create", "edit", "approve"],
      "internal-chat": ["view", "create", "edit"],
      "hr-analytics": ["view", "export"],
      notifications: ["view"],
      esign: ["view", "create", "edit"]
    },

    sales: {
      dashboard: ["view"],
      leads: ["view", "create", "edit", "export"],
      followups: ["view", "create", "edit", "export"],
      "communication-log": ["view", "create", "edit", "export"],
      "lead-scoring": ["view", "create", "edit", "export"],
      quotations: ["view", "create", "edit", "export"],
      customers: ["view", "create", "edit"],
      "seller-intake": ["view", "create", "edit"],
      visits: ["view", "create", "edit"],
      "sales-bookings": ["view", "create", "edit"],
      "sales-units": ["view", "create", "edit", "export"],
      "sales-pricing": ["view", "create", "edit", "approve", "export"],
      "sales-installments": ["view", "create", "edit", "export"],
      "sales-receipts": ["view", "create", "edit", "export"],
      "sales-documents": ["view", "create", "edit"],
      "sales-handover": ["view", "create", "edit", "approve", "export"],
      "land-sales": ["view", "create", "edit", "export"],
      notifications: ["view"],
      esign: ["view", "create"],
      templates: ["view", "create"]
    },

    procurement: {
      dashboard: ["view"],
      architect: ["view", "approve"],
      documents: ["view"],
      procurement: ["view", "create", "edit", "approve", "export"],
      vendors: ["view", "create", "edit", "export"],
      "procurement-overview": ["view"],
      "procurement-analytics": ["view", "export"],
      catalog: ["view", "create", "edit", "export"],
      requisitions: ["view", "create", "edit", "approve", "export"],
      rfq: ["view", "create", "edit", "export"],
      comparison: ["view", "create", "edit", "export"],
      "purchase-orders": ["view", "create", "edit", "approve", "export"],
      grn: ["view", "create", "edit", "approve", "export"],
      bills: ["view", "create", "edit", "export"],
      "payment-requests": ["view", "create", "edit", "export"],
      "vendor-ledger": ["view", "export"],
      inventory: ["view", "create", "edit", "export"],
      "accounts-payable": ["view"],
      notifications: ["view"],
      esign: ["view", "create"],
      templates: ["view", "create"]
    },

    accounts: {
      dashboard: ["view"],
      payroll: ["view", "export"],
      "petty-cash": ["view", "approve", "export"],
      "project-financials": ["view", "create", "edit", "export"],
      "project-reports": ["view", "export"],
      "payment-requests": ["view", "edit", "approve", "export"],
      bills: ["view", "edit", "approve", "export"],
      "vendor-ledger": ["view", "export"],
      "sales-bookings": ["view"],
      "sales-installments": ["view", "export"],
      "sales-receipts": ["view", "create", "edit", "export"],
      reports: ["view", "export"],
      notifications: ["view"],
      esign: ["view", "create", "approve"],
      templates: ["view", "create"]
    },

    legal: {
      dashboard: ["view"],
      "legal-verification": ["view", "create", "edit", "approve", "export"],
      "document-checklist": ["view", "create", "edit", "approve", "export"],
      "legal-approvals": ["view", "approve", "export"],
      "risk-management": ["view", "create", "edit", "approve", "export"],
      "analytics-overview": ["view", "export"],
      "finance-analytics": ["view", "export"],
      "sales-analytics": ["view", "export"],
      "project-analytics": ["view", "export"],
      "custom-reports": ["view", "export"],
      documents: ["view"],
      notifications: ["view"],
      esign: ["view", "create", "edit", "approve"],
      templates: ["view", "create", "edit", "approve"]
    },

    architect: {
      dashboard: ["view"],
      architect: ["view", "create", "edit", "export"],
      projects: ["view"],
      "project-setup": ["view"],
      milestones: ["view"],
      tasks: ["view"],
      "daily-updates": ["view"],
      "project-issues": ["view"],
      documents: ["view"],
      notifications: ["view"],
      esign: ["view", "create"],
      templates: ["view", "create"]
    },

    engineer: {
      dashboard: ["view"],
      projects: ["view"],
      "project-setup": ["view"],
      milestones: ["view", "create", "edit", "approve"],
      tasks: ["view", "create", "edit"],
      "daily-updates": ["view", "create", "edit"],
      "project-issues": ["view", "create", "edit"],
      boq: ["view"],
      "approval-gate": ["view", "approve"],
      requisitions: ["view", "create", "edit"],
      grn: ["view", "create"],
      architect: ["view", "create"],
      documents: ["view"],
      notifications: ["view"]
    },

    civil_engineer: {
      dashboard: ["view"],
      projects: ["view", "create", "edit"],
      "project-setup": ["view"],
      milestones: ["view", "create", "edit"],
      tasks: ["view", "create", "edit"],
      "daily-updates": ["view", "create", "edit"],
      "project-issues": ["view", "create", "edit"],
      boq: ["view"],
      "approval-gate": ["view", "approve"],
      architect: ["view", "create", "edit"],
      procurement: ["view", "create"],
      documents: ["view"],
      notifications: ["view"]
    },

    site_engineer: {
      dashboard: ["view"],
      projects: ["view", "create", "edit"],
      "project-setup": ["view"],
      milestones: ["view"],
      tasks: ["view", "create", "edit"],
      contractors: ["view"],
      "daily-updates": ["view", "create", "edit"],
      "project-issues": ["view", "create", "edit"],
      boq: ["view"],
      "project-reports": ["view"],
      "approval-gate": ["view", "approve"],
      architect: ["view", "create"],
      inventory: ["view", "create"],
      procurement: ["view", "create"],
      documents: ["view"],
      notifications: ["view"]
    },

    project_manager: {
      dashboard: ["view"],
      projects: ["view", "create", "edit", "approve", "export"],
      "project-setup": ["view", "create", "edit", "export"],
      milestones: ["view", "create", "edit", "approve", "export"],
      tasks: ["view", "create", "edit", "export"],
      contractors: ["view", "create", "edit", "export"],
      "daily-updates": ["view", "create", "edit", "export"],
      "project-issues": ["view", "create", "edit", "export"],
      boq: ["view", "create", "edit", "export"],
      "project-land-sales": ["view", "create", "edit", "export"],
      "project-financials": ["view", "create", "edit", "export"],
      "project-reports": ["view", "export"],
      "approval-gate": ["view", "approve"],
      procurement: ["view", "create"],
      requisitions: ["view", "create", "edit", "export"],
      rfq: ["view"],
      comparison: ["view"],
      "purchase-orders": ["view"],
      grn: ["view", "create", "edit", "export"],
      inventory: ["view", "approve", "export"],
      architect: ["view", "approve"],
      documents: ["view"],
      reports: ["view", "export"],
      notifications: ["view"],
      esign: ["view", "create", "approve"],
      templates: ["view", "create", "approve"]
    },

    storekeeper: {
      dashboard: ["view"],
      grn: ["view", "create", "edit"],
      inventory: ["view", "create", "edit", "export"],
      notifications: ["view"]
    },

    management: {
      dashboard: ["view"],
      "procurement-overview": ["view"],
      "procurement-analytics": ["view", "export"],
      leave: ["view", "approve"],
      "hr-analytics": ["view", "export"],
      reports: ["view", "export"],
      projects: ["view"],
      milestones: ["view", "approve"],
      tasks: ["view"],
      contractors: ["view"],
      "daily-updates": ["view"],
      "project-issues": ["view", "create", "edit"],
      boq: ["view"],
      "project-land-sales": ["view", "edit"],
      "project-financials": ["view", "export"],
      "project-reports": ["view", "export"],
      "approval-gate": ["view", "approve"],
      requisitions: ["view", "approve"],
      comparison: ["view", "approve", "export"],
      "purchase-orders": ["view", "approve", "export"],
      bills: ["view", "approve", "export"],
      "payment-requests": ["view", "approve", "export"],
      "vendor-ledger": ["view", "export"],
      "accounts-payable": ["view", "approve"],
      architect: ["view", "approve"],
      documents: ["view"],
      quotations: ["view", "approve"],
      "sales-units": ["view"],
      "sales-pricing": ["view", "approve"],
      "sales-bookings": ["view"],
      "sales-installments": ["view"],
      "sales-receipts": ["view"],
      "sales-handover": ["view", "approve"],
      "land-sales": ["view", "approve"],
      notifications: ["view"],
      esign: ["view", "approve"],
      templates: ["view", "approve"],
      // Import / Export: Management can view only.
      "import-export": ["view"]
    },

    contractor: {
      "contractor-portal": ["view", "create"]
    }
  };

  Object.keys(grants).forEach(roleId => {
    if (roleId !== "hr" && roleId !== "contractor") {
      grants[roleId]["employee-self-service"] = ["view", "create"];

      grants[roleId]["internal-chat"] = [
        ...new Set([
          ...(grants[roleId]["internal-chat"] || []),
          "view",
          "create"
        ])
      ];

      grants[roleId]["meeting-rooms"] = [
        ...new Set([
          ...(grants[roleId]["meeting-rooms"] || []),
          "view",
          "create"
        ])
      ];

      grants[roleId]["petty-cash"] = [
        ...new Set([
          ...(grants[roleId]["petty-cash"] || []),
          "view",
          "create"
        ])
      ];
    }
  });
  grants.hr["employee-self-service"] = ["view", "create", "edit"];

  const accountingModules = [
    "journal-entries",
    "accounts-payable",
    "accounts-receivable",
    "financial-log"
  ];

  const financeModules = [
    "project-costing",
    "budgets",
    "revenue-recognition",
    "financial-statements"
  ];

  // Accounts role
  if (grants.accounts) {
    [...accountingModules, ...financeModules].forEach(id => {
      grants.accounts[id] = [
        "view",
        "create",
        "edit",
        "approve",
        "export"
      ];
    });
  }

  // Management: read-only financial visibility
  if (grants.management) {
    [
      "financial-log",
      "project-costing",
      "budgets",
      "financial-statements"
    ].forEach(id => {
      grants.management[id] = ["view", "export"];
    });
  }

  // Procurement can view Accounts Payable
  if (grants.procurement) {
    grants.procurement["accounts-payable"] = ["view"];
  }

  // Sales can create/view Accounts Receivable
  if (grants.sales) {
    grants.sales["accounts-receivable"] = ["view", "create"];
  }

  Object.entries(grants).forEach(([roleId, modules]) => {
    Object.entries(modules).forEach(([moduleId, actions]) => {
      if (!matrix[roleId]?.[moduleId]) return;

      actions.forEach(action => {
        if (ACTIONS.includes(action)) {
          matrix[roleId][moduleId][action] = true;
        }
      });
    });
  });

  return matrix;
}


function safeParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}


function mergeMatrix(savedMatrix, baseMatrix) {
  const merged = structuredClone(baseMatrix);

  if (!savedMatrix || typeof savedMatrix !== "object") {
    return merged;
  }

  Object.entries(savedMatrix).forEach(([roleId, modules]) => {
    if (!merged[roleId] || !modules || typeof modules !== "object") return;

    Object.entries(modules).forEach(([moduleId, actions]) => {
      if (!merged[roleId][moduleId] || !actions) return;

      ACTIONS.forEach(action => {
        if (typeof actions[action] === "boolean") {
          merged[roleId][moduleId][action] = actions[action];
        }
      });
    });
  });

  return merged;
}


export class PermissionManager {
  constructor() {
    this.customRoles = safeParse(
      localStorage.getItem(CUSTOM_ROLES_KEY),
      []
    );
    const savedRoleOverrides = safeParse(
      localStorage.getItem(ROLE_OVERRIDES_KEY),
      {}
    );
    this.roleOverrides = savedRoleOverrides &&
      typeof savedRoleOverrides === "object" &&
      !Array.isArray(savedRoleOverrides)
      ? savedRoleOverrides
      : {};

    this.roles = [
      ...ROLES.map(role => ({
        ...role,
        ...(this.roleOverrides[role.id] || {})
      })),
      ...this.customRoles
    ];
    this.matrix = this.loadMatrix();

    this.migrateArchitectWorkflowPermissions();
    this.migrateHRWorkflowPermissions();
    this.migrateLegalAnalyticsPermissions();
    this.migrateProjectFinalPermissions();
    this.migrateContractorPortalPermissions();
    this.migrateAPApprovalPermissions();
    this.migrateTemplatesPermissions();
    this.migrateImportExportPermissions();
    this.currentRole = "admin";
  }

  migrateArchitectWorkflowPermissions() {
    if (localStorage.getItem(ARCHITECT_WORKFLOW_PERMISSION_MIGRATION)) return;

    const grants = {
      engineer: {
        architect: ["view", "create"],
        documents: ["view"]
      },
      project_manager: {
        architect: ["view", "approve"],
        documents: ["view"]
      },
      management: {
        architect: ["view", "approve"],
        documents: ["view"]
      },
      procurement: {
        architect: ["view", "approve"],
        documents: ["view"]
      }
    };

    Object.entries(grants).forEach(([roleId, modules]) => {
      Object.entries(modules).forEach(([moduleId, actions]) => {
        actions.forEach(action => {
          if (this.matrix[roleId]?.[moduleId]) {
            this.matrix[roleId][moduleId][action] = true;
          }
        });
      });
    });

    this.save();
    localStorage.setItem(
      ARCHITECT_WORKFLOW_PERMISSION_MIGRATION,
      "complete"
    );
  }

  migrateHRWorkflowPermissions() {
    if (localStorage.getItem(HR_WORKFLOW_PERMISSION_MIGRATION)) return;

    const grants = {
      hr: {
        documents: ["view", "create", "edit", "export"],
        "employee-self-service": ["view", "create", "edit"],
        "hr-analytics": ["view", "export"]
      },
      management: {
        leave: ["view", "approve"],
        "hr-analytics": ["view", "export"]
      }
    };

    this.roles
      .filter(role => !["admin", "hr", "contractor"].includes(role.id))
      .forEach(role => {
        grants[role.id] = {
          "employee-self-service": ["view", "create"],
          "internal-chat": ["view", "create"],
          "meeting-rooms": ["view", "create"],
          "petty-cash": ["view", "create"]
        };
      });

    Object.entries(grants).forEach(([roleId, modules]) => {
      Object.entries(modules).forEach(([moduleId, actions]) => {
        actions.forEach(action => {
          if (this.matrix[roleId]?.[moduleId]) {
            this.matrix[roleId][moduleId][action] = true;
          }
        });
      });
    });

    this.save();
    localStorage.setItem(
      HR_WORKFLOW_PERMISSION_MIGRATION,
      "complete"
    );
  }

  migrateLegalAnalyticsPermissions() {
    if (localStorage.getItem(LEGAL_ANALYTICS_PERMISSION_MIGRATION)) return;

    const legalModules = [
      "legal-verification",
      "document-checklist",
      "legal-approvals",
      "risk-management"
    ];

    const analyticsModules = [
      "analytics-overview",
      "finance-analytics",
      "sales-analytics",
      "project-analytics",
      "custom-reports"
    ];

    ["admin", "legal"].forEach(roleId => {
      legalModules.forEach(moduleId => {
        if (this.matrix[roleId]?.[moduleId]) {
          ACTIONS.forEach(action => {
            this.matrix[roleId][moduleId][action] = true;
          });
        }
      });

      analyticsModules.forEach(moduleId => {
        if (this.matrix[roleId]?.[moduleId]) {
          this.matrix[roleId][moduleId].view = true;
          this.matrix[roleId][moduleId].export = true;
        }
      });
    });

    ["management", "project_manager", "engineer", "accounts"].forEach(roleId => {
      analyticsModules.forEach(moduleId => {
        if (this.matrix[roleId]?.[moduleId]) {
          this.matrix[roleId][moduleId].view = true;
          this.matrix[roleId][moduleId].export = true;
        }
      });
    });

    ["project_manager", "engineer", "management"].forEach(roleId => {
      if (this.matrix[roleId]?.["risk-management"]) {
        this.matrix[roleId]["risk-management"].view = true;
        this.matrix[roleId]["risk-management"].create = true;
        this.matrix[roleId]["risk-management"].edit = true;
      }
    });

    this.save();
    localStorage.setItem(
      LEGAL_ANALYTICS_PERMISSION_MIGRATION,
      "complete"
    );
  }

  migrateProjectFinalPermissions() {
    if (localStorage.getItem(PROJECT_FINAL_PERMISSION_MIGRATION)) return;

    const grants = {
      architect: {
        "project-setup": ["view"],
        milestones: ["view"],
        tasks: ["view"],
        "daily-updates": ["view"],
        "project-issues": ["view"]
      },
      engineer: {
        "project-setup": ["view"],
        milestones: ["view", "create", "edit", "approve"],
        tasks: ["view", "create", "edit"],
        "daily-updates": ["view", "create", "edit"],
        "project-issues": ["view", "create", "edit"],
        boq: ["view"],
        "approval-gate": ["view", "approve"]
      },
      civil_engineer: {
        "project-setup": ["view"],
        milestones: ["view", "create", "edit"],
        tasks: ["view", "create", "edit"],
        "daily-updates": ["view", "create", "edit"],
        "project-issues": ["view", "create", "edit"],
        boq: ["view"],
        "approval-gate": ["view", "approve"]
      },
      site_engineer: {
        "project-setup": ["view"],
        milestones: ["view"],
        tasks: ["view", "create", "edit"],
        "daily-updates": ["view", "create", "edit"],
        "project-issues": ["view", "create", "edit"],
        boq: ["view"],
        "project-reports": ["view"],
        "approval-gate": ["view", "approve"]
      },
      project_manager: {
        "project-setup": ["view", "create", "edit", "export"],
        milestones: ["view", "create", "edit", "approve", "export"],
        tasks: ["view", "create", "edit", "export"],
        contractors: ["view", "create", "edit", "export"],
        "daily-updates": ["view", "create", "edit", "export"],
        "project-issues": ["view", "create", "edit", "export"],
        boq: ["view", "create", "edit", "export"],
        "project-land-sales": ["view", "create", "edit", "export"],
        "project-financials": ["view", "create", "edit", "export"],
        "project-reports": ["view", "export"],
        "approval-gate": ["view", "approve"]
      },
      management: {
        tasks: ["view"],
        contractors: ["view"],
        "daily-updates": ["view"],
        "project-issues": ["view", "create", "edit"],
        boq: ["view"],
        "project-land-sales": ["view", "edit"],
        "project-financials": ["view", "export"],
        "project-reports": ["view", "export"],
        "approval-gate": ["view", "approve"]
      }
    };

    Object.entries(grants).forEach(([roleId, modules]) => {
      Object.entries(modules).forEach(([moduleId, actions]) => {
        actions.forEach(action => {
          if (this.matrix[roleId]?.[moduleId]) {
            this.matrix[roleId][moduleId][action] = true;
          }
        });
      });
    });

    this.save();
    localStorage.setItem(PROJECT_FINAL_PERMISSION_MIGRATION, "complete");
  }

  migrateContractorPortalPermissions() {
    if (localStorage.getItem(CONTRACTOR_PORTAL_PERMISSION_MIGRATION)) return;

    const permissions = this.matrix.contractor?.["contractor-portal"];
    if (permissions) {
      permissions.view = true;
      permissions.create = true;
    }

    this.save();
    localStorage.setItem(CONTRACTOR_PORTAL_PERMISSION_MIGRATION, "complete");
  }

  // Grants Templates permissions to existing users.
  migrateTemplatesPermissions() {
    if (localStorage.getItem(TEMPLATES_PERMISSION_MIGRATION)) return;

    const grants = {
      hr: ["view", "create", "edit", "export"],
      sales: ["view", "create"],
      procurement: ["view", "create"],
      accounts: ["view", "create"],
      legal: ["view", "create", "edit", "approve"],
      architect: ["view", "create"],
      engineer: ["view"],
      project_manager: ["view", "create", "approve"],
      management: ["view", "approve"]
    };

    Object.entries(grants).forEach(([roleId, actions]) => {
      actions.forEach(action => {
        if (this.matrix[roleId]?.templates) {
          this.matrix[roleId].templates[action] = true;
        }
      });
    });

    // Admin already has all permissions from the default matrix.
    // Storekeeper intentionally receives no Templates access.

    this.save();

    localStorage.setItem(
      TEMPLATES_PERMISSION_MIGRATION,
      "complete"
    );
  }

  // Grants Management view access to Import / Export
  // for users who already have a saved permission matrix.
  migrateImportExportPermissions() {
    if (localStorage.getItem(IMPORT_EXPORT_PERMISSION_MIGRATION)) return;

    if (this.matrix.management?.["import-export"]) {
      this.matrix.management["import-export"].view = true;

      // Explicitly keep the remaining actions disabled.
      this.matrix.management["import-export"].create = false;
      this.matrix.management["import-export"].edit = false;
      this.matrix.management["import-export"].approve = false;
      this.matrix.management["import-export"].export = false;
    }

    // Admin already receives all permissions from the default matrix.
    // Other roles intentionally receive no default Import / Export access.

    this.save();

    localStorage.setItem(
      IMPORT_EXPORT_PERMISSION_MIGRATION,
      "complete"
    );
  }

  migrateAPApprovalPermissions() {
    if (localStorage.getItem(AP_APPROVAL_PERMISSION_MIGRATION)) return;

    if (this.matrix.management?.["accounts-payable"]) {
      this.matrix.management["accounts-payable"].view = true;
      this.matrix.management["accounts-payable"].approve = true;
    }

    this.save();
    localStorage.setItem(AP_APPROVAL_PERMISSION_MIGRATION, "complete");
  }

  loadMatrix() {
    const defaults = createDefaultMatrix(this.roles);
    const saved = safeParse(localStorage.getItem(STORAGE_KEY), null);

    return mergeMatrix(saved, defaults);
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.matrix));

    window.dispatchEvent(
      new CustomEvent("erp:permissions-updated")
    );

    return true;
  }

  setRole(roleId) {
    this.currentRole = roleId;
    return this;
  }

  getRoles() {
    return [...this.roles];
  }

  getRoleCount() {
    return this.roles.length;
  }

  getRole(roleId) {
    return this.roles.find(role => role.id === roleId) || null;
  }

  getRoleLabel(roleId) {
    return this.getRole(roleId)?.label || roleId;
  }

  can(roleId, moduleId, action = "view") {
    if (!this.getRole(roleId)) return false;
    if (!ACTIONS.includes(action)) return false;

    return this.matrix?.[roleId]?.[moduleId]?.[action] === true;
  }

  canPage(roleId, moduleId) {
    return this.can(roleId, moduleId, "view");
  }

  canAny(roleId, moduleId, actions = []) {
    return actions.some(action => this.can(roleId, moduleId, action));
  }

  canAll(roleId, moduleId, actions = []) {
    return actions.every(action => this.can(roleId, moduleId, action));
  }

  getAllowedActions(roleId, moduleId) {
    return ACTIONS.filter(action => this.can(roleId, moduleId, action));
  }

  getAccessibleModules(roleId) {
    return PAGE_MODULES.filter(module =>
      this.can(roleId, module.id, "view")
    );
  }

  filterNavigation(roleId, navigation = []) {
    return navigation.filter(item =>
      this.can(roleId, item.permission || item.id, "view")
    );
  }

  setPermission(roleId, moduleId, action, allowed) {
    if (!this.matrix[roleId]) return false;
    if (!this.matrix[roleId][moduleId]) return false;
    if (!ACTIONS.includes(action)) return false;

    this.matrix[roleId][moduleId][action] = Boolean(allowed);
    return true;
  }

  updateRole(roleId, updates = {}) {
    const role = this.getRole(roleId);
    if (!role || roleId === "admin") return false;

    if (typeof updates.label === "string") {
      const label = updates.label.trim();
      if (!label) return false;
      role.label = label;
    }
    if (typeof updates.description === "string") {
      role.description = updates.description.trim();
    }

    const customRole = this.customRoles.find(item => item.id === roleId);
    if (customRole) {
      Object.assign(customRole, {
        label: role.label,
        description: role.description || ""
      });
      localStorage.setItem(CUSTOM_ROLES_KEY, JSON.stringify(this.customRoles));
    } else {
      this.roleOverrides[roleId] = {
        label: role.label,
        description: role.description || ""
      };
      localStorage.setItem(ROLE_OVERRIDES_KEY, JSON.stringify(this.roleOverrides));
    }

    return true;
  }

  addRole(role) {
    if (!role?.id || !role?.label) return false;

    const newRole = {
      id: String(role.id).trim().toLowerCase().replace(/\s+/g, "_"),
      label: String(role.label).trim(),
      description: String(role.description || "").trim()
    };

    if (!newRole.id || this.getRole(newRole.id)) return false;

    this.customRoles.push(newRole);
    this.roles.push(newRole);
    this.matrix[newRole.id] = createEmptyMatrix([newRole])[newRole.id];

    localStorage.setItem(CUSTOM_ROLES_KEY, JSON.stringify(this.customRoles));
    this.save();

    return newRole;
  }

  getRoleSummary(roleId) {
    const modules = this.getAccessibleModules(roleId);

    return {
      roleId,
      roleLabel: this.getRoleLabel(roleId),
      accessibleModuleCount: modules.length,
      modules: modules.map(module => module.id)
    };
  }

  resetToDefaults() {
    this.matrix = createDefaultMatrix(this.roles);
    this.save();
  }

  getMatrix() {
    return structuredClone(this.matrix);
  }
}

export const permissions = new PermissionManager();

export const can = (roleId, moduleId, action = "view") =>
  permissions.can(roleId, moduleId, action);

export const canPage = (roleId, moduleId) =>
  permissions.canPage(roleId, moduleId);

export const canAction = (roleId, moduleId, action) =>
  permissions.can(roleId, moduleId, action);

export default permissions;
