
/* =========================================================
   ESTATEPRO — TEMPLATES MODULE
   File: templates/templates.js

   Features:
   - Reusable department templates
   - Universal merge-field engine
   - ERP source record mapping
   - Manual, dynamic, system and calculated fields
   - Generated document snapshots
   - PDF generation
   - E-Sign workflow integration
   - E-Sign status synchronization
========================================================= */

import { auth } from "../assets/js/core/auth.js";
import { permissions } from "../assets/js/core/permissions.js";
import { storage } from "../assets/js/core/storage.js";
import { notifications } from "../assets/js/core/notifications.js";
import { routeUrl } from "../assets/js/core/routes.js";
import { createESignRequestFromBlob } from "../administration/esign.js";

const TEMPLATE_KEY = "estatepro-templates-v1";
const DOCUMENT_KEY = "estatepro-generated-documents-v1";
const ESIGN_KEY = "estatepro-esign-requests";
const MODULE_ID = "templates";

const context = storage.getContext();
const companyId = context.company_id || "default-company";
const branchId = context.branch_id || "default-branch";

let root = null;
let roleId = null;
let user = null;

let activeView = "library";
let selectedTemplateId = null;
let editingTemplateId = null;
let selectedRecordId = "";
let previewDocumentId = null;
let formValues = {};

const $ = (selector, parent = root) =>
    parent?.querySelector(selector);

const $$ = (selector, parent = root) =>
    [...(parent?.querySelectorAll(selector) || [])];

const uid = prefix =>
    `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);

const can = action =>
    permissions.can(roleId, MODULE_ID, action);

const today = () =>
    new Date().toISOString().slice(0, 10);

function read(key, fallback = []) {
    try {
        const value = JSON.parse(localStorage.getItem(key) || "null");
        return Array.isArray(value) ? value : fallback;
    } catch (error) {
        console.error(`Templates: Could not read ${key}`, error);
        return fallback;
    }
}

function write(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error(error);
        notice("Could not save. Browser storage may be full.", "error");
        return false;
    }
}

function inCurrentScope(record) {
    return (
        (record.company_id || "default-company") === companyId &&
        (record.branch_id || "default-branch") === branchId
    );
}

function notice(message, type = "success") {
    if (!root) return;

    root.querySelector(".tpl-toast")?.remove();

    const toast = document.createElement("div");
    toast.className = `tpl-toast tpl-toast-${type}`;
    toast.textContent = message;

    root.querySelector(".tpl-module")?.append(toast);

    setTimeout(() => toast.remove(), 3500);
}

function pushNotification(payload) {
    try {
        notifications.create(payload);
    } catch (error) {
        console.warn("Templates: could not create notification.", error);
    }
}

function saveAudit(action, recordId, description) {
    const key = [
        "saas-audit-logs",
        "saas-audit-trail",
        "estatepro-audit-logs"
    ].find(item => localStorage.getItem(item) !== null)
        || "saas-audit-logs";

    const logs = read(key, []);

    logs.unshift({
        id: uid("audit"),
        action,
        module: "Templates",
        recordId,
        description,
        performedBy: user?.id || "unknown",
        performedByName: user?.name || "Unknown User",
        timestamp: new Date().toISOString(),
        company_id: companyId,
        branch_id: branchId
    });

    write(key, logs.slice(0, 1000));
}

/* =========================================================
   1. ERP DATA SOURCE REGISTRY
========================================================= */

const SOURCES = [
    { id: "erp-hrms-recruitment", label: "Recruitment / Candidates", department: "HR" },
    { id: "erp-hrms-onboarding", label: "Employee Onboarding", department: "HR" },
    { id: "erp-hrms-attendance", label: "Employee Attendance", department: "HR" },
    { id: "erp-hrms-payroll", label: "Payroll Records", department: "Accounts" },
    { id: "erp_crm_leads", label: "CRM Leads", department: "Sales" },
    { id: "erp_crm_customers", label: "CRM Customers", department: "Sales" },
    { id: "erp_crm_seller_intake", label: "Seller Intake", department: "Legal" },
    { id: "estatepro_workspace_sales-bookings", label: "Sales Bookings", department: "Sales" },
    { id: "erp_proc_vendors", label: "Vendors", department: "Procurement" },
    { id: "erp_proc_requisitions", label: "Purchase Requisitions", department: "Procurement" },
    { id: "erp_proc_purchase_orders", label: "Purchase Orders", department: "Procurement" },
    { id: "erp_proc_bills", label: "Vendor Bills", department: "Accounts" },
    { id: "estatepro_workspace_projects", label: "Projects", department: "Projects" },
    { id: "estatepro_workspace_milestones", label: "Project Milestones", department: "Projects" },
    { id: "estatepro_workspace_work_orders", label: "Work Orders", department: "Projects" },
    { id: "erp_legal_listings", label: "Legal Listings", department: "Legal" },
    { id: "estatepro_workspace_designs", label: "Architectural Designs", department: "Architect" },
    { id: "saas-team", label: "Team Members", department: "Management" }
];

function field(key, label, source = "", type = "manual", required = false) {
    return { key, label, source, type, required };
}

/* =========================================================
   2. STARTER TEMPLATES
========================================================= */

const STARTER_TEMPLATES = [
    {
        id: "tpl_hr_offer",
        name: "Offer Letter",
        department: "HR",
        category: "Employment",
        source: "erp-hrms-recruitment",
        description: "Employment offer for a selected candidate.",
        fields: [
            field("candidate_name", "Candidate Name", "candidate", "dynamic", true),
            field("position", "Position", "position", "dynamic", true),
            field("candidate_email", "Candidate Email", "email", "dynamic"),
            field("department", "Department", "department", "dynamic", true),
            field("salary", "Proposed Salary", "expectedSalary", "dynamic", true),
            field("joining_date", "Joining Date", "", "manual", true),
            field("issue_date", "Issue Date", "system.currentDate", "system", true),
            field("company_name", "Company Name", "system.companyName", "system", true)
        ],
        body: `OFFER OF EMPLOYMENT

Date: {{issue_date}}

Dear {{candidate_name}},

We are pleased to offer you the position of {{position}} in the {{department}} department at {{company_name}}.

Your proposed monthly salary will be {{salary}}.

Your expected joining date is {{joining_date}}.

Please review this offer and proceed with the signing process.

Regards,
Human Resources`
    },
    {
        id: "tpl_hr_contract",
        name: "Employment Contract",
        department: "HR",
        category: "Employment",
        source: "erp-hrms-onboarding",
        description: "Employment agreement for an employee record.",
        fields: [
            field("employee_name", "Employee Name", "employee", "dynamic", true),
            field("start_date", "Employment Start Date", "startDate", "dynamic", true),
            field("job_title", "Job Title", "", "manual", true),
            field("contract_date", "Contract Date", "system.currentDate", "system", true),
            field("company_name", "Company Name", "system.companyName", "system", true)
        ],
        body: `EMPLOYMENT CONTRACT

