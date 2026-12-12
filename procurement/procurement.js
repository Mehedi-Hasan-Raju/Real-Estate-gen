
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
import { notifications } from "../assets/js/core/notifications.js";
import { ensureProcurementApprovalWorkflows } from "../administration/approvals.js";
import { deleteVaultFile } from "../assets/js/core/document-vault-files.js";
import {
    applyGoodsReceipt,
    inventoryStockSnapshot as getInventoryStockSnapshot,
    synchronizeProcurementReceipts
} from "../inventory/inventory-management/inventory.js";
import {
    createFinanceVaultAttachment,
    createVendorPaymentRequest,
    getOpenVendorPayables,
    postVendorBill,
    postVendorPayment,
    submitVendorPaymentRequest
} from "../finance/accounting.js";

const PREFIX = "erp_proc_";
const APPROVAL_WORKFLOW_KEY = "saas-approval-workflows";

const AREAS = {
    overview: {
        title: "Overview",
        key: "overview",
        fields: []
    },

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
            ["type", "Vendor type", "select:Manufacturer|Authorized Dealer|Distributor|Local Supplier|Importer"],
            ["tradeLicense", "Trade license", "text"],
            ["bankName", "Bank name", "text"],
            ["bankAccount", "Bank account no.", "text"],
            ["bankBranch", "Bank branch", "text"],
            ["routingNo", "Routing no.", "text"],
            ["contractInfo", "Contract info", "text"],
            ["status", "Status", "select:Active|On Hold|Inactive"],
        ]
    },

    catalog: {
        title: "Item / BOQ Catalog",
        key: "catalog",
        fields: [
            ["code", "Item code", "text", true],
            ["name", "Item / service", "text", true],
            ["category", "Category", "text"],
            ["unit", "Unit", "select:pcs|sqft|cft|kg|ton|bag|m|ft|coil|lot|day"],
            ["rate", "Unit rate", "number"],
            ["reorderLevel", "Reorder level", "number"],
            ["brand", "Brand", "text"],
            ["specification", "Specification", "textarea"],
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
            ["demandSource", "Demand source", "select:Site Request|BOQ|Low Stock Alert|Office Request"],
            ["fulfilSource", "Fulfilment source", "select:New Purchase|Existing Stock|Store Transfer|Local Purchase"],
            ["status", "Status", "select:Draft|Pending Approval|Approved|Rejected|RFQ in Progress|PO Created|Closed"],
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
            ["leadTime", "Lead time (days)", "number", true],
            ["warranty", "Warranty / guarantee", "text"],
            ["deliveryTerms", "Delivery terms", "text", true],
            ["warrantyMonths", "Warranty period (months)", "number", true],
            ["qualityScore", "Quality compliance score (1-5)", "number", true],
            ["brand", "Brand", "text"],
            ["paymentDays", "Payment credit period (days)", "number", true],
            ["terms", "Commercial terms", "textarea"],
            ["selected", "Selected quote", "select:No|Yes"],
        ]
    },

    orders: {
        title: "Purchase Orders (PO)",
        key: "purchase_orders",
        fields: [
            ["poNo", "PO number", "text", true],
            ["vendor", "Vendor", "text", true],
            ["prNo", "Linked PR", "text", true],
            ["item", "Item", "text", true],
            ["itemCode", "Inventory item code", "text"],
            ["quantity", "Ordered quantity", "number", true],
            ["unit", "Unit", "text"],
            ["unitRate", "Unit rate (৳)", "number", true],
            ["project", "Project", "text", true],
            ["budgetHead", "Budget head", "text"],
            ["amount", "PO amount", "number"],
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
            ["orderedQty", "Ordered quantity", "number", true],
            ["itemName", "PO item", "text", true],
            ["supplier", "Supplier", "text", true],
            ["receivedDate", "Received date", "date", true],
            ["receivedBy", "Received / storekeeper", "text", true],
            ["receivedQty", "Received quantity", "number", true],
            ["acceptedQty", "Accepted quantity", "number", true],
            ["damagedQty", "Damaged quantity", "number"],
            ["itemCode", "Inventory item code", "text", true],
            ["storeId", "Receiving store ID", "text", true],
            ["lotNumber", "Batch / lot number", "text"],
            ["expiryDate", "Expiry date (if applicable)", "date"],
            ["unitRate", "Accepted unit rate (৳)", "number", true],
            ["notes", "Receiving notes", "textarea"],
            ["qualityNotes", "Quality / damage notes", "textarea"],
            ["images", "Goods images", "file"],
            ["status", "Status", "select:Draft|Pending Inspection|Accepted|Partially Accepted|Rejected"],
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
            ["attachmentFile", "Vendor invoice attachment", "file", true],
            ["status", "Status", "select:Draft|Pending Approval|Pending Verification|Approved|Verified|Posted|Payment Requested|Paid|Rejected"],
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
            ["status", "Status", "select:Requested|Pending Approval|Approved|Voucher Created|Partially Paid|Paid|Rejected|Cancelled"],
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
            ["note", "Note", "text"],
        ]
    },

    comparison: {
        title: "Comparison",
        key: "rfqs",
        fields: []
    },

    analytics: {
        title: "Procurement Analytics",
        key: "analytics_snapshot",
        fields: []
    }
};

