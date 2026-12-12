
/* =========================================================
   ESTATEPRO — PROCUREMENT
   Vendor → BOQ → PR → Approval → RFQ → PO
   → GRN → Vendor Bill → Payment → Ledger → Analytics

   Uses:
   - Existing permission engine
   - Existing Approval Workflow Builder
   - Existing audit logger
   - LocalStorage prototype storage

   Prototype only: no server-side security, real accounting
   posting or bank payment. Accepted GRNs post browser-local stock.
========================================================= */

import { permissions } from "../assets/js/core/permissions.js";
import { storage } from "../assets/js/core/storage.js";
import { applyGoodsReceipt } from "../inventory/inventory-management/inventory.js";
import {
    postVendorBill,
    postVendorPayment
} from "../finance/accounting.js";

const PREFIX = "erp_proc_";
const APPROVAL_WORKFLOW_KEY = "saas-approval-workflows";

const AREAS = {
    vendors: {
        title: "Vendor Management",
        key: "vendors",
        fields: [
            ["name", "Vendor name", "text", true],
            ["category", "Vendor category", "select:Material|Service|Subcontractor|Consultant|Other"],
            ["contact", "Contact person", "text"],
            ["phone", "Phone", "tel"],
            ["email", "Email", "email"],
            ["address", "Business address", "text"],
            ["vatTin", "VAT / TIN", "text"],
            ["bankInfo", "Bank details reference", "text"],
            ["rating", "Rating (1-5)", "number"],
            ["status", "Status", "select:Active|On Hold|Inactive"]
        ]
    },

    catalog: {
        title: "Item / BOQ Catalog",
        key: "catalog",
        fields: [
            ["code", "Item code", "text", true],
            ["name", "Item / service", "text", true],
            ["category", "Category", "text"],
            ["unit", "Unit", "select:pcs|sqft|cft|kg|ton|bag|m|lot|day"],
            ["rate", "Unit rate", "number"],
            ["brand", "Brand", "text"],
            ["specification", "Specification", "textarea"]
        ]
    },

    requisitions: {
        title: "Purchase Requisitions (PR)",
        key: "requisitions",
        fields: [
            ["prNo", "PR number", "text", true],
            ["requester", "Requested by", "text", true],
            ["project", "Project", "text", true],
            ["budgetHead", "Budget head", "text", true],
            ["item", "Item / service", "text", true],
            ["quantity", "Quantity", "number", true],
            ["unit", "Unit", "text"],
            ["estimatedRate", "Estimated unit rate", "number"],
            ["estimatedAmount", "Estimated amount", "number"],
            ["requiredBy", "Required by", "date", true],
            ["justification", "Justification", "textarea", true],
            ["status", "Status", "select:Draft|Pending Approval|Approved|Rejected|RFQ in Progress|PO Created"]
        ]
    },

    rfq: {
        title: "RFQ & Quote Comparison",
        key: "rfqs",
        fields: [
            ["rfqNo", "RFQ number", "text", true],
            ["prNo", "Linked PR", "text", true],
            ["vendor", "Vendor", "text", true],
            ["rate", "Quoted unit rate", "number", true],
            ["quantity", "Quantity", "number"],
            ["totalAmount", "Total quoted amount", "number"],
            ["leadTime", "Lead time (days)", "number"],
            ["warranty", "Warranty / guarantee", "text"],
            ["deliveryTerms", "Delivery terms", "text"],
            ["terms", "Commercial terms", "textarea"],
            ["selected", "Selected quote", "select:No|Yes"]
        ]
    },

    orders: {
        title: "Purchase Orders (PO)",
        key: "purchase_orders",
        fields: [
            ["poNo", "PO number", "text", true],
            ["vendor", "Vendor", "text", true],
            ["prNo", "Linked PR", "text", true],
            ["project", "Project", "text", true],
            ["budgetHead", "Budget head", "text"],
            ["amount", "PO amount", "number", true],
            ["deliveryDate", "Expected delivery date", "date"],
            ["terms", "PO terms", "textarea"],
            ["status", "Status", "select:Draft|Pending Approval|Approved|Partially Received|Received|Closed|Cancelled"]
        ]
    },

    grn: {
        title: "Goods Receipt (GRN)",
        key: "grn",
        fields: [
            ["grnNo", "GRN number", "text", true],
            ["poNo", "Purchase order", "text", true],
            ["receivedDate", "Received date", "date", true],
            ["receivedQty", "Received quantity", "number", true],
            ["acceptedQty", "Accepted quantity", "number", true],
            ["damagedQty", "Damaged quantity", "number"],
            ["itemCode", "Inventory item code", "text", true],
            ["storeId", "Receiving store ID", "text", true],
            ["lotNumber", "Batch / lot number", "text"],
            ["unitRate", "Accepted unit rate (৳)", "number", true],
            ["qualityNotes", "Quality / damage notes", "textarea"],
            ["status", "Status", "select:Pending Inspection|Accepted|Partially Accepted|Rejected"]
        ]
    },

    bills: {
        title: "Vendor Bill / Invoice",
        key: "bills",
        fields: [
            ["invoiceNo", "Vendor invoice no.", "text", true],
            ["vendor", "Vendor", "text", true],
            ["poNo", "Linked PO", "text", true],
            ["project", "Project", "text", true],
            ["budgetHead", "Budget head", "text", true],
            ["billDate", "Bill date", "date", true],
            ["dueDate", "Due date", "date", true],
            ["subtotal", "Subtotal", "number", true],
            ["vatRate", "VAT (%)", "number"],
            ["aitRate", "AIT (%)", "number"],
            ["tdsRate", "TDS (%)", "number"],
            ["otherDeduction", "Other deduction", "number"],
            ["status", "Status", "select:Draft|Pending Approval|Approved|Payment Requested|Paid|Rejected"]
        ]
    },

    payments: {
        title: "Payment Requests",
        key: "payment_requests",
        fields: [
            ["requestNo", "Payment request no.", "text", true],
            ["invoiceNo", "Vendor invoice", "text", true],
            ["vendor", "Vendor", "text", true],
            ["amount", "Requested amount", "number", true],
            ["dueDate", "Due date", "date"],
            ["method", "Payment method", "select:Bank Transfer|Cheque|Cash|Other"],
            ["status", "Status", "select:Requested|Pending Approval|Approved|Paid|Rejected"]
        ]
    },

    ledger: {
        title: "Vendor Ledger",
        key: "vendor_ledger_adjustments",
        fields: [
            ["vendor", "Vendor", "text", true],
            ["reference", "Bill / payment reference", "text", true],
            ["entryType", "Entry type", "select:Adjustment|Reversal"],
            ["debit", "Debit", "number"],
            ["credit", "Credit", "number"],
            ["date", "Entry date", "date"],
            ["note", "Note", "text"]
        ]
    },

    analytics: {
        title: "Procurement Analytics",
        key: "analytics_snapshot",
        fields: []
    }
};