This agreement is made on {{contract_date}} between {{company_name}} and {{employee_name}}.

Employment starts on {{start_date}}.

The employee will serve as {{job_title}}.

Both parties agree to the terms stated in this contract.`
    },
    {
        id: "tpl_sales_quote",
        name: "Sales Quotation",
        department: "Sales",
        category: "Sales",
        source: "erp_crm_customers",
        description: "Quotation addressed to a selected customer.",
        fields: [
            field("customer_name", "Customer Name", "name", "dynamic", true),
            field("customer_email", "Customer Email", "email", "dynamic"),
            field("project_name", "Project / Property", "", "manual", true),
            field("quoted_amount", "Quoted Amount", "", "manual", true),
            field("valid_until", "Valid Until", "", "manual", true),
            field("quote_date", "Quotation Date", "system.currentDate", "system", true)
        ],
        body: `SALES QUOTATION

Quotation Date: {{quote_date}}

Customer: {{customer_name}}
Email: {{customer_email}}

Property / Project: {{project_name}}

Quoted Amount: {{quoted_amount}}

Offer Valid Until: {{valid_until}}

Thank you for your interest.

This quotation is subject to the final agreement and applicable approvals.`
    },
    {
        id: "tpl_accounts_invoice",
        name: "Invoice",
        department: "Accounts",
        category: "Finance",
        source: "erp_proc_bills",
        description: "Invoice document using a vendor bill as its source record.",
        fields: [
            field("invoice_number", "Invoice Number", "invoiceNo", "dynamic", true),
            field("vendor_name", "Vendor", "vendor", "dynamic", true),
            field("invoice_date", "Invoice Date", "billDate", "dynamic", true),
            field("due_date", "Due Date", "dueDate", "dynamic", true),
            field("invoice_amount", "Invoice Amount", "subtotal", "dynamic", true),
            field("prepared_date", "Prepared Date", "system.currentDate", "system", true)
        ],
        body: `INVOICE

Invoice No: {{invoice_number}}

Date: {{invoice_date}}
Due Date: {{due_date}}

Bill To: {{vendor_name}}

Amount Due: {{invoice_amount}}

Please arrange payment by the due date.

Prepared: {{prepared_date}}`
    },
    {
        id: "tpl_proc_po",
        name: "Purchase Order",
        department: "Procurement",
        category: "Procurement",
        source: "erp_proc_purchase_orders",
        description: "Purchase order from a procurement record.",
        fields: [
            field("po_number", "PO Number", "poNo", "dynamic", true),
            field("vendor_name", "Vendor", "vendor", "dynamic", true),
            field("project_name", "Project", "project", "dynamic"),
            field("po_amount", "Order Amount", "amount", "dynamic", true),
            field("delivery_date", "Delivery Date", "deliveryDate", "dynamic", true),
            field("issue_date", "Issue Date", "system.currentDate", "system", true)
        ],
        body: `PURCHASE ORDER

PO Number: {{po_number}}
Issue Date: {{issue_date}}

Vendor: {{vendor_name}}
Project: {{project_name}}

Order Amount: {{po_amount}}
Delivery Date: {{delivery_date}}

Please supply the goods/services according to the approved specifications and delivery terms.`
    },
    {
        id: "tpl_legal_contract",
        name: "General Contract",
        department: "Legal",
        category: "Legal",
        source: "erp_legal_listings",
        description: "General legal contract linked to a legal listing.",
        fields: [
            field("property_title", "Property / Matter", "title", "dynamic", true),
            field("seller_name", "Seller", "seller", "dynamic", true),
            field("location", "Location", "location", "dynamic", true),
            field("contract_value", "Agreed Value", "price", "dynamic"),
            field("effective_date", "Effective Date", "", "manual", true)
        ],
        body: `GENERAL AGREEMENT

Matter: {{property_title}}

Seller / Counterparty: {{seller_name}}

Location: {{location}}

Agreed Value: {{contract_value}}

Effective Date: {{effective_date}}

The parties agree to the terms and conditions set out in this document.`
    },
    {
        id: "tpl_project_workorder",
        name: "Work Order",
        department: "Project Management",
        category: "Project",
        source: "estatepro_workspace_work_orders",
        description: "Work instruction linked to a project work order.",
        fields: [
            field("work_title", "Work Description", "name", "dynamic", true),
            field("project_name", "Project", "project", "dynamic", true),
            field("assigned_to", "Assigned To", "owner", "dynamic", true),
            field("work_status", "Current Status", "status", "dynamic"),
            field("instruction_date", "Instruction Date", "system.currentDate", "system", true)
        ],
        body: `WORK ORDER

Work: {{work_title}}

Project: {{project_name}}

Assigned To: {{assigned_to}}

Status: {{work_status}}

Instruction Date: {{instruction_date}}

Complete the assigned work in accordance with the approved scope and project instructions.`
    },
    {
        id: "tpl_arch_transmittal",
        name: "Drawing Transmittal",
        department: "Architect",
        category: "Technical",
        source: "estatepro_workspace_designs",
        description: "Transmit an architectural drawing or revision.",
        fields: [
            field("project_name", "Project", "project", "dynamic", true),
            field("drawing_name", "Drawing", "drawing", "dynamic", true),
            field("revision", "Revision", "revision", "dynamic", true),
            field("architect_name", "Architect", "architect", "dynamic"),
            field("transmittal_date", "Transmittal Date", "system.currentDate", "system", true)
        ],
        body: `DRAWING TRANSMITTAL

Project: {{project_name}}

Drawing: {{drawing_name}}

Revision: {{revision}}

Prepared By: {{architect_name}}

Date: {{transmittal_date}}

Please review the referenced drawing and use the approved revision only.`
    },
    {
        id: "tpl_management_memo",
        name: "Approval Memo",
        department: "Management",
        category: "Internal",
        source: "saas-team",
        description: "Internal approval memo.",
        fields: [
            field("prepared_by", "Prepared By", "name", "dynamic", true),
            field("memo_subject", "Memo Subject", "", "manual", true),
            field("memo_details", "Memo Details", "", "manual", true),
            field("memo_date", "Memo Date", "system.currentDate", "system", true)
        ],
        body: `APPROVAL MEMO

Date: {{memo_date}}

Prepared By: {{prepared_by}}

Subject: {{memo_subject}}

Details:

{{memo_details}}

