
import { ROLES, ROLE_LABELS } from "../assets/js/core/permissions.js";

const STORAGE_KEY = "saas-approval-workflows";
const HISTORY_KEY = "saas-approval-history";
<<<<<<< HEAD
const SEED_WORKFLOWS_MARKER = "estatepro_approval_workflows_seed_v1";
=======
const PROCUREMENT_WORKFLOW_MIGRATION_KEY = "estatepro_procurement_approval_workflows_v4";
>>>>>>> 7249f9c (create real-estate inventory)

const FALLBACK_ROLES = [
  { id: "admin", label: "Admin" },
  { id: "hr", label: "HR" },
  { id: "sales", label: "Sales" },
  { id: "procurement", label: "Procurement" },
  { id: "accounts", label: "Accounts" },
  { id: "legal", label: "Legal" },
  { id: "architect", label: "Architect" },
<<<<<<< HEAD
  { id: "engineer", label: "Engineer" },
  { id: "civil_engineer", label: "Civil Engineer" },
  { id: "site_engineer", label: "Site Engineer" },
  { id: "project_manager", label: "Project Manager" },
  { id: "storekeeper", label: "Storekeeper" },
=======
  { id: "project_manager", label: "Project Manager" },
>>>>>>> 7249f9c (create real-estate inventory)
  { id: "management", label: "Management" }
];

const TRANSACTION_TYPES = [
  "Purchase Requisition",
  "Purchase Order",
<<<<<<< HEAD
=======
  "Quotation Comparison",
>>>>>>> 7249f9c (create real-estate inventory)
  "Vendor Bill",
  "Payment Request",
  "Leave Request",
  "Sales Discount",
  "Seller Listing",
  "Project Milestone",
  "Drawing / Specification",
  "Booking Cancellation",
  "Other"
];

const $ = (selector, root = document) => root.querySelector(selector);

const escapeHTML = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);

function readJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getRoles() {
  if (Array.isArray(ROLES)) {
    return ROLES.map((role) => {
      if (typeof role === "string") {
        return {
          id: role.toLowerCase().replace(/\s+/g, "_"),
          label: ROLE_LABELS?.[role] || role
        };
      }

      return {
        id: role.id || role.value || role.key || "",
        label: role.label || role.name || role.id || "Role"
      };
    }).filter((role) => role.id);
  }

  if (ROLES && typeof ROLES === "object") {
    return Object.entries(ROLES).map(([id, role]) => ({
      id,
      label:
        ROLE_LABELS?.[id] ||
        (typeof role === "string" ? role : role?.label || role?.name || id)
    }));
  }

  return FALLBACK_ROLES;
}

const ROLE_OPTIONS = getRoles().length ? getRoles() : FALLBACK_ROLES;