const NAV_ITEMS = [
    ["vendors", "Vendors"],
    ["catalog", "Item / BOQ"],
    ["requisitions", "PR"],
    ["rfq", "RFQ & Quotes"],
    ["orders", "Purchase Orders"],
    ["grn", "GRN"],
    ["bills", "Vendor Bills"],
    ["payments", "Payment Requests"],
    ["ledger", "Vendor Ledger"],
    ["analytics", "Analytics"]
];

const esc = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

const read = key => {
    try {
        const value = JSON.parse(
            localStorage.getItem(PREFIX + key) || "[]"
        );

        return Array.isArray(value) ? value : [];
    } catch {
        return [];
    }
};

const write = (key, value) => {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
};

const createId = () =>
    globalThis.crypto?.randomUUID?.() ||
    `PRC-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const now = () => new Date().toISOString();

const money = value =>
    Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

const number = value => {
    const result = Number(value);
    return Number.isFinite(result) ? result : 0;
};

const getWorkflows = () => {
    try {
        const result = JSON.parse(
            localStorage.getItem(APPROVAL_WORKFLOW_KEY) || "[]"
        );

        return Array.isArray(result) ? result : [];
    } catch {
        return [];
    }
};

const FALLBACK_WORKFLOW_TEMPLATES = {
    "Purchase Requisition": {
        id: "workflow_purchase_request",
        name: "Purchase Requisition Approval",
        levels: [
            { name: "Department Review", roleId: "procurement" },
            { name: "Accounts Review", roleId: "accounts" },
            { name: "Final Approval", roleId: "management" }
        ]
    },
    "Purchase Order": {
        id: "workflow_purchase_order",
        name: "Purchase Order Approval",
        levels: [
            { name: "Procurement Review", roleId: "procurement" },
            { name: "Accounts Verification", roleId: "accounts" },
            { name: "Management Approval", roleId: "management" }
        ]
    },
    "Vendor Bill": {
        id: "workflow_vendor_bill",
        name: "Vendor Bill Approval",
        levels: [
            { name: "Accounts Verification", roleId: "accounts" },
            { name: "Management Approval", roleId: "management" }
        ]
    },
    "Payment Request": {
        id: "workflow_payment_request",
        name: "Payment Request Approval",
        levels: [
            { name: "Accounts Review", roleId: "accounts" },
            { name: "Management Approval", roleId: "management" }
        ]
    }
};

function ensureFallbackWorkflow(transactionType) {
    const workflows = getWorkflows();
    const existingActive = workflows.find(item =>
        item.transactionType === transactionType &&
        item.status === "Active" &&
        Array.isArray(item.levels) &&
        item.levels.length > 0
    );
    if (existingActive) return existingActive;

    const tpl = FALLBACK_WORKFLOW_TEMPLATES[transactionType] || {
        id: `workflow_${String(transactionType).toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
        name: `${transactionType} Approval`,
        levels: [
            { name: "Procurement Review", roleId: "procurement" },
            { name: "Accounts Verification", roleId: "accounts" },
            { name: "Management Approval", roleId: "management" }
        ]
    };
    const workflow = {
        id: tpl.id,
        name: tpl.name,
        transactionType,
        description: `Standard fallback workflow for ${transactionType}.`,
        minAmount: "",
        maxAmount: "",
        project: "All Projects",
        budgetHead: "All Budget Heads",
        status: "Active",
        levels: tpl.levels.map((level, index) => ({
            id: `${tpl.id}_lvl_${index + 1}`,
            name: level.name,
            roleId: level.roleId
        })),
        createdAt: now(),
        updatedAt: now()
    };
    const existingIdx = workflows.findIndex(item => item.id === workflow.id);
    if (existingIdx >= 0) {
        workflows[existingIdx] = workflow;
    } else {
        workflows.push(workflow);
    }
    localStorage.setItem(APPROVAL_WORKFLOW_KEY, JSON.stringify(workflows));
    return workflow;
}

const generateNumber = (prefix, records, field) => {
    const year = new Date().getFullYear();
    const sequence = records.length + 1;

    return `${prefix}-${year}-${String(sequence).padStart(4, "0")}`;
};

