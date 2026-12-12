import { auth } from "../assets/js/core/auth.js";
import { notifications } from "../assets/js/core/notifications.js";
import { PAGE_MODULES, permissions } from "../assets/js/core/permissions.js";
import { storage } from "../assets/js/core/storage.js";

const PROJECT_KEY = "estatepro_project_part_a_v1";
const INVENTORY_KEY = "estatepro_inventory_state_v2";
const FINANCE_PREFIX = "estatepro_phase5_";
const CRM_PREFIX = "erp_crm_";
const HR_PREFIX = "erp-hrms-";
const PROCUREMENT_PREFIX = "erp_proc_";
const WORKSPACE_PREFIX = "estatepro_workspace_";
const WORKFLOWS_KEY = "saas-approval-workflows";
const WIDGET_ACCESS = {
  sales: ["leads", "sales-bookings", "land-sales"],
  finance: [
    "journal-entries", "accounts-payable", "accounts-receivable",
    "financial-log", "project-costing", "budgets", "financial-statements"
  ],
  hr: [
    "employees", "attendance", "leave", "payroll", "recruitment",
    "onboarding", "performance", "employee-self-service", "petty-cash",
    "meeting-rooms", "internal-chat"
  ],
<<<<<<< HEAD
  procurement: ["procurement", "vendors", "purchase-orders"],
  legal: ["legal-verification", "documents-review"],
<<<<<<< HEAD
  projects: ["projects", "project-setup", "milestones", "tasks", "daily-updates", "project-issues", "boq", "approval-gate"],
=======
  procurement: [
    "vendors",
    "catalog",
    "requisitions",
    "rfq",
    "comparison",
    "purchase-orders",
    "grn",
    "bills",
    "payment-requests",
    "vendor-ledger"
  ],
  legal: ["legal-verification", "documents-review"],
  projects: ["projects", "milestones"],
>>>>>>> 7249f9c (create real-estate inventory)
=======
  projects: ["projects", "milestones"],
>>>>>>> 579d5276f7fe2f396cb000b40a8043a61951e5bf
  inventory: ["inventory"],
  architect: ["architect"],
  approvals: ["approvals"]
};

const QUICK_ACTIONS = [
  ["Create Employee", "employees", "create", "HR"],
  ["Add Lead", "leads", "create", "Sales"],
<<<<<<< HEAD
  ["Create Purchase Requisition", "procurement", "create", "Procurement"],
=======
  ["Create Purchase Requisition", "requisitions", "create", "Procurement"],
>>>>>>> 7249f9c (create real-estate inventory)
  ["Create Journal Entry", "journal-entries", "create", "Accounts"],
  ["Add Project", "projects", "create", "Projects"],
  ["Upload Drawing", "architect", "create", "Architect"],
  ["Create Booking", "sales-bookings", "create", "Sales"],
  ["Record Customer Receipt", "accounts-receivable", "create", "Accounts"],
  ["Generate Report", "reports", "view", "Reports"]
];

