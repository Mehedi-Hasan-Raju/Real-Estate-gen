/* =========================================================
   SALES PHASE 8 SHARED HELPERS & CROSS-MODULE ADAPTERS
   Shared storage, sync, audit & notification utilities used
   by the separate Sales page modules.
========================================================= */
import { storage } from "../assets/js/core/storage.js";
import { notifications } from "../assets/js/core/notifications.js";
import { routeUrl } from "../assets/js/core/routes.js";
import { ensureFinanceDemoData } from "../finance/accounting.js";

export const WS_PREFIX = "estatepro_workspace_";
export const PROJECT_PART_A_KEY = "estatepro_project_part_a_v1";

export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

export const money = n => `৳${Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const makeId = (prefix = "SLS") =>
  globalThis.crypto?.randomUUID?.() || `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function formatDate(v) {
  if (!v) return "—";
  const d = new Date(String(v).includes("T") ? v : `${v}T00:00:00`);
  if (Number.isNaN(d.getTime())) return esc(v);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!n) return "0 KB";
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function readRaw(key, fallback = []) {
  try {
    const val = JSON.parse(localStorage.getItem(key) || "null");
    return val === null ? fallback : val;
  } catch {
    return fallback;
  }
}

export function writeRaw(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

export const DEFAULTS = {
  "sales-units": [
    { project: "Lakeview Residence", tower: "Tower A", floor: "5", unit: "A-5B", area: 1450, facing: "South", basePrice: 12500000, status: "Booked", bookingRef: "BK-26031" },
    { project: "Green Heights", tower: "Tower B", floor: "8", unit: "B-8A", area: 1620, facing: "East", basePrice: 14800000, status: "Locked", bookingRef: "BK-26032" },
    { project: "Lakeview Residence", tower: "Tower A", floor: "7", unit: "A-7A", area: 1520, facing: "North-East", basePrice: 13400000, status: "Available", bookingRef: "" },
    { project: "Riverside Villas", tower: "Block C", floor: "Ground", unit: "C-102", area: 2100, facing: "South", basePrice: 18900000, status: "Available", bookingRef: "" }
  ],
  "sales-pricing": [
    { plan: "Standard Q4 2026", project: "Lakeview Residence", unit: "A-5B", validFrom: "2026-11-01", validTo: "2027-01-31", basePrice: 12500000, discount: 0, discountPct: 0, approval: "Not Required", seasonTag: "Regular" },
    { plan: "Winter Fest 2026", project: "Green Heights", unit: "B-8A", validFrom: "2026-12-01", validTo: "2027-02-28", basePrice: 14800000, discount: 444000, discountPct: 3, approval: "Approved", seasonTag: "Winter Offer" }
  ],
  "sales-bookings": [
    { bookingRef: "BK-26031", customer: "Nusrat Jahan", phone: "01700000001", email: "nusrat.jahan@example.com", project: "Lakeview Residence", unit: "A-5B", area: 1450, price: 12500000, bookingMoney: 1250000, bookingDate: "2026-12-01", expiryDate: "2026-12-21", salesPerson: "Tanvir Ahmed", status: "Booked" },
    { bookingRef: "BK-26032", customer: "Fahim Chowdhury", phone: "01700000002", email: "fahim.c@example.com", project: "Green Heights", unit: "B-8A", area: 1620, price: 14356000, bookingMoney: 500000, bookingDate: "2026-12-04", expiryDate: "2026-12-24", salesPerson: "Samiul Hasan", status: "Reserved" }
  ],
  "sales-installments": [
    { installmentRef: "INS-BK26031-01", bookingRef: "BK-26031", customer: "Nusrat Jahan", project: "Lakeview Residence", unit: "A-5B", installment: "Down Payment", dueDate: "2026-12-01", amount: 1250000, trigger: "Down Payment", status: "Due" },
    { installmentRef: "INS-BK26031-02", bookingRef: "BK-26031", customer: "Nusrat Jahan", project: "Lakeview Residence", unit: "A-5B", installment: "Quarterly #1", dueDate: "2027-03-01", amount: 3750000, trigger: "Quarterly", status: "Scheduled" },
    { installmentRef: "INS-BK26031-03", bookingRef: "BK-26031", customer: "Nusrat Jahan", project: "Lakeview Residence", unit: "A-5B", installment: "Structure Milestone", dueDate: "2027-06-01", amount: 7500000, trigger: "Milestone", status: "Scheduled" }
  ],
  "sales-receipts": [
    { receiptRef: "RCPT-DEMO-01", bookingRef: "BK-26031", customer: "Nusrat Jahan", installment: "Down Payment", date: "2026-12-01", amount: 1250000, mode: "Bank Transfer", bankRef: "DEMO-REF-01", posting: "Pending" }
  ],
  "sales-documents": [
    { customer: "Nusrat Jahan", bookingRef: "BK-26031", documentType: "Agreement", vaultRef: "VAULT-DEMO-001", fileName: "booking-agreement-nusrat.pdf", access: "Sales and Accounts", status: "Uploaded to Vault" }
  ],
  "sales-handover": [
    { bookingRef: "BK-26031", customer: "Nusrat Jahan", project: "Lakeview Residence", unit: "A-5B", inspection: "Pending", snagList: "Open", snagItems: [{ text: "Touch-up master bedroom paint", done: false }], certificate: "Pending", approval: "Pending", status: "Not Ready" }
  ]
};

export function readCollection(moduleId) {
  const key = WS_PREFIX + moduleId;
  const saved = readRaw(key, null);
  if (Array.isArray(saved) && saved.length) return saved;
  const seeded = (DEFAULTS[moduleId] || []).map((row, idx) => ({
    id: `${moduleId.toUpperCase()}-${idx + 1}`,
    createdAt: new Date().toISOString(),
    ...row
  }));
  writeRaw(key, seeded);
  return seeded;
}

export function writeCollection(moduleId, rows) {
  writeRaw(WS_PREFIX + moduleId, rows);
}

export function getProjects() {
  const ws = readRaw(`${WS_PREFIX}projects`, []);
  const pa = readRaw(PROJECT_PART_A_KEY, {});
  const paProjects = Array.isArray(pa?.projects) ? pa.projects : [];
  const names = [...ws, ...paProjects].map(p => p.name || p.projectName).filter(Boolean);
  return [...new Set([...names, "Lakeview Residence", "Green Heights", "Riverside Villas"])];
}

export function getProjectMilestones(projectName) {
  const ws = readRaw(`${WS_PREFIX}milestones`, []);
  const pa = readRaw(PROJECT_PART_A_KEY, {});
  const paMs = Array.isArray(pa?.milestones) ? pa.milestones : [];
  const combined = [...ws, ...paMs].filter(m => !projectName || String(m.project || "").toLowerCase() === String(projectName).toLowerCase());
  return combined.length ? combined : [
    { milestone: "Foundation Completion", plannedDate: "2027-02-15", status: "In Progress" },
    { milestone: "Superstructure Slab", plannedDate: "2027-06-30", status: "Not Started" },
    { milestone: "MEP & Finishing", plannedDate: "2027-10-30", status: "Not Started" },
    { milestone: "Final Handover Milestone", plannedDate: "2027-12-30", status: "Not Started" }
  ];
}

export function getSalesAgents() {
  const emps = readRaw("erp-hrms-employees", []);
  const fromHr = emps.filter(e => e.status !== "Resigned").map(e => e.name).filter(Boolean);
  return [...new Set([...fromHr, "Tanvir Ahmed", "Samiul Hasan", "Nadia Karim"])];
}

export function getCRMCustomerContacts() {
  const customers = readRaw("erp_crm_customers", []);
  const leads = readRaw("erp_crm_leads", []);
  const map = new Map();
  [...customers, ...leads].forEach(c => {
    const name = c.name || c.customerName;
    if (!name) return;
    if (!map.has(name.toLowerCase())) {
      map.set(name.toLowerCase(), {
        name,
        phone: c.phone || "",
        email: c.email || ""
      });
    }
  });
  return [...map.values()];
}

export function ensureCRMCustomer(name, phone, email) {
  if (!name) return;
  const customers = readRaw("erp_crm_customers", []);
  if (!customers.some(c => String(c.name || "").toLowerCase() === name.toLowerCase())) {
    customers.unshift({
      id: makeId("CRM-CUST"),
      name,
      email: email || "",
      phone: phone || "",
      customerType: "Buyer",
      preferredContact: "Phone",
      status: "Active",
      createdAt: new Date().toISOString()
    });
    writeRaw("erp_crm_customers", customers);
  }
}

export function syncUnitStatusFromBookings() {
  const units = readCollection("sales-units");
  const bookings = readCollection("sales-bookings");
  const handovers = readCollection("sales-handover");
  let changed = false;

  units.forEach(u => {
    const ho = handovers.find(h => h.project === u.project && h.unit === u.unit && h.status === "Handed Over");
    if (ho) {
      if (u.status !== "Handed Over") { u.status = "Handed Over"; changed = true; }
      return;
    }
    const activeBooking = bookings.find(b => b.project === u.project && b.unit === u.unit && b.status !== "Cancelled");
    if (activeBooking) {
      const targetStatus = activeBooking.status === "Reserved" ? "Locked" : "Booked";
      if (u.status !== targetStatus || u.bookingRef !== activeBooking.bookingRef) {
        u.status = targetStatus;
        u.bookingRef = activeBooking.bookingRef;
        changed = true;
      }
    } else if (["Locked", "Booked"].includes(u.status) && !u.manualLock) {
      u.status = "Available";
      u.bookingRef = "";
      changed = true;
    }
  });
  if (changed) writeCollection("sales-units", units);
  return units;
}

export function bookingFinancialSummary(bookingRef) {
  const bookings = readCollection("sales-bookings");
  const bk = bookings.find(b => b.bookingRef === bookingRef);
  const installments = readCollection("sales-installments").filter(i => i.bookingRef === bookingRef);
  const receipts = readCollection("sales-receipts").filter(r => r.bookingRef === bookingRef);
  const totalAgreed = Number(bk?.price || installments.reduce((s, i) => s + Number(i.amount || 0), 0));
  const collected = receipts.reduce((s, r) => s + Number(r.amount || 0), 0);
  return {
    booking: bk,
    totalAgreed,
    collected,
    outstanding: Math.max(0, totalAgreed - collected),
    installments,
    unpaidInstallments: installments.filter(i => i.status !== "Paid"),
    allPaid: installments.length > 0 && installments.every(i => i.status === "Paid")
  };
}

export function salesAudit(user, roleId, action, entity, record, desc) {
  try {
    storage.logActivity(action.toUpperCase(), entity, record?.id || record?.bookingRef || "—", {
      user_id: user?.id || user?.name || roleId,
      description: desc || `${action} ${entity}`
    });
  } catch (err) {
    console.warn("Sales audit warning:", err);
  }
}

export function salesNotify({ title, message, category = "task", role = "sales", type = "info", module = "sales-bookings" }) {
  try {
    notifications.create({
      title,
      message,
      category,
      type,
      recipientRole: role,
      module,
      actionUrl: routeUrl(module)
    });
  } catch (err) {
    console.warn("Sales notification skipped:", err);
  }
}

export function downloadCSV(filename, headers, rows) {
  const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(q).join(","), ...rows.map(r => r.map(q).join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadHTML(filename, html) {
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function initSharedFinance() {
  ensureFinanceDemoData();
}