function createId() {
  return `approval_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function notify(message, type = "success") {
  if (window.Notification?.show) {
    window.Notification.show(message, type);
    return;
  }

  window.dispatchEvent(new CustomEvent("erp:notification", {
    detail: { message, type }
  }));
}

function logHistory(action, workflow) {
  const history = readJSON(HISTORY_KEY, []);
  history.unshift({
    id: createId(),
    action,
    workflowId: workflow.id,
    workflowName: workflow.name,
    date: new Date().toISOString(),
    actor: "System"
  });

  writeJSON(HISTORY_KEY, history.slice(0, 500));
}

function getSeedWorkflows() {
  const roleId = (name) =>
    ROLE_OPTIONS.find((role) => role.id === name)?.id || name;

  return [
    {
      id: "workflow_seller_listing",
      name: "Seller Listing Verification",
      transactionType: "Seller Listing",
      description: "Legal verification before a seller listing is published.",
      minAmount: "",
      maxAmount: "",
      project: "All Projects",
      budgetHead: "Not Applicable",
      status: "Active",
      levels: [
        { id: createId(), name: "Legal Verification", roleId: roleId("legal") },
        { id: createId(), name: "Compliance Review", roleId: roleId("management") },
        { id: createId(), name: "Management Approval", roleId: roleId("management") }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: "workflow_purchase_request",
      name: "Purchase Requisition Approval",
      transactionType: "Purchase Requisition",
      description: "Purchase request approval by amount and budget head.",
      minAmount: "",
      maxAmount: "",
      project: "All Projects",
      budgetHead: "All Budget Heads",
      status: "Active",
      levels: [
        { id: createId(), name: "Department Review", roleId: roleId("procurement") },
        { id: createId(), name: "Accounts Review", roleId: roleId("accounts") },
        { id: createId(), name: "Final Approval", roleId: roleId("management") }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
<<<<<<< HEAD
      id: "workflow_purchase_order",
      name: "Purchase Order Approval",
      transactionType: "Purchase Order",
      description: "Sequential Procurement → Accounts → Management approval for purchase orders.",
=======
      id: "workflow_purchase_order_management",
      name: "Purchase Order Management Approval",
      transactionType: "Purchase Order",
      description: "Purchase orders are submitted by Procurement for Management approval.",
>>>>>>> 7249f9c (create real-estate inventory)
      minAmount: "",
      maxAmount: "",
      project: "All Projects",
      budgetHead: "All Budget Heads",
      status: "Active",
      levels: [
<<<<<<< HEAD
        { id: createId(), name: "Procurement Review", roleId: roleId("procurement") },
        { id: createId(), name: "Accounts Verification", roleId: roleId("accounts") },
=======
>>>>>>> 7249f9c (create real-estate inventory)
        { id: createId(), name: "Management Approval", roleId: roleId("management") }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
<<<<<<< HEAD
      id: "workflow_vendor_bill",
      name: "Vendor Bill Approval",
      transactionType: "Vendor Bill",
      description: "Accounts → Management approval for vendor bills.",
      minAmount: "",
      maxAmount: "",
      project: "All Projects",
      budgetHead: "All Budget Heads",
      status: "Active",
      levels: [
        { id: createId(), name: "Accounts Verification", roleId: roleId("accounts") },
        { id: createId(), name: "Management Approval", roleId: roleId("management") }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: "workflow_payment_request",
      name: "Payment Request Approval",
      transactionType: "Payment Request",
      description: "Accounts → Management approval for payment requests.",
=======
      id: "workflow_payment_request_accounts",
      name: "Payment Request Accounts and Management Approval",
      transactionType: "Payment Request",
      description: "Accountant requests are reviewed by Accounts and approved by Management.",
>>>>>>> 7249f9c (create real-estate inventory)
      minAmount: "",
      maxAmount: "",
      project: "All Projects",
      budgetHead: "All Budget Heads",
      status: "Active",
      levels: [
        { id: createId(), name: "Accounts Review", roleId: roleId("accounts") },
        { id: createId(), name: "Management Approval", roleId: roleId("management") }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
<<<<<<< HEAD
=======
      id: "workflow_vendor_bill_accounts",
      name: "Vendor Bill Accounts Approval",
      transactionType: "Vendor Bill",
      description: "Procurement submits vendor bills to Accounts for review.",
      minAmount: "",
      maxAmount: "",
      project: "All Projects",
      budgetHead: "All Budget Heads",
      status: "Active",
      levels: [
        { id: createId(), name: "Accounts Review", roleId: roleId("accounts") }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: "workflow_quotation_comparison_management",
      name: "Quotation Comparison Management Approval",
      transactionType: "Quotation Comparison",
      description: "Procurement submits the selected quotation and its note to Management.",
      minAmount: "",
      maxAmount: "",
      project: "All Projects",
      budgetHead: "All Budget Heads",
      status: "Active",
      levels: [
        { id: createId(), name: "Management Approval", roleId: roleId("management") }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
>>>>>>> 7249f9c (create real-estate inventory)
      id: "workflow_leave",
      name: "Employee Leave Approval",
      transactionType: "Leave Request",
      description: "Leave request review and approval.",
      minAmount: "",
      maxAmount: "",
      project: "All Projects",
      budgetHead: "Not Applicable",
      status: "Active",
      levels: [
        { id: createId(), name: "HR Review", roleId: roleId("hr") },
        { id: createId(), name: "Management Approval", roleId: roleId("management") }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];
}

let workflows = readJSON(STORAGE_KEY, null);
if (!Array.isArray(workflows)) {
  workflows = getSeedWorkflows();
  writeJSON(STORAGE_KEY, workflows);
}
<<<<<<< HEAD
if (!localStorage.getItem(SEED_WORKFLOWS_MARKER)) {
  const seeds = getSeedWorkflows();
  let changed = false;
  seeds.forEach(seed => {
    if (!workflows.some(item => item.transactionType === seed.transactionType && item.status === "Active")) {
      workflows.push(seed);
      changed = true;
    }
  });
  if (changed) writeJSON(STORAGE_KEY, workflows);
  localStorage.setItem(SEED_WORKFLOWS_MARKER, "seeded");
}

=======

export function ensureProcurementApprovalWorkflows() {
  if (localStorage.getItem(PROCUREMENT_WORKFLOW_MIGRATION_KEY)) return;

  const defaults = getSeedWorkflows();
  const requiredTypes = [
    "Purchase Requisition",
    "Purchase Order",
    "Vendor Bill",
    "Payment Request",
    "Quotation Comparison"
  ];

  requiredTypes.forEach(transactionType => {
    if (workflows.some(workflow => workflow.transactionType === transactionType)) {
      return;
    }

    const workflow = defaults.find(item => item.transactionType === transactionType);
    if (workflow) workflows.push(workflow);
  });

  const defaultPaymentWorkflow = workflows.find(workflow =>
    workflow.id === "workflow_payment_request_accounts" &&
    workflow.transactionType === "Payment Request" &&
    workflow.name === "Payment Request Accounts Approval" &&
    workflow.levels?.length === 1 &&
    workflow.levels[0].roleId === "accounts" &&
    workflow.levels[0].name === "Accounts Approval"
  );
  if (defaultPaymentWorkflow) {
    defaultPaymentWorkflow.name = "Payment Request Accounts and Management Approval";
    defaultPaymentWorkflow.description =
      "Accountant requests are reviewed by Accounts and approved by Management.";
    defaultPaymentWorkflow.levels.push({
      id: createId(),
      name: "Management Approval",
      roleId: "management"
    });
    defaultPaymentWorkflow.updatedAt = new Date().toISOString();
  }

  writeJSON(STORAGE_KEY, workflows);
  localStorage.setItem(PROCUREMENT_WORKFLOW_MIGRATION_KEY, "complete");
}

ensureProcurementApprovalWorkflows();

>>>>>>> 7249f9c (create real-estate inventory)
export function getActiveApprovalWorkflow(transactionType) {
  const saved = readJSON(STORAGE_KEY, null);
  const configured = Array.isArray(saved) ? saved : workflows;
  return configured.find(workflow =>
    workflow.transactionType === transactionType &&
    workflow.status === "Active" &&
    Array.isArray(workflow.levels) &&
    workflow.levels.length > 0
  ) || null;
}

let rootElement = null;
let searchTerm = "";
let statusFilter = "All";
let typeFilter = "All";
let editingId = null;
let currentLevels = [];
let activeTab = "workflows";

function persist() {
  writeJSON(STORAGE_KEY, workflows);
}

function roleLabel(roleId) {
  return ROLE_OPTIONS.find((role) => role.id === roleId)?.label || roleId || "Not assigned";
}

function render() {
  if (!rootElement) return;

  const activeCount = workflows.filter((item) => item.status === "Active").length;
  const inactiveCount = workflows.length - activeCount;
  const totalLevels = workflows.reduce((sum, item) => sum + item.levels.length, 0);

  const filtered = workflows.filter((item) => {
    const matchesSearch =
      `${item.name} ${item.transactionType} ${item.description}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "All" || item.status === statusFilter;
    const matchesType = typeFilter === "All" || item.transactionType === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  rootElement.innerHTML = `
    <section class="approval-module">
      <div class="approval-page-header">
        <div>
          <div class="approval-eyebrow">ADMINISTRATION / WORKFLOW CONTROL</div>
          <h1>Approval Workflows</h1>
          <p>Configure reusable, multi-level approval chains for ERP transactions.</p>
        </div>
        <button class="approval-btn approval-btn-primary" data-action="add">
          <span class="approval-plus">＋</span> Create Workflow
        </button>
      </div>

      <div class="approval-stats">
        <article class="approval-stat-card">
          <span class="approval-stat-label">Total Workflows</span>
          <strong>${workflows.length}</strong>
          <span class="approval-stat-note">Configured approval chains</span>
        </article>
        <article class="approval-stat-card">
          <span class="approval-stat-label">Active Workflows</span>
          <strong>${activeCount}</strong>
          <span class="approval-stat-note">Available for configuration use</span>
        </article>
        <article class="approval-stat-card">
          <span class="approval-stat-label">Inactive Workflows</span>
          <strong>${inactiveCount}</strong>
          <span class="approval-stat-note">Not currently active</span>
        </article>
        <article class="approval-stat-card">
          <span class="approval-stat-label">Approval Levels</span>
          <strong>${totalLevels}</strong>
          <span class="approval-stat-note">Across all configured chains</span>
        </article>
      </div>

      <div class="approval-tabs">
        <button class="approval-tab ${activeTab === "workflows" ? "is-active" : ""}" data-tab="workflows">
          Workflow Builder
        </button>
        <button class="approval-tab ${activeTab === "history" ? "is-active" : ""}" data-tab="history">
          Configuration History
        </button>
      </div>

      ${
        activeTab === "workflows"
          ? `
            <div class="approval-toolbar">
              <div class="approval-search">
                <span>⌕</span>
                <input type="search" id="approval-search" placeholder="Search workflows..." value="${escapeHTML(searchTerm)}">
              </div>
              <select id="approval-type-filter" class="approval-select">
                <option value="All">All Transaction Types</option>
                ${TRANSACTION_TYPES.map((type) => `
                  <option value="${escapeHTML(type)}" ${typeFilter === type ? "selected" : ""}>
                    ${escapeHTML(type)}
                  </option>
                `).join("")}
              </select>
              <select id="approval-status-filter" class="approval-select">
                <option value="All" ${statusFilter === "All" ? "selected" : ""}>All Statuses</option>
                <option value="Active" ${statusFilter === "Active" ? "selected" : ""}>Active</option>
                <option value="Inactive" ${statusFilter === "Inactive" ? "selected" : ""}>Inactive</option>
              </select>
            </div>

            <div class="approval-table-card">
              <div class="approval-table-heading">
                <div>
                  <h3>Configured Workflows</h3>
                  <p>${filtered.length} workflow${filtered.length === 1 ? "" : "s"} found</p>
                </div>
              </div>
              <div class="approval-table-wrap">
                <table class="approval-table">
                  <thead>
                    <tr>
                      <th>Workflow Name</th>
                      <th>Transaction Type</th>
                      <th>Approval Chain</th>
                      <th>Conditions</th>
                      <th>Status</th>
                      <th>Updated</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${
                      filtered.length
                        ? filtered.map((item) => `
                          <tr>
                            <td>
                              <div class="approval-workflow-name">${escapeHTML(item.name)}</div>
                              <div class="approval-description">${escapeHTML(item.description || "No description")}</div>
                            </td>
                            <td>${escapeHTML(item.transactionType)}</td>
                            <td>
                              <div class="approval-chain">
                                ${item.levels.map((level, index) => `
<<<<<<< HEAD
                                  <span class="approval-chain-step">${index + 1}. ${escapeHTML(roleLabel(level.roleId))}</span>
=======
                                  <span class="approval-chain-step">
                                    <strong>${index + 1}. ${escapeHTML(level.name)}</strong>
                                    <small>${escapeHTML(roleLabel(level.roleId))}</small>
                                  </span>
>>>>>>> 7249f9c (create real-estate inventory)
                                `).join('<span class="approval-chain-arrow">→</span>')}
                              </div>
                              <span class="approval-muted">${item.levels.length} level${item.levels.length === 1 ? "" : "s"}</span>
                            </td>
                            <td>
                              <span class="approval-condition">${escapeHTML(item.project || "All Projects")}</span>
                              <span class="approval-muted">${escapeHTML(item.budgetHead || "All Budget Heads")}</span>
                              ${
                                item.minAmount !== "" || item.maxAmount !== ""
                                  ? `<span class="approval-muted">Amount: ${escapeHTML(item.minAmount || "0")} – ${escapeHTML(item.maxAmount || "No limit")}</span>`
                                  : ""
                              }
                            </td>
                            <td><span class="approval-status ${item.status === "Active" ? "is-active" : "is-inactive"}">${item.status}</span></td>
                            <td>${formatDate(item.updatedAt)}</td>
                            <td>
                              <div class="approval-actions">
                                <button class="approval-icon-btn" data-action="view" data-id="${item.id}" title="View">View</button>
                                <button class="approval-icon-btn" data-action="edit" data-id="${item.id}" title="Edit">Edit</button>
                                <button class="approval-icon-btn" data-action="toggle" data-id="${item.id}" title="Toggle status">${item.status === "Active" ? "Disable" : "Enable"}</button>
                                <button class="approval-icon-btn is-danger" data-action="delete" data-id="${item.id}" title="Delete">Delete</button>
                              </div>
                            </td>
                          </tr>
                        `).join("")
                        : `<tr><td colspan="7" class="approval-empty">No workflows found. Create your first approval workflow.</td></tr>`
                    }
                  </tbody>
                </table>
              </div>
            </div>
          `
          : renderHistory()
      }

      <div id="approval-modal-root"></div>
    </section>
    
  `;

  bindEvents();
}