const ICONS = {
  chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-5 5"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2m2-12a3 3 0 0 1 0 6m1 2a5 5 0 0 1 3 4v1"/>',
  sales: '<path d="M3 12h18M5 12l2-8h10l2 8M7 12v8h10v-8"/>',
  finance: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/>',
  procurement: '<path d="M3 4h2l2 12h11l3-9H6M9 20h.01M17 20h.01"/>',
  project: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4V2h8v2M8 10h8M8 14h5"/>',
  inventory: '<path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7M12 11v10"/>',
  document: '<path d="M6 3h8l4 4v14H6zM14 3v5h5M9 13h6m-6 4h6"/>',
  legal: '<path d="M12 3 4 7v5c0 5 3.5 8 8 9 4.5-1 8-4 8-9V7l-8-4Z"/><path d="m8 12 2.5 2.5L16 9"/>',
  approval: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  bell: '<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 1m-16 10 2 1a7 7 0 0 0 12.5-3"/>',
  export: '<path d="M12 3v12m-5-5 5 5 5-5M5 17v4h14v-4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>'
};

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.chart}</svg>`;
const canView = (roleId, moduleId) => permissions.can(roleId, moduleId, "view");
const canAction = (roleId, moduleId, action) => permissions.can(roleId, moduleId, action);
const canAny = (roleId, moduleIds, action = "view") =>
  moduleIds.some(moduleId => canAction(roleId, moduleId, action));
const todayISO = () => new Date().toISOString().slice(0, 10);
const dateOffset = (date, days) => {
  const result = new Date(`${date}T00:00:00`);
  result.setDate(result.getDate() + days);
  return result.toISOString().slice(0, 10);
};
const formatMoney = value => `৳${Number(value || 0).toLocaleString("en-BD", {
  maximumFractionDigits: 0
})}`;
const numberValue = value => Number.isFinite(Number(value)) ? Number(value) : 0;

function readArray(key, errors) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return [];
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) throw new Error("Expected an array.");
    return value;
  } catch (error) {
    console.error(`Dashboard could not read "${key}":`, error);
    errors.push(key);
    return [];
  }
}

function readObject(key, errors) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Expected an object.");
    }
    return value;
  } catch (error) {
    console.error(`Dashboard could not read "${key}":`, error);
    errors.push(key);
    return null;
  }
}

function readVaultDocuments(errors) {
  try {
    return storage.getAll("vault_documents").filter(item => !item.is_deleted);
  } catch (error) {
    console.error("Dashboard could not read Vault documents:", error);
    errors.push("vault_documents");
    return [];
  }
}

function getProjectState(rawState, errors) {
  if (!rawState) return {
    projects: [], milestones: [], tasks: [], risks: [], siteUpdates: [], parcels: []
  };
  const collections = ["projects", "milestones", "tasks", "risks", "siteUpdates", "parcels"];
  const invalid = collections.filter(key =>
    rawState[key] !== undefined && !Array.isArray(rawState[key])
  );
  if (invalid.length) {
    console.error(`Dashboard project data has invalid collections: ${invalid.join(", ")}`);
    errors?.push(PROJECT_KEY);
    return { projects: [], milestones: [], tasks: [], risks: [], siteUpdates: [], parcels: [] };
  }
  const nameById = new Map((rawState.projects || []).map(project => [project.id, project.name]));
  const projectRecords = key => (rawState[key] || []).map(record => ({
    ...record,
    project: record.project || nameById.get(record.projectId) || record.projectId || "",
    dashboardDate: record.date || record.createdAt || record.created_at ||
      (key === "tasks" ? record.dueDate : "") ||
      (key === "milestones" ? record.plannedDate : "") ||
      (key === "risks" ? record.dueDate : "")
  }));
  return {
    projects: (rawState.projects || []).map(project => ({
      ...project,
      project: project.name,
      projectId: project.id
    })),
    milestones: projectRecords("milestones"),
    tasks: projectRecords("tasks"),
    risks: projectRecords("risks"),
    siteUpdates: projectRecords("siteUpdates"),
    parcels: projectRecords("parcels")
  };
}

function readDashboardData(roleId, user, errors) {
  const data = {};
  const has = moduleId => canView(roleId, moduleId);
  const any = (...moduleIds) => canAny(roleId, moduleIds);

  if (any("leads", "sales-bookings", "land-sales")) {
    data.sales = {
      leads: has("leads") ? readArray(`${CRM_PREFIX}leads`, errors) : [],
      pipeline: has("leads") ? readArray(`${CRM_PREFIX}lead_pipeline`, errors) : [],
      bookings: has("sales-bookings")
        ? readArray(`${WORKSPACE_PREFIX}sales-bookings`, errors)
        : [],
      parcels: has("land-sales")
        ? getProjectState(readObject(PROJECT_KEY, errors), errors).parcels
        : []
    };
  }

  if (any(...WIDGET_ACCESS.finance)) {
    const readFinance = name => readArray(`${FINANCE_PREFIX}${name}`, errors);
    data.finance = {
      log: has("financial-log") || has("financial-statements")
        ? readFinance("financial_log") : [],
      ap: has("accounts-payable") ? readFinance("ap") : [],
      ar: has("accounts-receivable") ? readFinance("ar") : [],
      costs: has("project-costing") ? readFinance("costs") : [],
      journals: has("journal-entries") ? readFinance("journals") : [],
      vouchers: has("accounts-payable") ? readFinance("payment_vouchers") : []
    };
  }

  if (any(...WIDGET_ACCESS.hr)) {
    const readHR = name => readArray(`${HR_PREFIX}${name}`, errors);
    data.hr = {
      employees: has("employees") ? readHR("employees") : [],
      attendance: has("attendance") ? readHR("attendance") : [],
      leave: has("leave") ? readHR("leave_requests") : [],
      payroll: has("payroll") ? readHR("payroll") : [],
      pettyCash: has("petty-cash") ? readHR("petty_cash") : [],
      recruitment: has("recruitment") ? readHR("recruitment") : [],
      onboarding: has("onboarding") ? readHR("onboarding") : [],
      performance: has("performance") ? readHR("performance_reviews") : [],
      ess: has("employee-self-service") ? readHR("ess_requests") : [],
      meetings: has("meeting-rooms") ? readHR("meeting_rooms") : [],
      notices: has("internal-chat") ? readHR("notices") : []
    };
  }

<<<<<<< HEAD
  if (any(...WIDGET_ACCESS.procurement)) {
    const readProcurement = name => readArray(`${PROCUREMENT_PREFIX}${name}`, errors);
    data.procurement = {
      vendors: has("vendors") ? readProcurement("vendors") : [],
      requisitions: has("procurement") ? readProcurement("requisitions") : [],
      orders: has("purchase-orders") ? readProcurement("purchase_orders") : [],
      bills: has("procurement") ? readProcurement("bills") : [],
      payments: has("procurement") ? readProcurement("payment_requests") : []
    };
  }

=======

  if (any(...WIDGET_ACCESS.procurement)) {
    const readProcurement = name =>
      readArray(`${PROCUREMENT_PREFIX}${name}`, errors);

    data.procurement = {
      vendors: has("vendors")
        ? readProcurement("vendors")
        : [],

      catalog: has("catalog")
        ? readProcurement("catalog")
        : [],

      requisitions: has("requisitions")
        ? readProcurement("requisitions")
        : [],

      rfqs: has("rfq")
        ? readProcurement("rfqs")
        : [],

      comparisons: has("comparison")
        ? readProcurement("rfqs").filter(item =>
          item.selected === "Yes" &&
          ["Pending Approval", "Approved", "Rejected"].includes(item.selectionStatus)
        )
        : [],

      orders: has("purchase-orders")
        ? readProcurement("purchase_orders")
        : [],

      grns: has("grn")
        ? readProcurement("grns")
        : [],

      bills: has("bills")
        ? readProcurement("bills")
        : [],

      payments: has("payment-requests")
        ? readProcurement("payment_requests")
        : [],

      ledger: has("vendor-ledger")
        ? readProcurement("vendor_ledger")
        : []
    };
  }


>>>>>>> 7249f9c (create real-estate inventory)
  if (any(...WIDGET_ACCESS.legal)) {
    data.legal = has("legal-verification")
      ? readArray("erp_legal_listings", errors)
      : [];
  }

<<<<<<< HEAD
<<<<<<< HEAD
  if (any(...WIDGET_ACCESS.projects) || has("land-sales") || has("project-land-sales")) {
    const projectState = getProjectState(readObject(PROJECT_KEY, errors), errors);
    data.projects = {
      projects: any("projects", "project-setup", "milestones", "approval-gate", "project-reports") ? projectState.projects : [],
      milestones: any("milestones", "approval-gate", "projects") ? projectState.milestones : [],
      tasks: any("tasks", "projects") ? projectState.tasks : [],
      risks: any("project-issues", "projects") ? projectState.risks : [],
      siteUpdates: any("daily-updates", "projects") ? projectState.siteUpdates : [],
      parcels: has("land-sales") || has("project-land-sales") ? projectState.parcels : []
=======
  if (any(...WIDGET_ACCESS.projects) || has("land-sales")) {
    const projectState = getProjectState(readObject(PROJECT_KEY, errors), errors);
    data.projects = {
=======
  if (any(...WIDGET_ACCESS.projects) || has("land-sales")) {
    const projectState = getProjectState(readObject(PROJECT_KEY, errors), errors);
    data.projects = {
>>>>>>> 579d5276f7fe2f396cb000b40a8043a61951e5bf
      projects: has("projects") ? projectState.projects : [],
      milestones: has("milestones") ? projectState.milestones : [],
      tasks: has("projects") ? projectState.tasks : [],
      risks: has("projects") ? projectState.risks : [],
      siteUpdates: has("projects") ? projectState.siteUpdates : [],
      parcels: has("land-sales") ? projectState.parcels : []
<<<<<<< HEAD
>>>>>>> 7249f9c (create real-estate inventory)
=======
>>>>>>> 579d5276f7fe2f396cb000b40a8043a61951e5bf
    };
  }

  if (has("inventory")) {
    const inventory = readObject(INVENTORY_KEY, errors) || {};
    const stores = Array.isArray(inventory.stores) ? inventory.stores : [];
    const projectByStore = new Map(stores.map(store => [store.id, store.project]));
    data.inventory = {
      items: (inventory.items || []).map(item => ({
        ...item,
        project: [...new Set((item.lots || [])
          .map(lot => projectByStore.get(lot.storeId))
          .filter(Boolean))].join(", ")
      })),
      stores,
      issues: (inventory.issues || []).map(issue => ({
        ...issue,
        project: issue.project || projectByStore.get(issue.storeId) || ""
      })),
      movements: inventory.movements || []
    };
  }

  if (has("architect")) {
    data.architect = readVaultDocuments(errors)
      .filter(item => item.architectManaged);
  }

  if (has("audit")) {
    try {
      data.audit = storage.getAuditLogs(100);
    } catch (error) {
      console.error("Dashboard could not read the shared audit trail:", error);
      errors.push("audit_logs");
      data.audit = [];
    }
  }

  if (has("notifications")) {
    data.notifications = notifications.getAll({ limit: 20 });
  }

  const canReview = Object.entries(WIDGET_ACCESS)
    .some(([widgetId, moduleIds]) =>
      widgetId !== "approvals" && canAny(roleId, moduleIds, "approve")
    );
  if (has("approvals") || canReview) {
    data.workflows = readArray(WORKFLOWS_KEY, errors);
  }

  if (has("branches")) {
    data.branches = readArray("saas-branches", errors);
  }

  if (has("team")) {
    data.team = readArray("saas-team", errors);
  }

  const canViewCompanies = has("team");
  if (canViewCompanies) {
    try {
      data.companies = storage.getCollection("companies");
    } catch (error) {
      console.error("Dashboard could not read company records:", error);
      errors.push("companies");
      data.companies = [];
    }
  }

  data.roleId = roleId;
  data.user = user;
  return data;
}

function dateValue(record) {
  const fields = [
    "dashboardDate", "date", "createdAt", "created_at", "submittedAt", "bookingDate",
    "billDate", "issueDate", "updatedAt", "publishedAt", "receivedDate",
    "requiredBy", "scheduledAt", "from", "month"
  ];
  for (const field of fields) {
    const value = record?.[field];
    if (!value) continue;
    const raw = String(value);
    const date = field === "month" && /^\d{4}-\d{2}$/.test(raw)
      ? `${raw}-01`
      : raw.slice(0, 10);
    if (!Number.isNaN(new Date(`${date}T00:00:00`).getTime())) return date;
  }
  return "";
}

function getProjectAliases(data) {
  const aliases = {
    projects: new Map(),
    branches: new Map(),
    companies: new Map()
  };
  (data.projects?.projects || []).forEach(project => {
    if (project.id && project.name) aliases.projects.set(String(project.id), String(project.name));
    if (project.code && project.name) aliases.projects.set(String(project.code), String(project.name));
  });
  (data.branches || []).forEach(branch => {
    if (branch.id && branch.name) aliases.branches.set(String(branch.id), String(branch.name));
  });
  (data.companies || []).forEach(company => {
    const name = company.name || company.company_name;
    const id = company.id || company.company_id;
    if (id && name) aliases.companies.set(String(id), String(name));
  });
  return aliases;
}

function getDimension(record, fields) {
  for (const field of fields) {
    if (record?.[field] !== undefined && record[field] !== null && record[field] !== "") {
      return String(record[field]);
    }
  }
  return "";
}

function matchesFilter(record, filters, aliases, previousRange) {
  const project = getDimension(record, ["project", "projectName", "projectId"]);
  if (filters.project && project) {
    const selectedName = aliases.projects.get(filters.project) || filters.project;
    const projectNames = project.split(",")
      .map(value => value.trim())
      .map(value => aliases.projects.get(value) || value);
    if (!projectNames.includes(selectedName) && !projectNames.includes(filters.project)) return false;
  }

  const branch = getDimension(record, ["branch", "branchName", "branchId", "branch_id"]);
  if (filters.branch && branch) {
    const branchName = aliases.branches.get(branch) || branch;
    const selectedName = aliases.branches.get(filters.branch) || filters.branch;
    if (branchName !== selectedName && branch !== filters.branch) return false;
  }
  const company = getDimension(record, ["company", "companyName", "companyId", "company_id"]);
  if (filters.company && company) {
    const companyName = aliases.companies.get(company) || company;
    const selectedName = aliases.companies.get(filters.company) || filters.company;
    if (companyName !== selectedName && company !== filters.company) return false;
  }

  const range = previousRange || filters;
  const recordDate = dateValue(record);
  if (recordDate && range.from && recordDate < range.from) return false;
  if (recordDate && range.to && recordDate > range.to) return false;
  return true;
}

function filterData(data, filters, aliases, previousRange = null) {
  const filtered = {};
  Object.entries(data).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      const referenceCollections = ["workflows", "branches", "companies", "team"];
      filtered[key] = referenceCollections.includes(key)
        ? value
        : value.filter(record => matchesFilter(record, filters, aliases, previousRange));
    } else if (key === "inventory" && value && typeof value === "object") {
      const currentScope = { ...filters, from: "", to: "" };
      filtered[key] = {
        ...value,
        items: (value.items || []).filter(record =>
          matchesFilter(record, currentScope, aliases)
        ),
        stores: value.stores || [],
        issues: (value.issues || []).filter(record =>
          matchesFilter(record, filters, aliases, previousRange)
        ),
        movements: (value.movements || []).filter(record =>
          matchesFilter(record, filters, aliases, previousRange)
        )
      };
    } else if (value && typeof value === "object" && key !== "user") {
      filtered[key] = filterData(value, filters, aliases, previousRange);
    } else {
      filtered[key] = value;
    }
  });
  return filtered;
}

function previousRange(filters) {
  if (!filters.from || !filters.to) return null;
  const days = Math.max(
    1,
    Math.round((new Date(`${filters.to}T00:00:00`) - new Date(`${filters.from}T00:00:00`)) / 86400000) + 1
  );
  return { from: dateOffset(filters.from, -days), to: dateOffset(filters.from, -1) };
}

function valuesForStatus(rows) {
  return rows.map(record => ({
    label: record.status || record.stage || record.reviewStatus || "Unspecified",
    value: 1
  }));
}

function countStatus(rows, expression) {
  return rows.filter(record => expression.test(String(
    record.status || record.stage || record.reviewStatus || ""
  ))).length;
}

function sum(rows, field) {
  return rows.reduce((total, record) => total + numberValue(record[field]), 0);
}

function metric(label, current, previous, moduleId, kind = "count") {
  return { label, current, previous, moduleId, kind };
}

function displayMetric(value, kind) {
  if (kind === "money") return formatMoney(value);
  if (kind === "percent") return `${Math.round(numberValue(value))}%`;
  return Number(value || 0).toLocaleString("en-BD");
}

function renderMetricCard(item, roleId) {
  const currentLabel = displayMetric(item.current, item.kind);
  const hasComparison = item.previous !== null && item.previous !== undefined;
  const difference = numberValue(item.current) - numberValue(item.previous);
  const tone = difference > 0 ? "up" : difference < 0 ? "down" : "flat";
  const trend = !hasComparison
    ? "Previous-period comparison unavailable"
    : `${difference > 0 ? "+" : ""}${displayMetric(difference, item.kind)} vs previous period`;
  const tag = hasComparison
    ? `<small class="dash-kpi-trend ${tone}">${difference > 0 ? "↑" : difference < 0 ? "↓" : "→"} ${escapeHTML(trend)}</small>`
    : '<small class="dash-kpi-trend flat">No comparison for this date range</small>';
  const markup = `
    <button class="dash-kpi" type="button" data-open-module="${escapeHTML(item.moduleId)}"
      aria-label="${escapeHTML(`${item.label}: ${currentLabel}. Open ${moduleTitle(item.moduleId)}.`)}">
      <span class="dash-kpi-label">${escapeHTML(item.label)}</span>
      <strong>${escapeHTML(currentLabel)}</strong>
      ${tag}
    </button>
  `;
  return canView(roleId, item.moduleId) ? markup : "";
}

function moduleTitle(moduleId) {
  return PAGE_MODULES.find(module => module.id === moduleId)?.label || moduleId;
}

function renderBars(title, rows) {
  const counts = new Map();
  valuesForStatus(rows).forEach(item => {
    counts.set(item.label, (counts.get(item.label) || 0) + item.value);
  });
  const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!entries.length) return `<div class="dash-chart-empty">No records for this filter.</div>`;
  const max = Math.max(1, ...entries.map(([, value]) => value));
  return `
    <div class="dash-chart-title">${escapeHTML(title)}</div>
    <div class="dash-bars">
      ${entries.map(([label, value], index) => `
        <div class="dash-bar-row">
          <div class="dash-bar-label"><span>${escapeHTML(label)}</span><b>${value}</b></div>
          <div class="dash-bar-track"><i class="dash-bar-fill shade-${index % 5}" style="width:${Math.max(3, value / max * 100)}%"></i></div>
        </div>
      `).join("")}
    </div>
  `;
}

function renderDonut(title, rows) {
  const counts = new Map();
  valuesForStatus(rows).forEach(item => {
    counts.set(item.label, (counts.get(item.label) || 0) + item.value);
  });
  const entries = [...counts.entries()].slice(0, 6);
  const total = entries.reduce((value, [, count]) => value + count, 0);
  if (!total) return `<div class="dash-chart-title">${escapeHTML(title)}</div><div class="dash-chart-empty">No records for this filter.</div>`;
  const palette = ["#E04B2B", "#F16C52", "#F6B17A", "#C94124", "#9A3412", "#EAE4E0"];
  let end = 0;
  const slices = entries.map(([, value], index) => {
    const start = end;
    end += value / total * 360;
    return `${palette[index]} ${start}deg ${end}deg`;
  });
  return `
    <div class="dash-chart-title">${escapeHTML(title)}</div>
    <div class="dash-donut-layout">
      <div class="dash-donut" role="img" aria-label="${total} records by status" style="background:conic-gradient(${slices.join(",")})">
        <span>${total}<small>records</small></span>
      </div>
      <ul class="dash-legend">
        ${entries.map(([label, value], index) => `
          <li><i style="background:${palette[index]}"></i><span>${escapeHTML(label)}</span><b>${value}</b></li>
        `).join("")}
      </ul>
    </div>
  `;
}

function renderComparisonChart(title, current, previous, kind = "count") {
  const max = Math.max(1, numberValue(current), numberValue(previous));
  return `
    <div class="dash-chart-title">${escapeHTML(title)}</div>
    <div class="dash-comparison">
      <div><span>Selected period</span><b>${escapeHTML(displayMetric(current, kind))}</b><i style="width:${Math.max(2, numberValue(current) / max * 100)}%"></i></div>
      <div><span>Previous period</span><b>${escapeHTML(displayMetric(previous, kind))}</b><i class="previous" style="width:${Math.max(2, numberValue(previous) / max * 100)}%"></i></div>
    </div>
  `;
}

function renderProgressList(title, rows, labelField = "name", valueField = "progress") {
  const entries = rows.slice(0, 5);
  if (!entries.length) return `<div class="dash-chart-title">${escapeHTML(title)}</div><div class="dash-chart-empty">No records for this filter.</div>`;
  return `
    <div class="dash-chart-title">${escapeHTML(title)}</div>
    <div class="dash-progress-list">
      ${entries.map(row => {
<<<<<<< HEAD
        const value = Math.max(0, Math.min(100, numberValue(row[valueField])));
        return `<div class="dash-progress-row"><div><span>${escapeHTML(row[labelField] || row.title || "Project")}</span><b>${value}%</b></div><i><span style="width:${value}%"></span></i></div>`;
      }).join("")}