const NAV_ITEMS = [
    ["overview", "Overview"],
    ["vendors", "Vendors"],
    ["catalog", "Item / BOQ Catalog"],
    ["requisitions", "Purchase Requisitions"],
    ["rfq", "RFQ & Quotations"],
    ["comparison", "Comparison"],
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

if (typeof document !== "undefined" && !globalThis.__erpProcMenuCloser) {
    globalThis.__erpProcMenuCloser = true;

    document.addEventListener("click", event => {
        if (event.target.closest(".erp-menu-wrap")) return;

        document.querySelectorAll(".erp-menu-drop").forEach(drop => {
            drop.hidden = true;
        });
    });
}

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

<<<<<<< HEAD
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

function normalizeRequisitions() {
    const records = read("requisitions");
    let changed = false;

    records.forEach(record => {
        if (!record.demandSource) {
            record.demandSource = "Site Request";
            changed = true;
        }

        if (!record.fulfilSource) {
            record.fulfilSource = "New Purchase";
            changed = true;
        }
    });

    if (changed) write("requisitions", records);
}

const VENDOR_DEFAULTS = {
    type: "Local Supplier",
    category: "",
    contact: "",
    phone: "",
    email: "",
    address: "",
    vatTin: "",
    tradeLicense: "",
    bankName: "",
    bankAccount: "",
    bankBranch: "",
    routingNo: "",
    contractInfo: "",
    rating: "",
    status: "Active"
};

function normalizeVendors() {
    const records = read("vendors");
    let changed = false;

    records.forEach(record => {
        Object.entries(VENDOR_DEFAULTS).forEach(([field, fallback]) => {
            if (record[field] === undefined || record[field] === null) {
                record[field] = fallback;
                changed = true;
            }
        });

        if (!record.bankName && record.bankInfo) {
            record.bankName = record.bankInfo;
            changed = true;
        }
    });

    if (changed) write("vendors", records);
}

function normalizeCatalog() {
    const records = read("catalog");
    let changed = false;

    records.forEach(record => {
        if (record.reorderLevel === undefined || record.reorderLevel === null) {
            record.reorderLevel = 0;
            changed = true;
        }
    });

    if (changed) write("catalog", records);
}

const generateNumber = (prefix, records, field) => {
    const year = new Date().getFullYear();
    const sequence = records.length + 1;

    return `${prefix}-${year}-${String(sequence).padStart(4, "0")}`;
};

/* ---------------------------------------------------------
   ANALYTICS CHARTS

   Pure SVG / CSS charts in the site palette - no libraries.
   All figures are computed from the live procurement records.
--------------------------------------------------------- */

const CHART_COLORS = [
    "#7AB648", "#558B2F", "#9ACD32", "#5A8F2A",
    "#6B7D6B", "#A9C98F", "#3E6B1F", "#C4DFAE"
];

const compactMoney = value => {
    const amount = number(value);

    if (Math.abs(amount) >= 1000) {
        return `\u09F3${Number((amount / 1000).toFixed(1))}k`;
    }

    return `\u09F3${money(amount)}`;
};

function vendorSpendChart(ranked) {
    if (!ranked.length) {
        return `<p class="erp-empty">No approved vendor invoices available.</p>`;
    }

    const top = ranked.slice(0, 6);
    const max = Math.max(...top.map(([, amount]) => number(amount)), 0) || 1;

    return `
        <div class="erp-chart-bars">
            ${top.map(([name, amount]) => `
                <div class="erp-chart-row">
                    <span class="erp-chart-label" title="${esc(name)}">${esc(name)}</span>
                    <div class="erp-chart-track">
                        <div
                            class="erp-chart-fill"
                            style="width:${Math.max(2, number(amount) / max * 100)}%"
                        ></div>
                    </div>
                    <span class="erp-chart-value">${money(amount)}</span>
                </div>
            `).join("")}
        </div>
    `;
}

function monthlyBillsChart(bills) {
    const totals = {};

    bills.forEach(bill => {
        const raw = bill.billDate || bill.createdAt || "";
        const date = new Date(raw);

        if (!raw || Number.isNaN(date.getTime())) return;

        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

        totals[key] = (totals[key] || 0) + number(bill.netPayable);
    });

    const months = Object.keys(totals).sort().slice(-6);

    if (!months.length) {
        return `<p class="erp-empty">No dated vendor bills available.</p>`;
    }

    const max = Math.max(...months.map(key => totals[key]), 0) || 1;
    const width = 640;
    const height = 230;
    const baseline = 195;
    const slot = width / months.length;
    const barWidth = Math.min(72, slot * 0.55);

    const bars = months.map((key, index) => {
        const value = totals[key];
        const barHeight = Math.max(2, value / max * 150);
        const x = slot * index + (slot - barWidth) / 2;
        const y = baseline - barHeight;
        const [year, month] = key.split("-");
        const label = new Date(Number(year), Number(month) - 1, 1)
            .toLocaleString(undefined, { month: "short" });

        return `
            <rect
                x="${x.toFixed(1)}" y="${y.toFixed(1)}"
                width="${barWidth}" height="${barHeight.toFixed(1)}"
                rx="4" fill="${index === months.length - 1 ? "#558B2F" : "#7AB648"}"
            ></rect>
            <text
                x="${(x + barWidth / 2).toFixed(1)}" y="${(y - 8).toFixed(1)}"
                text-anchor="middle" class="erp-chart-svg-value"
            >${compactMoney(value)}</text>
            <text
                x="${(x + barWidth / 2).toFixed(1)}" y="${baseline + 20}"
                text-anchor="middle" class="erp-chart-svg-label"
            >${label} ${year.slice(2)}</text>
        `;
    }).join("");

    return `
        <svg
            class="erp-chart-svg"
            viewBox="0 0 ${width} ${height}"
            role="img"
            aria-label="Vendor bill totals by month"
        >
            <line
                x1="0" y1="${baseline}" x2="${width}" y2="${baseline}"
                stroke="#DCE9D4" stroke-width="1"
            ></line>
            ${bars}
        </svg>
    `;
}

function poStatusDonut(orders) {
    if (!orders.length) {
        return `<p class="erp-empty">No purchase orders available.</p>`;
    }

    const counts = {};

    orders.forEach(order => {
        const status = order.status || "Unknown";
        counts[status] = (counts[status] || 0) + 1;
    });

    const entries = Object.entries(counts)
        .sort((a, b) => b[1] - a[1]);

    const total = orders.length;
    const radius = 70;
    const circumference = 2 * Math.PI * radius;

    let offset = 0;

    const segments = entries.map(([status, count], index) => {
        const dash = count / total * circumference;

        const segment = `
            <circle
                cx="90" cy="90" r="${radius}"
                fill="none"
                stroke="${CHART_COLORS[index % CHART_COLORS.length]}"
                stroke-width="26"
                stroke-dasharray="${dash.toFixed(2)} ${(circumference - dash).toFixed(2)}"
                stroke-dashoffset="${(-offset).toFixed(2)}"
                transform="rotate(-90 90 90)"
            ></circle>
        `;

        offset += dash;

        return segment;
    }).join("");

    return `
        <div class="erp-donut-wrap">
            <svg
                class="erp-chart-svg erp-donut"
                viewBox="0 0 180 180"
                role="img"
                aria-label="Purchase orders by status"
            >
                ${segments}
                <text x="90" y="86" text-anchor="middle" class="erp-chart-svg-total">${total}</text>
                <text x="90" y="106" text-anchor="middle" class="erp-chart-svg-label">Purchase Orders</text>
            </svg>

            <ul class="erp-donut-legend">
                ${entries.map(([status, count], index) => `
                    <li>
                        <span
                            class="erp-donut-dot"
                            style="background:${CHART_COLORS[index % CHART_COLORS.length]}"
                        ></span>
                        <span class="erp-donut-name">${esc(status)}</span>
                        <strong>${count}</strong>
                    </li>
                `).join("")}
            </ul>
        </div>
    `;
}
export function initProcurementModule(
    root,
    roleId = "procurement",
    user = {},
<<<<<<< HEAD
    area = "requisitions"
) {
    let active = AREAS[area] ? area : "requisitions";
    let searchTerm = "";
=======
    area = "overview"
) {
    let active = AREAS[area] ? area : "overview";
    let inventoryItems = [];
    let searchTerm = "";
    let statusFilter = "";
    let highlightRef = "";
>>>>>>> 7249f9c (create real-estate inventory)
    let modal = null;

    const actor = user?.name || user?.email || roleId;

<<<<<<< HEAD
=======
    ensureProcurementApprovalWorkflows();

>>>>>>> 7249f9c (create real-estate inventory)
    /* -----------------------------------------------------
       PERMISSIONS
    ----------------------------------------------------- */

    function moduleForArea(areaName) {
<<<<<<< HEAD
        if (areaName === "vendors") return "vendors";
        if (areaName === "orders") return "purchase-orders";
        if (areaName === "payments" || areaName === "bills") {
            return "accounts";
        }

        return "procurement";
=======
        return {
            overview: "procurement-overview",
            analytics: "procurement-analytics",
            vendors: "vendors",
            catalog: "catalog",
            requisitions: "requisitions",
            rfq: "rfq",
            comparison: "comparison",
            orders: "purchase-orders",
            grn: "grn",
            bills: "bills",
            payments: "payment-requests",
            ledger: "vendor-ledger",
            inventory: "inventory"
        }[areaName] || "";
>>>>>>> 7249f9c (create real-estate inventory)
    }

    function allowed(action, areaName = active) {
        const moduleId = moduleForArea(areaName);
<<<<<<< HEAD

        return (
            permissions.can(roleId, moduleId, action) ||
            permissions.can(roleId, "procurement", action)
        );
=======
        return Boolean(moduleId && permissions.can(roleId, moduleId, action));
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
=======
       GRN NOTIFICATIONS (to the Procurement role)
    ----------------------------------------------------- */

    function notifyProcurement(title, message, type = "info") {
        try {
            notifications.create({
                title,
                message,
                type,
                recipientRole: "procurement",
                module: "procurement"
            });
        } catch (error) {
            console.warn("Procurement notification failed:", error);
        }
    }

    function notifyGRNReceived(grn) {
        notifyProcurement(
            "Goods received (GRN)",
            `GRN ${grn.grnNo} - goods received against PO ${grn.poNo}. ` +
            `Item ${grn.itemCode}, received quantity ${grn.receivedQty}. ` +
            "Waiting for inspection.",
            "info"
        );
    }

    function notifyGRNDecided(grn) {
        const types = {
            "Accepted": "success",
            "Partially Accepted": "warning",
            "Rejected": "error"
        };

        let message =
            `GRN ${grn.grnNo} - PO ${grn.poNo}: ${grn.status}. ` +
            `Accepted quantity ${grn.acceptedQty}, damaged quantity ${grn.damagedQty || 0}.`;

        if (grn.qualityNotes) {
            message += ` Receiver note: ${grn.qualityNotes}`;
        }

        notifyProcurement(
            `GRN ${grn.status}`,
            message,
            types[grn.status] || "info"
        );
    }

    /* -----------------------------------------------------
       STOCK + WATCHERS

       Stock is read from Inventory batches after syncing accepted
       procurement GRNs. Watchers run on module load and
       use seen-sets in localStorage so each event notifies
       the Procurement role exactly once.
    ----------------------------------------------------- */

    function stockQtyForItem(item) {
        if (!item) return 0;

        return number(inventoryItems.find(entry =>
            String(entry.code || "").toLowerCase() ===
            String(item.code || "").toLowerCase()
        )?.quantity);
    }

    function stockStatusForItem(item) {
        const qty = stockQtyForItem(item);
        const level = number(item?.reorderLevel);

        if (qty <= 0) return "Out of Stock";
        if (level > 0 && qty <= level) return "Low Stock";

        return "In Stock";
    }

    function lowStockItems() {
        return inventoryItems.filter(item =>
            number(item.reorderLevel) > 0 &&
            number(item.quantity) <= number(item.reorderLevel)
        );
    }

    function refreshInventorySnapshot() {
        synchronizeProcurementReceipts();
        inventoryItems = getInventoryStockSnapshot();
    }

    function readSeenSet(key) {
        try {
            const value = JSON.parse(localStorage.getItem(key) || "null");

            return Array.isArray(value) ? value : null;
        } catch {
            return null;
        }
    }

    function watchGRNs() {
        const key = PREFIX + "grn_watch_seen";
        const grns = read("grn");
        const seen = readSeenSet(key);

        if (!seen) {
            const baseline = [];

            grns.forEach(entry => {
                baseline.push(`${entry.id}::new`, `${entry.id}::${entry.status}`);
            });

            localStorage.setItem(key, JSON.stringify(baseline));
            return;
        }

        const seenSet = new Set(seen);
        let changed = false;

        grns.forEach(entry => {
            const newKey = `${entry.id}::new`;

            if (!seenSet.has(newKey)) {
                seenSet.add(newKey);
                changed = true;
            }

            const statusKey = `${entry.id}::${entry.status}`;

            if (
                ["Pending Inspection", "Accepted", "Partially Accepted", "Rejected"]
                    .includes(entry.status) &&
                !seenSet.has(statusKey)
            ) {
                seenSet.add(statusKey);
                changed = true;
                if (entry.status === "Pending Inspection") {
                    notifyGRNReceived(entry);
                } else {
                    notifyGRNDecided(entry);
                }
            }
        });

        if (changed) {
            localStorage.setItem(key, JSON.stringify([...seenSet]));
        }
    }

    function watchLowStock() {
        const key = PREFIX + "lowstock_watch_seen";
        const current = lowStockItems().map(item => item.code);
        const seen = readSeenSet(key);

        if (!seen) {
            localStorage.setItem(key, JSON.stringify([]));
        }

        const seenSet = new Set(seen || []);

        lowStockItems().forEach(item => {
            if (seenSet.has(item.code)) return;

            notifyProcurement(
                "Low stock alert",
                `Item ${item.code} (${item.name}) is at ${stockQtyForItem(item)} ${item.unit || ""}, ` +
                `at or below its reorder level of ${item.reorderLevel}. ` +
                "Raise a purchase requisition from the Procurement Overview.",
                "warning"
            );
            seenSet.add(item.code);
        });

        localStorage.setItem(key, JSON.stringify(current));
    }

    /* -----------------------------------------------------
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
                .filter(item => item.status === "Paid")
=======
                .filter(item => ["Approved", "Paid"].includes(item.status))
>>>>>>> 7249f9c (create real-estate inventory)
                .map(item => ({
                    id: `payment-${item.id}`,
                    vendor: item.vendor,
                    reference: item.requestNo,
                    entryType: "Payment",
                    debit: 0,
                    credit: number(item.amount),
                    date: item.updatedAt || item.createdAt || "",
<<<<<<< HEAD
                    note: "Payment marked as paid"
                }));

            return [
                ...billEntries,
                ...paymentEntries,
                ...adjustments
            ];
=======
                    note: item.status === "Paid"
                        ? "Payment marked as paid"
                        : "Payment approved by Accounts"
                }));

            const entries = [
                ...billEntries,
                ...paymentEntries,
                ...adjustments
            ].sort((a, b) =>
                String(a.date || "").localeCompare(String(b.date || ""))
            );

            const running = {};

            return entries.map(entry => {
                const key = entry.vendor || "";

                running[key] = (running[key] || 0) +
                    number(entry.debit) - number(entry.credit);

                return {
                    ...entry,
                    balance: Number(running[key].toFixed(2))
                };
            });
>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
        const amount = number(
            record.amount ??
            record.estimatedAmount ??
            record.netPayable
        );

        const matched = workflows.find(workflow => {
=======
        const amount =
            number(record.amount ?? record.estimatedAmount ?? record.netPayable) ||
            number(record.totalAmount) ||
            number(record.rate) * number(record.quantity);

        return workflows.find(workflow => {
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD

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

=======
    }

    function submitForApproval(areaName, recordId, transactionType, note = "") {
        if (areaName === "payments") {
            if (!allowed("create", "payments")) {
                alert("You do not have permission to request payment from Accounts.");
                return false;
            }
            try {
                const submitted = submitVendorPaymentRequest(
                    recordId,
                    roleId,
                    { id: actor, name: actor }
                );
                const workflow = getWorkflows().find(
                    item => item.id === submitted.workflowId
                );
                const recipientRole = workflow?.levels?.[0]?.roleId;
                if (recipientRole) {
                    try {
                        notifications.create({
                            title: "Payment request approval requested",
                            message: `${submitted.requestNo} requests ${money(submitted.amount)} for invoice ${submitted.invoiceNo} from ${submitted.vendor}.`,
                            type: "info",
                            recipientRole,
                            module: "accounts-payable"
                        });
                    } catch (error) {
                        console.error("Payment request notification failed:", error);
                        alert(
                            `Request ${submitted.requestNo} was sent for approval, but its notification failed: ` +
                            `${error.message || "Unknown notification error."}`
                        );
                    }
                }
                render();
                return true;
            } catch (error) {
                alert(error.message || "Unable to send payment request to Accounts.");
                return false;
            }
        }
        const canSubmit = ["bills", "payments"].includes(areaName)
            ? allowed("create", areaName)
            : allowed("edit", areaName);

        if (!canSubmit) {
            alert("You do not have permission to submit this record.");
            return false;
        }

        const record = findRecord(areaName, recordId);

        if (!record) return false;

        const recordStatus = areaName === "comparison"
            ? (
                ["Pending Approval", "Approved", "Rejected"].includes(record.status)
                    ? record.status
                    : record.selectionStatus === "Approved"
                        ? "Approved"
                        : "Draft"
            )
            : record.status;
>>>>>>> 7249f9c (create real-estate inventory)
        const submitableStatuses = areaName === "payments"
            ? ["Requested", "Rejected"]
            : ["Draft", "Rejected"];

<<<<<<< HEAD
        if (!submitableStatuses.includes(record.status)) {
            alert("This record cannot be submitted in its current status.");
            return;
=======
        if (!submitableStatuses.includes(recordStatus)) {
            alert("This record cannot be submitted in its current status.");
            return false;
        }

        if (areaName === "bills") {
            const updated = updateRecord("bills", recordId, {
                status: "Pending Verification",
                submittedBy: actor,
                submittedAt: now(),
                rejectionReason: ""
            });
            audit("SUBMIT_FOR_VERIFICATION", "bills", updated,
                `Vendor bill ${updated.invoiceNo} sent to Accounts Payable for verification`);
            try {
                notifications.create({
                    title: "Vendor bill pending verification",
                    message: `Invoice ${updated.invoiceNo} from ${updated.vendor} is ready for PO, GRN and invoice verification.`,
                    type: "info",
                    recipientRole: "accounts",
                    module: "accounts-payable"
                });
            } catch (error) {
                console.error("Accounts Payable notification failed:", error);
                alert(
                    "The bill was sent to Accounts Payable, but its notification failed: " +
                    `${error.message || "Unknown notification error."}`
                );
            }
            render();
            return true;
>>>>>>> 7249f9c (create real-estate inventory)
        }

        const workflow = findApprovalWorkflow(transactionType, record);

        if (!workflow) {
            alert(
                `No active approval workflow found for "${transactionType}".\n\n` +
                "Please configure an active workflow in Administration → Approval Workflows."
            );
<<<<<<< HEAD
            return;
        }

        const updated = updateRecord(areaName, recordId, {
=======
            return false;
        }

        const recipientRole = workflow.levels?.[0]?.roleId;
        if (!recipientRole) {
            alert("The approval workflow has no role assigned to its first approval step.");
            return false;
        }

        const approvalNote = String(note || "").trim();
        const updates = {
>>>>>>> 7249f9c (create real-estate inventory)
            status: "Pending Approval",
            workflowId: workflow.id,
            workflowName: workflow.name,
            approvalLevel: 0,
            approvalHistory: [],
            submittedBy: actor,
            submittedAt: now(),
            rejectionReason: ""
<<<<<<< HEAD
        });
=======
        };

        if (approvalNote) updates.approvalNote = approvalNote;
        if (areaName === "comparison") {
            updates.selectionStatus = "Pending Approval";
            updates.selectionNote = approvalNote;
        }

        const updated = updateRecord(areaName, recordId, updates);
>>>>>>> 7249f9c (create real-estate inventory)

        audit(
            "SUBMIT_FOR_APPROVAL",
            areaName,
            updated,
            `${transactionType} submitted to ${workflow.name}`
        );

<<<<<<< HEAD
        render();
    }

    function processApproval(areaName, recordId, decision) {
=======
        if (["comparison", "bills", "payments"].includes(areaName)) {
            const reference = areaName === "comparison"
                ? (updated.prNo || updated.rfqNo || updated.id)
                : areaName === "bills"
                    ? (updated.invoiceNo || updated.id)
                    : (updated.requestNo || updated.id);
            const details = areaName === "comparison"
                ? `${updated.vendor || "Selected vendor"} for ${reference}. Note: ${approvalNote}`
                : areaName === "bills"
                    ? `Vendor bill ${reference} for ${updated.vendor || "vendor"} (${money(updated.netPayable)}).`
                    : `${reference} for ${updated.vendor || "vendor"} (${money(updated.amount)}), invoice ${updated.invoiceNo || "—"}.`;

            try {
                notifications.create({
                    title: {
                        comparison: "Quotation comparison approval requested",
                        bills: "Vendor bill approval requested",
                        payments: "Payment request approval requested"
                    }[areaName],
                    message: details,
                    type: "info",
                    recipientRole,
                    module: areaName === "payments"
                        ? "payment-requests"
                        : areaName
                });
            } catch (error) {
                console.error("Approval request notification failed:", error);
                alert(
                    `The request was submitted, but its notification to ${recipientRole} failed: ` +
                    `${error.message || "Unknown notification error."}`
                );
            }
        }

        render();
        return true;
    }

    function processApproval(areaName, recordId, decision, rejectionReason = "") {
        if (areaName === "payments") {
            alert("Vendor payment approvals are managed in Accounts Payable.");
            return;
        }
>>>>>>> 7249f9c (create real-estate inventory)
        if (!allowed("approve", areaName)) {
            alert("You do not have approval permission.");
            return;
        }

        const record = findRecord(areaName, recordId);

        if (!record || record.status !== "Pending Approval") return;

<<<<<<< HEAD
        const txTypeByArea = {
            requisitions: "Purchase Requisition",
            orders: "Purchase Order",
            bills: "Vendor Bill",
            payments: "Payment Request"
        };
        const workflow = getWorkflows().find(
            item => item.id === record.workflowId
        ) || (txTypeByArea[areaName] ? ensureFallbackWorkflow(txTypeByArea[areaName]) : null);
=======
        const workflow = getWorkflows().find(
            item => item.id === record.workflowId
        );
>>>>>>> 7249f9c (create real-estate inventory)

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
            const reason = String(rejectionReason || "").trim();

            if (!reason) {
                openRejectionModal(areaName, record);
                return;
            }

            history.push({
                level: levelIndex + 1,
                levelName: currentLevel.name,
                roleId: currentLevel.roleId,
                actor,
                decision: "Rejected",
                reason,
                date: now()
            });

            const updated = updateRecord(areaName, recordId, {
                status: "Rejected",
                ...(areaName === "comparison"
                    ? { selectionStatus: "Rejected" }
                    : {}),
                approvalHistory: history,
                rejectionReason: reason,
                rejectedBy: actor,
                rejectedAt: now()
            });

            audit("REJECT", areaName, updated, reason);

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

        const closesFromStock = isFinal &&
            areaName === "requisitions" &&
            ["Existing Stock", "Store Transfer"].includes(
                record.fulfilSource || "New Purchase"
            );

        const updated = updateRecord(areaName, recordId, {
            status: isFinal
                ? (closesFromStock
                    ? "Closed"
                    : areaName === "bills" ? "Pending Verification" : "Approved")
                : "Pending Approval",
            ...(areaName === "comparison"
                ? { selectionStatus: isFinal ? "Approved" : "Pending Approval" }
                : {}),
            closureNote: closesFromStock
                ? (record.fulfilSource === "Existing Stock"
                    ? "Fulfilled from existing stock - no purchase required."
                    : "Fulfilled by store transfer - no purchase required.")
                : record.closureNote,
            status: isFinal
                ? (closesFromStock
                    ? "Closed"
                    : areaName === "bills" ? "Pending Verification" : "Approved")
                : "Pending Approval",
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

    function approvalMenuState(record, areaName) {
        if (record.status !== "Pending Approval") {
            return { items: [], note: "" };
        }

        const workflow = getWorkflows().find(
            item => item.id === record.workflowId
        );

        if (!workflow || workflow.status !== "Active") {
            const transactionType = APPROVAL_AREAS.find(
                ([name]) => name === areaName
            )?.[1];
            const replacement = transactionType
                ? findApprovalWorkflow(transactionType, record)
                : null;

            return {
                items: replacement && allowed("edit", areaName)
                    ? [`<button type="button" class="erp-menu-item" data-reassign-workflow="${esc(record.id)}">Reassign Workflow</button>`]
                    : [],
                note: replacement
                    ? `Workflow unavailable · Reassign to ${replacement.levels[0].roleId}`
                    : "Workflow unavailable · Configure an active workflow"
            };
        }

        const level = workflow.levels?.[number(record.approvalLevel)];

        if (!level) return { items: [], note: "" };

        if (
            roleId !== "admin" &&
            roleId !== level.roleId
        ) {
            return { items: [], note: `Waiting: ${level.roleId}` };
        }

        if (!allowed("approve", areaName)) {
            return { items: [], note: "" };
        }

        return {
            items: [
                `<button type="button" class="erp-menu-item" data-approve="${esc(record.id)}">Approve</button>`,
                `<button type="button" class="erp-menu-item is-danger" data-reject="${esc(record.id)}">Reject</button>`
            ],
            note: ""
        };
    }

    function reassignApprovalWorkflow(areaName, recordId) {
        if (!allowed("edit", areaName)) {
            alert("You do not have permission to reassign this workflow.");
            return;
        }

        const record = findRecord(areaName, recordId);
        const transactionType = APPROVAL_AREAS.find(
            ([name]) => name === areaName
        )?.[1];

        if (!record || record.status !== "Pending Approval" || !transactionType) {
            alert("This pending request cannot be reassigned.");
            return;
        }

        const workflow = findApprovalWorkflow(transactionType, record);
        const firstRole = workflow?.levels?.[0]?.roleId;

        if (!workflow || !firstRole) {
            alert(`No active ${transactionType} workflow with an assigned first approver was found.`);
            return;
        }

        const updated = updateRecord(areaName, recordId, {
            workflowId: workflow.id,
            workflowName: workflow.name,
            approvalLevel: 0,
            approvalHistory: Array.isArray(record.approvalHistory)
                ? record.approvalHistory
                : [],
            workflowReassignedBy: actor,
            workflowReassignedAt: now()
        });

        audit(
            "WORKFLOW_REASSIGNED",
            areaName,
            updated,
            `${transactionType} reassigned to ${workflow.name}`
        );

        try {
            notifications.create({
                title: `${transactionType} approval requested`,
                message: `${record.prNo || record.poNo || record.invoiceNo || record.requestNo || record.id} is waiting for your approval.`,
                type: "info",
                recipientRole: firstRole,
                module: areaName === "payments"
                    ? "payment-requests"
                    : areaName
            });
        } catch (error) {
            console.error("Reassigned approval notification failed:", error);
            alert(
                `The workflow was reassigned, but its notification to ${firstRole} failed: ` +
                `${error.message || "Unknown notification error."}`
            );
        }

        render();
    }

    /* -----------------------------------------------------
       ACTION MODALS

       Purpose-built modals in the same style as the record
       form modal - no browser prompt dialogs anywhere in this
       module: rejection reason, direct-PO vendor picker
       and the read-only record detail view.
    ----------------------------------------------------- */

    function openActionModal({ title, submitLabel = "Save", fields = [], onSubmit }) {
        modal?.remove();

        modal = document.createElement("div");
        modal.className = "erp-modal-backdrop";

        const fieldsHTML = fields.map(field => {
            const requiredAttr = field.required ? "required" : "";

            if (field.type === "textarea") {
                return `
                    <label class="erp-field">
                        <span>${esc(field.label)}</span>
                        <textarea
                            name="${esc(field.name)}"
                            ${requiredAttr}
                        >${esc(field.value ?? "")}</textarea>
                    </label>
                `;
            }

            if (field.type === "select") {
                return `
                    <label class="erp-field">
                        <span>${esc(field.label)}</span>
                        <select name="${esc(field.name)}" ${requiredAttr}>
                            ${(field.options || []).map(option => `
                                <option
                                    value="${esc(option)}"
                                    ${option === field.value ? "selected" : ""}
                                >${esc(option)}</option>
                            `).join("")}
                        </select>
                    </label>
                `;
            }

            return `
                <label class="erp-field">
                    <span>${esc(field.label)}</span>
                    <input
                        name="${esc(field.name)}"
                        type="${esc(field.type || "text")}"
                        value="${esc(field.value ?? "")}"
                        ${requiredAttr}
                    >
                </label>
            `;
        }).join("");

        modal.innerHTML = `
            <div class="erp-modal">
                <div class="erp-modal-head">
                    <div>
                        <h2>${esc(title)}</h2>
                    </div>

                    <button
                        type="button"
                        data-close
                        aria-label="Close"
                    >×</button>
                </div>

                <form data-action-form>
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
                        >${esc(submitLabel)}</button>
                    </div>
                </form>
            </div>
        `;

        root.appendChild(modal);

        const closeModal = () => {
            modal.remove();
            modal = null;
        };

        modal.querySelectorAll("[data-close]").forEach(button => {
            button.addEventListener("click", closeModal);
        });

        modal.addEventListener("click", event => {
            if (event.target === modal) closeModal();
        });

        modal.querySelector("[data-action-form]").addEventListener(
            "submit",
            event => {
                event.preventDefault();

                const values = Object.fromEntries(
                    new FormData(event.currentTarget)
                );

                const missing = fields.some(field =>
                    field.required &&
                    !String(values[field.name] ?? "").trim()
                );

                if (missing) {
                    alert("Please fill in the required fields.");
                    return;
                }

                if (onSubmit(values) === false) return;

                closeModal();
            }
        );
    }

    function openRejectionModal(areaName, record) {
        const refField = ROW_REF_FIELD[areaName];
        const reference = refField ? record[refField] : record.id;

        openActionModal({
            title: `Reject ${reference || "request"}`,
            submitLabel: "Reject",
            fields: [
                {
                    name: "reason",
                    label: "Rejection reason (required)",
                    type: "textarea",
                    required: true,
                    value: ""
                }
            ],
            onSubmit: values => {
                processApproval(
                    areaName,
                    record.id,
                    "Reject",
                    values.reason
                );
            }
        });
    }

    function openDetailModal(record, areaName) {
        if (!record) return;

        const cfg = AREAS[areaName];
        const refField = ROW_REF_FIELD[areaName];
        const reference = refField ? record[refField] : record.id;

        const moneyFields = new Set([
            "netPayable", "vatAmount", "aitAmount", "tdsAmount"
        ]);

        const displayValue = (name, value) =>
            moneyFields.has(name) ? money(value) : value;

        const fieldRows = cfg.fields.map(([name, label]) => {
            const value = record[name];

            if (name === "images") return "";

            if (value === undefined || value === null || value === "") {
                return "";
            }

            return `
                <tr>
                    <td>${esc(label)}</td>
                    <td>${esc(displayValue(name, value))}</td>
                </tr>
            `;
        }).join("");

        const extraRows = [
            ["netPayable", "Net Payable"],
            ["vatAmount", "VAT Amount"],
            ["aitAmount", "AIT Amount"],
            ["tdsAmount", "TDS Amount"],
            ["workflowName", "Approval Workflow"],
            ["submittedBy", "Submitted By"],
            ["confirmedBy", "Confirmed By"],
            ["confirmedAt", "Confirmed At"],
            ["rejectionReason", "Rejection Reason"],
            ["approvedBy", "Approved By"],
            ["rejectedBy", "Rejected By"]
        ]
            .filter(([name]) =>
                record[name] !== undefined &&
                record[name] !== null &&
                record[name] !== "" &&
                !cfg.fields.some(([fieldName]) => fieldName === name)
            )
            .map(([name, label]) => `
                <tr>
                    <td>${esc(label)}</td>
                    <td>${esc(displayValue(name, record[name]))}</td>
                </tr>
            `)
            .join("");

        const imageGallery = Array.isArray(record.images) && record.images.length
            ? `
                <h3 class="erp-detail-subtitle">Goods Images</h3>
                <div class="erp-detail-grid" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));">
                    ${record.images.map(image => `
                        <a href="${esc(image.dataUrl)}" target="_blank" rel="noopener">
                            <img src="${esc(image.dataUrl)}" alt="${esc(image.name || "Goods image")}" style="width:100%;height:140px;object-fit:cover;border-radius:8px;border:1px solid #e7e1dd;">
                        </a>
                    `).join("")}
                </div>
            `
            : "";

        const history = Array.isArray(record.approvalHistory)
            ? record.approvalHistory
            : [];

        const historyHTML = history.length ? `
            <h3 class="erp-detail-subtitle">Approval History</h3>

            <div class="erp-table-wrap">
                <table class="erp-table">
                    <thead>
                        <tr>
                            <th>Level</th>
                            <th>Actor</th>
                            <th>Decision</th>
                            <th>Reason</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${history.map(entry => `
                            <tr>
                                <td>${esc(entry.levelName || entry.level || "-")}</td>
                                <td>${esc(entry.actor || "-")}</td>
                                <td>${esc(entry.decision || "")}</td>
                                <td>${esc(entry.reason || "-")}</td>
                                <td>${esc(formatDateTime(entry.date))}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        ` : "";

        modal?.remove();

        modal = document.createElement("div");
        modal.className = "erp-modal-backdrop";

        modal.innerHTML = `
            <div class="erp-modal erp-modal-wide">
                <div class="erp-modal-head">
                    <div>
                        <h2>${esc(cfg.title)} - ${esc(reference || "")}</h2>
                    </div>

                    <button
                        type="button"
                        data-close
                        aria-label="Close"
                    >×</button>
                </div>

                <div class="erp-table-wrap">
                    <table class="erp-table">
                        <tbody>
                            ${fieldRows}
                            ${extraRows}
                        </tbody>
                    </table>
                </div>

                ${historyHTML}

                ${imageGallery}

                <div class="erp-modal-actions">
                    <button
                        type="button"
                        class="erp-btn erp-btn-secondary"
                        data-close
                    >Close</button>
                </div>
            </div>
        `;

        root.appendChild(modal);

        const closeModal = () => {
            modal.remove();
            modal = null;
        };

        modal.querySelectorAll("[data-close]").forEach(button => {
            button.addEventListener("click", closeModal);
        });

        modal.addEventListener("click", event => {
            if (event.target === modal) closeModal();
        });
>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
=======
    function createDirectPOFromPR(pr) {
        if (pr.status !== "Approved" || pr.fulfilSource !== "Local Purchase") {
            alert("Only an approved local purchase PR can create a direct PO.");
            return;
        }

        const existing = read("purchase_orders").some(
            item => item.prNo === pr.prNo
        );

        if (existing) {
            alert("A PO already exists for this PR.");
            return;
        }

        const vendorNames = read("vendors")
            .map(item => String(item.name || "").trim())
            .filter(Boolean);

        const createPO = (vendor, deliveryDate) => {
            const records = read("purchase_orders");

            const po = {
                id: createId(),
                poNo: generateNumber("PO", records, "poNo"),
                vendor,
                prNo: pr.prNo,
                item: pr.item,
                itemCode: pr.inventoryItemCode || read("catalog").find(item =>
                    String(item.name || "").trim().toLowerCase() ===
                        String(pr.item || "").trim().toLowerCase() ||
                    String(item.code || "").trim().toLowerCase() ===
                        String(pr.item || "").trim().toLowerCase()
                )?.code || "",
                quantity: number(pr.quantity),
                unit: pr.unit || "",
                unitRate: number(pr.estimatedRate) ||
                    (number(pr.quantity)
                        ? number(pr.estimatedAmount) / number(pr.quantity)
                        : 0),
                project: pr.project,
                budgetHead: pr.budgetHead,
                amount: number(pr.estimatedAmount) ||
                    number(pr.quantity) * number(pr.estimatedRate),
                deliveryDate: deliveryDate || "",
                terms: "Local purchase",
                status: "Draft",
                createdAt: now()
            };

            records.unshift(po);
            write("purchase_orders", records);

            updateRecord("requisitions", pr.id, {
                status: "PO Created"
            });

            audit("CREATE", "orders", po, `Direct PO created from ${pr.prNo} (local purchase)`);

            active = "orders";
            render();
        };

        openActionModal({
            title: `Direct PO from ${pr.prNo}`,
            submitLabel: "Create PO",
            fields: [
                vendorNames.length
                    ? {
                        name: "vendor",
                        label: "Vendor",
                        type: "select",
                        required: true,
                        options: vendorNames,
                        value: vendorNames[0]
                    }
                    : {
                        name: "vendor",
                        label: "Vendor name",
                        type: "text",
                        required: true,
                        value: ""
                    },
                {
                    name: "deliveryDate",
                    label: "Expected delivery date",
                    type: "date",
                    value: ""
                }
            ],
            onSubmit: values => {
                createPO(
                    String(values.vendor || "").trim(),
                    values.deliveryDate
                );
            }
        });
    }

>>>>>>> 7249f9c (create real-estate inventory)
    function createPOFromSelectedQuote(quote) {
        if (quote.selected !== "Yes") {
            alert("Select this quote first.");
            return;
        }

<<<<<<< HEAD
=======
        if (quote.selectionStatus !== "Approved") {
            alert(
                "The comparison selection must be approved " +
                "before a PO can be created."
            );
            return;
        }

>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
=======
            item: pr.item,
            itemCode: pr.inventoryItemCode || read("catalog").find(item =>
                String(item.name || "").trim().toLowerCase() ===
                    String(pr.item || "").trim().toLowerCase() ||
                String(item.code || "").trim().toLowerCase() ===
                    String(pr.item || "").trim().toLowerCase()
            )?.code || "",
            quantity: number(quote.quantity) || number(pr.quantity),
            unit: pr.unit || "",
            unitRate: number(quote.rate),
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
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
=======
        alert("Payments can only be executed and posted from Accounts Payable → Payment Vouchers.");
    }

    function createPaymentFromBill(bill) {
        alert(`Post invoice ${bill.invoiceNo} in Accounts Payable first, then create its payment request there.`);
    }

    function acceptedGRNsForPO(poNo) {
        return read("grn").filter(item =>
            item.poNo === poNo &&
            ["Accepted", "Partially Accepted"].includes(item.status)
        );
    }

    function expectedBillSubtotal(poNo) {
        return acceptedGRNsForPO(poNo).reduce(
            (sum, item) => sum + number(item.acceptedQty) * number(item.unitRate),
            0
        );
    }

    function billMatchStatus(bill) {
        if (!bill.poNo) return "Mismatch";

        const po = read("purchase_orders").find(
            item => item.poNo === bill.poNo
        );

        if (!po) return "Mismatch";

        const grns = acceptedGRNsForPO(bill.poNo);

        if (!grns.length) return "Mismatch";

        const expected = expectedBillSubtotal(bill.poNo);

        if (expected <= 0) return "Mismatch";

        if (Math.abs(expected - number(bill.subtotal)) > 1) {
            return "Mismatch";
        }

        const selectedQuote = read("rfqs").find(item =>
            item.prNo === po.prNo && item.selected === "Yes"
        );

        if (
            selectedQuote &&
            grns.some(item =>
                Math.abs(number(item.unitRate) - number(selectedQuote.rate)) > 0.01
            )
        ) {
            return "Mismatch";
        }

        return "Matched";
>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
=======
    function purchaseOrderReceipt(poNo) {
        const po = read("purchase_orders").find(item => item.poNo === poNo);
        if (!po) return {
            orderedQty: 0,
            itemName: "",
            itemCode: "",
            supplier: "",
            unitRate: 0
        };

        const pr = read("requisitions").find(item => item.prNo === po.prNo);
        const quote = read("rfqs").find(item =>
            item.prNo === po.prNo && item.selected === "Yes"
        );
        const orderedQty = number(po.quantity) ||
            number(quote?.quantity) ||
            number(pr?.quantity);
        const itemName = po.item || pr?.item ||
            po.itemCode || pr?.inventoryItemCode || "";
        const catalogItem = read("catalog").find(item =>
            String(item.code || "").trim().toLowerCase() ===
                String(po.itemCode || pr?.inventoryItemCode || itemName).trim().toLowerCase() ||
            String(item.name || "").trim().toLowerCase() ===
                String(itemName).trim().toLowerCase()
        );
        const unitRate = number(po.unitRate) ||
            number(quote?.rate) ||
            (orderedQty ? number(po.amount) / orderedQty : 0) ||
            number(pr?.estimatedRate);

        return {
            orderedQty,
            itemName,
            itemCode: po.itemCode || pr?.inventoryItemCode || catalogItem?.code || "",
            supplier: po.vendor || "",
            unitRate
        };
    }

>>>>>>> 7249f9c (create real-estate inventory)
    function validateGRN(data, recordId = "") {
        const po = read("purchase_orders").find(
            item => item.poNo === data.poNo
        );

        if (!po) {
            alert("The selected PO number does not exist.");
            return false;
        }

        if (!["Approved", "Partially Received"].includes(po.status)) {
            alert("Only an approved, open PO can be received through a GRN.");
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

        if (accepted > 0 && !String(data.itemCode || "").trim()) {
            alert("The selected PO has no inventory item code. Update the PO before submitting this GRN.");
            return false;
        }

        if (["Accepted", "Partially Accepted"].includes(status) && accepted <= 0) {
            alert("Accepted GRNs must have a positive accepted quantity.");
            return false;
        }

        const previous = read("grn")
            .filter(item =>
                item.poNo === data.poNo &&
                item.id !== recordId &&
                item.status !== "Rejected"
            )
            .reduce((sum, item) => sum + number(item.receivedQty), 0);

        const ordered = number(po.quantity) ||
            purchaseOrderReceipt(data.poNo).orderedQty;

        if (ordered <= 0) {
            alert("The selected PO has no ordered quantity. Update the PO before creating a GRN.");
            return false;
        }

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

        const received = grns
            .filter(item => ["Accepted", "Partially Accepted"].includes(item.status))
            .reduce((sum, item) => sum + number(item.receivedQty), 0);

        const ordered = number(po.quantity) ||
            purchaseOrderReceipt(poNo).orderedQty;

        let status = po.status;
        if (received <= 0 && ["Partially Received", "Received"].includes(po.status)) {
            status = "Approved";
        } else if (received > 0) {
            status = ordered > 0 && received >= ordered
                ? "Received"
                : "Partially Received";
        }

        updateRecord("orders", po.id, { status });
    }

    function submitGRNForVerification(grnId) {
        if (!allowed("edit", "grn")) {
            alert("You do not have permission to submit GRNs for verification.");
            return;
        }

        const grn = findRecord("grn", grnId);
        if (!grn || !["Draft", "Rejected"].includes(grn.status)) {
            alert("Only draft or rejected GRNs can be submitted for verification.");
            return;
        }

        if (!validateGRN({ ...grn, status: "Pending Inspection" }, grn.id)) return;

        const updated = updateRecord("grn", grnId, {
            status: "Pending Inspection",
            submittedBy: actor,
            submittedAt: now(),
            rejectionReason: ""
        });
        audit("SUBMIT_FOR_VERIFICATION", "grn", updated,
            `GRN ${grn.grnNo} submitted for quantity and quality verification`);
        watchGRNs();
        render();
    }

    function confirmGRN(grnId) {
        if (!allowed("approve", "grn")) {
            alert("Procurement GRN approval permission is required to confirm receipts.");
            return;
        }

        const grn = findRecord("grn", grnId);
        if (!grn || grn.status !== "Pending Inspection") {
            alert("Only GRNs pending inspection can be confirmed.");
            return;
        }

        const accepted = number(grn.acceptedQty);
        const status = accepted <= 0
            ? "Rejected"
            : accepted === number(grn.receivedQty) && number(grn.damagedQty) === 0
                ? "Accepted"
                : "Partially Accepted";
        const decision = {
            ...grn,
            status,
            confirmed: true,
            confirmedBy: actor,
            confirmedAt: now()
        };

        if (!validateGRN(decision, grn.id)) return;

        if (accepted > 0) {
            if (!decision.itemCode) {
                alert("The approved PO is missing its inventory item code. Update the PO before confirming this GRN.");
                return;
            }
            try {
                applyGoodsReceipt(decision);
            } catch (error) {
                alert(`GRN was not confirmed and stock was not updated: ${error.message}`);
                return;
            }
        } else {
            decision.rejectionReason = "No acceptable quantity was recorded.";
        }

        const updated = updateRecord("grn", grnId, decision);
        updatePOReceiptStatus(grn.poNo);
        audit("CONFIRM", "grn", updated,
            accepted > 0
                ? `GRN ${grn.grnNo} confirmed; ${accepted} accepted units posted to Inventory`
                : `GRN ${grn.grnNo} confirmed with no accepted stock`);
        watchGRNs();
        render();
    }

    function rejectGRN(grnId) {
        if (!allowed("approve", "grn")) {
            alert("Procurement GRN approval permission is required to reject receipts.");
            return;
        }

        const grn = findRecord("grn", grnId);
        if (!grn || grn.status !== "Pending Inspection") {
            alert("Only GRNs pending inspection can be rejected.");
            return;
        }

        openActionModal({
            title: `Reject GRN ${grn.grnNo}`,
            submitLabel: "Reject GRN",
            fields: [{
                name: "reason",
                label: "Rejection reason",
                type: "textarea",
                required: true,
                value: ""
            }],
            onSubmit: values => {
                const updated = updateRecord("grn", grnId, {
                    status: "Rejected",
                    rejectionReason: String(values.reason || "").trim(),
                    rejectedBy: actor,
                    rejectedAt: now()
                });
                updatePOReceiptStatus(grn.poNo);
                audit("REJECT", "grn", updated,
                    `GRN ${grn.grnNo} rejected: ${String(values.reason || "").trim()}`);
                watchGRNs();
                render();
            }
        });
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
                ${NAV_ITEMS.filter(([key]) => allowed("view", key)).map(([key, label]) => `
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

<<<<<<< HEAD
=======
    /* -----------------------------------------------------
       STATUS FILTER + CROSS-REFERENCE LINKS
    ----------------------------------------------------- */

    const ROW_REF_FIELD = {
        vendors: "name",
        catalog: "code",
        requisitions: "prNo",
        rfq: "rfqNo",
        orders: "poNo",
        grn: "grnNo",
        bills: "invoiceNo",
        payments: "requestNo",
        ledger: "reference"
    };

    const LINK_TARGETS = {
        rfq: { prNo: ["requisitions", "prNo"] },
        orders: { prNo: ["requisitions", "prNo"] },
        grn: { poNo: ["orders", "poNo"] },
        bills: { poNo: ["orders", "poNo"] },
        payments: { invoiceNo: ["bills", "invoiceNo"] }
    };

    function statusFilterConfig(records) {
        if (active === "ledger") {
            const types = [...new Set(
                records.map(item => item.entryType).filter(Boolean)
            )];

            if (!types.length) return null;

            return {
                field: "entryType",
                allLabel: "All entry types",
                options: types.map(type => [type, type])
            };
        }

        if (active === "rfq") {
            return {
                field: "selected",
                allLabel: "All quotes",
                options: [["Yes", "Selected"], ["No", "Not selected"]]
            };
        }

        const statusField = AREAS[active].fields.find(
            ([name, , type]) =>
                name === "status" && type.startsWith("select:")
        );

        if (!statusField) return null;

        return {
            field: "status",
            allLabel: "All statuses",
            options: statusField[2].slice(7).split("|")
                .map(option => [option, option])
        };
    }

    function refTarget(fieldName, record) {
        if (active === "ledger" && fieldName === "reference") {
            if (
                read("bills").some(
                    item => item.invoiceNo === record.reference
                )
            ) {
                return ["bills", "invoiceNo"];
            }

            if (
                read("payment_requests").some(
                    item => item.requestNo === record.reference
                )
            ) {
                return ["payments", "requestNo"];
            }

            return null;
        }

        return (LINK_TARGETS[active] || {})[fieldName] || null;
    }

    const MONEY_FIELDS = new Set([
        "estimatedAmount", "totalAmount", "amount",
        "unitRate", "subtotal", "netPayable", "debit", "credit"
    ]);

    function renderCell(field, record) {
        if (field[0] === "balance") {
            return `<td>${money(record.balance)}</td>`;
        }

        if (field[0] === "__match") {
            const match = billMatchStatus(record);

            return `
                <td>
                    <span class="erp-status ${match === "Matched" ? "is-success" : "is-danger"}">${match}</span>
                </td>
            `;
        }

        if (field[0] === "__balance") {
            const entries = getRecords("ledger")
                .filter(entry => entry.vendor === record.name);

            const balance = entries.length
                ? entries[entries.length - 1].balance
                : 0;

            return `<td>${money(balance)}</td>`;
        }

        if (field[0] === "__stock") {
            return `<td>${number(stockQtyForItem(record))} ${esc(record.unit || "")}</td>`;
        }

        if (field[0] === "__grnValue") {
            return `<td>${money(number(record.acceptedQty) * number(record.unitRate))}</td>`;
        }

        const value = record[field[0]];
        const target = value ? refTarget(field[0], record) : null;

        if (target) {
            return `
                <td>
                    <button
                        type="button"
                        class="erp-ref-link"
                        data-goto-area="${target[0]}"
                        data-goto-value="${esc(value)}"
                        title="Open in ${esc(AREAS[target[0]].title)}"
                    >${esc(value)}</button>
                </td>
            `;
        }

        const display = value === undefined || value === null || value === ""
            ? "\u2014"
            : (MONEY_FIELDS.has(field[0]) ? money(value) : value);

        return `<td>${esc(display)}</td>`;
    }

    function rowActionMenu(record) {
        const item = (attrs, label, danger = false) =>
            `<button type="button" class="erp-menu-item${danger ? " is-danger" : ""}" ${attrs}>${label}</button>`;

        const items = [
            item(`data-view="${esc(record.id)}"`, "View Details")
        ];

        const canEdit = active !== "payments" &&
            allowed("edit") &&
            active !== "ledger" &&
            (active !== "bills" || ["Draft", "Rejected"].includes(record.status)) &&
            (
                active !== "grn" ||
                ["Draft", "Rejected"].includes(record.status)
            ) &&
            (
                active !== "orders" ||
                ["Draft", "Rejected"].includes(record.status)
            ) &&
            (
                active !== "requisitions" ||
                ["Draft", "Rejected"].includes(record.status)
            );

        if (canEdit) {
            items.push(item(`data-edit="${esc(record.id)}"`, "Edit"));
        }

        const approval = active === "payments"
            ? { items: [], note: "" }
            : approvalMenuState(record, active);
        items.push(...approval.items);

        if (
            active === "grn" &&
            ["Draft", "Rejected"].includes(record.status) &&
            allowed("edit", "grn")
        ) {
            items.push(item(`data-grn-submit="${esc(record.id)}"`, "Submit for Verification"));
        }

        if (
            active === "grn" &&
            record.status === "Pending Inspection" &&
            allowed("approve", "grn")
        ) {
            items.push(item(`data-grn-confirm="${esc(record.id)}"`, "Confirm GRN"));
            items.push(item(`data-grn-reject="${esc(record.id)}"`, "Reject GRN", true));
        }

        if (
            active === "requisitions" &&
            record.status === "Approved" &&
            (record.fulfilSource || "New Purchase") === "New Purchase"
        ) {
            items.push(item(`data-create-rfq="${esc(record.id)}"`, "Start RFQ"));
        }

        if (
            active === "requisitions" &&
            record.status === "Approved" &&
            record.fulfilSource === "Local Purchase"
        ) {
            items.push(item(`data-direct-po="${esc(record.id)}"`, "Create PO"));
        }

        if (
            active === "requisitions" &&
            ["Draft", "Rejected"].includes(record.status) &&
            allowed("edit")
        ) {
            items.push(item(`data-submit-pr="${esc(record.id)}"`, "Submit for Approval"));
        }

        if (active === "rfq" && record.selected === "Yes") {
            items.push(item(`data-create-po="${esc(record.id)}"`, "Create PO"));
        }

        if (
            active === "orders" &&
            record.status === "Draft" &&
            allowed("edit")
        ) {
            items.push(item(`data-submit-po="${esc(record.id)}"`, "Submit for Approval"));
        }

        if (
            active === "bills" &&
            ["Draft", "Rejected"].includes(record.status) &&
            allowed("create")
        ) {
            items.push(item(`data-submit-bill="${esc(record.id)}"`, "Send to Accounts Payable"));
        }

        if (
            active === "payments" &&
            ["Requested", "Rejected"].includes(record.status) &&
            allowed("create", "payments")
        ) {
            items.push(item(`data-submit-payment="${esc(record.id)}"`, "Send to Accounts"));
        }

        if (active !== "grn" && active !== "ledger" &&
            active !== "payments" && allowed("edit") &&
            (active !== "bills" || ["Draft", "Rejected"].includes(record.status))) {
            items.push(item(`data-delete="${esc(record.id)}"`, "Delete", true));
        }

        return `
            ${approval.note ? `<span class="erp-note">${esc(approval.note)}</span>` : ""}
            <div class="erp-menu-wrap">
                <button
                    type="button"
                    class="erp-menu-btn"
                    data-menu-btn
                    aria-haspopup="true"
                    aria-expanded="false"
                    aria-label="Record actions"
                >&#8943;</button>
                <div class="erp-menu-drop" data-menu-drop hidden>
                    ${items.join("")}
                </div>
            </div>
        `;
    }

    function deleteRecord(recordId) {
        if (active === "grn") return;

        const record = findRecord(active, recordId);

        if (!record) return;

        const reference = record[ROW_REF_FIELD[active]] || "this record";

        if (!confirm(`Delete ${reference}? This cannot be undone.`)) return;

        if (active === "ledger") {
            write(
                "vendor_ledger_adjustments",
                read("vendor_ledger_adjustments")
                    .filter(entry => entry.id !== recordId)
            );
        } else {
            saveRecords(
                active,
                read(AREAS[active].key)
                    .filter(entry => entry.id !== recordId)
            );
        }

        audit(
            "DELETE",
            active,
            record,
            `${AREAS[active].title} deleted`
        );

        render();
    }

    function closeAllMenus() {
        root.querySelectorAll("[data-menu-drop]").forEach(drop => {
            drop.hidden = true;
        });

        root.querySelectorAll("[data-menu-btn]").forEach(button => {
            button.setAttribute("aria-expanded", "false");
        });
    }

    function bindRowMenus() {
        root.querySelectorAll("[data-menu-btn]").forEach(button => {
            button.addEventListener("click", event => {
                event.stopPropagation();

                const drop = button.parentElement
                    .querySelector("[data-menu-drop]");

                const wasOpen = Boolean(drop && !drop.hidden);

                closeAllMenus();

                if (drop && !wasOpen) {
                    drop.hidden = false;
                    button.setAttribute("aria-expanded", "true");
                }
            });
        });

        root.querySelectorAll("[data-menu-drop]").forEach(drop => {
            drop.addEventListener("click", () => closeAllMenus());
        });
    }

>>>>>>> 7249f9c (create real-estate inventory)
    function renderTable(records) {
        const cfg = AREAS[active];

        if (!records.length) {
            return `
                <div class="erp-empty">
                    No records found in this register.
                </div>
            `;
        }

<<<<<<< HEAD
        const visibleFields = cfg.fields.slice(0, 5);
=======
        let visibleFields = cfg.fields.slice(0, 5);

        if (active === "vendors") {
            visibleFields = [
                ["name", "Vendor name", "text"],
                ["type", "Vendor type", "text"],
                ["category", "Category", "text"],
                ["contact", "Contact person", "text"],
                ["phone", "Phone", "text"],
                ["vatTin", "VAT / TIN", "text"],
                ["rating", "Rating (1-5)", "number"],
                ["__balance", "Balance", "number"]
            ];
        }

        if (active === "catalog") {
            visibleFields = [
                ["code", "Item code", "text"],
                ["name", "Item / service", "text"],
                ["category", "Category", "text"],
                ["unit", "Unit", "text"],
                ["rate", "Unit rate", "number"],
                ["__stock", "Stock on hand", "number"],
                ["reorderLevel", "Reorder level", "number"]
            ];
        }

        if (active === "requisitions") {
            visibleFields = cfg.fields.filter(([name]) =>
                [
                    "prNo", "requester", "project", "item",
                    "quantity", "estimatedAmount",
                    "demandSource", "fulfilSource"
                ].includes(name)
            );
        }

        if (active === "rfq") {
            visibleFields = [
                ["rfqNo", "RFQ number", "text"],
                ["prNo", "Linked PR", "text"],
                ["vendor", "Vendor", "text"],
                ["rate", "Quoted unit rate", "number"],
                ["quantity", "Quantity", "number"],
                ["totalAmount", "Total quoted amount", "number"]
            ];
        }

        if (active === "orders") {
            visibleFields = [
                ["poNo", "PO number", "text"],
                ["vendor", "Vendor", "text"],
                ["prNo", "Linked PR", "text"],
                ["item", "Item", "text"],
                ["quantity", "Ordered quantity", "number"],
                ["unitRate", "Unit rate", "number"],
                ["amount", "PO amount", "number"],
                ["project", "Project", "text"],
            ];
        }

        if (active === "grn") {
            visibleFields = [
                ["grnNo", "GRN number", "text"],
                ["poNo", "Purchase order", "text"],
                ["itemName", "PO item", "text"],
                ["supplier", "Supplier", "text"],
                ["orderedQty", "Ordered quantity", "number"],
                ["receivedDate", "Received date", "date"],
                ["receivedQty", "Received quantity", "number"],
                ["acceptedQty", "Accepted quantity", "number"],
                ["damagedQty", "Damaged quantity", "number"],
                ["__grnValue", "Accepted Value", "number"]
            ];
        }

        if (active === "ledger") {
            visibleFields = [
                ...cfg.fields.slice(0, 5),
                ["balance", "Running Balance", "number"]
            ];
        }

        if (active === "bills") {
            visibleFields = [
                ["invoiceNo", "Vendor invoice no.", "text"],
                ["vendor", "Vendor", "text"],
                ["poNo", "Linked PO", "text"],
                ["subtotal", "Subtotal", "number"],
                ["netPayable", "Net Payable", "number"],
                ["__match", "3-Way Match", "text"]
            ];
        }
>>>>>>> 7249f9c (create real-estate inventory)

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
<<<<<<< HEAD
                            const status = record.status || "Recorded";

                            return `
                                <tr>
                                    ${visibleFields.map(field => `
                                        <td>${esc(record[field[0]] ?? "—")}</td>
                                    `).join("")}
=======
                            const status = active === "catalog"
                                ? stockStatusForItem(record)
                                : (record.status || "Recorded");

                            return `
                                <tr data-row-ref="${esc(String(record[ROW_REF_FIELD[active]] ?? ""))}">
                                    ${visibleFields.map(field =>
                                        renderCell(field, record)
                                    ).join("")}
>>>>>>> 7249f9c (create real-estate inventory)

                                    <td>
                                        <span
                                            class="erp-status ${getStatusClass(status)}"
                                        >${esc(status)}</span>
                                    </td>

                                    <td>
<<<<<<< HEAD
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
=======
                                        ${rowActionMenu(record)}
>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
    function renderAnalytics() {
        const vendors = read("vendors");
        const prs = read("requisitions");
        const rfqs = read("rfqs");
        const orders = read("purchase_orders");
        const grns = read("grn");
        const bills = read("bills");
        const payments = read("payment_requests");
=======
    /* -----------------------------------------------------
       OVERVIEW - APPROVALS DASHBOARD
    ----------------------------------------------------- */

    const APPROVAL_AREAS = [
        ["requisitions", "Purchase Requisition", "prNo"],
        ["orders", "Purchase Order", "poNo"],
        ["bills", "Vendor Bill", "invoiceNo"],
        ["comparison", "Quotation Comparison", "rfqNo"]
    ];

    function formatDateTime(value) {
        if (!value) return "\u2014";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? String(value)
            : date.toLocaleString();
    }

    function approvalAmount(areaName, record) {
        if (areaName === "requisitions") {
            return number(
                record.estimatedAmount ??
                number(record.estimatedRate) * number(record.quantity)
            );
        }

        if (areaName === "bills") {
            return number(record.netPayable ?? record.subtotal);
        }

        if (areaName === "comparison") {
            return number(record.totalAmount) ||
                number(record.rate) * number(record.quantity);
        }

        return number(record.amount);
    }

    function approvalWorkflow(record) {
        return getWorkflows().find(
            item => item.id === record.workflowId
        ) || null;
    }

    function approvalStep(record) {
        const workflow = approvalWorkflow(record);

        if (!workflow || workflow.status !== "Active") return null;

        return workflow.levels?.[number(record.approvalLevel)] || null;
    }

    function collectWaitingApprovals() {
        const waiting = [];

        APPROVAL_AREAS.forEach(([areaName, type, refField]) => {
            getRecords(areaName).forEach(record => {
                if (record.status !== "Pending Approval") return;

                const workflow = approvalWorkflow(record);

                if (
                    !canApproveWorkflow(
                        workflow,
                        { ...record, _area: areaName }
                    )
                ) {
                    return;
                }

                const level = workflow.levels[number(record.approvalLevel)];

                waiting.push({
                    areaName,
                    type,
                    id: record.id,
                    reference: record[refField] || record.id,
                    submittedBy: record.submittedBy || "\u2014",
                    submittedAt: record.submittedAt || "",
                    amount: approvalAmount(areaName, record),
                    stepName: level?.name || "\u2014",
                    canAct: allowed("approve", areaName)
                });
            });
        });

        return waiting.sort((a, b) =>
            String(a.submittedAt).localeCompare(String(b.submittedAt))
        );
    }

    function collectMyRequests() {
        const mine = [];

        APPROVAL_AREAS.forEach(([areaName, type, refField]) => {
            getRecords(areaName).forEach(record => {
                if (
                    !allowed("view", areaName) &&
                    !allowed("create", areaName) &&
                    !allowed("edit", areaName)
                ) return;

                if (!record.submittedBy || record.submittedBy !== actor) {
                    return;
                }

                const history = Array.isArray(record.approvalHistory)
                    ? record.approvalHistory
                    : [];

                let location = record.status || "\u2014";

                if (record.status === "Pending Approval") {
                    const level = approvalStep(record);

                    location = level
                        ? `${level.name} - Waiting: ${level.roleId}`
                        : "Workflow unavailable";
                }

                mine.push({
                    areaName,
                    type,
                    id: record.id,
                    reference: record[refField] || record.id,
                    status: record.status || "\u2014",
                    submittedAt: record.submittedAt || "",
                    location,
                    lastAction: history.length
                        ? history[history.length - 1]
                        : null,
                    rejectionReason: record.rejectionReason || ""
                });
            });
        });

        return mine.sort((a, b) =>
            String(b.submittedAt).localeCompare(String(a.submittedAt))
        );
    }

    function renderOverview() {
        refreshInventorySnapshot();
        const waiting = collectWaitingApprovals();
        const mine = collectMyRequests();

        const myPending = mine.filter(
            item => item.status === "Pending Approval"
        ).length;

        const myRejected = mine.filter(
            item => item.status === "Rejected"
        ).length;

        const allPRs = allowed("view", "requisitions") ? read("requisitions") : [];
        const allOrders = allowed("view", "orders") ? read("purchase_orders") : [];
        const allBills = allowed("view", "bills") ? read("bills") : [];
        const allPayments = allowed("view", "payments") ? read("payment_requests") : [];

        const prsPendingApproval = allPRs.filter(
            item => item.status === "Pending Approval"
        ).length;

        const openPOValue = allOrders
            .filter(item =>
                !["Received", "Closed", "Cancelled"].includes(item.status)
            )
            .reduce((sum, item) => sum + number(item.amount), 0);

        const approvedPayable = allBills
            .filter(item =>
                ["Approved", "Payment Requested", "Paid"].includes(item.status)
            )
            .reduce((sum, item) => sum + number(item.netPayable), 0);

        const paidTotal = allPayments
            .filter(item => item.status === "Paid")
            .reduce((sum, item) => sum + number(item.amount), 0);

        const outstandingPayable = Math.max(0, approvedPayable - paidTotal);

        const savings = procurementSavings();
        const overviewStats = [];

        if (allowed("view", "requisitions")) {
            overviewStats.push(["Total PRs", allPRs.length]);
            overviewStats.push(["PRs Pending Approval", prsPendingApproval]);
        }
        if (allowed("view", "orders")) {
            overviewStats.push(["Open PO Value", money(openPOValue)]);
        }
        if (allowed("view", "bills") && allowed("view", "payments")) {
            overviewStats.push(["Outstanding Payable", money(outstandingPayable)]);
        }
        if (allowed("view", "grn")) {
            overviewStats.push(["Stock Value (Accepted GRN)", money(acceptedStockValue())]);
        }
        if (allowed("view", "comparison") && allowed("view", "catalog")) {
            overviewStats.push(["Comparison Savings", money(savings.total)]);
        }

        const pipeline = [
            ["requisitions", "PR", allPRs.length],
            ["rfq", "RFQ", allowed("view", "rfq") ? read("rfqs").length : 0],
            ["comparison", "Comparison", allowed("view", "comparison") ? Object.keys(comparisonGroups()).length : 0],
            ["orders", "PO", allOrders.length],
            ["grn", "GRN", allowed("view", "grn") ? read("grn").length : 0],
            ["bills", "Bills", allBills.length],
            ["payments", "Payments", allPayments.filter(item => item.status === "Paid").length],
            ["ledger", "Ledger", allowed("view", "ledger") ? read("ledger").length : 0]
        ].filter(([areaName]) => allowed("view", areaName));

        const activity = recentActivity();

        const lowStock = allowed("view", "inventory")
            ? lowStockItems()
            : [];

        root.innerHTML = `
            <section class="erp-module">
                <div class="erp-module-heading">
                    <div>
                        <span class="erp-section-eyebrow">
                            PROCUREMENT
                        </span>
                        <h1>Overview</h1>
                    </div>
                </div>

                ${renderTabs()}

                ${overviewStats.length ? `<div class="erp-stat-grid">
                    ${overviewStats.map(([label, value]) => `
                        <article class="erp-stat-card">
                            <span>${esc(label)}</span>
                            <strong>${esc(value)}</strong>
                        </article>
                    `).join("")}
                </div>` : ""}

                <div class="erp-pipe">
                    ${pipeline.map(([areaName, label, count], index) => `
                        ${index ? `<span class="erp-pipe-arrow">&rarr;</span>` : ""}
                        <button
                            type="button"
                            class="erp-pipe-step"
                            data-pipe-area="${areaName}"
                        >
                            <strong>${count}</strong>
                            <span>${label}</span>
                        </button>
                    `).join("")}
                </div>

                <div class="erp-card">
                    <div class="erp-card-header">
                        <div>
                            <h2>Waiting for My Approval</h2>
                            <p>${waiting.length} record(s) found.</p>
                        </div>
                    </div>

                    ${waiting.length ? `
                        <div class="erp-table-wrap">
                            <table class="erp-table">
                                <thead>
                                    <tr>
                                        <th>Type</th>
                                        <th>Reference</th>
                                        <th>Submitted By</th>
                                        <th>Submitted</th>
                                        <th>Amount</th>
                                        <th>Current Step</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${waiting.map(item => `
                                        <tr>
                                            <td>${esc(item.type)}</td>
                                            <td>
                                                <button
                                                    type="button"
                                                    class="erp-ref-link"
                                                    data-ov-open="${item.areaName}"
                                                    data-ov-ref="${esc(item.reference)}"
                                                >${esc(item.reference)}</button>
                                            </td>
                                            <td>${esc(item.submittedBy)}</td>
                                            <td>${esc(formatDateTime(item.submittedAt))}</td>
                                            <td>${money(item.amount)}</td>
                                            <td>${esc(item.stepName)}</td>
                                            <td>
                                                <div class="erp-module-actions">
                                                    ${item.canAct ? `
                                                        <button
                                                            type="button"
                                                            class="erp-btn erp-btn-small"
                                                            data-ov-approve="${esc(item.id)}"
                                                            data-ov-area="${item.areaName}"
                                                        >Approve</button>

                                                        <button
                                                            type="button"
                                                            class="erp-btn erp-btn-small"
                                                            data-ov-reject="${esc(item.id)}"
                                                            data-ov-area="${item.areaName}"
                                                        >Reject</button>
                                                    ` : ""}
                                                </div>
                                            </td>
                                        </tr>
                                    `).join("")}
                                </tbody>
                            </table>
                        </div>
                    ` : `
                        <div class="erp-empty">
                            No requests are waiting for your approval.
                        </div>
                    `}
                </div>

                <div class="erp-card">
                    <div class="erp-card-header">
                        <div>
                            <h2>My Requests</h2>
                            <p>${mine.length} record(s) found. ${myPending} pending - ${myRejected} rejected.</p>
                        </div>
                    </div>

                    ${mine.length ? `
                        <div class="erp-table-wrap">
                            <table class="erp-table">
                                <thead>
                                    <tr>
                                        <th>Type</th>
                                        <th>Reference</th>
                                        <th>Status</th>
                                        <th>Where It Is Now</th>
                                        <th>Last Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${mine.map(item => `
                                        <tr>
                                            <td>${esc(item.type)}</td>
                                            <td>
                                                <button
                                                    type="button"
                                                    class="erp-ref-link"
                                                    data-ov-open="${item.areaName}"
                                                    data-ov-ref="${esc(item.reference)}"
                                                >${esc(item.reference)}</button>
                                            </td>
                                            <td>
                                                <span class="erp-status ${getStatusClass(item.status)}">${esc(item.status)}</span>
                                            </td>
                                            <td>${esc(item.location)}</td>
                                            <td>
                                                ${item.lastAction ? `
                                                    ${esc(item.lastAction.actor || "\u2014")} - ${esc(item.lastAction.decision || "")} - ${esc(formatDateTime(item.lastAction.date))}
                                                ` : "\u2014"}
                                                ${item.status === "Rejected" && item.rejectionReason ? `
                                                    <div class="erp-note">
                                                        Reason: ${esc(item.rejectionReason)}
                                                    </div>
                                                ` : ""}
                                            </td>
                                        </tr>
                                    `).join("")}
                                </tbody>
                            </table>
                        </div>
                    ` : `
                        <div class="erp-empty">
                            You have not submitted any requests.
                        </div>
                    `}
                </div>

                ${allowed("view", "inventory") ? `<div class="erp-card">
                    <div class="erp-card-header">
                        <div>
                            <h2>Low Stock</h2>
                            <p>${lowStock.length} item(s) at or below reorder level.</p>
                        </div>
                    </div>

                    ${lowStock.length ? `
                        <div class="erp-table-wrap">
                            <table class="erp-table">
                                <thead>
                                    <tr>
                                        <th>Item Code</th>
                                        <th>Item</th>
                                        <th>Stock on Hand</th>
                                        <th>Reorder Level</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${lowStock.map(entry => `
                                        <tr>
                                            <td>${esc(entry.code)}</td>
                                            <td>${esc(entry.name)}</td>
                                            <td>${number(stockQtyForItem(entry))} ${esc(entry.unit || "")}</td>
                                            <td>${number(entry.reorderLevel)}</td>
                                            <td>
                                                <button
                                                    type="button"
                                                    class="erp-btn erp-btn-small"
                                                    data-lowstock-pr="${esc(entry.id)}"
                                                    ${allowed("create", "requisitions") ? "" : "disabled"}
                                                >Create PR</button>
                                            </td>
                                        </tr>
                                    `).join("")}
                                </tbody>
                            </table>
                        </div>
                    ` : `
                        <div class="erp-empty">
                            No items are at or below their reorder level.
                        </div>
                    `}
                </div>` : ""}

                <div class="erp-card">
                    <div class="erp-card-header">
                        <div>
                            <h2>Recent Activity</h2>
                            <p>${activity.length} recent procurement action(s).</p>
                        </div>
                    </div>

                    ${activity.length ? `
                        <div class="erp-table-wrap">
                            <table class="erp-table">
                                <thead>
                                    <tr>
                                        <th>Action</th>
                                        <th>Details</th>
                                        <th>By</th>
                                        <th>When</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${activity.map(entry => `
                                        <tr>
                                            <td>${esc(entry.action)}</td>
                                            <td>${esc(entry.description)}</td>
                                            <td>${esc(entry.by)}</td>
                                            <td>${esc(entry.when)}</td>
                                        </tr>
                                    `).join("")}
                                </tbody>
                            </table>
                        </div>
                    ` : `
                        <div class="erp-empty">
                            No procurement activity recorded yet.
                        </div>
                    `}
                </div>

            </section>
        `;

        bindTabs();

        root.querySelectorAll("[data-lowstock-pr]").forEach(button => {
            button.addEventListener("click", () => {
                if (!allowed("create", "requisitions")) return;

                const entry = inventoryItems.find(
                    item => item.id === button.dataset.lowstockPr
                );

                if (!entry) return;

                active = "requisitions";

                openForm(null, {
                    item: entry.name,
                    estimatedRate: entry.rate,
                    demandSource: "Low Stock Alert",
                    quantity: Math.max(
                        number(entry.reorderLevel) - stockQtyForItem(entry),
                        1
                    ),
                    unit: entry.unit || ""
                });
            });
        });

        root.querySelectorAll("[data-pipe-area]").forEach(button => {
            button.addEventListener("click", () => {
                active = button.dataset.pipeArea;
                searchTerm = "";
                statusFilter = "";
                render();
            });
        });

        root.querySelectorAll("[data-ov-approve]").forEach(button => {
            button.addEventListener("click", () => {
                processApproval(
                    button.dataset.ovArea,
                    button.dataset.ovApprove,
                    "Approve"
                );
            });
        });

        root.querySelectorAll("[data-ov-reject]").forEach(button => {
            button.addEventListener("click", () => {
                processApproval(
                    button.dataset.ovArea,
                    button.dataset.ovReject,
                    "Reject"
                );
            });
        });

        root.querySelectorAll("[data-ov-open]").forEach(button => {
            button.addEventListener("click", () => {
                active = button.dataset.ovOpen;
                searchTerm = button.dataset.ovRef || "";
                statusFilter = "";
                highlightRef = button.dataset.ovRef || "";
                render();
            });
        });
    }

    function renderAnalytics() {
        refreshInventorySnapshot();
        const vendors = allowed("view", "vendors") ? read("vendors") : [];
        const prs = allowed("view", "requisitions") ? read("requisitions") : [];
        const rfqs = allowed("view", "rfq") ? read("rfqs") : [];
        const orders = allowed("view", "orders") ? read("purchase_orders") : [];
        const grns = allowed("view", "grn") ? read("grn") : [];
        const bills = allowed("view", "bills") ? read("bills") : [];
        const payments = allowed("view", "payments") ? read("payment_requests") : [];
>>>>>>> 7249f9c (create real-estate inventory)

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

<<<<<<< HEAD
=======
        const totalPOValue = orders.reduce(
            (sum, item) => sum + number(item.amount),
            0
        );

        const savings = procurementSavings();
        const analyticsStats = [];
        if (allowed("view", "vendors")) analyticsStats.push(["Registered Vendors", vendors.length]);
        if (allowed("view", "orders")) {
            analyticsStats.push(["Total Purchase Orders", orders.length]);
            analyticsStats.push(["Total PO Value", money(totalPOValue)]);
        }
        if (allowed("view", "bills")) analyticsStats.push(["Approved Invoice Net Payable", money(totalSpend)]);
        if (allowed("view", "payments")) {
            analyticsStats.push(["Total Paid", money(paidAmount)]);
        }
        if (allowed("view", "payments") && allowed("view", "bills")) {
            analyticsStats.push(["Outstanding Payable", money(outstanding)]);
        }
        if (allowed("view", "grn")) {
            analyticsStats.push(["Stock Value (Accepted GRN)", money(acceptedStockValue())]);
        }

        const pipelineStats = [
            ["requisitions", "Purchase Requisitions", prs.length],
            ["rfq", "RFQ / Quotations", rfqs.length],
            ["grn", "Goods Receipts", grns.length],
            ["payments", "Payment Requests", payments.length]
        ].filter(([areaName]) => allowed("view", areaName));

>>>>>>> 7249f9c (create real-estate inventory)
        root.innerHTML = `
            <section class="erp-module">
                <div class="erp-module-heading">
                    <div>
                        <span class="erp-section-eyebrow">
                            PROCUREMENT ANALYTICS
                        </span>
                        <h1>Procurement Analytics</h1>
<<<<<<< HEAD
                        <p>Procurement spend, vendor performance and purchasing pipeline.</p>
                    </div>
=======
                    </div>

                    ${allowed("export")
                        ? `<div class="erp-module-actions">
                            <button
                                type="button"
                                class="erp-btn erp-btn-secondary"
                                data-export-analytics
                            >Export CSV</button>
                        </div>`
                        : ""
                    }
>>>>>>> 7249f9c (create real-estate inventory)
                </div>

                ${renderTabs()}

<<<<<<< HEAD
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
=======
                ${analyticsStats.length ? `<div class="erp-stat-grid">
                    ${analyticsStats.map(([label, value]) => `
                        <article class="erp-stat-card">
                            <span>${esc(label)}</span>
                            <strong>${esc(value)}</strong>
                        </article>
                    `).join("")}
                </div>` : ""}

                ${pipelineStats.length ? `<div class="erp-card">
                    <h2>Procurement Pipeline</h2>
                    <div class="erp-stat-grid">
                        ${pipelineStats.map(([, label, value]) => `
                            <article class="erp-stat-card">
                                <span>${esc(label)}</span>
                                <strong>${value}</strong>
                            </article>
                        `).join("")}
                    </div>
                </div>` : ""}

                <div class="erp-chart-grid">
                    ${allowed("view", "bills") ? `<div class="erp-card">
                        <h2>Spend by Vendor</h2>
                        ${vendorSpendChart(rankedVendors)}
                    </div>` : ""}

                    ${allowed("view", "orders") ? `<div class="erp-card">
                        <h2>Purchase Orders by Status</h2>
                        ${poStatusDonut(orders)}
                    </div>` : ""}
                </div>

                ${allowed("view", "bills") ? `<div class="erp-card">
                    <h2>Bill Totals by Month</h2>
                    ${monthlyBillsChart(bills)}
                </div>` : ""}

                ${allowed("view", "bills") ? `<div class="erp-card">
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
                </div>

                <div class="erp-card">
=======
                </div>` : ""}

                ${allowed("view", "orders") ? `<div class="erp-card">
>>>>>>> 7249f9c (create real-estate inventory)
                    <h2>Delayed Deliveries</h2>
                    <p>
                        ${delayed.length} purchase order(s) have passed their
                        expected delivery date and are not yet received or closed.
                    </p>
<<<<<<< HEAD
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
=======
                </div>` : ""}

                ${allowed("view", "comparison") && allowed("view", "catalog") ? `<div class="erp-card">
                    <h2>Procurement Savings</h2>
                    <p>
                        <strong>${money(savings.total)}</strong> saved against
                        company catalog rates across ${savings.count}
                        selected quotation(s).
                    </p>
                </div>` : ""}

>>>>>>> 7249f9c (create real-estate inventory)
            </section>
        `;

        bindTabs();
<<<<<<< HEAD
=======

        root.querySelector("[data-export-analytics]")?.addEventListener(
            "click",
            exportAnalyticsCSV
        );
    }

    /* -----------------------------------------------------
       COMPARISON
    ----------------------------------------------------- */

    let comparisonPr = "";

    function comparisonGroups() {
        const groups = {};

        read("rfqs").forEach(quote => {
            if (!quote.prNo) return;

            (groups[quote.prNo] = groups[quote.prNo] || []).push(quote);
        });

        return groups;
    }

    function companyRateForPR(pr) {
        if (!pr || !allowed("view", "catalog")) return 0;

        const wanted = String(pr.item || "").trim().toLowerCase();

        if (!wanted) return 0;

        const item = read("catalog").find(entry =>
            String(entry.name || "").trim().toLowerCase() === wanted ||
            String(entry.code || "").trim().toLowerCase() === wanted
        );

        return item ? number(item.rate) : 0;
    }

    function scoreQuotes(quotes, requiredQuantity) {
        const metricValue = value => {
            if (value === undefined || value === null || String(value).trim() === "") return null;
            const parsed = Number(value);
            return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
        };
        const vendorRows = read("vendors");
        const metrics = quotes.map(quote => {
            const vendor = vendorRows.find(row =>
                String(row.name || "").trim().toLowerCase() ===
                String(quote.vendor || "").trim().toLowerCase()
            );
            const warrantyText = String(quote.warranty || "");
            const warrantyMatch = warrantyText.match(/(\d+(?:\.\d+)?)\s*(year|yr|month|mo)/i);
            const warrantyFromText = warrantyMatch
                ? Number(warrantyMatch[1]) * (/year|yr/i.test(warrantyMatch[2]) ? 12 : 1)
                : null;
            const paymentText = String(quote.terms || "");
            const paymentMatch = paymentText.match(/(?:net|credit(?:\s+terms?)?)\s*(\d+(?:\.\d+)?)/i) ||
                paymentText.match(/(\d+(?:\.\d+)?)\s*days?/i);
            const quantity = number(quote.quantity) || number(requiredQuantity);

            return {
                quote,
                price: number(quote.totalAmount) || number(quote.rate) * quantity,
                delivery: metricValue(quote.leadTime),
                warranty: metricValue(quote.warrantyMonths) ?? warrantyFromText,
                quality: metricValue(quote.qualityScore) ?? metricValue(vendor?.rating),
                payment: metricValue(quote.paymentDays) ?? (paymentMatch ? Number(paymentMatch[1]) : null)
            };
        });
        const criteria = [
            { key: "price", lowerIsBetter: true },
            { key: "delivery", lowerIsBetter: true },
            { key: "warranty", lowerIsBetter: false },
            { key: "quality", lowerIsBetter: false },
            { key: "payment", lowerIsBetter: false }
        ];
        const comparable = criteria.filter(criterion =>
            metrics.length > 0 && metrics.every(entry => entry[criterion.key] !== null)
        );
        const ranked = metrics.map(entry => {
            const scores = comparable.map(criterion => {
                const values = metrics.map(row => row[criterion.key]);
                const min = Math.min(...values);
                const max = Math.max(...values);
                if (min === max) return 100;
                return criterion.lowerIsBetter
                    ? (max - entry[criterion.key]) / (max - min) * 100
                    : (entry[criterion.key] - min) / (max - min) * 100;
            });
            return {
                quote: entry.quote,
                score: scores.length ? scores.reduce((sum, value) => sum + value, 0) / scores.length : 0
            };
        }).sort((a, b) =>
            b.score - a.score ||
            (number(a.quote.totalAmount) || number(a.quote.rate)) -
                (number(b.quote.totalAmount) || number(b.quote.rate))
        );

        return {
            ranked,
            comparableCount: comparable.length,
            complete: comparable.length === criteria.length
        };
    }

    function selectComparisonQuote(quoteId) {
        if (!allowed("edit", "comparison")) {
            alert("You do not have permission to change the comparison selection.");
            return;
        }

        const records = read("rfqs");
        const quote = records.find(item => item.id === quoteId);

        if (!quote) return;

        const selected = records.find(item =>
            item.prNo === quote.prNo && item.selected === "Yes"
        );

        if (
            selected &&
            (
                ["Pending Approval", "Approved"].includes(selected.status) ||
                selected.selectionStatus === "Approved"
            )
        ) {
            alert("The selected quotation is locked while approval is pending or complete.");
            return;
        }

        records.forEach(item => {
            if (item.prNo === quote.prNo) {
                item.selected = item.id === quoteId ? "Yes" : "No";

                if (item.id === quoteId) {
                    item.status = "Draft";
                    item.selectionStatus = "Draft";
                    item.selectionApprovedBy = "";
                    item.selectionApprovedAt = "";
                    item.approvalNote = "";
                    item.selectionNote = "";
                    item.workflowId = "";
                    item.workflowName = "";
                    item.approvalLevel = 0;
                    item.approvalHistory = [];
                    item.submittedBy = "";
                    item.submittedAt = "";
                    item.rejectionReason = "";
                } else {
                    item.selectionStatus = "";
                    item.selectionApprovedBy = "";
                    item.selectionApprovedAt = "";
                }
            }
        });

        write("rfqs", records);

        audit("UPDATE", "rfq", quote,
            `Quote selected in comparison for ${quote.prNo}`);

        render();
    }

    function openComparisonApprovalForm(quote) {
        if (!quote || !allowed("edit", "comparison")) return;

        openActionModal({
            title: `Submit ${comparisonPr} comparison for approval`,
            submitLabel: "Submit to Management",
            fields: [{
                name: "note",
                label: "Note for Management",
                type: "textarea",
                required: true,
                value: quote.selectionNote || ""
            }],
            onSubmit: values => submitForApproval(
                    "comparison",
                    quote.id,
                    "Quotation Comparison",
                    values.note
                )
        });
    }

    function renderComparison() {
        const groups = comparisonGroups();
        const prNos = Object.keys(groups);

        if (!comparisonPr || !groups[comparisonPr]) {
            comparisonPr = prNos[prNos.length - 1] || "";
        }

        const quotes = comparisonPr ? groups[comparisonPr] : [];

        const pr = comparisonPr && allowed("view", "requisitions")
            ? read("requisitions").find(item => item.prNo === comparisonPr)
            : null;

        const companyRate = companyRateForPR(pr);
        const canViewCompanyRate = allowed("view", "catalog");
        const qty = pr
            ? number(pr.quantity)
            : (quotes[0] ? number(quotes[0].quantity) : 0);

        const evaluation = scoreQuotes(quotes, qty);
        const bestQuote = evaluation.complete ? evaluation.ranked[0]?.quote || null : null;
        const lowestPriceQuote = [...quotes].sort((a, b) =>
            (number(a.totalAmount) || number(a.rate) * (number(a.quantity) || qty)) -
            (number(b.totalAmount) || number(b.rate) * (number(b.quantity) || qty))
        )[0] || null;
        const selected = quotes.find(item => item.selected === "Yes");

        const selectionStatus = selected
            ? (
                selected.status === "Pending Approval" ||
                selected.status === "Approved" ||
                selected.status === "Rejected"
                    ? selected.status
                    : selected.selectionStatus === "Approved"
                        ? "Approved"
                        : "Draft"
            )
            : "";
        const selectionLocked = ["Pending Approval", "Approved"].includes(selectionStatus);
        const approval = selected
            ? approvalMenuState(selected, "comparison")
            : { items: [], note: "" };

        const savings = selected && companyRate > 0
            ? (companyRate - number(selected.rate)) *
                (number(selected.quantity) || qty)
            : 0;

        const poExists = comparisonPr && allowed("view", "orders")
            ? read("purchase_orders").some(item => item.prNo === comparisonPr)
            : false;

        const companyColumn = {
            rate: canViewCompanyRate ? companyRate : "",
            quantity: qty,
            brand: "-",
            leadTime: "-",
            deliveryTerms: "-",
            warranty: "-",
            warrantyMonths: "-",
            qualityScore: "-",
            paymentDays: "-",
            terms: "-"
        };

        const criteria = [
            ["Rate", item => item.rate === "" ? "—" : money(item.rate)],
            ["Total", item => item.rate === "" ? "—" : money(number(item.rate) * (number(item.quantity) || qty))],
            ["Brand", item => esc(item.brand || "-")],
            ["Delivery lead time (days)", item => esc(item.leadTime ?? "-")],
            ["Delivery terms", item => esc(item.deliveryTerms || "-")],
            ["Warranty", item => esc(item.warrantyMonths !== undefined && item.warrantyMonths !== "" ? `${item.warrantyMonths} months${item.warranty ? ` (${item.warranty})` : ""}` : item.warranty || "-")],
            ["Quality compliance (1-5)", item => esc(item.qualityScore ?? "-")],
            ["Payment credit days", item => esc(item.paymentDays ?? "-")],
            ["Payment / commercial terms", item => esc(item.terms || "-")],
            ["Weighted evaluation score", item => {
                const result = evaluation.ranked.find(entry => entry.quote.id === item.id);
                return result && evaluation.complete ? `${result.score.toFixed(1)} / 100` : "Evaluation incomplete";
            }]
        ];

        root.innerHTML = `
            <section class="erp-module">
                <div class="erp-module-heading">
                    <div>
                        <span class="erp-section-eyebrow">
                            PROCUREMENT
                        </span>
                        <h1>Comparison</h1>
                    </div>
                </div>

                ${renderTabs()}

                <div class="erp-card">
                    <div class="erp-card-header">
                        <div>
                            <h2>Quotation Comparison</h2>
                            <p>
                                ${comparisonPr
                                    ? `${esc(comparisonPr)} - ${esc(pr?.item || "")} (${quotes.length} quote(s))`
                                    : "No RFQ quotations available."}
                            </p>
                        </div>

                        <select
                            class="erp-search"
                            data-comparison-pr
                            aria-label="Select RFQ"
                        >
                            ${prNos.map(prNo => `
                                <option
                                    value="${esc(prNo)}"
                                    ${prNo === comparisonPr ? "selected" : ""}
                                >${esc(prNo)}</option>
                            `).join("")}
                        </select>
                    </div>

                    ${quotes.length ? `
                        <div class="erp-table-wrap">
                            <table class="erp-table erp-compare-table">
                                <thead>
                                    <tr>
                                        <th>Criteria</th>
                                        <th>Company Rate</th>
                                        ${quotes.map(quote => `
                                            <th class="${bestQuote?.id === quote.id ? "is-best" : ""}">
                                                ${esc(quote.vendor)}
                                                ${bestQuote?.id === quote.id ? '<span class="erp-compare-badge">Best overall</span>' : ""}
                                                ${lowestPriceQuote?.id === quote.id ? '<span class="erp-compare-badge is-price">Lowest price</span>' : ""}
                                            </th>
                                        `).join("")}
                                    </tr>
                                </thead>

                                <tbody>
                                    ${criteria.map(([label, format]) => `
                                        <tr>
                                            <td>${esc(label)}</td>
                                            <td>${format(companyColumn)}</td>
                                            ${quotes.map(quote => `
                                                <td class="${bestQuote?.id === quote.id ? "is-best" : ""} ${lowestPriceQuote?.id === quote.id && label === "Rate" ? "is-lowest-price" : ""}">${format(quote)}</td>
                                            `).join("")}
                                        </tr>
                                    `).join("")}

                                    <tr>
                                        <td>Select</td>
                                        <td>-</td>
                                        ${quotes.map(quote => `
                                            <td class="${bestQuote?.id === quote.id ? "is-best" : ""}">
                                                <input
                                                    type="radio"
                                                    name="comparison-select"
                                                    data-comparison-select="${esc(quote.id)}"
                                                    ${quote.selected === "Yes" ? "checked" : ""}
                                                    ${!allowed("edit", "comparison") || selectionLocked ? "disabled" : ""}
                                                >
                                            </td>
                                        `).join("")}
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <div class="erp-compare-guidance">
                            <strong>Vendor recommendation</strong>
                            <p>
                                ${bestQuote
                                    ? `${esc(bestQuote.vendor)} is recommended using an equal-weight score across price, delivery lead time, warranty, quality and payment terms. Lowest price alone does not determine the recommendation.`
                                    : `Complete the comparable RFQ details for all vendors to calculate the overall recommendation (${evaluation.comparableCount}/5 criteria currently comparable).`}
                            </p>
                            ${bestQuote && !selectionLocked && !poExists && allowed("edit", "comparison") ? `
                                <button type="button" class="erp-btn erp-btn-primary" data-request-best="${esc(bestQuote.id)}">
                                    Request Management Approval
                                </button>
                            ` : ""}
                        </div>
                    ` : `
                        <div class="erp-empty">
                            No quotations available for comparison.
                        </div>
                    `}
                </div>

                ${selected ? `
                    <div class="erp-stat-grid">
                        <article class="erp-stat-card">
                            <span>Selected Vendor</span>
                            <strong>${esc(selected.vendor)}</strong>
                        </article>

                        <article class="erp-stat-card">
                            <span>Order Value</span>
                            <strong>${money(number(selected.rate) * (number(selected.quantity) || qty))}</strong>
                        </article>

                        <article class="erp-stat-card">
                            <span>Savings vs Company Rate</span>
                            <strong>${canViewCompanyRate ? money(savings) : "—"}</strong>
                        </article>

                        <article class="erp-stat-card">
                            <span>Selection Approval</span>
                            <strong>${esc(selectionStatus)}</strong>
                        </article>
                    </div>

                    <div class="erp-module-actions">
                        ${["Draft", "Rejected"].includes(selectionStatus) && allowed("edit", "comparison") && selected?.id !== bestQuote?.id ? `
                            <button
                                type="button"
                                class="erp-btn erp-btn-primary"
                                data-comparison-submit
                            >Request Management Approval</button>
                        ` : ""}

                        ${approval.items.length ? `
                            <button type="button" class="erp-btn erp-btn-primary" data-comparison-approve>Approve Selection</button>
                            <button type="button" class="erp-btn erp-btn-secondary" data-comparison-reject>Reject</button>
                        ` : ""}

                        ${selectionStatus === "Approved" && !poExists && allowed("create", "orders") ? `
                            <button
                                type="button"
                                class="erp-btn erp-btn-primary"
                                data-comparison-po
                            >Create PO</button>
                        ` : ""}

                        ${selectionStatus !== "Approved" ? `
                            <span class="erp-note">
                                Selection must be approved before a PO can be created.
                            </span>
                        ` : ""}

                        ${approval.note ? `<span class="erp-note">${esc(approval.note)}</span>` : ""}
                        ${selected.approvalNote ? `<p class="erp-note">Note to Management: ${esc(selected.approvalNote)}</p>` : ""}

                        ${selectionStatus === "Approved" ? `
                            <span class="erp-note">
                                Approved by ${esc(selected.approvedBy || selected.selectionApprovedBy || "")} - ${esc(formatDateTime(selected.approvedAt || selected.selectionApprovedAt))}
                            </span>
                        ` : ""}
                    </div>
                ` : ""}
            </section>
        `;

        bindTabs();

        root.querySelector("[data-comparison-pr]")?.addEventListener(
            "change",
            event => {
                comparisonPr = event.target.value;
                render();
            }
        );

        root.querySelectorAll("[data-comparison-select]").forEach(radio => {
            radio.addEventListener("change", () => {
                selectComparisonQuote(radio.dataset.comparisonSelect);
            });
        });

        root.querySelector("[data-comparison-submit]")?.addEventListener(
            "click",
            () => openComparisonApprovalForm(selected)
        );

        root.querySelector("[data-request-best]")?.addEventListener(
            "click",
            event => {
                const quoteId = event.currentTarget.dataset.requestBest;
                const quote = read("rfqs").find(item => item.id === quoteId);
                if (!quote) return;
                if (quote.selected !== "Yes") selectComparisonQuote(quoteId);
                const selectedQuote = read("rfqs").find(item =>
                    item.id === quoteId && item.selected === "Yes"
                );
                if (selectedQuote) openComparisonApprovalForm(selectedQuote);
            }
        );

        root.querySelector("[data-comparison-approve]")?.addEventListener(
            "click",
            () => processApproval("comparison", selected.id, "Approve")
        );

        root.querySelector("[data-comparison-reject]")?.addEventListener(
            "click",
            () => processApproval("comparison", selected.id, "Reject")
        );

        root.querySelector("[data-comparison-po]")?.addEventListener(
            "click",
            () => {
                const quote = read("rfqs").find(item =>
                    item.prNo === comparisonPr && item.selected === "Yes"
                );

                if (quote) createPOFromSelectedQuote(quote);
            }
        );
    }

    /* -----------------------------------------------------
       ANALYTICS SAVINGS + LEDGER AGING HELPERS
    ----------------------------------------------------- */

    function acceptedStockValue() {
        return read("grn")
            .filter(item =>
                ["Accepted", "Partially Accepted"].includes(item.status)
            )
            .reduce(
                (sum, item) =>
                    sum + number(item.acceptedQty) * number(item.unitRate),
                0
            );
    }

    function recentActivity() {
        try {
            return storage.getAuditLogs(100)
                .filter(log =>
                    String(log.collection || "").startsWith("procurement_") &&
                    allowed(
                        "view",
                        String(log.collection || "").replace("procurement_", "")
                    )
                )
                .slice(0, 8)
                .map(log => {
                    const areaName = String(log.collection || "")
                        .replace("procurement_", "");

                    return {
                        action: AREAS[areaName]
                            ? `${log.action || ""} - ${AREAS[areaName].title}`
                            : String(log.action || ""),
                        description: log.description || "",
                        by: log.user_id || "",
                        when: formatDateTime(log.created_at)
                    };
                });
        } catch (error) {
            console.warn("Procurement activity load failed:", error);
            return [];
        }
    }

    function procurementSavings() {
        let total = 0;
        let count = 0;

        read("rfqs")
            .filter(quote => quote.selected === "Yes")
            .forEach(quote => {
                const pr = read("requisitions").find(
                    item => item.prNo === quote.prNo
                );

                const companyRate = companyRateForPR(pr);

                if (!pr || companyRate <= 0) return;

                total += (companyRate - number(quote.rate)) *
                    (number(quote.quantity) || number(pr.quantity));
                count++;
            });

        return { total, count };
    }

    function renderLedgerAging(vendorName = "") {
        const bills = read("bills")
            .filter(bill => !vendorName || bill.vendor === vendorName);

        const paidPayments = read("payment_requests")
            .filter(item => item.status === "Paid");

        const buckets = [0, 0, 0, 0];
        const labels = ["0-30 days", "31-60 days", "61-90 days", "90+ days"];

        bills.forEach(bill => {
            if (bill.status === "Paid") return;

            const paid = paidPayments
                .filter(item => item.invoiceNo === bill.invoiceNo)
                .reduce((sum, item) => sum + number(item.amount), 0);

            const balance = number(bill.netPayable) - paid;

            if (balance <= 0) return;

            const billDate = new Date(bill.billDate || bill.createdAt || now());

            const days = Math.max(
                0,
                Math.floor((Date.now() - billDate.getTime()) / 86400000)
            );

            const index = days <= 30 ? 0 : days <= 60 ? 1 : days <= 90 ? 2 : 3;

            buckets[index] += balance;
        });

        return `
            <div class="erp-card">
                <h2>Payable Aging${vendorName ? ` - ${esc(vendorName)}` : " (Unpaid Bills)"}</h2>

                <div class="erp-stat-grid">
                    ${buckets.map((amount, index) => `
                        <article class="erp-stat-card">
                            <span>${labels[index]}</span>
                            <strong>${money(amount)}</strong>
                        </article>
                    `).join("")}
                </div>
            </div>
        `;
    }

    /* -----------------------------------------------------
       VENDOR LEDGER - STATEMENT VIEW

       Pick a vendor to see their statement: date-wise Bill /
       Payment / Adjustment entries with debit, credit and a
       running balance, a totals row and payable aging for
       that vendor. "All vendors" shows the summary table.
       Export CSV exports exactly what is on screen.
    ----------------------------------------------------- */

    let ledgerVendor = "";

    function ledgerVendorNames() {
        const names = new Set();

        read("vendors").forEach(vendor => {
            if (vendor.name) names.add(vendor.name);
        });

        getRecords("ledger").forEach(entry => {
            if (entry.vendor) names.add(entry.vendor);
        });

        return [...names].sort((a, b) => a.localeCompare(b));
    }

    function ledgerSummaryRows(entries, names) {
        return names.map(name => {
            const rows = entries.filter(entry => entry.vendor === name);

            return {
                name,
                billed: rows
                    .filter(entry => entry.entryType === "Bill")
                    .reduce((sum, entry) => sum + number(entry.debit), 0),
                paid: rows
                    .filter(entry => entry.entryType === "Payment")
                    .reduce((sum, entry) => sum + number(entry.credit), 0),
                balance: rows.length
                    ? rows[rows.length - 1].balance
                    : 0
            };
        });
    }

    function renderLedger() {
        const names = ledgerVendorNames();

        if (ledgerVendor && !names.includes(ledgerVendor)) {
            ledgerVendor = "";
        }

        const allEntries = getRecords("ledger");

        const entryMenu = entry => {
            const item = (attrs, label, danger = false) =>
                `<button type="button" class="erp-menu-item${danger ? " is-danger" : ""}" ${attrs}>${label}</button>`;

            const items = [
                item(`data-view="${esc(entry.id)}"`, "View Details")
            ];

            const isAdjustment =
                ["Adjustment", "Reversal"].includes(entry.entryType) &&
                !/^(bill|payment)-/.test(String(entry.id));

            if (isAdjustment && allowed("edit")) {
                items.push(item(`data-edit="${esc(entry.id)}"`, "Edit"));
                items.push(item(`data-delete="${esc(entry.id)}"`, "Delete", true));
            }

            return `
                <div class="erp-menu-wrap">
                    <button
                        type="button"
                        class="erp-menu-btn"
                        data-menu-btn
                        aria-haspopup="true"
                        aria-expanded="false"
                        aria-label="Entry actions"
                    >&#8943;</button>
                    <div class="erp-menu-drop" data-menu-drop hidden>
                        ${items.join("")}
                    </div>
                </div>
            `;
        };

        let body = "";

        if (!ledgerVendor) {
            const summary = ledgerSummaryRows(allEntries, names);

            body = summary.length ? `
                <div class="erp-table-wrap">
                    <table class="erp-table">
                        <thead>
                            <tr>
                                <th>Vendor</th>
                                <th>Total Billed</th>
                                <th>Total Paid</th>
                                <th>Balance</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${summary.map(row => `
                                <tr>
                                    <td>${esc(row.name)}</td>
                                    <td>${money(row.billed)}</td>
                                    <td>${money(row.paid)}</td>
                                    <td>${money(row.balance)}</td>
                                    <td>
                                        <div class="erp-menu-wrap">
                                            <button
                                                type="button"
                                                class="erp-menu-btn"
                                                data-menu-btn
                                                aria-haspopup="true"
                                                aria-expanded="false"
                                                aria-label="Vendor actions"
                                            >&#8943;</button>
                                            <div class="erp-menu-drop" data-menu-drop hidden>
                                                <button
                                                    type="button"
                                                    class="erp-menu-item"
                                                    data-ledger-vendor="${esc(row.name)}"
                                                >View Statement</button>
                                            </div>
                                        </div>
                                    </td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            ` : `
                <div class="erp-empty">
                    No vendors found. Add a vendor to open a ledger.
                </div>
            `;
        } else {
            const entries = allEntries.filter(
                entry => entry.vendor === ledgerVendor
            );

            const totalDebit = entries.reduce(
                (sum, entry) => sum + number(entry.debit), 0
            );

            const totalCredit = entries.reduce(
                (sum, entry) => sum + number(entry.credit), 0
            );

            const closingBalance = entries.length
                ? entries[entries.length - 1].balance
                : 0;

            body = entries.length ? `
                <div class="erp-table-wrap">
                    <table class="erp-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Reference</th>
                                <th>Type</th>
                                <th>Debit</th>
                                <th>Credit</th>
                                <th>Running Balance</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${entries.map(entry => `
                                <tr>
                                    <td>${esc(String(entry.date || "").slice(0, 10) || "\u2014")}</td>
                                    <td>${esc(entry.reference || "\u2014")}</td>
                                    <td>${esc(entry.entryType || "")}</td>
                                    <td>${number(entry.debit) ? money(entry.debit) : "\u2014"}</td>
                                    <td>${number(entry.credit) ? money(entry.credit) : "\u2014"}</td>
                                    <td>${money(entry.balance)}</td>
                                    <td>${entryMenu(entry)}</td>
                                </tr>
                            `).join("")}
                            <tr class="erp-table-total">
                                <td colspan="3">Totals</td>
                                <td>${money(totalDebit)}</td>
                                <td>${money(totalCredit)}</td>
                                <td>${money(closingBalance)}</td>
                                <td></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            ` : `
                <div class="erp-empty">
                    No ledger entries recorded for ${esc(ledgerVendor)} yet.
                </div>
            `;
        }

        root.innerHTML = `
            <section class="erp-module">
                <div class="erp-module-heading">
                    <div>
                        <span class="erp-section-eyebrow">
                            PROCUREMENT
                        </span>

                        <h1>Vendor Ledger</h1>
                    </div>

                    <div class="erp-module-actions">
                        ${allowed("create")
                            ? `<button
                                type="button"
                                class="erp-btn erp-btn-primary"
                                data-add
                            >+ Add Adjustment</button>`
                            : ""
                        }

                        ${allowed("export")
                            ? `<button
                                type="button"
                                class="erp-btn erp-btn-secondary"
                                data-export-ledger
                            >Export CSV</button>`
                            : ""
                        }
                    </div>
                </div>

                ${renderTabs()}

                <div class="erp-card">
                    <div class="erp-card-header">
                        <div>
                            <h2>${ledgerVendor ? `Statement - ${esc(ledgerVendor)}` : "All Vendors"}</h2>
                            <p>
                                ${ledgerVendor
                                    ? "Date-wise bills, payments and adjustments with a running balance."
                                    : "Select a vendor to open their statement."}
                            </p>
                        </div>
                    </div>

                    <div class="erp-filter-bar">
                        <select
                            class="erp-search"
                            data-ledger-vendor-select
                            aria-label="Select vendor"
                        >
                            <option value="" ${ledgerVendor ? "" : "selected"}>All vendors</option>
                            ${names.map(name => `
                                <option
                                    value="${esc(name)}"
                                    ${ledgerVendor === name ? "selected" : ""}
                                >${esc(name)}</option>
                            `).join("")}
                        </select>
                    </div>

                    ${body}
                </div>

                ${renderLedgerAging(ledgerVendor)}
            </section>
        `;

        bindTabs();
        bindRowMenus();

        root.querySelector("[data-ledger-vendor-select]")
            ?.addEventListener("change", event => {
                ledgerVendor = event.target.value;
                render();
            });

        root.querySelectorAll("[data-ledger-vendor]").forEach(button => {
            button.addEventListener("click", () => {
                ledgerVendor = button.dataset.ledgerVendor;
                render();
            });
        });

        root.querySelector("[data-add]")?.addEventListener(
            "click",
            () => openForm()
        );

        root.querySelector("[data-export-ledger]")?.addEventListener(
            "click",
            exportLedgerCSV
        );

        root.querySelectorAll("[data-view]").forEach(button => {
            button.addEventListener("click", () => {
                const record = findRecord("ledger", button.dataset.view);
                if (record) openDetailModal(record, "ledger");
            });
        });

        root.querySelectorAll("[data-edit]").forEach(button => {
            button.addEventListener("click", () => {
                const record = findRecord("ledger", button.dataset.edit);
                if (record) openForm(record);
            });
        });

        root.querySelectorAll("[data-delete]").forEach(button => {
            button.addEventListener("click", () => {
                deleteRecord(button.dataset.delete);
            });
        });
    }

    function exportLedgerCSV() {
        if (!allowed("export")) {
            alert("You do not have export permission.");
            return;
        }

        const allEntries = getRecords("ledger");

        let columns;
        let rows;
        let filename;

        if (ledgerVendor) {
            columns = ["Date", "Reference", "Type", "Debit", "Credit", "Running Balance"];

            rows = allEntries
                .filter(entry => entry.vendor === ledgerVendor)
                .map(entry => [
                    String(entry.date || "").slice(0, 10),
                    entry.reference || "",
                    entry.entryType || "",
                    number(entry.debit),
                    number(entry.credit),
                    number(entry.balance)
                ]);

            filename = `vendor-ledger-${ledgerVendor.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.csv`;
        } else {
            columns = ["Vendor", "Total Billed", "Total Paid", "Balance"];

            rows = ledgerSummaryRows(allEntries, ledgerVendorNames())
                .map(row => [row.name, row.billed, row.paid, row.balance]);

            filename = "vendor-ledger-summary.csv";
        }

        if (!rows.length) {
            alert("No records available to export.");
            return;
        }

        const csv = [
            columns.map(value => `"${value}"`).join(","),
            ...rows.map(row =>
                row.map(value =>
                    `"${String(value ?? "").replace(/"/g, '""')}"`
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
        link.download = filename;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
>>>>>>> 7249f9c (create real-estate inventory)
    }

    /* -----------------------------------------------------
       MAIN RENDER
    ----------------------------------------------------- */

    function render() {
        if (!root) return;

<<<<<<< HEAD
=======
        if (!allowed("view", active)) {
            root.innerHTML = `
                <section class="erp-module">
                    <h1>Access restricted</h1>
                    <p>Your current role does not have permission to view this procurement section.</p>
                </section>
            `;
            return;
        }

        if (active === "overview") {
            renderOverview();
            return;
        }

>>>>>>> 7249f9c (create real-estate inventory)
        if (active === "analytics") {
            renderAnalytics();
            return;
        }

<<<<<<< HEAD
=======
        if (active === "comparison") {
            renderComparison();
            return;
        }

        if (active === "ledger") {
            renderLedger();
            return;
        }

>>>>>>> 7249f9c (create real-estate inventory)
        const cfg = AREAS[active];

        const allRecords = getRecords(active);

<<<<<<< HEAD
        const filtered = allRecords.filter(item =>
            JSON.stringify(item)
                .toLowerCase()
                .includes(searchTerm.toLowerCase())
        );
=======
        const sfConfig = statusFilterConfig(allRecords);


        const filtered = allRecords
            .filter(item =>
                JSON.stringify(item)
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase())
            )
            .filter(item =>
                !statusFilter ||
                !sfConfig ||
                String(item[sfConfig.field] ?? "") === statusFilter
            )
>>>>>>> 7249f9c (create real-estate inventory)

        root.innerHTML = `
            <section class="erp-module">

                <div class="erp-module-heading">
                    <div>
                        <span class="erp-section-eyebrow">
                            PROCUREMENT
                        </span>

                        <h1>${esc(cfg.title)}</h1>
<<<<<<< HEAD

                        <p>
                            Manage procurement operations and linked
                            purchasing records.
                        </p>
=======
>>>>>>> 7249f9c (create real-estate inventory)
                    </div>

                    <div class="erp-module-actions">
                        ${allowed("create") && active !== "ledger"
                            ? `<button
                                type="button"
                                class="erp-btn erp-btn-primary"
                                data-add
<<<<<<< HEAD
                            >+ Add Record</button>`
=======
                            >${active === "payments" ? "+ Request Payment" : "+ Add Record"}</button>`
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD

                        <input
                            type="search"
                            class="erp-search"
                            data-search
                            placeholder="Search records..."
                            value="${esc(searchTerm)}"
                        >
=======
                    </div>

                    <div class="erp-filter-bar">
                        <input
                            type="search"
                            class="erp-search erp-filter-search"
                            data-search
                            placeholder="Search records..."
                            value="${esc(searchTerm)}"
                            aria-label="Search records"
                        >

                        ${sfConfig ? `
                            <select
                                class="erp-search"
                                data-status-filter
                                aria-label="Filter by status"
                            >
                                <option value="">${esc(sfConfig.allLabel)}</option>
                                ${sfConfig.options.map(([value, label]) => `
                                    <option
                                        value="${esc(value)}"
                                        ${statusFilter === value ? "selected" : ""}
                                    >${esc(label)}</option>
                                `).join("")}
                            </select>
                        ` : ""}

>>>>>>> 7249f9c (create real-estate inventory)
                    </div>

                    ${renderTable(filtered)}

                </div>

<<<<<<< HEAD
=======
                ${active === "ledger" ? renderLedgerAging() : ""}

>>>>>>> 7249f9c (create real-estate inventory)
                ${active === "bills" ? `
                    <div class="erp-card">
                        <h2>Invoice Calculation</h2>
                        <p>
                            Net payable = Subtotal + VAT − AIT − TDS
                            − Other deductions.
                        </p>
<<<<<<< HEAD
                        <p class="erp-note">
                            Confirm local tax rules and accounting treatment
                            with Accounts before using actual financial data.
                        </p>
=======
>>>>>>> 7249f9c (create real-estate inventory)
                    </div>
                ` : ""}

                ${active === "grn" ? `
                    <div class="erp-card erp-note">
<<<<<<< HEAD
                        Accepted quantities are posted to Inventory as a batch
                        for the selected item and receiving store.
                    </div>
                ` : ""}

                ${active === "payments" ? `
                    <div class="erp-card erp-note">
                        Marking a request as Paid is a prototype status update.
                        No bank transfer or real accounting entry is performed.
=======
                        Save a GRN as a draft, submit it for quantity and quality verification,
                        then let an authorized Procurement approver confirm it. Only confirmed
                        accepted quantities are posted to Inventory as a batch.
>>>>>>> 7249f9c (create real-estate inventory)
                    </div>
                ` : ""}

            </section>
        `;

        bindTabs();

        root.querySelector("[data-add]")?.addEventListener(
            "click",
<<<<<<< HEAD
            () => openForm()
=======
            () => active === "payments"
                ? openPaymentRequestForm()
                : openForm()
>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
=======
        root.querySelector("[data-status-filter]")?.addEventListener(
            "change",
            event => {
                statusFilter = event.target.value;
                render();
            }
        );

        bindRowMenus();

>>>>>>> 7249f9c (create real-estate inventory)
        root.querySelectorAll("[data-edit]").forEach(button => {
            button.addEventListener("click", () => {
                const record = findRecord(active, button.dataset.edit);
                if (record) openForm(record);
            });
        });

<<<<<<< HEAD
=======
        root.querySelectorAll("[data-delete]").forEach(button => {
            button.addEventListener("click", () => {
                deleteRecord(button.dataset.delete);
            });
        });

        root.querySelectorAll("[data-view]").forEach(button => {
            button.addEventListener("click", () => {
                const record = findRecord(active, button.dataset.view);
                if (record) openDetailModal(record, active);
            });
        });

>>>>>>> 7249f9c (create real-estate inventory)
        root.querySelectorAll("[data-approve]").forEach(button => {
            button.addEventListener("click", () => {
                processApproval(active, button.dataset.approve, "Approve");
            });
        });

<<<<<<< HEAD
=======
        root.querySelectorAll("[data-grn-submit]").forEach(button => {
            button.addEventListener("click", () => {
                submitGRNForVerification(button.dataset.grnSubmit);
            });
        });

        root.querySelectorAll("[data-grn-confirm]").forEach(button => {
            button.addEventListener("click", () => {
                confirmGRN(button.dataset.grnConfirm);
            });
        });

        root.querySelectorAll("[data-grn-reject]").forEach(button => {
            button.addEventListener("click", () => {
                rejectGRN(button.dataset.grnReject);
            });
        });

>>>>>>> 7249f9c (create real-estate inventory)
        root.querySelectorAll("[data-reject]").forEach(button => {
            button.addEventListener("click", () => {
                processApproval(active, button.dataset.reject, "Reject");
            });
        });

<<<<<<< HEAD
=======
        root.querySelectorAll("[data-reassign-workflow]").forEach(button => {
            button.addEventListener("click", () => {
                reassignApprovalWorkflow(active, button.dataset.reassignWorkflow);
            });
        });

>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
=======
        root.querySelectorAll("[data-direct-po]").forEach(button => {
            button.addEventListener("click", () => {
                const pr = findRecord(
                    "requisitions",
                    button.dataset.directPo
                );

                if (pr) createDirectPOFromPR(pr);
            });
        });

>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
=======

        root.querySelectorAll("[data-goto-area]").forEach(button => {
            button.addEventListener("click", () => {
                active = button.dataset.gotoArea;
                searchTerm = button.dataset.gotoValue;
                statusFilter = "";
                highlightRef = button.dataset.gotoValue;
                render();
            });
        });

        if (highlightRef) {
            const targetRow = [...root.querySelectorAll("tr[data-row-ref]")]
                .find(row => row.dataset.rowRef === highlightRef);

            if (targetRow) {
                targetRow.classList.add("is-highlight");
                targetRow.scrollIntoView({
                    block: "center",
                    behavior: "smooth"
                });
            }

            highlightRef = "";
        }
>>>>>>> 7249f9c (create real-estate inventory)
    }

    function bindTabs() {
        root.querySelectorAll("[data-area]").forEach(button => {
            button.addEventListener("click", () => {
                active = button.dataset.area;
                searchTerm = "";
<<<<<<< HEAD
=======
                statusFilter = "";
>>>>>>> 7249f9c (create real-estate inventory)
                render();
            });
        });
    }

<<<<<<< HEAD
=======
    function openPaymentRequestForm() {
        if (!allowed("create", "payments")) {
            alert("You do not have permission to request payment from Accounts.");
            return;
        }
        const payables = getOpenVendorPayables();
        if (!payables.length) {
            alert("There are no posted vendor bills with an outstanding balance. Send and post a bill in Accounts Payable first.");
            return;
        }

        const paymentModal = document.createElement("div");
        paymentModal.className = "erp-modal-backdrop";
        paymentModal.innerHTML = `
            <div class="erp-modal erp-modal-wide">
                <div class="erp-modal-head">
                    <div><h2>Request Vendor Payment from Accounts</h2></div>
                    <button type="button" data-close aria-label="Close">×</button>
                </div>
                <form data-payment-request-form>
                    <div class="erp-form-grid">
                        <label class="erp-field">
                            <span>Posted vendor bill</span>
                            <select name="apId" required>
                                <option value="">Select invoice</option>
                                ${payables.map(item => `
                                    <option value="${esc(item.id)}">
                                        ${esc(item.invoiceNo)} — ${esc(item.vendor)} — Outstanding ${money(item.balance)}
                                    </option>
                                `).join("")}
                            </select>
                        </label>
                        <label class="erp-field">
                            <span>Request amount</span>
                            <input name="amount" type="number" min="0.01" step="0.01" required>
                        </label>
                        <label class="erp-field">
                            <span>Requested payment date</span>
                            <input name="dueDate" type="date" value="${now().slice(0, 10)}" required>
                        </label>
                        <label class="erp-field">
                            <span>Payment method</span>
                            <select name="method" required>
                                <option>Bank Transfer</option>
                                <option>Cheque</option>
                                <option>Cash</option>
                                <option>Other</option>
                            </select>
                        </label>
                        <label class="erp-field erp-field-wide">
                            <span>Request note</span>
                            <textarea name="notes" placeholder="Reason or required payment details"></textarea>
                        </label>
                    </div>
                    <p class="erp-note">Only posted bills can be requested. The request will go through the Phase 0 Payment Request approval workflow before Accounts creates a voucher.</p>
                    <div class="erp-modal-actions">
                        <button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button>
                        <button type="submit" class="erp-btn erp-btn-primary">Save &amp; Send to Accounts</button>
                    </div>
                </form>
            </div>
        `;
        root.appendChild(paymentModal);

        const form = paymentModal.querySelector("[data-payment-request-form]");
        const billSelect = form.elements.apId;
        const amountInput = form.elements.amount;
        const dueDateInput = form.elements.dueDate;
        const updateBillLimits = () => {
            const payable = payables.find(item => item.id === billSelect.value);
            amountInput.max = payable ? payable.balance : "";
            amountInput.value = payable ? payable.balance : "";
            if (payable?.dueDate) dueDateInput.value = payable.dueDate;
        };
        billSelect.addEventListener("change", updateBillLimits);

        paymentModal.querySelectorAll("[data-close]").forEach(button => {
            button.addEventListener("click", () => paymentModal.remove());
        });
        paymentModal.addEventListener("click", event => {
            if (event.target === paymentModal) paymentModal.remove();
        });
        form.addEventListener("submit", event => {
            event.preventDefault();
            if (!form.reportValidity()) return;
            const submit = form.querySelector('[type="submit"]');
            submit.disabled = true;
            const data = Object.fromEntries(new FormData(form));
            const apId = data.apId;
            delete data.apId;
            let request;
            try {
                request = createVendorPaymentRequest(
                    apId,
                    data,
                    roleId,
                    { id: actor, name: actor }
                );
            } catch (error) {
                submit.disabled = false;
                alert(error.message || "Unable to create payment request.");
                return;
            }

            try {
                submitVendorPaymentRequest(
                    request.id,
                    roleId,
                    { id: actor, name: actor }
                );
                paymentModal.remove();
                render();
            } catch (error) {
                paymentModal.remove();
                render();
                alert(`Request ${request.requestNo} was saved, but could not be sent to Accounts: ${error.message || "Unknown error."} You can retry from the request's actions menu.`);
            }
        });
        updateBillLimits();
    }

>>>>>>> 7249f9c (create real-estate inventory)
    /* -----------------------------------------------------
       CREATE / EDIT FORM
    ----------------------------------------------------- */

    function openForm(record = null, prefill = null) {
<<<<<<< HEAD
        const isEdit = Boolean(record && record.id);
        const sourceValues = isEdit ? record : (prefill || {});

        if (
            active === "requisitions" &&
            isEdit &&
=======
        const isEdit = Boolean(record);

        if (
            active === "requisitions" &&
            record &&
>>>>>>> 7249f9c (create real-estate inventory)
            !["Draft", "Rejected"].includes(record.status)
        ) {
            alert("Only draft or rejected purchase requisitions can be edited.");
            return;
        }

<<<<<<< HEAD
=======
        if (
            active === "bills" &&
            record &&
            !["Draft", "Rejected"].includes(record.status)
        ) {
            alert("Only draft or rejected invoices can be edited or submitted.");
            return;
        }

>>>>>>> 7249f9c (create real-estate inventory)
        if (!allowed(isEdit ? "edit" : "create")) {
            alert("You do not have permission for this action.");
            return;
        }

        const cfg = AREAS[active];

        if (!cfg.fields.length) return;

        modal?.remove();

        modal = document.createElement("div");
        modal.className = "erp-modal-backdrop";

<<<<<<< HEAD
        const formFields = active === "requisitions"
=======
        const formFields = ["requisitions", "orders", "grn", "bills"].includes(active)
>>>>>>> 7249f9c (create real-estate inventory)
            ? cfg.fields.filter(([name]) => name !== "status")
            : cfg.fields;

        const fieldsHTML = formFields.map(field => {
            const [name, label, type, required] = field;
<<<<<<< HEAD
            let value = sourceValues?.[name] ?? "";
=======

            if (["bills", "payments"].includes(active) && name === "status") {
                const isPaymentRequest = active === "payments";
                const requestAllowed = allowed(
                    "create",
                    isPaymentRequest ? "payments" : "bills"
                );
                return `
                    <div class="erp-field">
                        <span>Request</span>
                        <button
                            type="submit"
                            class="erp-btn erp-btn-primary"
                            ${isPaymentRequest ? "data-payment-request" : "data-bill-request"}
                            ${requestAllowed ? "" : "disabled"}
                        >Request Accounts Approval</button>
                    </div>
                `;
            }

            if (active === "grn" && name === "poNo") {
                const eligibleOrders = read("purchase_orders").filter(item =>
                    ["Approved", "Partially Received"].includes(item.status) ||
                    item.poNo === record?.poNo
                );
                const selectedPO = record?.poNo || prefill?.poNo || "";
                return `
                    <label class="erp-field">
                        <span>${esc(label)}</span>
                        <select name="poNo" required>
                            <option value="">Select an approved PO</option>
                            ${eligibleOrders.map(item => `
                                <option
                                    value="${esc(item.poNo)}"
                                    ${item.poNo === selectedPO ? "selected" : ""}
                                >${esc(item.poNo)} — ${esc(item.vendor)} — ${esc(item.item || item.prNo || "")}</option>
                            `).join("")}
                        </select>
                    </label>
                `;
            }

            let value = record?.[name] ?? prefill?.[name] ?? "";
            if (active === "grn") {
                const poDetails = purchaseOrderReceipt(record?.poNo || prefill?.poNo || "");
                if (name === "orderedQty") value = poDetails.orderedQty || record?.orderedQty || "";
                if (name === "itemName") value = poDetails.itemName || record?.itemName || "";
                if (name === "itemCode") value = poDetails.itemCode || record?.itemCode || "";
                if (name === "supplier") value = poDetails.supplier || record?.supplier || "";
                if (name === "unitRate") value = poDetails.unitRate || record?.unitRate || "";
                if (name === "receivedQty" && !isEdit) value = poDetails.orderedQty || "";
                if (name === "acceptedQty" && value === "") value = 0;
                if (name === "damagedQty" && value === "") value = 0;
            }
>>>>>>> 7249f9c (create real-estate inventory)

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

<<<<<<< HEAD
=======
            if (name === "receivedBy" && !isEdit) {
                value = actor;
            }

>>>>>>> 7249f9c (create real-estate inventory)
            if (name === "status" && !isEdit) {
                const defaults = {
                    requisitions: "Draft",
                    rfq: "No",
                    orders: "Draft",
<<<<<<< HEAD
                    grn: "Pending Inspection",
=======
                    grn: "Draft",
>>>>>>> 7249f9c (create real-estate inventory)
                    bills: "Draft",
                    payments: "Requested",
                    vendors: "Active",
                    ledger: "Adjustment"
                };

                value = defaults[active] || value;
            }

            const requiredAttr = required ? "required" : "";

<<<<<<< HEAD
=======
            if (
                active === "grn" &&
                ["orderedQty", "itemName", "itemCode", "supplier", "unitRate"].includes(name)
            ) {
                return `
                    <label class="erp-field">
                        <span>${esc(label)}</span>
                        <input
                            name="${esc(name)}"
                            type="${esc(type)}"
                            value="${esc(value)}"
                            readonly
                            ${type === "number" ? 'step="0.01" min="0"' : ""}
                        >
                    </label>
                `;
            }

>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
=======
            if (type === "file") {
                return `
                    <label class="erp-field">
                        <span>${esc(label)}</span>
                        <input
                            name="${esc(name)}"
                            type="file"
                            accept="${active === "bills"
                                ? ".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp"
                                : "image/*"}"
                            ${active === "bills" ? "" : "multiple"}
                            ${required && !(record?.attachmentRef) ? "required" : ""}
                        >
                        ${record?.attachmentRef ? `
                            <span class="erp-note">Existing invoice attachment: ${esc(record.attachmentRef)}</span>
                        ` : ""}
                        ${record?.images?.length ? `
                            <span class="erp-note">${record.images.length} existing image(s)</span>
                        ` : ""}
                    </label>
                `;
            }


>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
                        ${type === "number" ? 'step="0.01" min="0"' : ""}
=======
                        ${type === "number" ? `step="0.01" min="${name === "qualityScore" ? "1" : "0"}" ${name === "qualityScore" ? 'max="5"' : ""}` : ""}
>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
=======
                    ${active === "bills" ? `
                        <div class="erp-calc-box" data-bill-preview></div>
                    ` : ""}

>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
=======
        if (active === "grn") {
            modal.querySelector('[name="poNo"]')?.addEventListener("change", event => {
                const details = purchaseOrderReceipt(event.target.value);
                const fields = {
                    orderedQty: details.orderedQty,
                    itemName: details.itemName,
                    itemCode: details.itemCode,
                    supplier: details.supplier,
                    unitRate: details.unitRate,
                    receivedQty: details.orderedQty
                };
                Object.entries(fields).forEach(([name, value]) => {
                    const input = modal.querySelector(`[name="${name}"]`);
                    if (input) input.value = value;
                });
            });
        }

        if (active === "bills") {
            const poInput = modal.querySelector('input[name="poNo"]');
            const subtotalInput = modal.querySelector('input[name="subtotal"]');
            const preview = modal.querySelector("[data-bill-preview]");

            const fieldValue = name =>
                number(modal.querySelector(`[name="${name}"]`)?.value);

            const updateBillPreview = () => {
                if (!preview) return;

                const previewBill = calculateBill({
                    subtotal: fieldValue("subtotal"),
                    vatRate: fieldValue("vatRate"),
                    aitRate: fieldValue("aitRate"),
                    tdsRate: fieldValue("tdsRate"),
                    otherDeduction: fieldValue("otherDeduction")
                });

                preview.innerHTML = `
                    Subtotal ${money(previewBill.subtotal)}
                    + VAT ${money(previewBill.vatAmount)}
                    &minus; AIT ${money(previewBill.aitAmount)}
                    &minus; TDS ${money(previewBill.tdsAmount)}
                    &minus; Other deduction ${money(previewBill.otherDeduction)}
                    <span class="erp-calc-net">
                        Net Payable: ${money(previewBill.netPayable)}
                    </span>
                    <span class="erp-calc-note">
                        (Subtotal + VAT &minus; AIT &minus; TDS &minus; Deduction)
                    </span>
                `;
            };

            const applyExpectedSubtotal = () => {
                const expected = expectedBillSubtotal(
                    poInput?.value?.trim()
                );

                if (expected > 0 && subtotalInput) {
                    subtotalInput.value = expected;
                }

                updateBillPreview();
            };

            poInput?.addEventListener("change", applyExpectedSubtotal);

            ["subtotal", "vatRate", "aitRate", "tdsRate", "otherDeduction"]
                .forEach(name => {
                    modal.querySelector(`[name="${name}"]`)
                        ?.addEventListener("input", updateBillPreview);
                });

            if (!isEdit) applyExpectedSubtotal();

            updateBillPreview();
        }

>>>>>>> 7249f9c (create real-estate inventory)
        modal.querySelectorAll("[data-close]").forEach(button => {
            button.addEventListener("click", () => modal.remove());
        });

        modal.addEventListener("click", event => {
            if (event.target === modal) modal.remove();
        });

        modal.querySelector("[data-form]").addEventListener(
            "submit",
<<<<<<< HEAD
            event => {
                event.preventDefault();
=======
            async event => {
                event.preventDefault();
                const requestBillApproval = active === "bills" &&
                    event.submitter?.hasAttribute("data-bill-request");
                const requestPaymentApproval = active === "payments" &&
                    event.submitter?.hasAttribute("data-payment-request");
>>>>>>> 7249f9c (create real-estate inventory)

                const formData = Object.fromEntries(
                    new FormData(event.currentTarget)
                );

<<<<<<< HEAD
                if (active === "requisitions" && !isEdit) {
                    formData.status = "Draft";
                }
=======
                if (active === "grn") {
                    const imageInput = event.currentTarget.querySelector('[name="images"]');
                    const selectedFiles = imageInput ? [...(imageInput.files || [])] : [];
                    const existingImages = isEdit && Array.isArray(record.images) ? record.images : [];
                    const readImage = file => new Promise((resolve, reject) => {
                        const reader = new FileReader();
                        reader.onload = () => resolve({
                            name: file.name,
                            type: file.type,
                            dataUrl: reader.result
                        });
                        reader.onerror = () => reject(reader.error || new Error("Unable to read image."));
                        reader.readAsDataURL(file);
                    });
                    try {
                        const uploaded = await Promise.all(selectedFiles.map(readImage));
                        formData.images = [...existingImages, ...uploaded];
                    } catch (error) {
                        alert(error.message);
                        return;
                    }
                }

                if (active === "requisitions" && !isEdit) {
                    formData.status = "Draft";
                }
                if (active === "grn") {
                    formData.status = isEdit ? record.status : "Draft";
                    formData.confirmed = isEdit && record.confirmed === true;
                }
                if (active === "orders") {
                    formData.status = isEdit ? record.status : "Draft";
                }
                if (active === "bills") {
                    formData.status = record?.status || "Draft";
                    formData.attachmentRef = record?.attachmentRef || "";
                    delete formData.attachmentFile;
                }
                if (active === "payments") {
                    formData.status = record?.status || "Requested";
                }
>>>>>>> 7249f9c (create real-estate inventory)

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

<<<<<<< HEAD
                if (active === "bills") {
                    calculateBill(formData);
                }

=======
                if (active === "orders") {
                    const quantity = number(formData.quantity);
                    const unitRate = number(formData.unitRate);
                    if (quantity <= 0 || unitRate < 0) {
                        alert("PO quantity must be greater than zero and rate cannot be negative.");
                        return;
                    }
                    formData.amount = Number((quantity * unitRate).toFixed(2));
                    if (!formData.itemCode) {
                        formData.itemCode = read("catalog").find(item =>
                            String(item.name || "").trim().toLowerCase() ===
                                String(formData.item || "").trim().toLowerCase() ||
                            String(item.code || "").trim().toLowerCase() ===
                                String(formData.item || "").trim().toLowerCase()
                        )?.code || "";
                    }
                }

                if (active === "bills") {
                    if (!number(formData.subtotal) && formData.poNo) {
                        const expected = expectedBillSubtotal(formData.poNo);

                        if (expected > 0) {
                            formData.subtotal = expected;
                        }
                    }

                    calculateBill(formData);
                }

                const billWorkflow = requestBillApproval
                    ? findApprovalWorkflow("Vendor Bill", formData)
                    : null;

                if (requestBillApproval && !billWorkflow?.levels?.[0]?.roleId) {
                    alert(
                        'No active Vendor Bill workflow with an assigned first approver was found. ' +
                        "Please configure an active workflow for Accounts."
                    );
                    return;
                }

                const paymentWorkflow = requestPaymentApproval
                    ? findApprovalWorkflow("Payment Request", formData)
                    : null;

                if (requestPaymentApproval && !paymentWorkflow?.levels?.[0]?.roleId) {
                    alert(
                        'No active Payment Request workflow with an assigned first approver was found. ' +
                        "Please configure an active workflow for Accounts."
                    );
                    return;
                }

>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
=======
                    (number(formData.qualityScore) < 1 || number(formData.qualityScore) > 5)
                ) {
                    alert("Quality compliance score must be between 1 and 5.");
                    return;
                }

                if (
                    active === "rfq" &&
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD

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
=======
                const existingRecordIndex = isEdit
                    ? records.findIndex(item => item.id === record.id)
                    : -1;
                if (isEdit && existingRecordIndex < 0) {
                    alert("Record no longer exists.");
                    return;
                }

                let savedRecord;
                let uploadedBillAttachment = null;
                const billFile = active === "bills"
                    ? event.currentTarget.querySelector('[name="attachmentFile"]')?.files?.[0]
                    : null;
                if (billFile) {
                    try {
                        uploadedBillAttachment = await createFinanceVaultAttachment(
                            billFile,
                            {
                                reference: formData.invoiceNo,
                                project: formData.project || ""
                            },
                            { id: actor, name: actor },
                            roleId
                        );
                        formData.attachmentRef = uploadedBillAttachment.id;
                    } catch (error) {
                        alert(error.message || "Unable to upload vendor invoice attachment.");
                        return;
                    }
                }

                if (isEdit) {
                    savedRecord = {
                        ...records[existingRecordIndex],
>>>>>>> 7249f9c (create real-estate inventory)
                        ...formData,
                        updatedAt: now()
                    };

<<<<<<< HEAD
                    records[index] = savedRecord;
                } else {
                    savedRecord = {
                        id: createId(),
                        ...(prefill?.boqRef ? { boqRef: prefill.boqRef } : {}),
=======
                    records[existingRecordIndex] = savedRecord;
                } else {
                    savedRecord = {
                        id: createId(),
>>>>>>> 7249f9c (create real-estate inventory)
                        ...formData,
                        createdAt: now(),
                        createdBy: actor
                    };

                    records.unshift(savedRecord);
                }

<<<<<<< HEAD
                if (active === "grn") {
                    try {
                        applyGoodsReceipt(savedRecord);
                    } catch (error) {
                        alert(error.message);
                        return;
                    }
                }

=======
>>>>>>> 7249f9c (create real-estate inventory)
                audit(
                    isEdit ? "UPDATE" : "CREATE",
                    active,
                    savedRecord,
                    `${cfg.title} ${isEdit ? "updated" : "created"}`
                );

<<<<<<< HEAD
                saveRecords(active, records);

                if (active === "grn") {
                    updatePOReceiptStatus(savedRecord.poNo);
=======
                try {
                    saveRecords(active, records);
                } catch (error) {
                    if (uploadedBillAttachment) {
                        try {
                            storage.remove("vault_documents", uploadedBillAttachment.id);
                            await deleteVaultFile(uploadedBillAttachment.fileId);
                        } catch (cleanupError) {
                            console.error("Unable to clean up failed invoice attachment:", cleanupError);
                        }
                    }
                    alert(error.message || "Unable to save procurement record.");
                    return;
                }
                uploadedBillAttachment = null;

                if (
                    active === "bills" &&
                    requestBillApproval &&
                    !submitForApproval("bills", savedRecord.id, "Vendor Bill")
                ) {
                    return;
                }

                if (
                    active === "payments" &&
                    requestPaymentApproval &&
                    !submitForApproval("payments", savedRecord.id, "Payment Request")
                ) {
                    return;
>>>>>>> 7249f9c (create real-estate inventory)
                }

                modal.remove();
                modal = null;

                render();
            }
        );
    }

<<<<<<< HEAD
=======
    function exportAnalyticsCSV() {
        if (!allowed("export")) {
            alert("You do not have export permission.");
            return;
        }

        if (!allowed("export", "bills")) {
            alert("Vendor bill export permission is required to export procurement analytics.");
            return;
        }

        const vendorSpend = {};

        read("bills")
            .filter(item =>
                ["Approved", "Payment Requested", "Paid"].includes(item.status)
            )
            .forEach(item => {
                const name = item.vendor || "Unknown vendor";
                vendorSpend[name] = (vendorSpend[name] || 0) +
                    number(item.netPayable);
            });

        const rows = Object.entries(vendorSpend)
            .sort((a, b) => b[1] - a[1]);

        if (!rows.length) {
            alert("No records available to export.");
            return;
        }

        const columns = ["Vendor", "Approved Invoice Spend"];

        const csv = [
            columns.map(value => `"${value}"`).join(","),
            ...rows.map(([vendor, amount]) =>
                [vendor, amount].map(value =>
                    `"${String(value ?? "").replace(/"/g, '""')}"`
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
        link.download = "procurement-analytics.csv";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    }

>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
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
=======
       DEMO DATA

       Seeds the reference demo story in two situations only:

       1. Every procurement collection is completely empty.
       2. Every existing record is leftover demo data seeded
          by the previous build's central demo seeder
          (assets/js/core/demo-data.js). That seeder stamps
          every row it creates with `demoSeed: true`, gives it
          a "DEMO-<collection>-<nnn>" id, and suffixes its
          document numbers with "-DEMO-" (for example the PR
          number "PR-DEMO-001-001"), then tops every
          collection up to seven rows. Those markers are the
          detection signature used below.

       If even one record does not match the old-demo
       signature, the data is treated as real user data and
       is never touched or topped up.
    ----------------------------------------------------- */

    const DEMO_COLLECTION_KEYS = [
        "vendors", "catalog", "requisitions", "rfqs",
        "purchase_orders", "grn", "bills",
        "payment_requests", "vendor_ledger_adjustments"
    ];

    const OLD_DEMO_DOC_FIELDS = [
        "prNo", "rfqNo", "poNo", "grnNo",
        "invoiceNo", "requestNo", "code", "reference"
    ];

    function isOldBuildDemoRecord(record) {
        if (!record || typeof record !== "object") return false;

        if (record.demoSeed === true) return true;

        if (/^DEMO-[A-Za-z0-9]+-\d{3}$/.test(String(record.id || ""))) {
            return true;
        }

        return OLD_DEMO_DOC_FIELDS.some(field =>
            /-DEMO-\d+/.test(String(record[field] || ""))
        );
    }

    function seedDemoData() {
        const snapshot = DEMO_COLLECTION_KEYS.map(key => read(key));

        const totalRecords = snapshot.reduce(
            (sum, rows) => sum + rows.length,
            0
        );

        if (totalRecords > 0) {
            const allOldDemo = snapshot.every(rows =>
                rows.every(isOldBuildDemoRecord)
            );

            if (!allOldDemo) return;

            /* Every record is previous-build demo data:
               clear it so the current demo story replaces it. */
            DEMO_COLLECTION_KEYS.forEach(key => write(key, []));
        }

        /* Re-baseline the GRN and low-stock watchers so the
           demo records arrive quietly, without alert bursts. */
        localStorage.removeItem(PREFIX + "grn_watch_seen");
        localStorage.removeItem(PREFIX + "lowstock_watch_seen");

        const stamp = (date, time = "09:00:00") => `${date}T${time}.000Z`;

        const base = (date, extra = {}) => ({
            id: createId(),
            createdAt: stamp(date),
            ...extra
        });

        /* Vendors (4) - full field set */

        const vendorAkij = base("2026-09-01", {
            name: "AKIJ Resource Ltd",
            type: "Manufacturer",
            category: "Cement & Building Materials",
            contact: "Mr. Tanvir Hasan",
            phone: "01722222222",
            email: "sales@akij.example",
            address: "Tejgaon Industrial Area, Dhaka",
            vatTin: "TIN-552233",
            tradeLicense: "TL-100231",
            bankName: "BRAC Bank",
            bankAccount: "1501200334455001",
            bankBranch: "Head Office",
            routingNo: "060260001",
            contractInfo: "Annual rate contract 2026",
            rating: 4.8,
            status: "Active"
        });

        const vendorSteel = base("2026-09-01", {
            name: "Dhaka Steel Mills",
            type: "Manufacturer",
            category: "Steel",
            contact: "Mr. Karim Uddin",
            phone: "01733333333",
            email: "karim@dsm.example",
            address: "Motijheel C/A, Dhaka",
            vatTin: "TIN-663344",
            tradeLicense: "TL-100312",
            bankName: "Dutch-Bangla Bank",
            bankAccount: "1001200998877003",
            bankBranch: "Motijheel",
            routingNo: "090260003",
            contractInfo: "Framework agreement 2026",
            rating: 4.2,
            status: "Active"
        });

        const vendorBashundhara = base("2026-09-01", {
            name: "Bashundhara Aggregates",
            type: "Distributor",
            category: "Aggregates",
            contact: "Ms. Nadia Rahman",
            phone: "01755555555",
            email: "nadia@bashundhara.example",
            address: "Dhanmondi, Dhaka",
            vatTin: "TIN-885566",
            tradeLicense: "TL-100520",
            bankName: "Eastern Bank",
            bankAccount: "4001200112233005",
            bankBranch: "Dhanmondi",
            routingNo: "110260005",
            contractInfo: "Rate contract till Jun 2027",
            rating: 4.4,
            status: "Active"
        });

        const vendorRahim = base("2026-09-01", {
            name: "Rahim Traders",
            type: "Distributor",
            category: "Building Materials",
            contact: "Mr. Rahim Chowdhury",
            phone: "01711111111",
            email: "rahim@traders.example",
            address: "Gulshan-1, Dhaka",
            vatTin: "TIN-441122",
            tradeLicense: "TL-100187",
            bankName: "Sonali Bank",
            bankAccount: "2001200776655002",
            bankBranch: "Gulshan",
            routingNo: "200260002",
            contractInfo: "Framework agreement",
            rating: 4.5,
            status: "Active"
        });

        write("vendors", [
            vendorAkij, vendorSteel, vendorBashundhara, vendorRahim
        ]);

        /* Item / BOQ catalog (4) - company rate + reorder level */

        write("catalog", [
            base("2026-09-01", {
                code: "CEM-001", name: "Portland Cement",
                category: "Cement", unit: "bag", rate: 540,
                reorderLevel: 100, brand: "AKIJ",
                specification: "OPC 42.5, 50kg bag"
            }),
            base("2026-09-01", {
                code: "STL-001", name: "MS Rod 60 Grade",
                category: "Steel", unit: "kg", rate: 92,
                reorderLevel: 500, brand: "BSRM",
                specification: "16mm deformed bar"
            }),
            base("2026-09-01", {
                code: "STN-001", name: "Stone Chips",
                category: "Aggregates", unit: "cft", rate: 145,
                reorderLevel: 200, brand: "",
                specification: "20mm graded"
            }),
            base("2026-09-01", {
                code: "SND-001", name: "Coarse Sand",
                category: "Aggregates", unit: "cft", rate: 65,
                reorderLevel: 300, brand: "",
                specification: "FM 2.5 washed"
            })
        ]);

        /* Purchase requisitions (4) */

        const prStoneOct = base("2026-10-12", {
            prNo: "PR-2026-0001", requester: "Ariful Islam",
            project: "Green Valley", budgetHead: "Aggregates",
            item: "Stone Chips", quantity: 120, unit: "cft",
            estimatedRate: 145, estimatedAmount: 17400,
            requiredBy: "2026-10-25",
            justification: "Boundary wall concreting work",
            demandSource: "Site Request", fulfilSource: "Local Purchase",
            status: "PO Created",
            submittedBy: "Ariful Islam",
            submittedAt: stamp("2026-10-12", "10:00:00")
        });

        const prCement = base("2026-11-03", {
            prNo: "PR-2026-0002", requester: "Ariful Islam",
            project: "Lakeview Heights", budgetHead: "Cement",
            item: "Portland Cement", quantity: 200, unit: "bag",
            estimatedRate: 540, estimatedAmount: 108000,
            requiredBy: "2026-11-20",
            justification: "Tower A foundation casting",
            demandSource: "Site Request", fulfilSource: "New Purchase",
            status: "PO Created",
            submittedBy: "Ariful Islam",
            submittedAt: stamp("2026-11-03", "10:00:00")
        });

        const prRod = base("2026-12-04", {
            prNo: "PR-2026-0003", requester: "Ariful Islam",
            project: "Lakeview Heights", budgetHead: "Steel",
            item: "MS Rod 60 Grade", quantity: 1200, unit: "kg",
            estimatedRate: 92, estimatedAmount: 110400,
            requiredBy: "2026-12-20",
            justification: "BOQ slab reinforcement",
            demandSource: "BOQ", fulfilSource: "New Purchase",
            status: "RFQ in Progress",
            submittedBy: "Ariful Islam",
            submittedAt: stamp("2026-12-04", "10:00:00")
        });

        const prStoneAlert = base("2026-12-07", {
            prNo: "PR-2026-0004", requester: "Sumon Ali",
            project: "Green Valley", budgetHead: "Aggregates",
            item: "Stone Chips", quantity: 300, unit: "cft",
            estimatedRate: 145, estimatedAmount: 43500,
            requiredBy: "2026-12-18",
            justification: "Stone chips stock below reorder level",
            demandSource: "Low Stock Alert", fulfilSource: "New Purchase",
            status: "Pending Approval",
            submittedBy: "Sumon Ali",
            submittedAt: stamp("2026-12-07", "11:30:00"),
            approvalLevel: 0
        });

        write("requisitions", [
            prStoneOct, prCement, prRod, prStoneAlert
        ]);

        /* RFQ quotations (5): cement chain decided, rod chain open */

        const quoteCementAkij = base("2026-11-05", {
            rfqNo: "RFQ-2026-0001", prNo: "PR-2026-0002",
            vendor: "AKIJ Resource Ltd", rate: 520, quantity: 200,
            totalAmount: 104000, leadTime: 3, warranty: "-",
            brand: "AKIJ", deliveryTerms: "Site delivery",
            terms: "30 days credit", selected: "Yes",
            selectionStatus: "Approved",
            selectionApprovedBy: "Rafid Hasan",
            selectionApprovedAt: stamp("2026-11-07", "10:00:00")
        });

        const quoteRodSteel = base("2026-12-05", {
            rfqNo: "RFQ-2026-0002", prNo: "PR-2026-0003",
            vendor: "Dhaka Steel Mills", rate: 88, quantity: 1200,
            totalAmount: 105600, leadTime: 7, warranty: "-",
            brand: "BSRM", deliveryTerms: "Site delivery",
            terms: "30 days credit", selected: "Yes",
            selectionStatus: "Pending Approval"
        });

        write("rfqs", [
            quoteCementAkij,
            base("2026-11-05", {
                rfqNo: "RFQ-2026-0001", prNo: "PR-2026-0002",
                vendor: "Rahim Traders", rate: 530, quantity: 200,
                totalAmount: 106000, leadTime: 2, warranty: "-",
                brand: "AKIJ", deliveryTerms: "Site delivery",
                terms: "15 days credit", selected: "No"
            }),
            base("2026-11-05", {
                rfqNo: "RFQ-2026-0001", prNo: "PR-2026-0002",
                vendor: "Bashundhara Aggregates", rate: 545, quantity: 200,
                totalAmount: 109000, leadTime: 5, warranty: "-",
                brand: "Scan Cement", deliveryTerms: "Site delivery",
                terms: "Advance payment", selected: "No"
            }),
            quoteRodSteel,
            base("2026-12-05", {
                rfqNo: "RFQ-2026-0002", prNo: "PR-2026-0003",
                vendor: "Rahim Traders", rate: 90, quantity: 1200,
                totalAmount: 108000, leadTime: 4, warranty: "-",
                brand: "AKIJ Steel", deliveryTerms: "Site delivery",
                terms: "15 days credit", selected: "No"
            })
        ]);

        /* Purchase orders (4) - Closed / Received / Partially Received */

        const poSep = base("2026-09-08", {
            poNo: "PO-2026-0001", vendor: "Dhaka Steel Mills",
            prNo: "", project: "Lakeview Heights", budgetHead: "Steel",
            amount: 92000, deliveryDate: "2026-09-18",
            terms: "30 days credit", status: "Closed"
        });

        const poOct = base("2026-10-15", {
            poNo: "PO-2026-0002", vendor: "Rahim Traders",
            prNo: "PR-2026-0001", project: "Green Valley",
            budgetHead: "Aggregates", amount: 17400,
            deliveryDate: "2026-10-22", terms: "Local purchase",
            status: "Received"
        });

        const poNov = base("2026-11-09", {
            poNo: "PO-2026-0003", vendor: "AKIJ Resource Ltd",
            prNo: "PR-2026-0002", project: "Lakeview Heights",
            budgetHead: "Cement", amount: 104000,
            deliveryDate: "2026-11-16", terms: "30 days credit",
            status: "Partially Received"
        });

        const poDec = base("2026-12-03", {
            poNo: "PO-2026-0004", vendor: "Bashundhara Aggregates",
            prNo: "", project: "Green Valley", budgetHead: "Aggregates",
            amount: 31000, deliveryDate: "2026-12-06",
            terms: "Local purchase", status: "Received"
        });

        write("purchase_orders", [poSep, poOct, poNov, poDec]);

        /* Goods receipts (4) - accepted quantities drive stock */

        const grnSep = base("2026-09-17", {
            grnNo: "GRN-2026-0001", poNo: "PO-2026-0001",
            receivedDate: "2026-09-17", receivedQty: 1000,
            acceptedQty: 1000, damagedQty: 0, itemCode: "STL-001",
            storeId: "Lakeview Site Store", lotNumber: "LOT-STL-09",
            unitRate: 92,
            qualityNotes: "All bundles intact and as per specification.",
            status: "Accepted"
        });

        const grnOct = base("2026-10-21", {
            grnNo: "GRN-2026-0002", poNo: "PO-2026-0002",
            receivedDate: "2026-10-21", receivedQty: 120,
            acceptedQty: 120, damagedQty: 0, itemCode: "STN-001",
            storeId: "Green Valley Site Store", lotNumber: "LOT-STN-10",
            unitRate: 145,
            qualityNotes: "Size and grading checked, found satisfactory.",
            status: "Accepted"
        });

        const grnNov = base("2026-11-15", {
            grnNo: "GRN-2026-0003", poNo: "PO-2026-0003",
            receivedDate: "2026-11-15", receivedQty: 200,
            acceptedQty: 195, damagedQty: 5, itemCode: "CEM-001",
            storeId: "Lakeview Site Store", lotNumber: "LOT-CEM-11",
            unitRate: 520,
            qualityNotes: "5 bags torn during unloading; damaged bags returned to the vendor.",
            status: "Accepted"
        });

        const grnDec = base("2026-12-05", {
            grnNo: "GRN-2026-0004", poNo: "PO-2026-0004",
            receivedDate: "2026-12-05", receivedQty: 500,
            acceptedQty: 500, damagedQty: 0, itemCode: "SND-001",
            storeId: "Green Valley Site Store", lotNumber: "LOT-SND-12",
            unitRate: 62,
            qualityNotes: "Sand washed and free from silt.",
            status: "Accepted"
        });

        write("grn", [grnSep, grnOct, grnNov, grnDec]);

        /* Vendor bills (4) - net payable via calculateBill:
           subtotal + VAT - AIT - TDS - other deduction */

        const billSep = calculateBill(base("2026-09-19", {
            invoiceNo: "INV-2026-091", vendor: "Dhaka Steel Mills",
            poNo: "PO-2026-0001", project: "Lakeview Heights",
            budgetHead: "Steel", billDate: "2026-09-19",
            dueDate: "2026-10-03", subtotal: 92000, vatRate: 15,
            aitRate: 5, tdsRate: 0, otherDeduction: 0, status: "Paid"
        }));

        const billOct = calculateBill(base("2026-10-23", {
            invoiceNo: "INV-2026-104", vendor: "Rahim Traders",
            poNo: "PO-2026-0002", project: "Green Valley",
            budgetHead: "Aggregates", billDate: "2026-10-23",
            dueDate: "2026-11-06", subtotal: 17400, vatRate: 15,
            aitRate: 5, tdsRate: 0, otherDeduction: 0, status: "Paid"
        }));

        const billNov = calculateBill(base("2026-11-17", {
            invoiceNo: "INV-2026-118", vendor: "AKIJ Resource Ltd",
            poNo: "PO-2026-0003", project: "Lakeview Heights",
            budgetHead: "Cement", billDate: "2026-11-17",
            dueDate: "2026-12-01", subtotal: 101400, vatRate: 15,
            aitRate: 5, tdsRate: 0, otherDeduction: 0, status: "Paid"
        }));

        const billDec = calculateBill(base("2026-12-06", {
            invoiceNo: "INV-2026-077", vendor: "Bashundhara Aggregates",
            poNo: "PO-2026-0004", project: "Green Valley",
            budgetHead: "Aggregates", billDate: "2026-12-06",
            dueDate: "2026-12-20", subtotal: 31000, vatRate: 0,
            aitRate: 0, tdsRate: 0, otherDeduction: 0,
            status: "Approved"
        }));

        write("bills", [billSep, billOct, billNov, billDec]);

        /* Payment requests (3) - the December sand bill stays unpaid */

        const paySep = base("2026-09-21", {
            requestNo: "PAY-2026-0001", invoiceNo: "INV-2026-091",
            vendor: "Dhaka Steel Mills", amount: 101200,
            dueDate: "2026-10-03", method: "Bank Transfer",
            status: "Paid", paidBy: "Farhana Ahmed",
            paidAt: stamp("2026-09-26", "15:30:00"),
            updatedAt: stamp("2026-09-26", "15:30:00")
        });

        const payOct = base("2026-10-25", {
            requestNo: "PAY-2026-0002", invoiceNo: "INV-2026-104",
            vendor: "Rahim Traders", amount: 19140,
            dueDate: "2026-11-06", method: "Bank Transfer",
            status: "Paid", paidBy: "Farhana Ahmed",
            paidAt: stamp("2026-10-30", "16:00:00"),
            updatedAt: stamp("2026-10-30", "16:00:00")
        });

        const payNov = base("2026-11-19", {
            requestNo: "PAY-2026-0003", invoiceNo: "INV-2026-118",
            vendor: "AKIJ Resource Ltd", amount: 111540,
            dueDate: "2026-12-01", method: "Bank Transfer",
            status: "Paid", paidBy: "Farhana Ahmed",
            paidAt: stamp("2026-11-24", "15:45:00"),
            updatedAt: stamp("2026-11-24", "15:45:00")
        });

        write("payment_requests", [paySep, payOct, payNov]);

        /* Demo audit trail - same record shape that
           storage.logActivity writes, carrying the demo actors
           and the chain dates, so the Overview Recent Activity
           panel tells the same story as the records. */

        const auditTrail = [
            ["2026-09-08", "09:30:00", "CREATE", "orders", poSep, "Rafid Hasan",
                "PO-2026-0001 created for Dhaka Steel Mills (MS Rod 60 Grade)"],
            ["2026-09-17", "14:00:00", "CREATE", "grn", grnSep, "Sumon Ali",
                "GRN-2026-0001 recorded: 1,000 kg MS Rod 60 Grade accepted at Lakeview Site Store"],
            ["2026-09-19", "10:15:00", "CREATE", "bills", billSep, "Rafid Hasan",
                "Vendor bill INV-2026-091 recorded for Dhaka Steel Mills"],
            ["2026-09-21", "11:00:00", "CREATE", "payments", paySep, "Rafid Hasan",
                "Payment request created for INV-2026-091"],
            ["2026-09-26", "15:30:00", "PAYMENT_MARKED_PAID", "payments", paySep, "Farhana Ahmed",
                "Payment PAY-2026-0001 marked paid for INV-2026-091"],
            ["2026-10-12", "10:00:00", "CREATE", "requisitions", prStoneOct, "Ariful Islam",
                "PR-2026-0001 created for Stone Chips"],
            ["2026-10-15", "09:45:00", "CREATE", "orders", poOct, "Rafid Hasan",
                "Direct PO created from PR-2026-0001 (local purchase)"],
            ["2026-10-21", "13:20:00", "CREATE", "grn", grnOct, "Sumon Ali",
                "GRN-2026-0002 recorded: 120 cft Stone Chips accepted at Green Valley Site Store"],
            ["2026-10-23", "10:05:00", "CREATE", "bills", billOct, "Rafid Hasan",
                "Vendor bill INV-2026-104 recorded for Rahim Traders"],
            ["2026-10-30", "16:00:00", "PAYMENT_MARKED_PAID", "payments", payOct, "Farhana Ahmed",
                "Payment PAY-2026-0002 marked paid for INV-2026-104"],
            ["2026-11-03", "09:20:00", "CREATE", "requisitions", prCement, "Ariful Islam",
                "PR-2026-0002 created for Portland Cement"],
            ["2026-11-03", "10:00:00", "SUBMIT_FOR_APPROVAL", "requisitions", prCement, "Ariful Islam",
                "Purchase Requisition submitted to PR Approval"],
            ["2026-11-05", "09:40:00", "CREATE", "rfq", quoteCementAkij, "Rafid Hasan",
                "RFQ created from PR-2026-0002"],
            ["2026-11-07", "10:00:00", "APPROVE", "comparison", quoteCementAkij, "Rafid Hasan",
                "Comparison selection approved for PR-2026-0002: AKIJ Resource Ltd"],
            ["2026-11-09", "09:30:00", "CREATE", "orders", poNov, "Rafid Hasan",
                "PO created from RFQ-2026-0001"],
            ["2026-11-15", "14:30:00", "CREATE", "grn", grnNov, "Sumon Ali",
                "GRN-2026-0003 recorded: 195 of 200 bags accepted, 5 damaged"],
            ["2026-11-17", "10:10:00", "CREATE", "bills", billNov, "Rafid Hasan",
                "Vendor bill INV-2026-118 recorded for AKIJ Resource Ltd"],
            ["2026-11-19", "11:00:00", "CREATE", "payments", payNov, "Rafid Hasan",
                "Payment request created for INV-2026-118"],
            ["2026-11-24", "15:45:00", "PAYMENT_MARKED_PAID", "payments", payNov, "Farhana Ahmed",
                "Payment PAY-2026-0003 marked paid for INV-2026-118"],
            ["2026-12-03", "09:15:00", "CREATE", "orders", poDec, "Rafid Hasan",
                "PO-2026-0004 created for Bashundhara Aggregates (Coarse Sand, local purchase)"],
            ["2026-12-04", "09:25:00", "CREATE", "requisitions", prRod, "Ariful Islam",
                "PR-2026-0003 created for MS Rod 60 Grade"],
            ["2026-12-05", "09:50:00", "CREATE", "rfq", quoteRodSteel, "Rafid Hasan",
                "RFQ created from PR-2026-0003"],
            ["2026-12-05", "13:40:00", "CREATE", "grn", grnDec, "Sumon Ali",
                "GRN-2026-0004 recorded: 500 cft Coarse Sand accepted at Green Valley Site Store"],
            ["2026-12-06", "10:30:00", "CREATE", "bills", billDec, "Rafid Hasan",
                "Vendor bill INV-2026-077 recorded for Bashundhara Aggregates"],
            ["2026-12-07", "11:30:00", "SUBMIT_FOR_APPROVAL", "requisitions", prStoneAlert, "Sumon Ali",
                "Purchase Requisition submitted to PR Approval"]
        ];

        try {
            const existingLogs = storage.getCollection("audit_logs");

            const seenDescriptions = new Set(
                (Array.isArray(existingLogs) ? existingLogs : [])
                    .map(log => log?.description)
            );

            const demoLogs = auditTrail.map(
                ([date, time, action, areaName, record, user, description]) => ({
                    id: createId(),
                    user_id: user,
                    action,
                    collection: `procurement_${areaName}`,
                    record_id: record?.id || "",
                    description,
                    changes: null,
                    created_at: stamp(date, time)
                })
            ).filter(log => !seenDescriptions.has(log.description));

            const merged = [
                ...demoLogs,
                ...(Array.isArray(existingLogs) ? existingLogs : [])
            ].sort((a, b) =>
                String(b.created_at || "")
                    .localeCompare(String(a.created_at || ""))
            );

            storage.saveCollection("audit_logs", merged);
        } catch (error) {
            console.warn("Procurement demo audit seed failed:", error);
        }
    }

    /* -----------------------------------------------------
       INITIALIZE
    ----------------------------------------------------- */

    seedDemoData();
    refreshInventorySnapshot();

    normalizeRequisitions();
    normalizeVendors();
    normalizeCatalog();

    watchGRNs();
    watchLowStock();

    const onInventoryStorage = event => {
        if (
            event.key !== "estatepro_inventory_state_v2" &&
            event.key !== PREFIX + "grn"
        ) return;

        refreshInventorySnapshot();
        watchGRNs();
        watchLowStock();
        render();
    };
    window.addEventListener("storage", onInventoryStorage);

    render();
>>>>>>> 7249f9c (create real-estate inventory)

    return {
        refresh: render,

        destroy() {
<<<<<<< HEAD
=======
            window.removeEventListener("storage", onInventoryStorage);
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
=======

export const initProcurementComparisonModule = (root, role, user) =>
    initProcurementModule(root, role, user, "comparison");

export const initProcurementOverviewModule = (root, role, user) =>
    initProcurementModule(root, role, user, "overview");
>>>>>>> 7249f9c (create real-estate inventory)