Submitted for management review and approval.`
    }
];

/* =========================================================
   3. TEMPLATE AND DOCUMENT STORAGE
========================================================= */

function getTemplates() {
    const saved = read(TEMPLATE_KEY, []);
    const scoped = saved.filter(inCurrentScope);

    if (scoped.length) return scoped;

    const starters = STARTER_TEMPLATES.map(template => ({
        ...template,
        company_id: companyId,
        branch_id: branchId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: "system"
    }));

    write(TEMPLATE_KEY, [
        ...saved.filter(item => !inCurrentScope(item)),
        ...starters
    ]);

    return starters;
}

function saveTemplatesForScope(templates) {
    const saved = read(TEMPLATE_KEY, []);

    return write(TEMPLATE_KEY, [
        ...saved.filter(item => !inCurrentScope(item)),
        ...templates
    ]);
}

function getDocuments() {
    return read(DOCUMENT_KEY, []).filter(inCurrentScope);
}

function saveDocumentsForScope(documents) {
    const saved = read(DOCUMENT_KEY, []);

    return write(DOCUMENT_KEY, [
        ...saved.filter(item => !inCurrentScope(item)),
        ...documents
    ]);
}

function getTemplate(id) {
    return getTemplates().find(item => item.id === id);
}

function getDocument(id) {
    return getDocuments().find(item => item.id === id);
}

/* =========================================================
   4. ERP SOURCE RECORD HELPERS
========================================================= */

function getSourceRecords(sourceId) {
    if (!sourceId || !SOURCES.some(item => item.id === sourceId)) {
        return [];
    }

    return read(sourceId, []).filter(record => {
        if (!record || typeof record !== "object") return false;

        return (
            (record.company_id || "default-company") === companyId &&
            (record.branch_id || "default-branch") === branchId
        );
    });
}

function recordLabel(record) {
    return (
        record.name ||
        record.fullName ||
        record.candidate ||
        record.employee ||
        record.customer ||
        record.vendor ||
        record.title ||
        record.poNo ||
        record.invoiceNo ||
        record.id ||
        "Unnamed record"
    );
}

function getNestedValue(object, path) {
    if (!object || !path) return "";

    return path.split(".").reduce(
        (current, key) => current == null ? "" : current[key],
        object
    );
}

/* =========================================================
   5. UNIVERSAL MERGE-FIELD ENGINE
========================================================= */

function calculateField(source, record) {
    if (!source || !record) return "";

    if (source.startsWith("sum:")) {
        const fields = source
            .replace("sum:", "")
            .split(",")
            .map(item => item.trim());

        return fields.reduce(
            (total, key) =>
                total + Number(getNestedValue(record, key) || 0),
            0
        );
    }

    if (source.startsWith("subtract:")) {
        const fields = source
            .replace("subtract:", "")
            .split(",")
            .map(item => item.trim());

        return (
            Number(getNestedValue(record, fields[0]) || 0) -
            Number(getNestedValue(record, fields[1]) || 0)
        );
    }

    return "";
}

function resolveSourceValue(source, record, type) {
    if (type === "system") {
        if (source === "system.currentDate") return today();

        if (source === "system.companyName") {
            return (
                localStorage.getItem("estatepro-company-name") ||
                "EstatePro Real Estate"
            );
        }

        if (source === "system.documentNumber") {
            return `DOC-${new Date().getFullYear()}`;
        }

        return "";
    }

    if (type === "calculated") {
        return calculateField(source, record);
    }

    if (type === "dynamic" && record && source) {
        return getNestedValue(record, source);
    }

    return "";
}

/* =========================================================
   6. E-SIGN STATUS SYNCHRONIZATION
========================================================= */

function getESignRequests() {
    return read(ESIGN_KEY, []);
}

function getESignRequest(requestId) {
    if (!requestId) return null;

    return getESignRequests().find(
        request => request.id === requestId
    ) || null;
}

function getDisplayStatus(documentRecord) {
    if (!documentRecord.esignRequestId) {
        return documentRecord.status || "Draft";
    }

    const request = getESignRequest(documentRecord.esignRequestId);

    if (!request) {
        return documentRecord.status || "Draft";
    }

    if (request.status === "Completed") {
        return "Fully Signed";
    }

    if (request.status === "Rejected") {
        return "Rejected — Returned to HR";
    }

    if (request.status === "Pending") {
        const step = request.steps?.[request.stepIndex];

        if (step) {
            return `Awaiting ${step.name || step.roleId} Signature`;
        }

        return "Pending Signature";
    }

    return request.status || documentRecord.status || "Draft";
}

function synchronizeDocumentStatuses() {
    const documents = getDocuments();
    let changed = false;

    documents.forEach(item => {
        if (!item.esignRequestId) return;

        const status = getDisplayStatus(item);

        if (item.status !== status) {
            item.status = status;
            item.statusUpdatedAt = new Date().toISOString();
            changed = true;
        }
    });

    if (changed) {
        saveDocumentsForScope(documents);
    }

    return documents;
}

/* =========================================================
   7. MAIN PAGE
========================================================= */

function render() {
    if (!root) return;

    const templates = getTemplates();
    const documents = synchronizeDocumentStatuses();

    root.innerHTML = `
        <section class="tpl-module">

            <header class="tpl-page-header">
                <div>
                    <span class="tpl-eyebrow">DOCUMENT MANAGEMENT</span>
                    <h1>Templates</h1>
                    <p>Create reusable documents for every department.</p>
                </div>

                ${
                    can("create")
                        ? `<button class="tpl-btn tpl-btn-primary" data-new-template>
                            + Create Template
                          </button>`
                        : ""
                }
            </header>

            <nav class="tpl-tabs">
                <button data-view="library"
                    class="${activeView === "library" ? "active" : ""}">
                    Template Library
                </button>

                <button data-view="documents"
                    class="${activeView === "documents" ? "active" : ""}">
                    Generated Documents
                    <span>${documents.length}</span>
                </button>
            </nav>

            <div id="tpl-content">
                ${
                    activeView === "library"
                        ? renderLibrary(templates)
                        : activeView === "builder"
                            ? renderBuilder(editingTemplateId ? getTemplate(editingTemplateId) : null)
                            : activeView === "generate"
                                ? renderGenerator()
                                : activeView === "documents"
                                    ? renderDocuments(documents)
                                    : renderDocumentPreview()
                }
            </div>

        </section>
    `;

    bindEvents();
}

/* =========================================================
   8. TEMPLATE LIBRARY
========================================================= */

function renderLibrary(templates) {
    const departments = [
        "All",
        "HR",
        "Sales",
        "Accounts",
        "Procurement",
        "Legal",
        "Architect",
        "Project Management",
        "Management"
    ];

    return `
        <div class="tpl-library-toolbar">
            <div>
                <h2>Template Library</h2>
                <p>Select a reusable template to generate a document.</p>
            </div>

            <span class="tpl-count">${templates.length} templates</span>
        </div>

        <div class="tpl-department-filter">
            ${departments.map((department, index) => `
                <button
                    data-dept="${escapeHTML(department)}"
                    class="${index === 0 ? "active" : ""}">
                    ${escapeHTML(department)}
                </button>
            `).join("")}
        </div>

        <div class="tpl-template-grid">
            ${templates.map(template => `
                <article
                    class="tpl-template-card"
                    data-template-card
                    data-department="${escapeHTML(template.department)}">

                    <div class="tpl-template-card-top">
                        <span class="tpl-template-icon">▤</span>
                        <span class="tpl-tag">
                            ${escapeHTML(template.department)}
                        </span>
                    </div>

                    <h3>${escapeHTML(template.name)}</h3>
                    <p>${escapeHTML(template.description || "")}</p>

                    <div class="tpl-template-meta">
                        <span>${template.fields?.length || 0} merge fields</span>
                        <span>${escapeHTML(template.category || "General")}</span>
                    </div>

                    <div class="tpl-template-actions">
                        <button class="tpl-btn tpl-btn-primary"
                            data-generate="${escapeHTML(template.id)}">
                            Use Template
                        </button>

                        ${
                            can("edit")
                                ? `<button class="tpl-btn tpl-btn-light"
                                    data-edit-template="${escapeHTML(template.id)}">
                                    Edit
                                  </button>`
                                : ""
                        }
                    </div>

                </article>
            `).join("")}
        </div>
    `;
}

/* =========================================================
   9. TEMPLATE BUILDER
========================================================= */

function renderBuilder(template = null) {
    const selected = template || {
        id: "",
        name: "",
        department: "HR",
        category: "General",
        source: "",
        description: "",
        fields: [
            field("document_date", "Document Date", "system.currentDate", "system", true)
        ],
        body: ""
    };

    const editing = Boolean(template);

    return `
        <div class="tpl-builder">

            <div class="tpl-builder-heading">
                <div>
                    <button class="tpl-back-button" data-view="library">
                        ← Back to library
                    </button>

                    <h2>${editing ? "Edit Template" : "Create Template"}</h2>
                    <p>Configure the template and define its reusable merge fields.</p>
                </div>
            </div>

            <form id="tpl-builder-form">

                <input type="hidden" name="templateId"
                    value="${escapeHTML(selected.id)}">

                <section class="tpl-panel">
                    <h3>Basic Information</h3>

                    <div class="tpl-form-grid">
                        <label>
                            Template Name *
                            <input name="name" required
                                value="${escapeHTML(selected.name)}"
                                placeholder="e.g. Offer Letter">
                        </label>

                        <label>
                            Department *
                            <select name="department" required>
                                ${[
                                    "HR", "Sales", "Accounts", "Procurement",
                                    "Legal", "Architect", "Project Management",
                                    "Management"
                                ].map(department => `
                                    <option value="${escapeHTML(department)}"
                                        ${selected.department === department ? "selected" : ""}>
                                        ${escapeHTML(department)}
                                    </option>
                                `).join("")}
                            </select>
                        </label>

                        <label>
                            Category
                            <input name="category"
                                value="${escapeHTML(selected.category)}">
                        </label>

                        <label>
                            ERP Data Source
                            <select name="source">
                                <option value="">Manual fields only</option>

                                ${SOURCES.map(source => `
                                    <option value="${escapeHTML(source.id)}"
                                        ${selected.source === source.id ? "selected" : ""}>
                                        ${escapeHTML(source.department)} — ${escapeHTML(source.label)}
                                    </option>
                                `).join("")}
                            </select>
                        </label>

                        <label class="tpl-full-width">
                            Description
                            <textarea name="description" rows="2">${escapeHTML(selected.description)}</textarea>
                        </label>
                    </div>
                </section>

                <section class="tpl-panel">
                    <div class="tpl-section-heading">
                        <div>
                            <h3>Merge Fields</h3>
                            <p>Define the fields populated during document generation.</p>
                        </div>

                        <button type="button" class="tpl-btn tpl-btn-light"
                            id="tpl-add-field">
                            + Add Field
                        </button>
                    </div>

                    <div id="tpl-field-editor">
                        ${(selected.fields || []).map((item, index) =>
                            fieldEditor(item, index)
                        ).join("")}
                    </div>
                </section>

                <section class="tpl-panel">
                    <h3>Document Content</h3>
                    <p>Use merge fields in double curly brackets. Example: {{candidate_name}}</p>

                    <textarea name="body" class="tpl-document-editor"
                        rows="16" required>${escapeHTML(selected.body)}</textarea>
                </section>

                <div class="tpl-form-actions">
                    <button type="button" class="tpl-btn tpl-btn-light"
                        data-view="library">
                        Cancel
                    </button>

                    <button type="submit" class="tpl-btn tpl-btn-primary">
                        Save Template
                    </button>
                </div>

            </form>
        </div>
    `;
}

function fieldEditor(item, index) {
    return `
        <div class="tpl-field-row" data-field-row>

            <label>
                Field Key
                <input data-field-key required
                    value="${escapeHTML(item.key)}"
                    placeholder="candidate_name">
            </label>

            <label>
                Display Label
                <input data-field-label required
                    value="${escapeHTML(item.label)}"
                    placeholder="Candidate Name">
            </label>

            <label>
                Field Type
                <select data-field-type>
                    ${[
                        ["dynamic", "ERP mapped"],
                        ["manual", "Manual entry"],
                        ["system", "System value"],
                        ["calculated", "Calculated"]
                    ].map(([value, label]) => `
                        <option value="${value}"
                            ${item.type === value ? "selected" : ""}>
                            ${label}
                        </option>
                    `).join("")}
                </select>
            </label>

            <label>
                Source / Formula
                <input data-field-source
                    value="${escapeHTML(item.source || "")}"
                    placeholder="name / system.currentDate / sum:subtotal,tax">
            </label>

            <label class="tpl-required">
                <input type="checkbox" data-field-required
                    ${item.required ? "checked" : ""}>
                Required
            </label>

            <button type="button" class="tpl-icon-btn"
                data-remove-field aria-label="Remove field">
                ×
            </button>

        </div>
    `;
}

/* =========================================================
   10. DOCUMENT GENERATOR
========================================================= */

function renderGenerator() {
    const template = getTemplate(selectedTemplateId);

    if (!template) {
        return `
            <div class="tpl-empty">
                Template not found.
                <button data-view="library">Return to library</button>
            </div>
        `;
    }

    const records = getSourceRecords(template.source);

    const selectedRecord = records.find(
        item => String(item.id) === String(selectedRecordId)
    ) || null;

    return `
        <div class="tpl-generator">

            <div class="tpl-panel">

                <div class="tpl-panel-heading">
                    <div>
                        <span class="tpl-tag">${escapeHTML(template.department)}</span>
                        <h2>${escapeHTML(template.name)}</h2>
                        <p>${escapeHTML(template.description || "")}</p>
                    </div>

                    <button class="tpl-btn tpl-btn-light" data-view="library">
                        Change Template
                    </button>
                </div>

                <div class="tpl-source-box">
                    <label for="tpl-source-record">
                        Select Related ERP Record
                    </label>

                    <select id="tpl-source-record"
                        ${!template.source ? "disabled" : ""}>
                        <option value="">
                            ${template.source ? "Choose a record" : "Manual fields only"}
                        </option>

                        ${records.map(item => `
                            <option value="${escapeHTML(item.id)}"
                                ${String(item.id) === String(selectedRecordId) ? "selected" : ""}>
                                ${escapeHTML(recordLabel(item))}
                                ${item.id ? ` · ${escapeHTML(item.id)}` : ""}
                            </option>
                        `).join("")}
                    </select>

                    <small>
                        ${template.source
                            ? `${records.length} records available from ${escapeHTML(
                                SOURCES.find(item => item.id === template.source)?.label || template.source
                            )}.`
                            : "No ERP record source is connected to this template."
                        }
                    </small>
                </div>

                <div class="tpl-field-form" id="tpl-value-fields">
                    ${template.fields.map(item =>
                        renderValueField(item, selectedRecord)
                    ).join("")}
                </div>

                <div class="tpl-form-actions">
                    <button class="tpl-btn tpl-btn-light" data-view="library">
                        Cancel
                    </button>

                    <button class="tpl-btn tpl-btn-primary"
                        id="tpl-generate-document">
                        Generate Draft Document
                    </button>
                </div>

            </div>

            <aside class="tpl-info-panel">
                <h3>How it works</h3>
                <ol>
                    <li>Select a relevant ERP record.</li>
                    <li>Mapped fields populate automatically.</li>
                    <li>Complete or correct manual fields.</li>
                    <li>Generate a draft snapshot.</li>
                    <li>Send the generated document through the configured signing workflow.</li>
                </ol>

                <p>
                    Generated documents keep a snapshot of the values used at creation time.
                    Later edits to the source record will not change this document.
                </p>
            </aside>

        </div>
    `;
}

function renderValueField(item, record) {
    const automaticValue = resolveSourceValue(
        item.source,
        record,
        item.type
    );

    const value = formValues[item.key] !== undefined
        ? formValues[item.key]
        : automaticValue;

    const readonly =
        item.type === "system" ||
        item.type === "calculated";

    return `
        <label class="tpl-value-field">
            <span>
                ${escapeHTML(item.label)}
                ${item.required ? "<b>*</b>" : ""}

                <small>
                    ${escapeHTML(item.type)}
                    ${item.type === "dynamic" && item.source
                        ? ` · ${escapeHTML(item.source)}`
                        : ""}
                </small>
            </span>

            <input
                data-value-key="${escapeHTML(item.key)}"
                value="${escapeHTML(value)}"
                ${item.required ? "required" : ""}
                ${readonly ? "readonly" : ""}
                placeholder="Enter ${escapeHTML(item.label.toLowerCase())}">
        </label>
    `;
}

/* =========================================================
   11. GENERATED DOCUMENT LIST
========================================================= */

function renderDocuments(documents) {
    if (!documents.length) {
        return `
            <div class="tpl-empty">
                <div class="tpl-empty-icon">▤</div>
                <h3>No generated documents yet</h3>
                <p>Choose a reusable template and generate your first draft document.</p>

                <button class="tpl-btn tpl-btn-primary" data-view="library">
                    Browse Templates
                </button>
            </div>
        `;
    }

    return `
        <div class="tpl-toolbar">
            <div>
                <h2>Generated Documents</h2>
                <p>Each document contains a frozen snapshot of its merge-field values.</p>
            </div>
        </div>

        <div class="tpl-doc-list">
            ${documents.map(item => {
                const status = getDisplayStatus(item);

                return `
                    <article class="tpl-doc-row">
                        <div class="tpl-doc-icon">PDF</div>

                        <div class="tpl-doc-main">
                            <h3>${escapeHTML(item.title)}</h3>

                            <p>
                                ${escapeHTML(item.department)}
                                · ${escapeHTML(item.templateName)}
                                · ${escapeHTML(item.sourceRecordLabel || "Manual document")}
                            </p>

                            <small>
                                Created ${new Date(item.createdAt).toLocaleString()}
                                by ${escapeHTML(item.createdByName)}
                            </small>
                        </div>

                        <span class="tpl-status">
                            ${escapeHTML(status)}
                        </span>

                        <div class="tpl-doc-actions">
                            <button class="tpl-btn tpl-btn-light"
                                data-open-doc="${escapeHTML(item.id)}">
                                View
                            </button>

                            ${
                                ["Draft", "Rejected — Returned to HR"].includes(status)
                                    ? `<button class="tpl-btn tpl-btn-primary"
                                        data-esign-doc="${escapeHTML(item.id)}">
                                        ${status.startsWith("Rejected") ? "Revise / Resubmit" : "Open E-Sign"}
                                      </button>`
                                    : ""
                            }
                        </div>
                    </article>
                `;
            }).join("")}
        </div>
    `;
}

/* =========================================================
   12. DOCUMENT PREVIEW
========================================================= */

function renderDocumentPreview() {
    const generatedDocument = getDocument(previewDocumentId);

    if (!generatedDocument) {
        return `<div class="tpl-empty">Document not found.</div>`;
    }

    const status = getDisplayStatus(generatedDocument);

    return `
        <div class="tpl-preview-toolbar">
            <button class="tpl-btn tpl-btn-light" data-view="documents">
                ← Back to documents
            </button>

            <div>
                <button class="tpl-btn tpl-btn-light" id="tpl-print-doc">
                    Print / Save PDF
                </button>

                ${
                    ["Draft", "Rejected — Returned to HR"].includes(status)
                        ? `<button class="tpl-btn tpl-btn-primary"
                            data-esign-doc="${escapeHTML(generatedDocument.id)}">
                            ${status.startsWith("Rejected") ? "Revise / Resubmit" : "Open E-Sign"}
                          </button>`
                        : ""
                }
            </div>
        </div>

        <article class="tpl-document-paper" id="tpl-document-paper">
            <div class="tpl-document-brand">
                ${escapeHTML(generatedDocument.companyName || "EstatePro Real Estate")}
            </div>

            <div class="tpl-document-title">
                ${escapeHTML(generatedDocument.title)}
            </div>

            <div class="tpl-document-body">
                ${escapeHTML(generatedDocument.renderedBody)}
            </div>

            <footer>
                Document No: ${escapeHTML(generatedDocument.documentNo)}
                · ${escapeHTML(status)}
                · Generated ${escapeHTML(new Date(generatedDocument.createdAt).toLocaleDateString())}
            </footer>
        </article>

        <p class="tpl-snapshot-note">
            This document is a snapshot. Changes to the source record do not modify this generated copy.
        </p>
    `;
}

/* =========================================================
   13. EVENT BINDINGS
========================================================= */

function bindEvents() {
    $$("[data-view]").forEach(button => {
        button.addEventListener("click", () => {
            editingTemplateId = null;
            activeView = button.dataset.view;
            render();
        });
    });

    $("[data-new-template]")?.addEventListener("click", () => {
        if (!can("create")) {
            notice("You do not have permission to create templates.", "error");
            return;
        }

        editingTemplateId = null;
        activeView = "builder";
        render();
    });

    $$("[data-dept]").forEach(button => {
        button.addEventListener("click", () => {
            $$("[data-dept]").forEach(item =>
                item.classList.toggle("active", item === button)
            );

            $$("[data-template-card]").forEach(card => {
                card.hidden =
                    button.dataset.dept !== "All" &&
                    card.dataset.department !== button.dataset.dept;
            });
        });
    });

    $$("[data-generate]").forEach(button => {
        button.addEventListener("click", () => {
            selectedTemplateId = button.dataset.generate;
            selectedRecordId = "";
            formValues = {};
            activeView = "generate";
            render();
        });
    });

    $$("[data-edit-template]").forEach(button => {
        button.addEventListener("click", () => {
            if (!can("edit")) {
                notice("You do not have permission to edit templates.", "error");
                return;
            }

            const template = getTemplate(button.dataset.editTemplate);

            if (!template) return;

            editingTemplateId = template.id;
            activeView = "builder";
            render();
        });
    });

    $$("[data-open-doc]").forEach(button => {
        button.addEventListener("click", () => {
            previewDocumentId = button.dataset.openDoc;
            activeView = "preview";
            render();
        });
    });

    $$("[data-esign-doc]").forEach(button => {
        button.addEventListener("click", () => {
            openESign(button.dataset.esignDoc);
        });
    });

    $("#tpl-source-record")?.addEventListener("change", event => {
        selectedRecordId = event.target.value;
        formValues = {};
        render();
    });

    $("#tpl-generate-document")?.addEventListener(
        "click",
        generateDocument
    );

    $("#tpl-add-field")?.addEventListener("click", () => {
        const editor = $("#tpl-field-editor");
        if (!editor) return;

        const count = $$("[data-field-row]").length;

        editor.insertAdjacentHTML(
            "beforeend",
            fieldEditor(
                field(
                    `new_field_${count + 1}`,
                    "New Field",
                    "",
                    "manual",
                    false
                ),
                count
            )
        );

        const row = $$("[data-field-row]").at(-1);

        row?.querySelector("[data-remove-field]")
            ?.addEventListener("click", () => row.remove());
    });

    $$("[data-remove-field]").forEach(button => {
        button.addEventListener("click", () => {
            button.closest("[data-field-row]")?.remove();
        });
    });

    $("#tpl-builder-form")?.addEventListener("submit", saveTemplate);

    $("#tpl-print-doc")?.addEventListener("click", printDocument);

    $$("[data-value-key]").forEach(input => {
        input.addEventListener("input", () => {
            formValues[input.dataset.valueKey] = input.value;
        });
    });
}

/* =========================================================
   14. SAVE TEMPLATE
========================================================= */

function saveTemplate(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);
    const existingId = String(data.get("templateId") || "");

    if (!can(existingId ? "edit" : "create")) {
        notice("You do not have permission to save templates.", "error");
        return;
    }

    const fields = $$(".tpl-field-row").map(row => ({
        key: row.querySelector("[data-field-key]").value.trim(),
        label: row.querySelector("[data-field-label]").value.trim(),
        type: row.querySelector("[data-field-type]").value,
        source: row.querySelector("[data-field-source]").value.trim(),
        required: row.querySelector("[data-field-required]").checked
    }));

    const keys = fields.map(item => item.key);

    if (new Set(keys).size !== keys.length) {
        notice("Each merge-field key must be unique.", "error");
        return;
    }

    if (fields.some(item =>
        !item.key ||
        !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(item.key)
    )) {
        notice(
            "Use a valid field key (letters, numbers and underscores).",
            "error"
        );
        return;
    }

    const body = String(data.get("body") || "");

    const unknown = [
        ...body.matchAll(/{{\s*([a-zA-Z][a-zA-Z0-9_]*)\s*}}/g)
    ]
        .map(match => match[1])
        .filter(key => !keys.includes(key));

    if (unknown.length) {
        notice(
            `Add merge-field definitions for: ${[...new Set(unknown)].join(", ")}`,
            "error"
        );
        return;
    }

    const templates = getTemplates();
    const id = existingId || uid("tpl");
    const existing = templates.find(item => item.id === id);

    const template = {
        id,
        name: String(data.get("name") || "").trim(),
        department: String(data.get("department") || ""),
        category: String(data.get("category") || "General").trim(),
        source: String(data.get("source") || ""),
        description: String(data.get("description") || "").trim(),
        fields,
        body,

        updatedAt: new Date().toISOString(),
        createdAt: existing?.createdAt || new Date().toISOString(),

        createdBy: existing?.createdBy || user.id,
        updatedBy: user.id,

        company_id: companyId,
        branch_id: branchId
    };

    const index = templates.findIndex(item => item.id === id);

    if (index >= 0) {
        templates[index] = template;
    } else {
        templates.unshift(template);
    }

    if (!saveTemplatesForScope(templates)) return;

    saveAudit(
        index >= 0 ? "UPDATE" : "CREATE",
        id,
        `${template.name} template saved.`
    );

    if (index < 0) {
        pushNotification({
            title: "New document template created",
            message: `"${template.name}" (${template.department}) was added to the Template Library by ${user.name || "User"}.`,
            category: "task",
            type: "info",
            recipientRole: "admin",
            excludeCreator: true,
            module: "templates",
            actionUrl: routeUrl("templates")
        });
    }

    notice("Template saved successfully.");

    editingTemplateId = null;
    activeView = "library";
    render();
}

/* =========================================================
   15. GENERATE DRAFT DOCUMENT
========================================================= */

function generateDocument() {
    if (!can("create")) {
        notice("You do not have permission to generate documents.", "error");
        return;
    }

    const template = getTemplate(selectedTemplateId);

    if (!template) {
        notice("Template not found.", "error");
        return;
    }

    const record = getSourceRecords(template.source).find(
        item => String(item.id) === String(selectedRecordId)
    ) || null;

    if (template.source && !record) {
        notice("Select a related ERP record first.", "error");
        return;
    }

    const values = {};
    const missing = [];

    template.fields.forEach(item => {
        const input = $(`[data-value-key="${item.key}"]`);
        const value = input ? input.value.trim() : "";

        values[item.key] = value;

        if (item.required && !value) {
            missing.push(item.label);
        }
    });

    if (missing.length) {
        notice(`Complete required fields: ${missing.join(", ")}`, "error");
        return;
    }

    const renderedBody = template.body.replace(
        /{{\s*([a-zA-Z][a-zA-Z0-9_]*)\s*}}/g,
        (_, key) => values[key] ?? ""
    );

    const documents = getDocuments();

    const documentRecord = {
        id: uid("doc"),

        documentNo: `DOC-${new Date().getFullYear()}-${String(
            documents.length + 1
        ).padStart(4, "0")}`,

        title: template.name,

        templateId: template.id,
        templateName: template.name,
        templateVersion: template.updatedAt || template.createdAt,

        department: template.department,
        category: template.category,

        sourceCollection: template.source || null,
        sourceRecordId: record?.id || null,
        sourceRecordLabel: record ? recordLabel(record) : "Manual document",

        sourceRecordSnapshot: record
            ? JSON.parse(JSON.stringify(record))
            : null,

        valuesSnapshot: JSON.parse(JSON.stringify(values)),
        renderedBody,

        companyName:
            localStorage.getItem("estatepro-company-name") ||
            "EstatePro Real Estate",

        createdBy: user.id,
        createdByName: user.name || user.email || "Unknown User",
        createdAt: new Date().toISOString(),

        status: "Draft",
        esignRequestId: null,

        company_id: companyId,
        branch_id: branchId
    };

    documents.unshift(documentRecord);

    if (!saveDocumentsForScope(documents)) return;

    saveAudit(
        "GENERATE",
        documentRecord.id,
        `${documentRecord.documentNo} generated from ${template.name}.`
    );

    pushNotification({
        title: "Draft document generated",
        message: `${documentRecord.documentNo} (${template.name}) was generated and is ready for review or E-sign submission.`,
        category: "task",
        type: "info",
        recipientUserId: user.id,
        recipientRole: roleId || null,
        module: "templates",
        actionUrl: routeUrl("templates")
    });

    previewDocumentId = documentRecord.id;
    activeView = "preview";

    notice("Draft document generated. Its data snapshot has been saved.");

    render();
}

/* =========================================================
   16. PRINT DOCUMENT
========================================================= */

function printDocument() {
    const generatedDocument = getDocument(previewDocumentId);

    if (!generatedDocument) return;

    const printWindow = window.open("", "_blank", "width=900,height=700");

    if (!printWindow) {
        notice("Allow pop-ups to print this document.", "error");
        return;
    }

    printWindow.document.write(`
        <!doctype html>
        <html>
        <head>
            <title>${escapeHTML(generatedDocument.title)}</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    color: #182333;
                    padding: 56px;
                    line-height: 1.7;
                }
                .brand {
                    font-weight: 800;
                    color: #167a63;
                    margin-bottom: 45px;
                }
                .title {
                    text-align: center;
                    font-size: 24px;
                    font-weight: 700;
                    margin-bottom: 32px;
                }
                .body {
                    white-space: pre-wrap;
                    font-size: 14px;
                }
                .foot {
                    border-top: 1px solid #ddd;
                    margin-top: 55px;
                    padding-top: 12px;
                    color: #687385;
                    font-size: 11px;
                }
                @media print {
                    body { padding: 25mm; }
                }
            </style>
        </head>
        <body>
            <div class="brand">
                ${escapeHTML(generatedDocument.companyName)}
            </div>

            <div class="title">
                ${escapeHTML(generatedDocument.title)}
            </div>

            <div class="body">
                ${escapeHTML(generatedDocument.renderedBody)}
            </div>

            <div class="foot">
                ${escapeHTML(generatedDocument.documentNo)} · DRAFT
            </div>

            <script>
                window.onload = () => window.print();
            <\/script>
        </body>
        </html>
    `);

    printWindow.document.close();
}

/* =========================================================
   17. ACTIVE SIGNING WORKFLOWS
========================================================= */

function getActiveSigningWorkflows() {
    return read("saas-approval-workflows", []).filter(workflow =>
        workflow.status === "Active" &&
        Array.isArray(workflow.levels) &&
        workflow.levels.length > 0 &&
        workflow.levels.every(level => level.roleId)
    );
}

/* =========================================================
   18. GENERATE PDF FROM DOCUMENT SNAPSHOT
========================================================= */

async function buildDocumentPDF(generatedDocument) {
    const {
        PDFDocument,
        StandardFonts,
        rgb
    } = await import(
        "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm"
    );

    const pdf = await PDFDocument.create();

    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

    const pageWidth = 595.28;
    const pageHeight = 841.89;
    const margin = 52;
    const fontSize = 10.5;
    const lineHeight = 16;
    const maxWidth = pageWidth - margin * 2;

    let page = pdf.addPage([pageWidth, pageHeight]);
    let y = pageHeight - margin;

    function toPdfText(text) {
        return String(text ?? "")
            .replace(/৳/g, "BDT ")
            .replace(/[—–]/g, "-")
            .replace(/→/g, "->")
            .replace(/[“”]/g, '"')
            .replace(/[‘’]/g, "'")
            .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ");
    }

    function drawLine(line, isBold = false, size = fontSize) {
        if (y < margin + lineHeight) {
            page = pdf.addPage([pageWidth, pageHeight]);
            y = pageHeight - margin;
        }

        page.drawText(toPdfText(line), {
            x: margin,
            y,
            size,
            font: isBold ? bold : font,
            color: rgb(0.12, 0.17, 0.22),
            maxWidth
        });

        y -= lineHeight;
    }

    drawLine(
        generatedDocument.companyName || "EstatePro Real Estate",
        true,
        12
    );

    y -= 26;

    drawLine(generatedDocument.title.toUpperCase(), true, 16);

    y -= 24;

    const paragraphs = toPdfText(
        generatedDocument.renderedBody || ""
    ).split("\n");

    for (const paragraph of paragraphs) {
        if (!paragraph.trim()) {
            y -= lineHeight;
            continue;
        }

        const words = paragraph.split(/\s+/);
        let line = "";

        for (const word of words) {
            const candidate = line ? `${line} ${word}` : word;

            if (
                font.widthOfTextAtSize(candidate, fontSize) > maxWidth &&
                line
            ) {
                drawLine(line);
                line = word;
            } else {
                line = candidate;
            }
        }

        if (line) drawLine(line);
    }

    y -= 24;

    drawLine(
        `${generatedDocument.documentNo} | DRAFT | Generated ${new Date(
            generatedDocument.createdAt
        ).toLocaleDateString()}`,
        false,
        8
    );

    return new Blob(
        [await pdf.save()],
        { type: "application/pdf" }
    );
}

/* =========================================================
   19. E-SIGN MODAL
========================================================= */

function openESign(documentId) {
    const generatedDocument = getDocument(documentId);

    if (!generatedDocument) {
        notice("Generated document not found.", "error");
        return;
    }

    if (!can("create")) {
        notice("You do not have permission to submit documents.", "error");
        return;
    }

    const status = getDisplayStatus(generatedDocument);

    if (status === "Fully Signed") {
        notice("This document has already been fully signed.", "error");
        return;
    }

    if (
        status.startsWith("Awaiting") ||
        status === "Pending Signature"
    ) {
        notice("This document is already in the signing workflow.", "error");
        return;
    }

    const workflows = getActiveSigningWorkflows();

    root.querySelector(".tpl-modal")?.remove();

    // Important: use global document, not a local variable named document.
    const overlay = window.document.createElement("div");
    overlay.className = "tpl-modal";

    const isResubmission = status.startsWith("Rejected");

    overlay.innerHTML = `
        <div class="tpl-modal-card">

            <button type="button" class="tpl-modal-close"
                data-close-modal>
                ×
            </button>

            <span class="tpl-tag">E-SIGN WORKFLOW</span>

            <h2>
                ${isResubmission ? "Resubmit" : "Send"}
                ${escapeHTML(generatedDocument.title)} for signature
            </h2>

            <p>
                The generated document will be converted to PDF and submitted
                to the selected sequential signing workflow.
            </p>

            ${
                isResubmission
                    ? `<div class="tpl-no-workflow">
                        This document was previously rejected.
                        Review the rejection reason and update the document
                        before resubmitting.
                      </div>`
                    : ""
            }

            ${
                workflows.length
                    ? `
                        <label>
                            Signing Workflow

                            <select id="tpl-sign-workflow">
                                <option value="">Select workflow</option>

                                ${workflows.map(workflow => `
                                    <option value="${escapeHTML(workflow.id)}">
                                        ${escapeHTML(workflow.name)}
                                        ·
                                        ${workflow.levels.map(level =>
                                            escapeHTML(level.name || level.roleId)
                                        ).join(" → ")}
                                    </option>
                                `).join("")}
                            </select>
                        </label>

                        <div class="tpl-modal-actions">
                            <button class="tpl-btn tpl-btn-light"
                                data-close-modal>
                                Cancel
                            </button>

                            <button class="tpl-btn tpl-btn-primary"
                                id="tpl-confirm-esign">
                                Generate PDF & Send
                            </button>
                        </div>
                    `
                    : `
                        <div class="tpl-no-workflow">
                            No active signing workflow found.
                            Create and activate a workflow in Approval Workflows first.
                        </div>

                        <div class="tpl-modal-actions">
                            <button class="tpl-btn tpl-btn-light"
                                data-close-modal>
                                Close
                            </button>

                            <button class="tpl-btn tpl-btn-primary"
                                id="tpl-go-workflows">
                                Open Approval Workflows
                            </button>
                        </div>
                    `
            }

        </div>
    `;

    root.querySelector(".tpl-module")?.append(overlay);

    overlay.querySelectorAll("[data-close-modal]").forEach(button => {
        button.addEventListener("click", () => overlay.remove());
    });

    overlay.querySelector("#tpl-go-workflows")?.addEventListener(
        "click",
        () => {
            window.location.href = new URL(
                "../administration/approvals.html",
                window.location.href
            ).href;
        }
    );

    overlay.querySelector("#tpl-confirm-esign")?.addEventListener(
        "click",
        async () => {
            const workflowId =
                overlay.querySelector("#tpl-sign-workflow")?.value;

            if (!workflowId) {
                notice("Select a signing workflow.", "error");
                return;
            }

            const submit = overlay.querySelector("#tpl-confirm-esign");

            submit.disabled = true;
            submit.textContent = "Preparing PDF...";

            try {
                // Re-read the record to avoid submitting stale UI data.
                const latestDocument = getDocument(documentId);

                if (!latestDocument) {
                    throw new Error("Generated document no longer exists.");
                }

                const latestStatus = getDisplayStatus(latestDocument);

                if (
                    latestStatus === "Fully Signed" ||
                    latestStatus.startsWith("Awaiting") ||
                    latestStatus === "Pending Signature"
                ) {
                    throw new Error(
                        "This document is already in a signing workflow or has been signed."
                    );
                }

                const blob = await buildDocumentPDF(latestDocument);

                const request = await createESignRequestFromBlob({
                    title: latestDocument.title,
                    blob,
                    workflowId,

                    message:
                        `Generated from template ${latestDocument.templateName} ` +
                        `(${latestDocument.documentNo}).`,

                    sourceDocumentId: latestDocument.id,
                    sourceDocumentCategory:
                        latestDocument.department === "Accounts"
                            ? "Invoice"
                            : latestDocument.department === "Architect"
                                ? "Drawing"
                                : latestDocument.department === "Legal" ||
                                  latestDocument.department === "HR"
                                    ? "Contract"
                                    : "Other"
                });

                const documents = getDocuments();

                const index = documents.findIndex(
                    item => item.id === latestDocument.id
                );

                if (index < 0) {
                    throw new Error(
                        "E-Sign request was created, but the generated document record could not be found."
                    );
                }

                documents[index].status = "Pending Signature";
                documents[index].esignRequestId = request.id;
                documents[index].submittedAt = new Date().toISOString();
                documents[index].updatedAt = new Date().toISOString();

                if (!saveDocumentsForScope(documents)) {
                    throw new Error(
                        "E-Sign request was created, but document status could not be saved."
                    );
                }

                saveAudit(
                    isResubmission ? "RESUBMIT_FOR_SIGNATURE" : "SUBMIT_FOR_SIGNATURE",
                    latestDocument.id,
                    `${latestDocument.documentNo} submitted to ${request.workflowName}.`
                );

                notice(
                    `Document sent to ${request.steps[0].name} (${request.steps[0].roleId}) for signature.`
                );

                overlay.remove();

                activeView = "documents";
                render();

            } catch (error) {
                console.error("Templates E-sign submission error:", error);

                notice(
                    error.message || "Could not submit document to E-Sign.",
                    "error"
                );

                submit.disabled = false;
                submit.textContent = "Generate PDF & Send";
            }
        }
    );
}

/* =========================================================
   20. MODULE INITIALIZATION
========================================================= */

export function initTemplatesModule(
    container,
    currentRole,
    currentUser
) {
    root = typeof container === "string"
        ? window.document.querySelector(container)
        : container;

    roleId =
        currentRole ||
        currentUser?.roleId ||
        auth.getUser()?.roleId;

    user = currentUser || auth.getUser();

    if (!root) {
        console.error("Templates: mount container not found.");
        return;
    }

    if (!user) {
        root.innerHTML = `
            <div class="tpl-empty">
                Please login to use Templates.
            </div>
        `;
        return;
    }

    if (!can("view")) {
        root.innerHTML = `
            <div class="tpl-empty">
                You do not have permission to view Templates.
            </div>
        `;
        return;
    }

    activeView = "library";
    selectedTemplateId = null;
    editingTemplateId = null;
    selectedRecordId = "";
    previewDocumentId = null;
    formValues = {};

    // Synchronize statuses when the page is opened.
    synchronizeDocumentStatuses();

    render();

    return () => {
        root = null;
        selectedTemplateId = null;
        editingTemplateId = null;
        selectedRecordId = "";
        previewDocumentId = null;
        formValues = {};
    };
}