=======
    const value = Math.max(0, Math.min(100, numberValue(row[valueField])));
    return `<div class="dash-progress-row"><div><span>${escapeHTML(row[labelField] || row.title || "Project")}</span><b>${value}%</b></div><i><span style="width:${value}%"></span></i></div>`;
  }).join("")}
>>>>>>> 7249f9c (create real-estate inventory)
    </div>
  `;
}

function renderLineChart(title, rows) {
  const counts = new Map();
  rows.forEach(row => {
    const date = dateValue(row);
    if (date) counts.set(date, (counts.get(date) || 0) + 1);
  });
  const points = [...counts.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-7);
  if (points.length < 2) return renderBars(title, rows);
  const max = Math.max(1, ...points.map(([, value]) => value));
  const coords = points.map(([, value], index) => {
    const x = 10 + index * 80 / (points.length - 1);
    const y = 44 - value / max * 36;
    return `${x},${y}`;
  }).join(" ");
  return `
    <div class="dash-chart-title">${escapeHTML(title)}</div>
    <svg class="dash-line-chart" viewBox="0 0 100 54" role="img" aria-label="Attendance activity over time">
      <path d="M5 46H95M5 28H95M5 10H95" class="dash-chart-gridline"/>
      <polyline points="${coords}" class="dash-line"/>
      ${points.map(([date, value], index) => {
<<<<<<< HEAD
        const x = 10 + index * 80 / (points.length - 1);
        const y = 44 - value / max * 36;
        return `<circle cx="${x}" cy="${y}" r="1.8" class="dash-line-point"><title>${escapeHTML(date)}: ${value}</title></circle>`;
      }).join("")}