function renderHistory() {
  const history = readJSON(HISTORY_KEY, []);

  return `
    <div class="approval-table-card">
      <div class="approval-table-heading">
        <div>
          <h3>Configuration History</h3>
          <p>Recent workflow configuration changes recorded in this browser</p>
        </div>
      </div>
      <div class="approval-table-wrap">
        <table class="approval-table">
          <thead>
            <tr><th>Action</th><th>Workflow</th><th>Actor</th><th>Date & Time</th></tr>
          </thead>
          <tbody>
            ${
              history.length
                ? history.map((item) => `
                  <tr>
                    <td><span class="approval-history-action">${escapeHTML(item.action)}</span></td>
                    <td>${escapeHTML(item.workflowName)}</td>
                    <td>${escapeHTML(item.actor)}</td>
                    <td>${new Date(item.date).toLocaleString()}</td>
                  </tr>
                `).join("")
                : `<tr><td colspan="4" class="approval-empty">No configuration history yet.</td></tr>`
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openForm(workflow = null, readOnly = false) {
  editingId = workflow?.id || null;
  currentLevels = workflow
    ? workflow.levels.map((level) => ({ ...level }))
    : [{ id: createId(), name: "Level 1", roleId: ROLE_OPTIONS[0]?.id || "admin" }];

  const modalRoot = $("#approval-modal-root", rootElement);
  if (!modalRoot) return;

  modalRoot.innerHTML = `
    <div class="approval-modal-backdrop" data-action="close-modal">
      <div class="approval-modal" role="dialog" aria-modal="true" aria-labelledby="approval-form-title">
        <div class="approval-modal-header">
          <div>
            <span class="approval-eyebrow">${readOnly ? "WORKFLOW DETAILS" : editingId ? "EDIT CONFIGURATION" : "NEW CONFIGURATION"}</span>
            <h2 id="approval-form-title">${readOnly ? "Workflow Details" : editingId ? "Edit Approval Workflow" : "Create Approval Workflow"}</h2>
          </div>
          <button type="button" class="approval-close" data-action="close-modal" aria-label="Close">×</button>
        </div>

        <form id="approval-form">
          <div class="approval-form-grid">
            <label class="approval-field approval-field-full">
              <span>Workflow Name <b>*</b></span>
              <input name="name" required maxlength="90" value="${escapeHTML(workflow?.name || "")}" placeholder="e.g. High Value Purchase Approval" ${readOnly ? "disabled" : ""}>
            </label>

            <label class="approval-field">
              <span>Transaction Type <b>*</b></span>
              <select name="transactionType" required ${readOnly ? "disabled" : ""}>
                ${TRANSACTION_TYPES.map((type) => `
                  <option value="${escapeHTML(type)}" ${workflow?.transactionType === type ? "selected" : ""}>${escapeHTML(type)}</option>
                `).join("")}
              </select>
            </label>

            <label class="approval-field">
              <span>Project</span>
              <input name="project" value="${escapeHTML(workflow?.project || "All Projects")}" placeholder="All Projects" ${readOnly ? "disabled" : ""}>
            </label>

            <label class="approval-field approval-field-full">
              <span>Description</span>
              <textarea name="description" rows="2" maxlength="240" placeholder="What does this workflow approve?" ${readOnly ? "disabled" : ""}>${escapeHTML(workflow?.description || "")}</textarea>
            </label>

            <label class="approval-field">
              <span>Minimum Amount</span>
              <input name="minAmount" type="number" min="0" step="0.01" value="${escapeHTML(workflow?.minAmount ?? "")}" placeholder="No minimum" ${readOnly ? "disabled" : ""}>
            </label>

            <label class="approval-field">
              <span>Maximum Amount</span>
              <input name="maxAmount" type="number" min="0" step="0.01" value="${escapeHTML(workflow?.maxAmount ?? "")}" placeholder="No limit" ${readOnly ? "disabled" : ""}>
            </label>

            <label class="approval-field approval-field-full">
              <span>Budget Head</span>
              <input name="budgetHead" value="${escapeHTML(workflow?.budgetHead || "All Budget Heads")}" placeholder="All Budget Heads" ${readOnly ? "disabled" : ""}>
            </label>
          </div>

          <div class="approval-level-header">
            <div>
              <h3>Sequential Approval Levels</h3>
              <p>Each level must be completed before the next level.</p>
            </div>
            ${readOnly ? "" : `<button type="button" class="approval-btn approval-btn-secondary" data-action="add-level">＋ Add Level</button>`}
          </div>

          <div id="approval-level-list" class="approval-level-list"></div>
<<<<<<< HEAD
=======
          <div class="approval-flow-preview-wrap">
            <span class="approval-eyebrow">UPDATED APPROVAL FLOW</span>
            <div id="approval-flow-preview" class="approval-flow-preview"></div>
          </div>
>>>>>>> 7249f9c (create real-estate inventory)

          <div class="approval-modal-footer">
            <button type="button" class="approval-btn approval-btn-secondary" data-action="close-modal">${readOnly ? "Close" : "Cancel"}</button>
            ${readOnly ? "" : `<button type="submit" class="approval-btn approval-btn-primary">${editingId ? "Save Changes" : "Create Workflow"}</button>`}
          </div>
        </form>
      </div>
    </div>
  `;

  renderLevels(readOnly);
<<<<<<< HEAD
=======
  renderFlowPreview();
>>>>>>> 7249f9c (create real-estate inventory)

  const form = $("#approval-form", modalRoot);
  if (!readOnly) {
    form.addEventListener("submit", saveWorkflow);
  }

<<<<<<< HEAD
=======
  modalRoot.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (button && button.dataset.action !== "remove-level") {
      handleAction(button);
    }
  });

>>>>>>> 7249f9c (create real-estate inventory)
  modalRoot.querySelector(".approval-modal-backdrop").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) closeForm();
  });
}

function renderLevels(readOnly = false) {
  const list = $("#approval-level-list", rootElement);
  if (!list) return;

  list.innerHTML = currentLevels.map((level, index) => `
    <div class="approval-level-row" data-level-id="${level.id}">
      <div class="approval-level-number">${index + 1}</div>
      <label class="approval-field">
        <span>Level Name</span>
        <input data-level-name="${level.id}" value="${escapeHTML(level.name)}" ${readOnly ? "disabled" : ""} placeholder="Approval level name">
      </label>
      <label class="approval-field">
        <span>Approver Role</span>
        <select data-level-role="${level.id}" ${readOnly ? "disabled" : ""}>
          ${ROLE_OPTIONS.map((role) => `
            <option value="${escapeHTML(role.id)}" ${level.roleId === role.id ? "selected" : ""}>${escapeHTML(role.label)}</option>
          `).join("")}
        </select>
      </label>
      ${readOnly ? "" : `<button type="button" class="approval-remove-level" data-action="remove-level" data-id="${level.id}" ${currentLevels.length === 1 ? "disabled" : ""}>Remove</button>`}
    </div>
  `).join("");

  list.querySelectorAll("[data-level-name]").forEach((input) => {
    input.addEventListener("input", () => {
      const level = currentLevels.find((item) => item.id === input.dataset.levelName);
<<<<<<< HEAD
      if (level) level.name = input.value;
=======
      if (level) {
        level.name = input.value;
        renderFlowPreview();
      }
>>>>>>> 7249f9c (create real-estate inventory)
    });
  });

  list.querySelectorAll("[data-level-role]").forEach((select) => {
    select.addEventListener("change", () => {
      const level = currentLevels.find((item) => item.id === select.dataset.levelRole);
<<<<<<< HEAD
      if (level) level.roleId = select.value;
    });
  });
=======
      if (level) {
        level.roleId = select.value;
        renderFlowPreview();
      }
    });
  });

  list.querySelectorAll('[data-action="remove-level"]').forEach((button) => {
    button.addEventListener("click", () => {
      handleAction(button);
    });
  });

  renderFlowPreview();
}

function renderFlowPreview() {
  const preview = $("#approval-flow-preview", rootElement);
  if (!preview) return;

  preview.innerHTML = currentLevels.map((level, index) => `
    ${index ? '<span class="approval-chain-arrow" aria-hidden="true">→</span>' : ""}
    <span class="approval-chain-step">
      <strong>${index + 1}. ${escapeHTML(level.name || "Untitled level")}</strong>
      <small>${escapeHTML(roleLabel(level.roleId))}</small>
    </span>
  `).join("");
>>>>>>> 7249f9c (create real-estate inventory)
}

function closeForm() {
  const modalRoot = $("#approval-modal-root", rootElement);
  if (modalRoot) modalRoot.innerHTML = "";
  editingId = null;
  currentLevels = [];
}

function saveWorkflow(event) {
  event.preventDefault();

  const formData = new FormData(event.currentTarget);
  const name = String(formData.get("name") || "").trim();
  const minAmount = formData.get("minAmount");
  const maxAmount = formData.get("maxAmount");
<<<<<<< HEAD
=======
  currentLevels = [...event.currentTarget.querySelectorAll(".approval-level-row")]
    .map((row) => ({
      id: row.dataset.levelId,
      name: row.querySelector("[data-level-name]")?.value || "",
      roleId: row.querySelector("[data-level-role]")?.value || ""
    }));
>>>>>>> 7249f9c (create real-estate inventory)

  if (!name) {
    notify("Workflow name is required.", "error");
    return;
  }

  if (!currentLevels.length) {
    notify("Add at least one approval level.", "error");
    return;
  }

  if (minAmount !== "" && maxAmount !== "" && Number(minAmount) > Number(maxAmount)) {
    notify("Maximum amount must be greater than minimum amount.", "error");
    return;
  }

  if (currentLevels.some((level) => !String(level.name || "").trim() || !level.roleId)) {
    notify("Every approval level needs a name and approver role.", "error");
    return;
  }

  const duplicate = workflows.find((item) =>
    item.id !== editingId &&
    item.name.toLowerCase() === name.toLowerCase() &&
    item.transactionType === formData.get("transactionType")
  );

  if (duplicate) {
    notify("A workflow with this name and transaction type already exists.", "error");
    return;
  }

  const existing = workflows.find((item) => item.id === editingId);

  const workflow = {
    id: editingId || createId(),
    name,
    transactionType: formData.get("transactionType"),
    description: String(formData.get("description") || "").trim(),
    project: String(formData.get("project") || "All Projects").trim() || "All Projects",
    budgetHead: String(formData.get("budgetHead") || "All Budget Heads").trim() || "All Budget Heads",
    minAmount: minAmount === "" ? "" : Number(minAmount),
    maxAmount: maxAmount === "" ? "" : Number(maxAmount),
    status: existing?.status || "Active",
    levels: currentLevels.map((level) => ({
      id: level.id,
      name: String(level.name).trim(),
      roleId: level.roleId
    })),
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (existing) {
    workflows = workflows.map((item) => item.id === editingId ? workflow : item);
    logHistory("Updated", workflow);
  } else {
    workflows.unshift(workflow);
    logHistory("Created", workflow);
  }

  persist();
  closeForm();
  render();
  notify(existing ? "Workflow updated successfully." : "Workflow created successfully.");
}

function bindEvents() {
  if (!rootElement) return;

  $("#approval-search", rootElement)?.addEventListener("input", (event) => {
    searchTerm = event.target.value;
    const cursor = event.target.selectionStart;
    render();
    const input = $("#approval-search", rootElement);
    input?.focus();
    input?.setSelectionRange(cursor, cursor);
  });

  $("#approval-type-filter", rootElement)?.addEventListener("change", (event) => {
    typeFilter = event.target.value;
    render();
  });

  $("#approval-status-filter", rootElement)?.addEventListener("change", (event) => {
    statusFilter = event.target.value;
    render();
  });

  rootElement.querySelectorAll("[data-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      activeTab = button.dataset.tab;
      render();
    });
  });

  rootElement.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", () => handleAction(button));
  });
}

function handleAction(button) {
  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === "add") {
    openForm();
    return;
  }

  if (action === "close-modal") {
    closeForm();
    return;
  }

  if (action === "add-level") {
    currentLevels.push({
      id: createId(),
      name: `Level ${currentLevels.length + 1}`,
      roleId: ROLE_OPTIONS[0]?.id || "admin"
    });
    renderLevels();
    return;
  }

  if (action === "remove-level") {
    if (currentLevels.length <= 1) return;
    currentLevels = currentLevels.filter((level) => level.id !== id);
    renderLevels();
    return;
  }

  const workflow = workflows.find((item) => item.id === id);
  if (!workflow) return;

  if (action === "view") {
    openForm(workflow, true);
  }

  if (action === "edit") {
    openForm(workflow, false);
  }

  if (action === "toggle") {
    workflow.status = workflow.status === "Active" ? "Inactive" : "Active";
    workflow.updatedAt = new Date().toISOString();
    persist();
    logHistory(workflow.status === "Active" ? "Enabled" : "Disabled", workflow);
    render();
    notify(`Workflow ${workflow.status.toLowerCase()}.`);
  }

  if (action === "delete") {
    const confirmed = window.confirm(`Delete "${workflow.name}"? This cannot be undone.`);
    if (!confirmed) return;

    workflows = workflows.filter((item) => item.id !== id);
    persist();
    logHistory("Deleted", workflow);
    render();
    notify("Workflow deleted.");
  }
}

export function initApprovalWorkflowsModule(container) {
  rootElement = typeof container === "string"
    ? document.querySelector(container)
    : container || document.querySelector("#page-container");

  if (!rootElement) {
    console.error("Approval Workflows: mount container not found.");
    return;
  }

  render();
}

export function refreshApprovalWorkflowsModule() {
  workflows = readJSON(STORAGE_KEY, []);
  render();
}

export function destroyApprovalWorkflowsModule() {
  if (rootElement) rootElement.innerHTML = "";
  rootElement = null;
}

export const ApprovalWorkflowsModule = {
  init: initApprovalWorkflowsModule,
  refresh: refreshApprovalWorkflowsModule,
  destroy: destroyApprovalWorkflowsModule
};

export default ApprovalWorkflowsModule;