export function initProcurementModule(
    root,
    roleId = "procurement",
    user = {},
    area = "requisitions"
) {
    let active = AREAS[area] ? area : "requisitions";
    let searchTerm = "";
    let modal = null;

    const actor = user?.name || user?.email || roleId;

    /* -----------------------------------------------------
       PERMISSIONS
    ----------------------------------------------------- */

    function moduleForArea(areaName) {
        if (areaName === "vendors") return "vendors";
        if (areaName === "orders") return "purchase-orders";
        if (areaName === "payments" || areaName === "bills") {
            return "accounts";
        }

        return "procurement";
    }

    function allowed(action, areaName = active) {
        const moduleId = moduleForArea(areaName);

        return (
            permissions.can(roleId, moduleId, action) ||
            permissions.can(roleId, "procurement", action)
        );
    }

    function canApproveWorkflow(workflow, record) {
        if (!workflow || workflow.status !== "Active") return false;

        const levels = Array.isArray(workflow.levels)
            ? workflow.levels
            : [];

        const currentIndex = number(record.approvalLevel);

        if (!levels[currentIndex]) return false;

        const requiredRole = levels[currentIndex].roleId;

        return (
            roleId === "admin" ||
            (
                roleId === requiredRole &&
                allowed("approve", record._area || active)
            )
        );
    }

    /* -----------------------------------------------------
       AUDIT
    ----------------------------------------------------- */

    function audit(action, areaName, item, description) {
        try {
            storage.logActivity(
                action,
                `procurement_${areaName}`,
                item?.id || "",
                {
                    user_id: user?.id || actor || "prototype-user",
                    description
                }
            );
        } catch (error) {
            console.warn("Procurement audit log failed:", error);
        }
    }

    /* -----------------------------------------------------
       DATA ACCESS
    ----------------------------------------------------- */

    function getRecords(areaName = active) {
        if (areaName === "ledger") {
            const bills = read("bills");
            const payments = read("payment_requests");
            const adjustments = read("vendor_ledger_adjustments");

            const billEntries = bills
                .filter(item =>
                    ["Approved", "Payment Requested", "Paid"].includes(item.status)
                )
                .map(item => ({
                    id: `bill-${item.id}`,
                    vendor: item.vendor,
                    reference: item.invoiceNo,
                    entryType: "Bill",
                    debit: number(item.netPayable),
                    credit: 0,
                    date: item.createdAt || "",
                    note: "Approved vendor invoice"
                }));

            const paymentEntries = payments
                .filter(item => item.status === "Paid")
                .map(item => ({
                    id: `payment-${item.id}`,
                    vendor: item.vendor,
                    reference: item.requestNo,
                    entryType: "Payment",
                    debit: 0,
                    credit: number(item.amount),
                    date: item.updatedAt || item.createdAt || "",
                    note: "Payment marked as paid"
                }));

            return [
                ...billEntries,
                ...paymentEntries,
                ...adjustments
            ];
        }

        return read(AREAS[areaName].key);
    }

    function saveRecords(areaName, records) {
        write(AREAS[areaName].key, records);
    }

    function findRecord(areaName, recordId) {
        return getRecords(areaName).find(item => item.id === recordId);
    }

    function updateRecord(areaName, recordId, updates) {
        const records = read(AREAS[areaName].key);
        const index = records.findIndex(item => item.id === recordId);

        if (index < 0) return null;

        records[index] = {
            ...records[index],
            ...updates,
            updatedAt: now()
        };

        saveRecords(areaName, records);

        return records[index];
    }

    /* -----------------------------------------------------
       APPROVAL ENGINE INTEGRATION

       Uses the same workflow data created by
       administration/approvals.js
    ----------------------------------------------------- */

    function findApprovalWorkflow(transactionType, record) {
        const workflows = getWorkflows();

        const amount = number(
            record.amount ??
            record.estimatedAmount ??
            record.netPayable
        );

        const matched = workflows.find(workflow => {
            if (workflow.status !== "Active") return false;

            if (workflow.transactionType !== transactionType) {
                return false;
            }

            const min = workflow.minAmount === ""
                ? 0
                : number(workflow.minAmount);

            const max = workflow.maxAmount === ""
                ? Infinity
                : number(workflow.maxAmount);

            if (amount < min || amount > max) return false;

            const workflowProject = workflow.project || "All Projects";
            const recordProject = record.project || "All Projects";

            if (
                workflowProject !== "All Projects" &&
                workflowProject !== recordProject
            ) {
                return false;
            }

            const workflowBudget = workflow.budgetHead || "All Budget Heads";
            const recordBudget = record.budgetHead || "All Budget Heads";

            if (
                workflowBudget !== "All Budget Heads" &&
                workflowBudget !== recordBudget
            ) {
                return false;
            }

            return Array.isArray(workflow.levels) &&
                workflow.levels.length > 0;
        });

        return matched || ensureFallbackWorkflow(transactionType);
    }

    function submitForApproval(areaName, recordId, transactionType) {
        const record = findRecord(areaName, recordId);

        if (!record) return;

        const canSubmitDraftPR = areaName === "requisitions" && record.status === "Draft" && allowed("create", areaName);
        if (!allowed("edit", areaName) && !canSubmitDraftPR) {
            alert("You do not have permission to submit this record.");
            return;
        }

        const submitableStatuses = areaName === "payments"
            ? ["Requested", "Rejected"]
            : ["Draft", "Rejected"];

        if (!submitableStatuses.includes(record.status)) {
            alert("This record cannot be submitted in its current status.");
            return;
        }

        const workflow = findApprovalWorkflow(transactionType, record);

        if (!workflow) {
            alert(
                `No active approval workflow found for "${transactionType}".\n\n` +
                "Please configure an active workflow in Administration → Approval Workflows."
            );
            return;
        }

        const updated = updateRecord(areaName, recordId, {
            status: "Pending Approval",
            workflowId: workflow.id,
            workflowName: workflow.name,
            approvalLevel: 0,
            approvalHistory: [],
            submittedBy: actor,
            submittedAt: now(),
            rejectionReason: ""
        });

        audit(
            "SUBMIT_FOR_APPROVAL",
            areaName,
            updated,
            `${transactionType} submitted to ${workflow.name}`
        );

        render();
    }

    function processApproval(areaName, recordId, decision) {
        if (!allowed("approve", areaName)) {
            alert("You do not have approval permission.");
            return;
        }

        const record = findRecord(areaName, recordId);

        if (!record || record.status !== "Pending Approval") return;

        const txTypeByArea = {
            requisitions: "Purchase Requisition",
            orders: "Purchase Order",
            bills: "Vendor Bill",
            payments: "Payment Request"
        };
        const workflow = getWorkflows().find(
            item => item.id === record.workflowId
        ) || (txTypeByArea[areaName] ? ensureFallbackWorkflow(txTypeByArea[areaName]) : null);

        if (!workflow || workflow.status !== "Active") {
            alert("The linked approval workflow is missing or inactive.");
            return;
        }

        const levels = workflow.levels || [];
        const levelIndex = number(record.approvalLevel);
        const currentLevel = levels[levelIndex];

        if (!currentLevel) {
            alert("Approval level configuration is invalid.");
            return;
        }

        if (
            roleId !== "admin" &&
            roleId !== currentLevel.roleId
        ) {
            alert(
                `This approval is assigned to: ${currentLevel.roleId}`
            );
            return;
        }

        let history = Array.isArray(record.approvalHistory)
            ? [...record.approvalHistory]
            : [];

        if (decision === "Reject") {
            const reason = prompt("Enter rejection reason:");

            if (!reason || !reason.trim()) return;

            history.push({
                level: levelIndex + 1,
                levelName: currentLevel.name,
                roleId: currentLevel.roleId,
                actor,
                decision: "Rejected",
                reason: reason.trim(),
                date: now()
            });

            const updated = updateRecord(areaName, recordId, {
                status: "Rejected",
                approvalHistory: history,
                rejectionReason: reason.trim(),
                rejectedBy: actor,
                rejectedAt: now()
            });

            audit("REJECT", areaName, updated, reason.trim());

            render();
            return;
        }

        history.push({
            level: levelIndex + 1,
            levelName: currentLevel.name,
            roleId: currentLevel.roleId,
            actor,
            decision: "Approved",
            date: now()
        });

        const nextIndex = levelIndex + 1;
        const isFinal = nextIndex >= levels.length;

        if (isFinal && areaName === "bills") {
            try {
                postVendorBill({
                    id: record.id,
                    invoiceNo: record.invoiceNo,
                    vendor: record.vendor,
                    billDate: record.billDate,
                    dueDate: record.dueDate,
                    project: record.project,
                    tower: record.tower,
                    phase: record.phase,
                    budgetHead: record.budgetHead,
                    subtotal: record.subtotal,
                    vatRate: record.vatRate,
                    aitRate: record.aitRate,
                    tdsRate: record.tdsRate,
                    vatAmount: record.vatAmount,
                    aitAmount: record.aitAmount,
                    tdsAmount: record.tdsAmount,
                    otherDeduction: record.otherDeduction,
                    netPayable: record.netPayable,
                    attachmentRef: record.attachmentRef,
                    workflowId: record.workflowId,
                    approvalHistory: history,
                    source: "Approved Procurement Bill"
                });
            } catch (error) {
                alert(error.message || "Unable to post approved vendor bill.");
                return;
            }
        }

        const updated = updateRecord(areaName, recordId, {
            status: isFinal ? "Approved" : "Pending Approval",
            approvalLevel: nextIndex,
            approvalHistory: history,
            approvedBy: isFinal ? actor : record.approvedBy,
            approvedAt: isFinal ? now() : record.approvedAt
        });

        audit(
            "APPROVE",
            areaName,
            updated,
            isFinal
                ? `${workflow.name} completed`
                : `${currentLevel.name} approved`
        );

        render();
    }

    function approvalActionButtons(record, areaName) {
        if (record.status !== "Pending Approval") return "";

        const txTypeByArea = {
            requisitions: "Purchase Requisition",
            orders: "Purchase Order",
            bills: "Vendor Bill",
            payments: "Payment Request"
        };
        const workflow = getWorkflows().find(
            item => item.id === record.workflowId
        ) || (txTypeByArea[areaName] ? ensureFallbackWorkflow(txTypeByArea[areaName]) : null);

        if (!workflow || workflow.status !== "Active") {
            return `<span class="erp-note">Workflow unavailable</span>`;
        }

        const level = workflow.levels?.[number(record.approvalLevel)];

        if (!level) return "";

        if (
            roleId !== "admin" &&
            roleId !== level.roleId
        ) {
            return `<span class="erp-note">Waiting: ${esc(level.roleId)}</span>`;
        }

        if (!allowed("approve", areaName)) return "";

        return `
            <button
                type="button"
                class="erp-btn erp-btn-small"
                data-approve="${esc(record.id)}"
            >Approve</button>

            <button
                type="button"
                class="erp-btn erp-btn-small"
                data-reject="${esc(record.id)}"
            >Reject</button>
        `;
    }

    /* -----------------------------------------------------
       BUSINESS WORKFLOWS
    ----------------------------------------------------- */

    function createRFQFromPR(pr) {
        if (pr.status !== "Approved") {
            alert("Only an approved PR can start an RFQ.");
            return;
        }

        const existing = read("rfqs").some(
            item => item.prNo === pr.prNo
        );

        if (existing) {
            alert("An RFQ already exists for this PR.");
            return;
        }

        const records = read("rfqs");

        const item = {
            id: createId(),
            rfqNo: generateNumber("RFQ", records, "rfqNo"),
            prNo: pr.prNo,
            vendor: "",
            rate: "",
            quantity: number(pr.quantity),
            totalAmount: 0,
            leadTime: "",
            warranty: "",
            deliveryTerms: "",
            terms: "",
            selected: "No",
            createdAt: now()
        };

        records.unshift(item);
        write("rfqs", records);

        updateRecord("requisitions", pr.id, {
            status: "RFQ in Progress"
        });

        audit("CREATE", "rfq", item, `RFQ created from ${pr.prNo}`);

        active = "rfq";
        render();
    }

    function createPOFromSelectedQuote(quote) {
        if (quote.selected !== "Yes") {
            alert("Select this quote first.");
            return;
        }

        const pr = read("requisitions").find(
            item => item.prNo === quote.prNo
        );

        if (!pr || !["Approved", "RFQ in Progress"].includes(pr.status)) {
            alert("The linked PR is not eligible for PO creation.");
            return;
        }

        const existing = read("purchase_orders").some(
            item => item.prNo === quote.prNo
        );

        if (existing) {
            alert("A PO already exists for this PR.");
            return;
        }

        const records = read("purchase_orders");

        const po = {
            id: createId(),
            poNo: generateNumber("PO", records, "poNo"),
            vendor: quote.vendor,
            prNo: quote.prNo,
            project: pr.project,
            budgetHead: pr.budgetHead,
            amount: number(quote.totalAmount) ||
                number(quote.rate) * number(quote.quantity || pr.quantity),
            deliveryDate: "",
            terms: quote.terms || "",
            status: "Draft",
            createdAt: now()
        };

        records.unshift(po);
        write("purchase_orders", records);

        updateRecord("requisitions", pr.id, {
            status: "PO Created"
        });

        audit("CREATE", "orders", po, `PO created from ${quote.rfqNo}`);

        active = "orders";
        render();
    }

    function markPaymentPaid(paymentId) {
        if (!allowed("approve", "payments")) {
            alert("Accounts approval permission is required.");
            return;
        }

        const payment = findRecord("payments", paymentId);

        if (!payment || payment.status !== "Approved") {
            alert("Only approved payment requests can be marked paid.");
            return;
        }

        const bill = read("bills").find(
            item => item.invoiceNo === payment.invoiceNo
        );
        if (!bill) {
            alert("The approved payment request has no linked vendor bill.");
            return;
        }

        try {
            const apRecord = postVendorBill({
                id: bill.id,
                invoiceNo: bill.invoiceNo,
                vendor: bill.vendor,
                billDate: bill.billDate,
                dueDate: bill.dueDate,
                project: bill.project,
                tower: bill.tower,
                phase: bill.phase,
                budgetHead: bill.budgetHead,
                subtotal: bill.subtotal,
                vatRate: bill.vatRate,
                aitRate: bill.aitRate,
                tdsRate: bill.tdsRate,
                vatAmount: bill.vatAmount,
                aitAmount: bill.aitAmount,
                tdsAmount: bill.tdsAmount,
                otherDeduction: bill.otherDeduction,
                netPayable: bill.netPayable,
                attachmentRef: bill.attachmentRef,
                workflowId: bill.workflowId,
                approvalHistory: bill.approvalHistory,
                source: "Approved Procurement Bill"
            });
            postVendorPayment({
                apId: apRecord.id,
                reference: payment.requestNo,
                sourceId: payment.id,
                amount: payment.amount,
                date: now().slice(0, 10),
                method: payment.method,
                workflowId: payment.workflowId,
                approvalHistory: payment.approvalHistory,
                source: "Procurement Payment"
            });
        } catch (error) {
            alert(error.message || "Unable to post vendor payment.");
            return;
        }

        const updated = updateRecord("payments", paymentId, {
            status: "Paid",
            paidBy: actor,
            paidAt: now()
        });

        if (bill) {
            updateRecord("bills", bill.id, {
                status: "Paid"
            });
        }

        audit("PAYMENT_MARKED_PAID", "payments", updated,
            "Payment marked paid in prototype");

        render();
    }

    function createPaymentFromBill(bill) {
        if (!["Approved", "Payment Requested"].includes(bill.status)) {
            alert("Only an approved bill can create a payment request.");
            return;
        }

        const existing = read("payment_requests").some(
            item => item.invoiceNo === bill.invoiceNo
        );

        if (existing) {
            alert("A payment request already exists for this invoice.");
            return;
        }

        const records = read("payment_requests");

        const payment = {
            id: createId(),
            requestNo: generateNumber("PAY", records, "requestNo"),
            invoiceNo: bill.invoiceNo,
            vendor: bill.vendor,
            amount: number(bill.netPayable),
            dueDate: "",
            method: "Bank Transfer",
            status: "Requested",
            createdAt: now()
        };

        records.unshift(payment);
        write("payment_requests", records);

        updateRecord("bills", bill.id, {
            status: "Payment Requested"
        });

        audit("CREATE", "payments", payment,
            `Payment request created for ${bill.invoiceNo}`);

        active = "payments";
        render();
    }

    function calculateBill(data) {
        const subtotal = number(data.subtotal);
        const vat = subtotal * number(data.vatRate) / 100;
        const ait = subtotal * number(data.aitRate) / 100;
        const tds = subtotal * number(data.tdsRate) / 100;
        const other = number(data.otherDeduction);

        data.vatAmount = Number(vat.toFixed(2));
        data.aitAmount = Number(ait.toFixed(2));
        data.tdsAmount = Number(tds.toFixed(2));

        data.netPayable = Number(
            (subtotal + vat - ait - tds - other).toFixed(2)
        );

        return data;
    }

    function validateGRN(data, recordId = "") {
        const po = read("purchase_orders").find(
            item => item.poNo === data.poNo
        );

        if (!po) {
            alert("The selected PO number does not exist.");
            return false;
        }

        const received = number(data.receivedQty);
        const accepted = number(data.acceptedQty);
        const damaged = number(data.damagedQty);
        const status = String(data.status || "");

        if (received <= 0) {
            alert("Received quantity must be greater than zero.");
            return false;
        }

        if (accepted < 0 || damaged < 0) {
            alert("Quantity cannot be negative.");
            return false;
        }

        if (accepted + damaged > received) {
            alert(
                "Accepted quantity + damaged quantity cannot exceed received quantity."
            );
            return false;
        }

        if (["Accepted", "Partially Accepted"].includes(status) && accepted <= 0) {
            alert("Accepted GRNs must have a positive accepted quantity.");
            return false;
        }

        const previous = read("grn")
            .filter(item => item.poNo === data.poNo && item.id !== recordId)
            .reduce((sum, item) => sum + number(item.receivedQty), 0);

        const ordered = number(po.quantity || 0);

        if (ordered > 0 && previous + received > ordered) {
            alert("Received quantity exceeds the PO quantity.");
            return false;
        }

        return true;
    }

    function updatePOReceiptStatus(poNo) {
        const po = read("purchase_orders").find(
            item => item.poNo === poNo
        );

        if (!po) return;

        const grns = read("grn").filter(item => item.poNo === poNo);

        const accepted = grns.reduce(
            (sum, item) => sum + number(item.acceptedQty),
            0
        );

        const ordered = number(po.quantity || 0);

        let status = "Partially Received";

        if (ordered > 0 && accepted >= ordered) {
            status = "Received";
        }

        updateRecord("orders", po.id, { status });
    }

    /* -----------------------------------------------------
       RENDER HELPERS
    ----------------------------------------------------- */

    function getStatusClass(status) {
        const value = String(status || "").toLowerCase();

        if (
            value.includes("approved") ||
            value.includes("paid") ||
            value.includes("received") ||
            value.includes("closed") ||
            value.includes("accepted")
        ) return "is-success";

        if (
            value.includes("rejected") ||
            value.includes("cancelled") ||
            value.includes("inactive")
        ) return "is-danger";

        if (
            value.includes("pending") ||
            value.includes("draft") ||
            value.includes("requested") ||
            value.includes("hold")
        ) return "is-warning";

        return "";
    }

    function renderTabs() {
        return `
            <nav class="erp-domain-tabs" aria-label="Procurement sections">
                ${NAV_ITEMS.map(([key, label]) => `
                    <button
                        type="button"
                        class="erp-domain-tab ${active === key ? "is-active" : ""}"
                        data-area="${key}"
                    >${label}</button>
                `).join("")}
            </nav>
        `;
    }

    function renderStats(records) {
        const pending = records.filter(item =>
            /pending|draft|requested|inspection/i.test(item.status || "")
        ).length;

        const completed = records.filter(item =>
            /approved|received|paid|closed/i.test(item.status || "")
        ).length;

        return `
            <div class="erp-stat-grid">
                <article class="erp-stat-card">
                    <span>${esc(AREAS[active].title)} records</span>
                    <strong>${records.length}</strong>
                </article>

                <article class="erp-stat-card">
                    <span>Pending / Draft</span>
                    <strong>${pending}</strong>
                </article>

                <article class="erp-stat-card">
                    <span>Approved / Completed</span>
                    <strong>${completed}</strong>
                </article>
            </div>
        `;
    }

    function renderTable(records) {
        const cfg = AREAS[active];

        if (!records.length) {
            return `
                <div class="erp-empty">
                    No records found in this register.
                </div>
            `;
        }

        const visibleFields = cfg.fields.slice(0, 5);

        return `
            <div class="erp-table-wrap">
                <table class="erp-table">
                    <thead>
                        <tr>
                            ${visibleFields.map(field =>
                                `<th>${esc(field[1])}</th>`
                            ).join("")}
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${records.map(record => {
                            const status = record.status || "Recorded";

                            return `
                                <tr>
                                    ${visibleFields.map(field => `
                                        <td>${esc(record[field[0]] ?? "—")}</td>
                                    `).join("")}

                                    <td>
                                        <span
                                            class="erp-status ${getStatusClass(status)}"
                                        >${esc(status)}</span>
                                    </td>

                                    <td>
                                        <div class="erp-module-actions">
                                            ${allowed("edit") &&
                                                active !== "ledger" &&
                                                (
                                                    active !== "requisitions" ||
                                                    ["Draft", "Rejected"].includes(record.status)
                                                )
                                                ? `<button
                                                    type="button"
                                                    class="erp-btn erp-btn-small"
                                                    data-edit="${esc(record.id)}"
                                                >Edit</button>`
                                                : ""
                                            }

                                            ${approvalActionButtons(record, active)}

                                            ${active === "requisitions" &&
                                                record.status === "Approved"
                                                ? `<button
                                                    type="button"
                                                    class="erp-btn erp-btn-small"
                                                    data-create-rfq="${esc(record.id)}"
                                                >Start RFQ</button>`
                                                : ""
                                            }

                                            ${active === "rfq" &&
                                                record.selected === "Yes"
                                                ? `<button
                                                    type="button"
                                                    class="erp-btn erp-btn-small"
                                                    data-create-po="${esc(record.id)}"
                                                >Create PO</button>`
                                                : ""
                                            }

                                            ${active === "bills" &&
                                                ["Approved", "Payment Requested"].includes(record.status)
                                                ? `<button
                                                    type="button"
                                                    class="erp-btn erp-btn-small"
                                                    data-create-payment="${esc(record.id)}"
                                                >Create Payment</button>`
                                                : ""
                                            }

                                            ${active === "payments" &&
                                                record.status === "Approved"
                                                ? `<button
                                                    type="button"
                                                    class="erp-btn erp-btn-small"
                                                    data-mark-paid="${esc(record.id)}"
                                                >Mark Paid</button>`
                                                : ""
                                            }

                                            ${active === "requisitions" &&
                                                ["Draft", "Rejected"].includes(record.status) &&
                                                (allowed("edit") || (record.status === "Draft" && allowed("create")))
                                                ? `<button
                                                    type="button"
                                                    class="erp-btn erp-btn-small"
                                                    data-submit-pr="${esc(record.id)}"
                                                >Submit for Approval</button>`
                                                : ""
                                            }

                                            ${active === "orders" &&
                                                record.status === "Draft" &&
                                                allowed("edit")
                                                ? `<button
                                                    type="button"
                                                    class="erp-btn erp-btn-small"
                                                    data-submit-po="${esc(record.id)}"
                                                >Submit</button>`
                                                : ""
                                            }

                                            ${active === "bills" &&
                                                record.status === "Draft" &&
                                                allowed("edit")
                                                ? `<button
                                                    type="button"
                                                    class="erp-btn erp-btn-small"
                                                    data-submit-bill="${esc(record.id)}"
                                                >Submit</button>`
                                                : ""
                                            }

                                            ${active === "payments" &&
                                                record.status === "Requested" &&
                                                allowed("edit")
                                                ? `<button
                                                    type="button"
                                                    class="erp-btn erp-btn-small"
                                                    data-submit-payment="${esc(record.id)}"
                                                >Submit</button>`
                                                : ""
                                            }
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        `;
    }

    /* -----------------------------------------------------
       ANALYTICS
    ----------------------------------------------------- */

    function renderAnalytics() {
        const vendors = read("vendors");
        const prs = read("requisitions");
        const rfqs = read("rfqs");
        const orders = read("purchase_orders");
        const grns = read("grn");
        const bills = read("bills");
        const payments = read("payment_requests");

        const totalSpend = bills
            .filter(item => ["Approved", "Payment Requested", "Paid"].includes(item.status))
            .reduce((sum, item) => sum + number(item.netPayable), 0);

        const paidAmount = payments
            .filter(item => item.status === "Paid")
            .reduce((sum, item) => sum + number(item.amount), 0);

        const outstanding = Math.max(0, totalSpend - paidAmount);

        const delayed = orders.filter(po => {
            if (!po.deliveryDate) return false;

            const date = new Date(po.deliveryDate);

            return (
                date < new Date() &&
                !["Received", "Closed", "Cancelled"].includes(po.status)
            );
        });

        const vendorSpend = {};

        bills
            .filter(item => ["Approved", "Payment Requested", "Paid"].includes(item.status))
            .forEach(item => {
                const name = item.vendor || "Unknown vendor";
                vendorSpend[name] = (vendorSpend[name] || 0) +
                    number(item.netPayable);
            });

        const rankedVendors = Object.entries(vendorSpend)
            .sort((a, b) => b[1] - a[1]);

        root.innerHTML = `
            <section class="erp-module">
                <div class="erp-module-heading">
                    <div>
                        <span class="erp-section-eyebrow">
                            PROCUREMENT ANALYTICS
                        </span>
                        <h1>Procurement Analytics</h1>
                        <p>Procurement spend, vendor performance and purchasing pipeline.</p>
                    </div>
                </div>

                ${renderTabs()}

                <div class="erp-stat-grid">
                    <article class="erp-stat-card">
                        <span>Registered Vendors</span>
                        <strong>${vendors.length}</strong>
                    </article>

                    <article class="erp-stat-card">
                        <span>Total Purchase Orders</span>
                        <strong>${orders.length}</strong>
                    </article>

                    <article class="erp-stat-card">
                        <span>Approved Invoice Net Payable</span>
                        <strong>${money(totalSpend)}</strong>
                    </article>

                    <article class="erp-stat-card">
                        <span>Outstanding Payable</span>
                        <strong>${money(outstanding)}</strong>
                    </article>
                </div>

                <div class="erp-card">
                    <h2>Procurement Pipeline</h2>

                    <div class="erp-stat-grid">
                        <article class="erp-stat-card">
                            <span>Purchase Requisitions</span>
                            <strong>${prs.length}</strong>
                        </article>

                        <article class="erp-stat-card">
                            <span>RFQ / Quotations</span>
                            <strong>${rfqs.length}</strong>
                        </article>

                        <article class="erp-stat-card">
                            <span>Goods Receipts</span>
                            <strong>${grns.length}</strong>
                        </article>

                        <article class="erp-stat-card">
                            <span>Payment Requests</span>
                            <strong>${payments.length}</strong>
                        </article>
                    </div>
                </div>

                <div class="erp-card">
                    <h2>Vendor Spend Ranking</h2>

                    ${rankedVendors.length
                        ? `<div class="erp-table-wrap">
                            <table class="erp-table">
                                <thead>
                                    <tr>
                                        <th>Vendor</th>
                                        <th>Approved Invoice Spend</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${rankedVendors.map(([vendor, amount]) => `
                                        <tr>
                                            <td>${esc(vendor)}</td>
                                            <td>${money(amount)}</td>
                                        </tr>
                                    `).join("")}
                                </tbody>
                            </table>
                        </div>`
                        : `<p class="erp-empty">No approved vendor invoices available.</p>`
                    }
                </div>

                <div class="erp-card">
                    <h2>Delayed Deliveries</h2>
                    <p>
                        ${delayed.length} purchase order(s) have passed their
                        expected delivery date and are not yet received or closed.
                    </p>
                </div>

                <div class="erp-card">
                    <h2>Procurement Savings</h2>
                    <p>
                        Savings comparison is not calculated yet. It requires
                        comparable quotations for the same PR, quantity and
                        specification, plus the final selected quotation.
                    </p>
                </div>

                <div class="erp-card erp-note">
                    Analytics use locally stored prototype records. Figures
                    depend on accurate links between PR, RFQ, PO, GRN and bills.
                </div>
            </section>
        `;

        bindTabs();
    }

    /* -----------------------------------------------------
       MAIN RENDER
    ----------------------------------------------------- */

    function render() {
        if (!root) return;

        if (active === "analytics") {
            renderAnalytics();
            return;
        }

        const cfg = AREAS[active];

        const allRecords = getRecords(active);

        const filtered = allRecords.filter(item =>
            JSON.stringify(item)
                .toLowerCase()
                .includes(searchTerm.toLowerCase())
        );

        root.innerHTML = `
            <section class="erp-module">

                <div class="erp-module-heading">
                    <div>
                        <span class="erp-section-eyebrow">
                            PROCUREMENT
                        </span>

                        <h1>${esc(cfg.title)}</h1>

                        <p>
                            Manage procurement operations and linked
                            purchasing records.
                        </p>
                    </div>

                    <div class="erp-module-actions">
                        ${allowed("create") && active !== "ledger"
                            ? `<button
                                type="button"
                                class="erp-btn erp-btn-primary"
                                data-add
                            >+ Add Record</button>`
                            : ""
                        }

                        ${allowed("export")
                            ? `<button
                                type="button"
                                class="erp-btn erp-btn-secondary"
                                data-export
                            >Export CSV</button>`
                            : ""
                        }
                    </div>
                </div>

                ${renderTabs()}

                ${renderStats(allRecords)}

                <div class="erp-card">

                    <div class="erp-card-header">
                        <div>
                            <h2>${esc(cfg.title)} Register</h2>
                            <p>
                                ${filtered.length} record(s) found.
                            </p>
                        </div>

                        <input
                            type="search"
                            class="erp-search"
                            data-search
                            placeholder="Search records..."
                            value="${esc(searchTerm)}"
                        >
                    </div>

                    ${renderTable(filtered)}

                </div>

                ${active === "bills" ? `
                    <div class="erp-card">
                        <h2>Invoice Calculation</h2>
                        <p>
                            Net payable = Subtotal + VAT − AIT − TDS
                            − Other deductions.
                        </p>
                        <p class="erp-note">
                            Confirm local tax rules and accounting treatment
                            with Accounts before using actual financial data.
                        </p>
                    </div>
                ` : ""}

                ${active === "grn" ? `
                    <div class="erp-card erp-note">
                        Accepted quantities are posted to Inventory as a batch
                        for the selected item and receiving store.
                    </div>
                ` : ""}

                ${active === "payments" ? `
                    <div class="erp-card erp-note">
                        Marking a request as Paid is a prototype status update.
                        No bank transfer or real accounting entry is performed.
                    </div>
                ` : ""}

            </section>
        `;

        bindTabs();

        root.querySelector("[data-add]")?.addEventListener(
            "click",
            () => openForm()
        );

        root.querySelector("[data-export]")?.addEventListener(
            "click",
            exportCSV
        );

        const searchInput = root.querySelector("[data-search]");

        searchInput?.addEventListener("input", event => {
            searchTerm = event.target.value;
            const cursor = event.target.selectionStart;

            render();

            const newInput = root.querySelector("[data-search]");

            newInput?.focus();
            newInput?.setSelectionRange(cursor, cursor);
        });

        root.querySelectorAll("[data-edit]").forEach(button => {
            button.addEventListener("click", () => {
                const record = findRecord(active, button.dataset.edit);
                if (record) openForm(record);
            });
        });

        root.querySelectorAll("[data-approve]").forEach(button => {
            button.addEventListener("click", () => {
                processApproval(active, button.dataset.approve, "Approve");
            });
        });

        root.querySelectorAll("[data-reject]").forEach(button => {
            button.addEventListener("click", () => {
                processApproval(active, button.dataset.reject, "Reject");
            });
        });

        root.querySelectorAll("[data-submit-pr]").forEach(button => {
            button.addEventListener("click", () => {
                submitForApproval(
                    "requisitions",
                    button.dataset.submitPr,
                    "Purchase Requisition"
                );
            });
        });

        root.querySelectorAll("[data-submit-po]").forEach(button => {
            button.addEventListener("click", () => {
                submitForApproval(
                    "orders",
                    button.dataset.submitPo,
                    "Purchase Order"
                );
            });
        });

        root.querySelectorAll("[data-submit-bill]").forEach(button => {
            button.addEventListener("click", () => {
                submitForApproval(
                    "bills",
                    button.dataset.submitBill,
                    "Vendor Bill"
                );
            });
        });

        root.querySelectorAll("[data-submit-payment]").forEach(button => {
            button.addEventListener("click", () => {
                submitForApproval(
                    "payments",
                    button.dataset.submitPayment,
                    "Payment Request"
                );
            });
        });

        root.querySelectorAll("[data-create-rfq]").forEach(button => {
            button.addEventListener("click", () => {
                const pr = findRecord(
                    "requisitions",
                    button.dataset.createRfq
                );

                if (pr) createRFQFromPR(pr);
            });
        });

        root.querySelectorAll("[data-create-po]").forEach(button => {
            button.addEventListener("click", () => {
                const quote = findRecord("rfq", button.dataset.createPo);
                if (quote) createPOFromSelectedQuote(quote);
            });
        });

        root.querySelectorAll("[data-create-payment]").forEach(button => {
            button.addEventListener("click", () => {
                const bill = findRecord("bills", button.dataset.createPayment);
                if (bill) createPaymentFromBill(bill);
            });
        });

        root.querySelectorAll("[data-mark-paid]").forEach(button => {
            button.addEventListener("click", () => {
                markPaymentPaid(button.dataset.markPaid);
            });
        });
    }

    function bindTabs() {
        root.querySelectorAll("[data-area]").forEach(button => {
            button.addEventListener("click", () => {
                active = button.dataset.area;
                searchTerm = "";
                render();
            });
        });
    }

    /* -----------------------------------------------------
       CREATE / EDIT FORM
    ----------------------------------------------------- */

    function openForm(record = null, prefill = null) {
        const isEdit = Boolean(record && record.id);
        const sourceValues = isEdit ? record : (prefill || {});

        if (
            active === "requisitions" &&
            isEdit &&
            !["Draft", "Rejected"].includes(record.status)
        ) {
            alert("Only draft or rejected purchase requisitions can be edited.");
            return;
        }

        if (!allowed(isEdit ? "edit" : "create")) {
            alert("You do not have permission for this action.");
            return;
        }

        const cfg = AREAS[active];

        if (!cfg.fields.length) return;

        modal?.remove();

        modal = document.createElement("div");
        modal.className = "erp-modal-backdrop";

        const formFields = active === "requisitions"
            ? cfg.fields.filter(([name]) => name !== "status")
            : cfg.fields;

        const fieldsHTML = formFields.map(field => {
            const [name, label, type, required] = field;
            let value = sourceValues?.[name] ?? "";

            if (name === "prNo" && active === "requisitions" && !isEdit) {
                value = generateNumber("PR", read("requisitions"), "prNo");
            }

            if (name === "rfqNo" && active === "rfq" && !isEdit) {
                value = generateNumber("RFQ", read("rfqs"), "rfqNo");
            }

            if (name === "poNo" && active === "orders" && !isEdit) {
                value = generateNumber("PO", read("purchase_orders"), "poNo");
            }

            if (name === "grnNo" && active === "grn" && !isEdit) {
                value = generateNumber("GRN", read("grn"), "grnNo");
            }

            if (name === "invoiceNo" && active === "bills" && !isEdit) {
                value = generateNumber("BILL", read("bills"), "invoiceNo");
            }

            if (name === "requestNo" && active === "payments" && !isEdit) {
                value = generateNumber("PAY", read("payment_requests"), "requestNo");
            }

            if (name === "requester" && !isEdit) {
                value = actor;
            }

            if (name === "status" && !isEdit) {
                const defaults = {
                    requisitions: "Draft",
                    rfq: "No",
                    orders: "Draft",
                    grn: "Pending Inspection",
                    bills: "Draft",
                    payments: "Requested",
                    vendors: "Active",
                    ledger: "Adjustment"
                };

                value = defaults[active] || value;
            }

            const requiredAttr = required ? "required" : "";

            if (type === "textarea") {
                return `
                    <label class="erp-field">
                        <span>${esc(label)}</span>
                        <textarea
                            name="${esc(name)}"
                            ${requiredAttr}
                        >${esc(value)}</textarea>
                    </label>
                `;
            }

            if (type.startsWith("select:")) {
                const options = type.slice(7).split("|");

                return `
                    <label class="erp-field">
                        <span>${esc(label)}</span>
                        <select name="${esc(name)}" ${requiredAttr}>
                            ${options.map(option => `
                                <option
                                    value="${esc(option)}"
                                    ${option === value ? "selected" : ""}
                                >${esc(option)}</option>
                            `).join("")}
                        </select>
                    </label>
                `;
            }

            return `
                <label class="erp-field">
                    <span>${esc(label)}</span>
                    <input
                        name="${esc(name)}"
                        type="${esc(type)}"
                        value="${esc(value)}"
                        ${requiredAttr}
                        ${type === "number" ? 'step="0.01" min="0"' : ""}
                    >
                </label>
            `;
        }).join("");

        modal.innerHTML = `
            <div class="erp-modal erp-modal-wide">

                <div class="erp-modal-head">
                    <div>
                        <h2>
                            ${isEdit ? "Edit" : "Create"}
                            ${esc(cfg.title)}
                        </h2>
                    </div>

                    <button
                        type="button"
                        data-close
                        aria-label="Close"
                    >×</button>
                </div>

                <form data-form>
                    <div class="erp-form-grid">
                        ${fieldsHTML}
                    </div>

                    <div class="erp-modal-actions">
                        <button
                            type="button"
                            class="erp-btn erp-btn-secondary"
                            data-close
                        >Cancel</button>

                        <button
                            type="submit"
                            class="erp-btn erp-btn-primary"
                        >Save Record</button>
                    </div>
                </form>

            </div>
        `;

        root.appendChild(modal);

        modal.querySelectorAll("[data-close]").forEach(button => {
            button.addEventListener("click", () => modal.remove());
        });

        modal.addEventListener("click", event => {
            if (event.target === modal) modal.remove();
        });

        modal.querySelector("[data-form]").addEventListener(
            "submit",
            event => {
                event.preventDefault();

                const formData = Object.fromEntries(
                    new FormData(event.currentTarget)
                );

                if (active === "requisitions" && !isEdit) {
                    formData.status = "Draft";
                }

                cfg.fields.forEach(field => {
                    const [name, , type] = field;

                    if (type === "number") {
                        formData[name] = number(formData[name]);
                    }
                });

                if (active === "requisitions") {
                    formData.estimatedAmount =
                        number(formData.quantity) *
                        number(formData.estimatedRate);
                }

                if (active === "rfq") {
                    formData.totalAmount =
                        number(formData.rate) *
                        number(formData.quantity);
                }

                if (active === "bills") {
                    calculateBill(formData);
                }

                if (active === "grn" && !validateGRN(formData, record?.id)) {
                    return;
                }

                if (active === "vendors" && formData.rating) {
                    if (
                        number(formData.rating) < 1 ||
                        number(formData.rating) > 5
                    ) {
                        alert("Vendor rating must be between 1 and 5.");
                        return;
                    }
                }

                if (
                    active === "rfq" &&
                    formData.selected === "Yes"
                ) {
                    const otherSelected = read("rfqs").some(item =>
                        item.prNo === formData.prNo &&
                        item.selected === "Yes" &&
                        item.id !== record?.id
                    );

                    if (otherSelected) {
                        alert("Only one quote can be selected for a PR.");
                        return;
                    }
                }

                const records = read(cfg.key);

                let savedRecord;

                if (isEdit) {
                    const index = records.findIndex(
                        item => item.id === record.id
                    );

                    if (index < 0) {
                        alert("Record no longer exists.");
                        return;
                    }

                    savedRecord = {
                        ...records[index],
                        ...formData,
                        updatedAt: now()
                    };

                    records[index] = savedRecord;
                } else {
                    savedRecord = {
                        id: createId(),
                        ...(prefill?.boqRef ? { boqRef: prefill.boqRef } : {}),
                        ...formData,
                        createdAt: now(),
                        createdBy: actor
                    };

                    records.unshift(savedRecord);
                }

                if (active === "grn") {
                    try {
                        applyGoodsReceipt(savedRecord);
                    } catch (error) {
                        alert(error.message);
                        return;
                    }
                }

                audit(
                    isEdit ? "UPDATE" : "CREATE",
                    active,
                    savedRecord,
                    `${cfg.title} ${isEdit ? "updated" : "created"}`
                );

                saveRecords(active, records);

                if (active === "grn") {
                    updatePOReceiptStatus(savedRecord.poNo);
                }

                modal.remove();
                modal = null;

                render();
            }
        );
    }

    /* -----------------------------------------------------
       CSV EXPORT
    ----------------------------------------------------- */

    function exportCSV() {
        if (!allowed("export")) {
            alert("You do not have export permission.");
            return;
        }

        const records = getRecords(active);

        if (!records.length) {
            alert("No records available to export.");
            return;
        }

        const columns = Object.keys(records[0]);

        const csv = [
            columns.map(value => `"${String(value).replace(/"/g, '""')}"`).join(","),
            ...records.map(record =>
                columns.map(key =>
                    `"${String(record[key] ?? "").replace(/"/g, '""')}"`
                ).join(",")
            )
        ].join("\n");

        const blob = new Blob(
            ["\uFEFF" + csv],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `procurement-${active}.csv`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    }

    /* -----------------------------------------------------
       INITIALIZE
    ----------------------------------------------------- */

    render();

    try {
        const rawPrefill = localStorage.getItem("estatepro_boq_pr_prefill");
        if (rawPrefill) {
            localStorage.removeItem("estatepro_boq_pr_prefill");
            const prefill = JSON.parse(rawPrefill);
            if (prefill && typeof prefill === "object") {
                active = "requisitions";
                render();
                if (allowed("create", "requisitions")) {
                    openForm(null, prefill);
                }
            }
        }
    } catch (error) {
        console.warn("Could not load BOQ PR prefill:", error);
    }

    return {
        refresh: render,

        destroy() {
            modal?.remove();
            modal = null;
            root.innerHTML = "";
        }
    };
}

/* ---------------------------------------------------------
   EXISTING PAGE EXPORTS — KEEP THESE NAMES
--------------------------------------------------------- */

export const initVendorsModule = (root, role, user) =>
    initProcurementModule(root, role, user, "vendors");

export const initPurchaseOrdersModule = (root, role, user) =>
    initProcurementModule(root, role, user, "orders");

export const initProcurementRequisitionsModule = (root, role, user) =>
    initProcurementModule(root, role, user, "requisitions");

export const initProcurementCatalogModule = (root, role, user) =>
    initProcurementModule(root, role, user, "catalog");

export const initProcurementRFQModule = (root, role, user) =>
    initProcurementModule(root, role, user, "rfq");

export const initGRNModule = (root, role, user) =>
    initProcurementModule(root, role, user, "grn");

export const initVendorBillsModule = (root, role, user) =>
    initProcurementModule(root, role, user, "bills");

export const initPaymentRequestsModule = (root, role, user) =>
    initProcurementModule(root, role, user, "payments");

export const initVendorLedgerModule = (root, role, user) =>
    initProcurementModule(root, role, user, "ledger");

export const initProcurementAnalyticsModule = (root, role, user) =>
    initProcurementModule(root, role, user, "analytics");