=======
    const x = 10 + index * 80 / (points.length - 1);
    const y = 44 - value / max * 36;
    return `<circle cx="${x}" cy="${y}" r="1.8" class="dash-line-point"><title>${escapeHTML(date)}: ${value}</title></circle>`;
  }).join("")}
>>>>>>> 7249f9c (create real-estate inventory)
    </svg>
    <div class="dash-line-labels">${points.map(([date]) => `<span>${escapeHTML(date.slice(5))}</span>`).join("")}</div>
  `;
}

function buildWidgets(current, previous, roleId, filters) {
  const widgets = [];
  const has = moduleId => canView(roleId, moduleId);

  if (current.sales && canAny(roleId, WIDGET_ACCESS.sales)) {
    const leads = current.sales.leads || [];
    const priorLeads = previous?.sales?.leads || [];
    const pipeline = current.sales.pipeline || [];
    const bookings = current.sales.bookings || [];
    const priorBookings = previous?.sales?.bookings || [];
    const bookedValue = rows => sum(rows.filter(row => !/cancel/i.test(row.status)), "price");
    const target = has("sales-bookings") ? "sales-bookings" : has("leads") ? "leads" : "land-sales";
    widgets.push({
      id: "sales", title: "Sales Overview", icon: "sales",
      subtitle: "Lead pipeline, bookings and parcel progress.",
      metrics: [
        metric("Leads", leads.length, priorLeads.length, has("leads") ? "leads" : target),
        metric("Booked value", bookedValue(bookings), bookedValue(priorBookings), has("sales-bookings") ? "sales-bookings" : target, "money")
      ],
      chart: renderDonut("Lead pipeline", pipeline.length ? pipeline : leads)
    });
  }

  if (current.finance && canAny(roleId, WIDGET_ACCESS.finance)) {
    const logs = current.finance.log || [];
    const priorLogs = previous?.finance?.log || [];
    const hasLogAccess = has("financial-log") || has("financial-statements");
    const accountType = account => {
      if (/payable|deferred revenue|customer advances|loan|liabilit|tax payable/i.test(account)) return "liability";
      if (/revenue|income|sales/i.test(account)) return "income";
      if (/expense|cost|salary|wage|rent|depreciation/i.test(account)) return "expense";
      return "other";
    };
    const totalByType = (rows, type) => rows.reduce((total, row) =>
      accountType(String(row.account || "")) === type
        ? total + numberValue(row.credit) - numberValue(row.debit)
        : total, 0);
    const receivable = rows => sum(rows.filter(row => !/paid|settled|closed/i.test(row.status)), "balance");
    const payables = rows => sum(rows.filter(row => !/paid|settled|closed/i.test(row.status)), "balance");
    const route = has("financial-statements") ? "financial-statements" :
      has("financial-log") ? "financial-log" :
        has("accounts-receivable") ? "accounts-receivable" : "accounts-payable";
    const revenue = totalByType(logs, "income");
    const priorRevenue = totalByType(priorLogs, "income");
    const overdue = (current.finance.ap || []).filter(row =>
      row.dueDate && row.dueDate < todayISO() && numberValue(row.balance) > 0
    );
    const financeMetrics = [];
    if (hasLogAccess) financeMetrics.push(metric("Recognized income", revenue, priorRevenue, route, "money"));
    if (has("accounts-receivable")) {
      financeMetrics.push(metric("Open receivables", receivable(current.finance.ar || []), receivable(previous?.finance?.ar || []), "accounts-receivable", "money"));
    }
    if (has("accounts-payable")) {
      financeMetrics.push(metric("Overdue payables", payables(overdue), payables((previous?.finance?.ap || []).filter(row => row.dueDate && row.dueDate < todayISO())), "accounts-payable", "money"));
    }
    const chart = hasLogAccess
      ? renderComparisonChart("Income and project costs", revenue, totalByType(logs, "expense"), "money")
      : has("accounts-receivable")
        ? renderBars("Receivable status", current.finance.ar || [])
        : renderBars("Payable status", current.finance.ap || []);
    widgets.push({
      id: "finance", title: "Finance Overview", icon: "finance",
      subtitle: "Posted income, receivables and payable obligations.",
      metrics: financeMetrics,
      chart
    });
  }

  if (current.hr && canAny(roleId, WIDGET_ACCESS.hr)) {
    const employees = current.hr.employees || [];
    const attendance = current.hr.attendance || [];
    const leaves = current.hr.leave || [];
    const payroll = current.hr.payroll || [];
    const pettyCash = current.hr.pettyCash || [];
    const recruitment = current.hr.recruitment || [];
    const onboarding = current.hr.onboarding || [];
    const performance = current.hr.performance || [];
    const ess = current.hr.ess || [];
    const meetings = current.hr.meetings || [];
    const notices = current.hr.notices || [];
    const active = rows => rows.filter(row => /active/i.test(row.status || "")).length;
    const pending = rows => countStatus(rows, /pending|submitted|in review/i);
    const hrMetrics = [];
    if (has("employees")) hrMetrics.push(metric("Active employees", active(employees), active(previous?.hr?.employees || []), "employees"));
    if (has("leave")) hrMetrics.push(metric("Pending leave requests", pending(leaves), pending(previous?.hr?.leave || []), "leave"));
    if (has("attendance")) hrMetrics.push(metric("Attendance records", attendance.length, previous?.hr?.attendance?.length ?? null, "attendance"));
    if (has("payroll")) hrMetrics.push(metric("Payroll records", payroll.length, previous?.hr?.payroll?.length ?? null, "payroll"));
    if (has("petty-cash")) hrMetrics.push(metric("Pending petty cash", pending(pettyCash), pending(previous?.hr?.pettyCash || []), "petty-cash"));
    if (has("recruitment")) hrMetrics.push(metric("Open candidates", recruitment.filter(row => !/hired|rejected/i.test(row.stage || "")).length, null, "recruitment"));
    if (has("onboarding")) hrMetrics.push(metric("Active onboarding", onboarding.filter(row => !/complete/i.test(row.status || "")).length, null, "onboarding"));
    if (has("performance")) hrMetrics.push(metric("Reviews in progress", pending(performance), null, "performance"));
    if (has("employee-self-service")) hrMetrics.push(metric("Open employee requests", pending(ess), null, "employee-self-service"));
    if (has("meeting-rooms")) hrMetrics.push(metric("Upcoming room bookings", meetings.filter(row => row.date >= todayISO() && !/cancel/i.test(row.status || "")).length, null, "meeting-rooms"));
    if (has("internal-chat")) hrMetrics.push(metric("Published notices", countStatus(notices, /published/i), null, "internal-chat"));
    const chartRows = has("attendance") ? attendance : has("leave") ? leaves : has("payroll") ? payroll : pettyCash;
    const chartTitle = has("attendance") ? "Attendance trend" : has("leave") ? "Leave request status" : has("payroll") ? "Payroll status" : "Petty cash status";
    widgets.push({
      id: "hr", title: "HR Overview", icon: "people",
      subtitle: "Workforce, attendance and people requests.",
      metrics: hrMetrics,
      chart: has("attendance")
        ? renderLineChart(chartTitle, chartRows)
        : renderBars(chartTitle, chartRows)
    });
  }

<<<<<<< HEAD
  if (current.procurement && canAny(roleId, WIDGET_ACCESS.procurement)) {
    const procurement = current.procurement;
    const requisitions = procurement.requisitions || [];
    const orders = procurement.orders || [];
    const pending = rows => countStatus(rows, /pending approval|pending review|submitted/i);
    const route = has("procurement") ? "procurement" : has("purchase-orders") ? "purchase-orders" : "vendors";
    widgets.push({
      id: "procurement", title: "Procurement Overview", icon: "procurement",
      subtitle: "Requisitions, purchase orders and vendor obligations.",
      metrics: [
        ...(has("procurement") ? [metric("Pending requisitions", pending(requisitions), pending(previous?.procurement?.requisitions || []), route)] : []),
        ...(has("purchase-orders") ? [metric("Open purchase orders", orders.filter(row => !/closed|cancelled|received/i.test(row.status || "")).length, (previous?.procurement?.orders || []).filter(row => !/closed|cancelled|received/i.test(row.status || "")).length, "purchase-orders")] : []),
        ...(has("vendors") ? [metric("Vendors", (procurement.vendors || []).filter(row => !/inactive/i.test(row.status || "")).length, (previous?.procurement?.vendors || []).filter(row => !/inactive/i.test(row.status || "")).length, "vendors")] : [])
      ],
      chart: renderBars("Purchase order status", orders)
    });
  }

=======
  
if (current.procurement && canAny(roleId, WIDGET_ACCESS.procurement)) {
  const procurement = current.procurement;

  const requisitions = procurement.requisitions || [];
  const orders = procurement.orders || [];
  const vendors = procurement.vendors || [];
  const rfqs = procurement.rfqs || [];
  const comparisons = procurement.comparisons || [];
  const grns = procurement.grns || [];
  const bills = procurement.bills || [];
  const payments = procurement.payments || [];

  const pending = rows =>
    countStatus(rows, /pending approval|pending review|submitted/i);

  const openOrders = orders.filter(row =>
    !/closed|cancelled|received/i.test(row.status || "")
  );

  const unpaidBills = bills.filter(row =>
    !/paid|settled|cancelled/i.test(row.status || "")
  );

  const pendingPayments = payments.filter(row =>
    /pending|submitted|awaiting/i.test(row.status || "")
  );

  const route = has("requisitions")
    ? "requisitions"
    : has("purchase-orders")
      ? "purchase-orders"
      : has("vendors")
        ? "vendors"
        : "grn";

  const metrics = [];

  if (has("vendors")) {
    metrics.push(
      metric(
        "Active vendors",
        vendors.filter(row => !/inactive/i.test(row.status || "")).length,
        null,
        "vendors"
      )
    );
  }

  if (has("requisitions")) {
    metrics.push(
      metric(
        "Pending requisitions",
        pending(requisitions),
        pending(previous?.procurement?.requisitions || []),
        "requisitions"
      )
    );
  }

  if (has("rfq")) {
    metrics.push(
      metric(
        "Open RFQs",
        rfqs.filter(row =>
          !/closed|cancelled|completed/i.test(row.status || "")
        ).length,
        null,
        "rfq"
      )
    );
  }

  if (has("comparison")) {
    metrics.push(
      metric(
        "Pending comparisons",
        pending(comparisons),
        null,
        "comparison"
      )
    );
  }

  if (has("purchase-orders")) {
    metrics.push(
      metric(
        "Open purchase orders",
        openOrders.length,
        (previous?.procurement?.orders || []).filter(row =>
          !/closed|cancelled|received/i.test(row.status || "")
        ).length,
        "purchase-orders"
      )
    );
  }

  if (has("grn")) {
    metrics.push(
      metric(
        "Pending GRN",
        pending(grns),
        null,
        "grn"
      )
    );
  }

  if (has("bills")) {
    metrics.push(
      metric(
        "Unpaid vendor bills",
        unpaidBills.length,
        null,
        "bills"
      )
    );
  }

  if (has("payment-requests")) {
    metrics.push(
      metric(
        "Pending payment requests",
        pendingPayments.length,
        null,
        "payment-requests"
      )
    );
  }

  if (has("purchase-orders")) {
    metrics.push(
      metric(
        "Purchase order value",
        orders.reduce((total, row) => total + numberValue(row.amount), 0),
        null,
        "purchase-orders",
        "money"
      )
    );
  }

  if (has("bills")) {
    metrics.push(
      metric(
        "Approved vendor spend",
        bills.filter(row => /approved|payment requested|paid/i.test(row.status || ""))
          .reduce((total, row) => total + numberValue(row.netPayable), 0),
        null,
        "bills",
        "money"
      )
    );
  }

  if (has("payment-requests")) {
    metrics.push(
      metric(
        "Payments completed",
        payments.filter(row => /paid/i.test(row.status || ""))
          .reduce((total, row) => total + numberValue(row.amount), 0),
        null,
        "payment-requests",
        "money"
      )
    );
  }

  widgets.push({
    id: "procurement",
    title: "Procurement Overview",
    icon: "procurement",
    subtitle: "Vendor, requisition, purchasing and payment activities.",
    metrics,
    chart: has("purchase-orders")
      ? renderBars("Purchase order status", orders)
      : has("requisitions")
        ? renderBars("Requisition status", requisitions)
        : has("grn")
          ? renderBars("Goods receipt status", grns)
          : renderBars("Vendor bill status", bills)
  });
}


>>>>>>> 7249f9c (create real-estate inventory)
  if (current.legal && canAny(roleId, WIDGET_ACCESS.legal)) {
    const listings = current.legal;
    const target = has("legal-verification") ? "legal-verification" : "documents-review";
    widgets.push({
      id: "legal", title: "Legal Overview", icon: "legal",
      subtitle: "Listing checks and document verification.",
      metrics: [
        metric("Listings under review", countStatus(listings, /pending|review|submitted/i), countStatus(previous?.legal || [], /pending|review|submitted/i), target),
        metric("Approved listings", countStatus(listings, /approved|verified|complete/i), countStatus(previous?.legal || [], /approved|verified|complete/i), target)
      ],
      chart: renderDonut("Legal review status", listings)
    });
  }

  if (current.projects && canAny(roleId, WIDGET_ACCESS.projects)) {
    const projects = current.projects.projects || [];
    const milestones = current.projects.milestones || [];
    const tasks = current.projects.tasks || [];
    const avgProgress = milestones.length
      ? milestones.reduce((total, row) => total + numberValue(row.progress), 0) / milestones.length
      : 0;
    const overdue = tasks.filter(task =>
      task.dueDate && task.dueDate < todayISO() && !/complete|closed/i.test(task.status || "")
    );
<<<<<<< HEAD
<<<<<<< HEAD
    const gatePending = milestones.filter(item => item.progress >= 100 && item.status !== "Completed");
    const gateTarget = has("approval-gate") ? "approval-gate" : "milestones";
    const taskTarget = has("tasks") ? "tasks" : has("projects") ? "projects" : "milestones";
=======
>>>>>>> 7249f9c (create real-estate inventory)
=======
>>>>>>> 579d5276f7fe2f396cb000b40a8043a61951e5bf
    widgets.push({
      id: "projects", title: "Project Overview", icon: "project",
      subtitle: "Construction milestones, delivery and schedule risks.",
      metrics: [
        metric("Active projects", projects.filter(row => /progress|active/i.test(row.status || "")).length, (previous?.projects?.projects || []).filter(row => /progress|active/i.test(row.status || "")).length, has("projects") ? "projects" : "milestones"),
        metric("Average milestone progress", avgProgress, previous?.projects?.milestones?.length ? previous.projects.milestones.reduce((total, row) => total + numberValue(row.progress), 0) / previous.projects.milestones.length : null, has("milestones") ? "milestones" : "projects", "percent"),
<<<<<<< HEAD
<<<<<<< HEAD
        metric("Approval gate queue", gatePending.length, null, gateTarget),
        metric("Overdue work orders", overdue.length, (previous?.projects?.tasks || []).filter(task => task.dueDate && task.dueDate < todayISO() && !/complete|closed/i.test(task.status || "")).length, taskTarget)
=======
        metric("Overdue work orders", overdue.length, (previous?.projects?.tasks || []).filter(task => task.dueDate && task.dueDate < todayISO() && !/complete|closed/i.test(task.status || "")).length, has("projects") ? "projects" : "milestones")
>>>>>>> 7249f9c (create real-estate inventory)
=======
        metric("Overdue work orders", overdue.length, (previous?.projects?.tasks || []).filter(task => task.dueDate && task.dueDate < todayISO() && !/complete|closed/i.test(task.status || "")).length, has("projects") ? "projects" : "milestones")
>>>>>>> 579d5276f7fe2f396cb000b40a8043a61951e5bf
      ],
      chart: renderProgressList("Milestone completion", milestones)
    });
  }

  if (current.inventory && has("inventory")) {
    const items = current.inventory.items || [];
    const lowStock = items.filter(item => {
      const quantity = (item.lots || []).reduce((total, lot) => total + numberValue(lot.quantity), 0);
      return quantity <= numberValue(item.reorderLevel);
    });
    const issues = current.inventory.issues || [];
    widgets.push({
      id: "inventory", title: "Inventory Overview", icon: "inventory",
      subtitle: "Store balances, reorder risk and material issues.",
      metrics: [
        metric("Tracked items", items.length, null, "inventory"),
        metric("Below reorder level", lowStock.length, null, "inventory"),
        metric("Pending material issues", countStatus(issues, /pending/i), null, "inventory")
      ],
      chart: renderBars("Material issue status", issues)
    });
  }

  if (current.architect && has("architect")) {
    const docs = current.architect;
    widgets.push({
      id: "architect", title: "Architect Overview", icon: "document",
      subtitle: "Vault drawings, specifications and release readiness.",
      metrics: [
        metric("Design records", docs.length, previous?.architect?.length ?? null, "architect"),
        metric("Awaiting approval", docs.filter(row => !/released to site|changes requested/i.test(row.status || "")).length, (previous?.architect || []).filter(row => !/released to site|changes requested/i.test(row.status || "")).length, "architect"),
        metric("Change requests", countStatus(docs, /changes requested/i), countStatus(previous?.architect || [], /changes requested/i), "architect")
      ],
      chart: renderDonut("Design release status", docs)
    });
  }

  const approvals = current.approvals || [];
  if (approvals.visible) {
    const priorApprovals = previous?.approvals || [];
    widgets.push({
      id: "approvals", title: "Approval Overview", icon: "approval",
      subtitle: "Assigned items from workflows or owning module status.",
      metrics: [
        metric("Assigned pending approvals", approvals.items.length, priorApprovals.items?.length ?? null, approvals.route),
        metric("Overdue approvals", approvals.items.filter(item => item.ageDays > 2).length, null, approvals.route)
      ],
      chart: renderBars("Assigned approvals by type", approvals.items.map(item => ({ status: item.type })))
    });
  }

  return widgets;
}

function collectApprovals(data, roleId, user, dateRange) {
  const workflows = data.workflows || [];
  const sources = [];
  const add = (moduleId, label, rows) => {
    if (canView(roleId, moduleId) && Array.isArray(rows)) {
      sources.push({ moduleId, label, rows });
    }
  };
  add("journal-entries", "Journal entry", data.finance?.journals);
  add("accounts-payable", "Payment voucher", data.finance?.vouchers);
<<<<<<< HEAD
  add("procurement", "Purchase requisition", data.procurement?.requisitions);
  add("purchase-orders", "Purchase order", data.procurement?.orders);
  add("procurement", "Vendor bill", data.procurement?.bills);
  add("procurement", "Payment request", data.procurement?.payments);
=======
  add("requisitions", "Purchase requisition", data.procurement?.requisitions);
  add("purchase-orders", "Purchase order", data.procurement?.orders);
  add("bills", "Vendor bill", data.procurement?.bills);
  add("payment-requests", "Payment request", data.procurement?.payments);
  add("comparison", "Quotation comparison", data.procurement?.comparisons);
>>>>>>> 7249f9c (create real-estate inventory)
  add("architect", "Drawing / specification", data.architect);
  add("leave", "Leave request", data.hr?.leave);
  add("payroll", "Payroll", data.hr?.payroll);
  add("legal-verification", "Legal verification", data.legal);
<<<<<<< HEAD
<<<<<<< HEAD
  add(canView(roleId, "approval-gate") ? "approval-gate" : "milestones", "Project milestone", data.projects?.milestones);
=======
  add("milestones", "Project milestone", data.projects?.milestones);
>>>>>>> 7249f9c (create real-estate inventory)
=======
  add("milestones", "Project milestone", data.projects?.milestones);
>>>>>>> 579d5276f7fe2f396cb000b40a8043a61951e5bf

  const currentUserId = String(user?.id || user?.userId || "");
  const currentName = String(user?.name || "").toLowerCase();
  const currentRoleLabel = permissions.getRoleLabel(roleId).toLowerCase();
  const assigned = [];
  sources.forEach(source => source.rows.forEach(record => {
    const status = String(record.status || "");
    if (!/pending|awaiting|submitted|under review/i.test(status)) return;
    const awaitingRole = status.match(/^awaiting\s+(.+?)\s+approval$/i)?.[1]?.trim().toLowerCase();
    const workflow = workflows.find(item => item.id === record.workflowId);
    const level = workflow?.status === "Active"
      ? workflow.levels?.[numberValue(record.approvalLevel)]
      : null;
    const explicitRole = String(
      record.assignedRoleId || record.approverRoleId || record.currentApproverRole || ""
    ).toLowerCase();
    const explicitUserId = String(
      record.assignedUserId || record.approverUserId || record.assignedToId || ""
    );
    const explicitUser = String(
      record.assignedTo || record.currentApprover || record.approver || ""
    ).toLowerCase();
<<<<<<< HEAD
<<<<<<< HEAD
    const isMilestoneGate = source.label === "Project milestone";
    const matchesMilestoneRole = isMilestoneGate && (
      roleId === "admin" ||
      (awaitingRole === "engineer" && ["engineer", "civil_engineer", "site_engineer"].includes(roleId)) ||
      (awaitingRole === "project manager" && roleId === "project_manager") ||
      (awaitingRole === "management" && roleId === "management")
    );
    const assignedToRole = Boolean(level?.roleId && (level.roleId === roleId || roleId === "admin")) ||
      explicitRole === roleId || awaitingRole === currentRoleLabel || matchesMilestoneRole;
    const assignedToUser = Boolean(currentUserId && explicitUserId === currentUserId) ||
      Boolean(currentName && explicitUser === currentName);
    if (!assignedToRole && !assignedToUser) return;
    const canApproveSource = canAction(roleId, source.moduleId, "approve") ||
      (isMilestoneGate && canAction(roleId, "milestones", "approve"));
    if (!canApproveSource && !canView(roleId, source.moduleId)) return;
=======
    const assignedToRole = Boolean(level?.roleId && level.roleId === roleId) ||
      explicitRole === roleId || awaitingRole === currentRoleLabel;
    const assignedToUser = Boolean(currentUserId && explicitUserId === currentUserId) ||
      Boolean(currentName && explicitUser === currentName);
    if (!assignedToRole && !assignedToUser) return;
    if (!canAction(roleId, source.moduleId, "approve") && !canView(roleId, source.moduleId)) return;
>>>>>>> 7249f9c (create real-estate inventory)
=======
    const assignedToRole = Boolean(level?.roleId && level.roleId === roleId) ||
      explicitRole === roleId || awaitingRole === currentRoleLabel;
    const assignedToUser = Boolean(currentUserId && explicitUserId === currentUserId) ||
      Boolean(currentName && explicitUser === currentName);
    if (!assignedToRole && !assignedToUser) return;
    if (!canAction(roleId, source.moduleId, "approve") && !canView(roleId, source.moduleId)) return;
>>>>>>> 579d5276f7fe2f396cb000b40a8043a61951e5bf

    const submittedAt = record.submittedAt || record.createdAt || record.created_at || record.date;
    const approvalDate = dateValue({ submittedAt });
    if (approvalDate && dateRange?.from && approvalDate < dateRange.from) return;
    if (approvalDate && dateRange?.to && approvalDate > dateRange.to) return;
    const submittedDate = submittedAt ? new Date(submittedAt) : null;
    const ageDays = submittedDate && !Number.isNaN(submittedDate.getTime())
      ? Math.max(0, Math.floor((Date.now() - submittedDate.getTime()) / 86400000))
      : 0;
    assigned.push({
      id: record.id || record.reference || `${source.label}-${assigned.length}`,
      type: record.transactionType || workflow?.transactionType || source.label,
      moduleId: source.moduleId,
<<<<<<< HEAD
<<<<<<< HEAD
      requester: record.requester || record.requestedBy || record.submittedBy || record.createdByName || record.createdBy || record.owner || "—",
=======
      requester: record.requester || record.requestedBy || record.submittedBy || record.createdByName || record.createdBy || "—",
>>>>>>> 7249f9c (create real-estate inventory)
=======
      requester: record.requester || record.requestedBy || record.submittedBy || record.createdByName || record.createdBy || "—",
>>>>>>> 579d5276f7fe2f396cb000b40a8043a61951e5bf
      reference: record.reference || record.invoiceNo || record.prNo || record.poNo || record.voucherNo || record.name || record.id || "—",
      submittedAt: submittedAt || "",
      ageDays,
      level: level?.name || record.approvalLevelName || status,
<<<<<<< HEAD
<<<<<<< HEAD
      canApprove: canApproveSource
=======
      canApprove: canAction(roleId, source.moduleId, "approve")
>>>>>>> 7249f9c (create real-estate inventory)
=======
      canApprove: canAction(roleId, source.moduleId, "approve")
>>>>>>> 579d5276f7fe2f396cb000b40a8043a61951e5bf
    });
  }));
  return assigned.sort((a, b) => b.ageDays - a.ageDays);
}

function buildApprovalData(data, roleId, user, dateRange) {
  const allowedModules = Object.entries(WIDGET_ACCESS)
    .filter(([id]) => id !== "approvals")
    .flatMap(([, modules]) => modules)
    .filter(moduleId => canAction(roleId, moduleId, "approve"));
  const visible = canView(roleId, "approvals") || allowedModules.length > 0;
  if (!visible) return { visible: false, items: [], route: "approvals" };
  const items = collectApprovals(data, roleId, user, dateRange);
  const route = items.find(item => item.canApprove)?.moduleId ||
    allowedModules[0] || "approvals";
  return { visible, items, route };
}

function collectProjectOptions(data) {
  const values = new Set();
  (data.projects?.projects || []).forEach(project => {
    if (project.name) values.add(String(project.name));
  });
  const add = rows => (rows || []).forEach(row => {
    const project = row.project || row.projectName;
    if (project) values.add(String(project));
  });
  add(data.sales?.bookings);
  add(data.sales?.pipeline);
  add(data.sales?.parcels);
  add(data.finance?.log);
  add(data.finance?.costs);
  add(data.procurement?.requisitions);
  add(data.procurement?.orders);
  add(data.projects?.milestones);
  add(data.inventory?.stores);
  return [...values].sort((a, b) => a.localeCompare(b));
}

function buildAlerts(data) {
  const alerts = [];
  (data.inventory?.items || []).forEach(item => {
    const quantity = (item.lots || []).reduce((total, lot) => total + numberValue(lot.quantity), 0);
    if (quantity <= numberValue(item.reorderLevel)) {
      alerts.push({ label: "Low stock", detail: `${item.name || item.code} is at or below reorder level.`, moduleId: "inventory", tone: "warning" });
    }
  });
  (data.finance?.ap || []).forEach(bill => {
    if (bill.dueDate && bill.dueDate < todayISO() && numberValue(bill.balance) > 0) {
      alerts.push({ label: "Overdue vendor payment", detail: `${bill.vendor || "Vendor"} · ${bill.invoiceNo || bill.id || "Bill"}`, moduleId: canView(data.roleId, "accounts-payable") ? "accounts-payable" : "financial-statements", tone: "danger" });
    }
  });
  (data.projects?.tasks || []).forEach(task => {
    if (task.dueDate && task.dueDate < todayISO() && !/complete|closed/i.test(task.status || "")) {
<<<<<<< HEAD
<<<<<<< HEAD
      alerts.push({ label: "Overdue project task", detail: `${task.title || "Work order"} · ${task.project || "Project"}`, moduleId: canView(data.roleId, "tasks") ? "tasks" : canView(data.roleId, "projects") ? "projects" : "milestones", tone: "warning" });
=======
      alerts.push({ label: "Overdue project task", detail: `${task.title || "Work order"} · ${task.project || "Project"}`, moduleId: canView(data.roleId, "projects") ? "projects" : "milestones", tone: "warning" });
>>>>>>> 7249f9c (create real-estate inventory)
=======
      alerts.push({ label: "Overdue project task", detail: `${task.title || "Work order"} · ${task.project || "Project"}`, moduleId: canView(data.roleId, "projects") ? "projects" : "milestones", tone: "warning" });
>>>>>>> 579d5276f7fe2f396cb000b40a8043a61951e5bf
    }
  });
  (data.architect || []).filter(item => /changes requested/i.test(item.status || "")).forEach(item => {
    alerts.push({ label: "Drawing revision requested", detail: `${item.name || "Design document"} · ${item.project || "Project"}`, moduleId: "architect", tone: "warning" });
  });
  (data.hr?.attendance || []).filter(item =>
    item.date === todayISO() && /absent/i.test(item.status || "")
  ).forEach(item => {
    alerts.push({ label: "Attendance alert", detail: `${item.employee || "Employee"} marked absent today.`, moduleId: "attendance", tone: "warning" });
  });
  (data.legal || []).filter(item => /document pending|missing document/i.test(item.status || "")).forEach(item => {
    alerts.push({ label: "Legal documents missing", detail: `${item.property || item.listing || item.name || "Listing"} needs documents.`, moduleId: "legal-verification", tone: "warning" });
  });
  return alerts;
}

function renderApprovalsPanel(items, roleId) {
  return `
    <section class="dash-panel dash-wide">
      <div class="dash-panel-heading">
        <div><h2>Pending Tasks & Approvals</h2><p>Only items assigned through active workflows, role status or explicit user assignment are shown.</p></div>
        <span class="dash-tag">${items.length} assigned</span>
      </div>
      ${items.length ? `
        <div class="dash-table-wrap"><table class="dash-table">
          <thead><tr><th>Approval type</th><th>Reference</th><th>Requester</th><th>Current level</th><th>Submitted</th><th>Pending</th><th>Action</th></tr></thead>
          <tbody>${items.slice(0, 8).map(item => `
            <tr>
              <td>${escapeHTML(item.type)}</td><td>${escapeHTML(item.reference)}</td>
              <td>${escapeHTML(item.requester)}</td><td>${escapeHTML(item.level)}</td>
              <td>${escapeHTML(item.submittedAt ? new Date(item.submittedAt).toLocaleDateString("en-GB") : "—")}</td>
              <td>${item.ageDays} day${item.ageDays === 1 ? "" : "s"}</td>
              <td><button class="dash-link-button" type="button" data-open-module="${escapeHTML(item.moduleId)}">${item.canApprove ? "Review" : "View"} ${icon("arrow")}</button></td>
            </tr>`).join("")}</tbody>
        </table></div>
      ` : '<div class="dash-empty-inline">No approvals assigned to you in the selected period.</div>'}
    </section>
  `;
}

function renderActivityPanel(logs, team = []) {
  const memberNames = new Map(team.flatMap(member => [
    [String(member.id || ""), member.name],
    [String(member.userId || ""), member.name],
    [String(member.email || ""), member.name]
  ]).filter(([id, name]) => id && name));
  return `
    <section class="dash-panel">
      <div class="dash-panel-heading"><div><h2>Recent Activities</h2><p>Shared audit trail · latest activity</p></div><span class="dash-tag">${logs.length} recent</span></div>
      ${logs.length ? `<ul class="dash-activity-list">${logs.slice(0, 6).map(item => `
        <li><span class="dash-activity-icon">${icon("approval")}</span><div><strong>${escapeHTML(memberNames.get(String(item.user_id || "")) || item.user_id || "User")} · ${escapeHTML(item.action || "Activity")}</strong><small>${escapeHTML(item.collection || "ERP")} · ${escapeHTML(item.record_id || "—")}</small></div><time>${escapeHTML(item.created_at ? new Date(item.created_at).toLocaleString("en-GB") : "—")}</time></li>
      `).join("")}</ul>` : '<div class="dash-empty-inline">No recent activities are available.</div>'}
    </section>
  `;
}

function renderAlertsPanel(data, alerts) {
  const items = [
    ...(data.notifications || []).map(item => ({
      id: item.id,
      label: item.title,
      detail: item.message,
      moduleId: item.module,
      tone: item.type || "info",
      createdAt: item.createdAt,
      notification: true
    })),
    ...alerts.map(item => ({ ...item, notification: false }))
  ].slice(0, 8);
  return `
    <section class="dash-panel">
      <div class="dash-panel-heading"><div><h2>Notifications & Alerts</h2><p>Shared notification service and live module alerts</p></div><span class="dash-tag">${items.length} items</span></div>
      ${items.length ? `<ul class="dash-alert-list">${items.map(item => `
        <li class="tone-${escapeHTML(item.tone)}">
          <span class="dash-alert-dot"></span>
          <button type="button" class="dash-alert-content" ${item.notification ? `data-notification-id="${escapeHTML(item.id)}"` : `data-open-module="${escapeHTML(item.moduleId)}"`}>
            <strong>${escapeHTML(item.label)}</strong><small>${escapeHTML(item.detail)}</small>
          </button>
          ${item.createdAt ? `<time>${escapeHTML(new Date(item.createdAt).toLocaleDateString("en-GB"))}</time>` : ""}
        </li>`).join("")}</ul>` : '<div class="dash-empty-inline">No notifications or active alerts.</div>'}
    </section>
  `;
}

function renderWidget(widget) {
  return `
    <section class="dash-panel dash-widget" data-widget="${escapeHTML(widget.id)}">
      <div class="dash-panel-heading">
        <div class="dash-widget-title"><span class="dash-widget-icon">${icon(widget.icon)}</span><div><h2>${escapeHTML(widget.title)}</h2><p>${escapeHTML(widget.subtitle)}</p></div></div>
        <span class="dash-tag">LIVE DATA</span>
      </div>
      <div class="dash-widget-chart">${widget.chart}</div>
    </section>
  `;
}

function renderQuickActions(roleId) {
  const actions = QUICK_ACTIONS.filter(([, moduleId, action]) =>
    action === "view" ? canView(roleId, moduleId) : canAction(roleId, moduleId, action)
  );
  if (!actions.length) return "";
  return `
    <section class="dash-panel dash-quick-actions">
      <div class="dash-panel-heading"><div><h2>Quick Actions</h2><p>Shortcuts shown only when your current permissions allow the action.</p></div></div>
      <div class="dash-action-grid">${actions.map(([label, moduleId, action, group]) => `
        <button type="button" class="dash-action" data-open-module="${escapeHTML(moduleId)}">
          <span class="dash-action-icon">${icon(action === "view" ? "chart" : moduleId === "accounts-receivable" || moduleId === "journal-entries" ? "finance" : moduleId === "procurement" ? "procurement" : moduleId === "projects" ? "project" : moduleId === "architect" ? "document" : "people")}</span>
          <span><strong>${escapeHTML(label)}</strong><small>${escapeHTML(group)}</small></span>${icon("arrow")}
        </button>
      `).join("")}</div>
    </section>
  `;
}

function buildExportRows(widgets, filters) {
  return widgets.flatMap(widget => widget.metrics.map(item => ({
    widget: widget.title,
    metric: item.label,
    value: displayMetric(item.current, item.kind),
    previousPeriod: item.previous === null || item.previous === undefined
      ? "Not available"
      : displayMetric(item.previous, item.kind),
    dateFrom: filters.from || "All",
    dateTo: filters.to || "All"
  })));
}

function downloadCSV(rows) {
  if (!rows.length) return;
  const columns = Object.keys(rows[0]);
  const csv = [
    columns.join(","),
    ...rows.map(row => columns.map(key =>
      `"${String(row[key] ?? "").replace(/"/g, '""')}"`
    ).join(","))
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "estatepro-dashboard-summary.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function initDashboardModule(container, roleId, suppliedUser = {}) {
  const root = typeof container === "string" ? document.querySelector(container) : container;
  const user = suppliedUser?.id ? suppliedUser : auth.getUser();
  const actualRole = user?.roleId || user?.role || roleId;
  if (!root) throw new Error("Dashboard mount container was not found.");
  if (!user || !actualRole) throw new Error("A signed-in user and assigned role are required to load the dashboard.");
  if (!canView(actualRole, "dashboard")) {
    root.innerHTML = '<section class="dash-access-error"><h1>Dashboard access restricted</h1><p>Your current permissions do not allow access to the Dashboard.</p></section>';
    return;
  }

  const state = {
    filters: {
      from: dateOffset(todayISO(), -29),
      to: todayISO(),
      project: "",
      branch: "",
      company: ""
    },
    exportRows: []
  };
  let lastDataErrors = [];

  function render() {
    lastDataErrors = [];
    const data = readDashboardData(actualRole, user, lastDataErrors);
    const aliases = getProjectAliases(data);
    const current = filterData(data, state.filters, aliases);
    const priorRange = previousRange(state.filters);
    const previous = priorRange
      ? filterData(data, state.filters, aliases, priorRange)
      : null;
    const projectOptions = collectProjectOptions(data);
    const branches = data.branches || [];
    const companies = data.companies || [];
    const approvalScope = filterData(data, { ...state.filters, from: "", to: "" }, aliases);
    const approvals = buildApprovalData(approvalScope, actualRole, user, state.filters);
    current.approvals = approvals;
    if (previous) previous.approvals = buildApprovalData(approvalScope, actualRole, user, priorRange);
    const widgets = buildWidgets(current, previous, actualRole, state.filters);
    const approvalItems = approvals.items;
    const alerts = buildAlerts(current);
    const hasAudit = canView(actualRole, "audit");
    const auditRows = hasAudit ? (current.audit || []) : [];
    const hasNotifications = canView(actualRole, "notifications");
    const dateText = new Date().toLocaleDateString("en-BD", {
      weekday: "long", day: "2-digit", month: "long", year: "numeric"
    });
    const showBranchFilter = canView(actualRole, "branches") && branches.length > 0;
    const showCompanyFilter = (canView(actualRole, "team") || canView(actualRole, "branches")) && companies.length > 1;
    const allMetrics = widgets.flatMap(widget => widget.metrics.slice(0, 2));
    state.exportRows = buildExportRows(widgets, state.filters);

    root.innerHTML = `
      <section class="dashboard-page">
        <header class="dash-header">
          <div class="dash-welcome">
            <span class="dash-eyebrow">ESTATEPRO / WORKSPACE DASHBOARD</span>
            <h1>Welcome back, ${escapeHTML(user.name || "ERP User")}</h1>
            <p>Your dashboard is personalized from your assigned role and current permissions.</p>
          </div>
          <div class="dash-header-actions">
            <time class="dash-date">${escapeHTML(dateText)}</time>
          </div>
        </header>

        <section class="dash-toolbar" aria-label="Dashboard filters">
          <label><span>Date from</span><input type="date" data-filter="from" value="${escapeHTML(state.filters.from)}"></label>
          <label><span>Date to</span><input type="date" data-filter="to" value="${escapeHTML(state.filters.to)}"></label>
          ${projectOptions.length > 1 ? `<label><span>Project</span><select data-filter="project"><option value="">All projects</option>${projectOptions.map(value => `<option value="${escapeHTML(value)}" ${state.filters.project === value ? "selected" : ""}>${escapeHTML(value)}</option>`).join("")}</select></label>` : ""}
          ${showBranchFilter ? `<label><span>Branch</span><select data-filter="branch"><option value="">All branches</option>${branches.map(branch => `<option value="${escapeHTML(branch.id || branch.name)}" ${state.filters.branch === (branch.id || branch.name) ? "selected" : ""}>${escapeHTML(branch.name || branch.id)}</option>`).join("")}</select></label>` : ""}
          ${showCompanyFilter ? `<label><span>Company</span><select data-filter="company"><option value="">All companies</option>${companies.map(company => `<option value="${escapeHTML(company.id || company.company_id || company.name)}" ${state.filters.company === (company.id || company.company_id || company.name) ? "selected" : ""}>${escapeHTML(company.name || company.company_name || company.id)}</option>`).join("")}</select></label>` : ""}
          <div class="dash-toolbar-actions">
            <button type="button" class="dash-button dash-button-light" data-refresh>${icon("refresh")}Refresh</button>
            ${canAction(actualRole, "reports", "export") ? `<button type="button" class="dash-button dash-button-primary" data-export>${icon("export")}Export summary</button>` : ""}
          </div>
          <small class="dash-filter-note">Date range applies to dated records; project and branch filters apply where module records include those fields.</small>
        </section>

        ${lastDataErrors.length ? `<div class="dash-data-warning" role="status">Some dashboard data could not be loaded: ${escapeHTML([...new Set(lastDataErrors)].join(", "))}. Check the browser console for details.</div>` : ""}

        ${allMetrics.length ? `<section class="dash-kpi-grid" aria-label="Permission-enabled key performance indicators">${allMetrics.map(item => renderMetricCard(item, actualRole)).join("")}</section>` : ""}

        ${widgets.length ? `<section class="dash-widget-grid" aria-label="Permission-enabled module widgets">${widgets.map(renderWidget).join("")}</section>` : `<section class="dash-panel dash-empty"><h2>No module widgets are currently available</h2><p>Grant view permission to a module to display its live dashboard summary here.</p></section>`}

        ${renderQuickActions(actualRole)}

        <section class="dash-lower-grid">
          ${approvals.visible ? renderApprovalsPanel(approvalItems, actualRole) : ""}
          ${hasAudit ? renderActivityPanel(auditRows, current.team || []) : ""}
          ${hasNotifications || alerts.length ? renderAlertsPanel(current, alerts) : ""}
        </section>
        <p class="dash-footnote">Dashboard summaries read browser-local ERP module records. They are not a production data service.</p>
      </section>
    `;
  }

  function handleChange(event) {
    const filter = event.target.dataset.filter;
    if (!filter) return;
    state.filters[filter] = event.target.value;
    if (filter === "from" && state.filters.to && state.filters.to < state.filters.from) {
      state.filters.to = state.filters.from;
    }
    if (filter === "to" && state.filters.from && state.filters.to < state.filters.from) {
      state.filters.from = state.filters.to;
    }
    render();
  }

  function handleClick(event) {
    const openModule = event.target.closest("[data-open-module]");
    if (openModule) {
      window.dispatchEvent(new CustomEvent("erp:navigate", {
        detail: { moduleId: openModule.dataset.openModule }
      }));
      return;
    }
    if (event.target.closest("[data-refresh]")) {
      render();
      return;
    }
    if (event.target.closest("[data-export]")) {
      if (!canAction(actualRole, "reports", "export")) return;
      downloadCSV(state.exportRows);
      return;
    }
    const notification = event.target.closest("[data-notification-id]");
    if (notification) {
      notifications.markAsRead(notification.dataset.notificationId);
      render();
    }
  }

  root.addEventListener("change", handleChange);
  root.addEventListener("click", handleClick);
  render();
  return () => {
    root.removeEventListener("change", handleChange);
    root.removeEventListener("click", handleClick);
  };
}

export default { init: initDashboardModule };
