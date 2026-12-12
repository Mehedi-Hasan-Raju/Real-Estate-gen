/* =========================================================
   CRM MODULE
   Connected Lead Management, Pipeline Kanban, Customer 360,
   Follow-ups, Communication Log, Lead Scoring, Quotations,
   Seller Legal Intake & Site Visits.
========================================================= */
import { permissions } from "../assets/js/core/permissions.js";
import { storage } from "../assets/js/core/storage.js";
import { notifications } from "../assets/js/core/notifications.js";
import { routeUrl } from "../assets/js/core/routes.js";
import {
  deleteVaultFile,
  getVaultFile,
  isVaultFileTypeAllowed,
  saveVaultFile,
  VAULT_FILE_MAX_SIZE
} from "../assets/js/core/document-vault-files.js";

const PREFIX = "erp_crm_";
const DEMO_SEED_KEY = `${PREFIX}demo_seed_v2`;
const LEGAL_LISTINGS_KEY = "erp_legal_listings";
const SALES_BOOKINGS_KEY = "estatepro_workspace_sales-bookings";
const SELLER_DOC_TYPES = [
  { key: "deed", label: "Deed", legalCheck: "Deed", category: "Deed" },
  { key: "khatian", label: "Khatian", legalCheck: "Khatian", category: "Other" },
  { key: "namjari", label: "Namjari (Mutation)", legalCheck: "Mutation", category: "Other" },
  { key: "landTaxReceipt", label: "Land Tax Receipt", legalCheck: "Tax receipt", category: "Invoice" }
];

const PIPELINE_STAGES = ["New", "Contacted", "Qualified", "Viewing", "Negotiation", "Won", "Lost"];

const AREAS = {
  leads: {
    title: "Lead Management",
    key: "leads",
    fields: [
      ["leadCode", "Lead ID", "text", true],
      ["name", "Lead name", "text", true],
      ["leadType", "Lead type", "select:Buyer|Seller", true],
      ["email", "Email", "email", true],
      ["phone", "Phone", "text", true],
      ["source", "Lead source", "select:Website|Referral|Walk-in|Campaign|Social Media", true],
      ["interestedIn", "Interested project / unit", "text", false],
      ["budget", "Budget / Value (BDT)", "number", false],
      ["assignedAgent", "Assigned agent", "text", false],
      ["stage", "Pipeline stage", "select:New|Contacted|Qualified|Viewing|Negotiation|Won|Lost", true],
      ["followup", "Next follow-up date", "date", false],
      ["notes", "Requirements & notes", "textarea", false]
    ]
  },
  "lead-pipeline": {
    title: "Lead Pipeline",
    key: "lead_pipeline",
    fields: [
      ["lead", "Lead", "text", true],
      ["property", "Property / Project", "text", true],
      ["owner", "Assigned agent", "text", true],
      ["value", "Estimated value (BDT)", "number", false],
      ["nextFollowUp", "Next follow-up", "date", false],
      ["status", "Pipeline stage", "select:New|Contacted|Qualified|Viewing|Negotiation|Won|Lost", true],
      ["notes", "Notes", "textarea", false]
    ]
  },
  followups: {
    title: "Follow-ups",
    key: "followups",
    fields: [
      ["leadName", "Lead / Customer", "text", true],
      ["type", "Follow-up Type", "select:Call|Meeting|WhatsApp|Email|Site Visit", true],
      ["dueDate", "Due Date", "date", true],
      ["priority", "Priority", "select:High|Medium|Low", true],
      ["agent", "Assigned Agent", "text", true],
      ["notes", "Notes", "textarea", true],
      ["status", "Status", "select:Scheduled|Completed|Overdue", true]
    ]
  },
  "communication-log": {
    title: "Communication Log",
    key: "communications",
    fields: [
      ["leadName", "Lead / Customer", "text", true],
      ["type", "Channel", "select:Phone Call|Email|WhatsApp|Meeting|Site Visit", true],
      ["date", "Date", "date", true],
      ["agent", "Logged By", "text", true],
      ["outcome", "Outcome", "select:Interested|Follow-up Required|Completed|Not Reachable|Not Interested", true],
      ["summary", "Discussion Summary", "textarea", true],
      ["notes", "Internal Notes", "textarea", false]
    ]
  },
  "lead-scoring": {
    title: "Lead Scoring",
    key: "leads",
    fields: [
      ["name", "Lead name", "text", true],
      ["leadType", "Lead type", "select:Buyer|Seller", true],
      ["stage", "Pipeline stage", "select:New|Contacted|Qualified|Viewing|Negotiation|Won|Lost", true],
      ["budget", "Budget (BDT)", "number", false],
      ["notes", "Scoring Notes", "textarea", false]
    ]
  },
  quotations: {
    title: "Quotations & Offers",
    key: "quotes",
    fields: [
      ["quoteNo", "Quote #", "text", true],
      ["customerName", "Buyer", "text", true],
      ["project", "Project", "text", true],
      ["unit", "Unit", "text", true],
      ["basePrice", "Base Price (BDT)", "number", true],
      ["discountPct", "Discount (%)", "number", true],
      ["finalPrice", "Net Price (BDT)", "number", true],
      ["notes", "Offer Notes", "textarea", false],
      ["status", "Status", "select:Approval Pending|Approved|Sent|Accepted|Declined", true]
    ]
  },
  customers: {
    title: "Customers",
    key: "customers",
    fields: [
      ["name", "Customer name", "text", true],
      ["email", "Email", "email", true],
      ["phone", "Phone", "text", true],
      ["customerType", "Customer type", "select:Buyer|Seller|Investor|Tenant", true],
      ["preferredContact", "Preferred contact", "select:Phone|Email|WhatsApp", false],
      ["nid", "NID / Passport", "text", false],
      ["address", "Address", "textarea", false],
      ["notes", "Notes", "textarea", false],
      ["status", "Status", "select:Active|Inactive", true]
    ]
  },
  "seller-intake": {
    title: "Seller Listing Intake",
    key: "seller_intake",
    fields: [
      ["sellerName", "Seller name", "text", true],
      ["email", "Email", "email", true],
      ["phone", "Phone", "text", true],
      ["propertyType", "Property type", "select:Apartment|Land|Commercial|House", true],
      ["location", "Location", "text", true],
      ["sizeSqft", "Size (sqft / katha)", "text", false],
      ["askingPrice", "Asking price (BDT)", "number", false],
      ["docsSummary", "Submitted documents summary", "textarea", false],
      ["notes", "Notes", "textarea", false],
      ["status", "Status", "select:New|Documents Pending|Under Review|Accepted|Declined", true]
    ]
  },
  visits: {
    title: "Site Visits",
    key: "site_visits",
    fields: [
      ["lead", "Lead / customer", "text", true],
      ["property", "Property / Project", "text", true],
      ["scheduledAt", "Visit date", "date", true],
      ["visitTime", "Visit time", "time", false],
      ["agent", "Assigned agent", "text", true],
      ["feedback", "Visit feedback", "textarea", false],
      ["notes", "Notes", "textarea", false],
      ["status", "Status", "select:Scheduled|Completed|Rescheduled|Cancelled", true]
    ]
  }
};

const DEMO_RECORDS = {
  leads: [
    {
      leadCode: "LEAD-2401",
      name: "Arif Mahmud",
      leadType: "Buyer",
      email: "arif.mahmud@example.com",
      phone: "+880 1700-000301",
      source: "Website",
      interestedIn: "Lakeview Residence, 3-bedroom",
      budget: 14500000,
      assignedAgent: "Samiul Hasan",
      stage: "Viewing",
      status: "Qualified",
      followup: "2026-12-12",
      notes: "Interested in 1,850 sqft lake-facing corner apartment.",
      stageHistory: [
        { stage: "New", at: "2026-12-01T09:00:00Z", by: "System" },
        { stage: "Qualified", at: "2026-12-03T11:30:00Z", by: "Samiul Hasan" },
        { stage: "Viewing", at: "2026-12-06T15:00:00Z", by: "Samiul Hasan" }
      ]
    },
    {
      leadCode: "LEAD-2402",
      name: "Samira Noor",
      leadType: "Buyer",
      email: "samira.noor@example.com",
      phone: "+880 1700-000302",
      source: "Referral",
      interestedIn: "Uptown Heights, 2-bedroom",
      budget: 9800000,
      assignedAgent: "Nadia Karim",
      stage: "Negotiation",
      status: "Contacted",
      followup: "2026-12-14",
      notes: "Discussing installment schedule and parking slot.",
      stageHistory: [
        { stage: "New", at: "2026-12-02T10:00:00Z", by: "System" },
        { stage: "Negotiation", at: "2026-12-08T14:00:00Z", by: "Nadia Karim" }
      ]
    },
    {
      leadCode: "LEAD-2403",
      name: "Fahim Zaman",
      leadType: "Seller",
      email: "fahim.zaman@example.com",
      phone: "+880 1700-000303",
      source: "Campaign",
      interestedIn: "Central Business Tower",
      budget: 22000000,
      assignedAgent: "Samiul Hasan",
      stage: "New",
      status: "New",
      followup: "2026-12-16",
      notes: "Looking to sell 2,400 sqft commercial floor.",
      stageHistory: [{ stage: "New", at: "2026-12-09T09:00:00Z", by: "System" }]
    }
  ],
  "lead-pipeline": [
    { lead: "Arif Mahmud", property: "Lakeview Residence", owner: "Samiul Hasan", value: 14500000, nextFollowUp: "2026-12-12", status: "Viewing" },
    { lead: "Samira Noor", property: "Uptown Heights", owner: "Nadia Karim", value: 9800000, nextFollowUp: "2026-12-14", status: "Negotiation" },
    { lead: "Fahim Zaman", property: "Central Business Tower", owner: "Samiul Hasan", value: 22000000, nextFollowUp: "2026-12-16", status: "New" }
  ],
  customers: [
    { name: "Arif Mahmud", email: "arif.mahmud@example.com", phone: "+880 1700-000301", customerType: "Buyer", preferredContact: "Phone", nid: "1989269112201", address: "Banani, Dhaka", status: "Active" },
    { name: "Samira Noor", email: "samira.noor@example.com", phone: "+880 1700-000302", customerType: "Investor", preferredContact: "Email", nid: "1991269112202", address: "Dhanmondi, Dhaka", status: "Active" },
    { name: "Fahim Zaman", email: "fahim.zaman@example.com", phone: "+880 1700-000303", customerType: "Seller", preferredContact: "WhatsApp", nid: "1985269112203", address: "Gulshan-2, Dhaka", status: "Active" }
  ],
  "seller-intake": [
    { sellerName: "Nusrat Sultana", email: "nusrat.sultana@example.com", phone: "+880 1700-000401", propertyType: "Apartment", location: "Gulshan, Dhaka", sizeSqft: "2,200 sqft", askingPrice: 12500000, docsSummary: "Deed copy, Mutation receipt, NID attached", status: "Under Review" },
    { sellerName: "Imran Kabir", email: "imran.kabir@example.com", phone: "+880 1700-000402", propertyType: "Land", location: "Purbachal, Dhaka", sizeSqft: "5 Katha", askingPrice: 18500000, docsSummary: "CS/RS Khatian and Allotment letter", status: "Documents Pending" },
    { sellerName: "Raisa Ahmed", email: "raisa.ahmed@example.com", phone: "+880 1700-000403", propertyType: "Commercial", location: "Agrabad, Chattogram", sizeSqft: "3,100 sqft", askingPrice: 27000000, docsSummary: "Full legal deed & tax clearance verified", status: "Accepted" }
  ],
  visits: [
    { lead: "Arif Mahmud", property: "Lakeview Residence", scheduledAt: "2026-12-12", visitTime: "11:00", agent: "Samiul Hasan", feedback: "Prefers a higher floor with a lake view.", status: "Scheduled" },
    { lead: "Samira Noor", property: "Uptown Heights", scheduledAt: "2026-12-05", visitTime: "15:30", agent: "Nadia Karim", feedback: "Requested a second visit with family.", status: "Completed" },
    { lead: "Fahim Zaman", property: "Central Business Tower", scheduledAt: "2026-12-15", visitTime: "10:30", agent: "Samiul Hasan", feedback: "Waiting for commercial floor inspection.", status: "Rescheduled" }
  ]
};

const DEFAULT_FOLLOWUPS = [
  { leadId: "CRM-leads-1", leadName: "Arif Mahmud", type: "Call", agent: "Samiul Hasan", dueDate: "2026-12-12", priority: "High", notes: "Confirm unit 7B booking token schedule", status: "Scheduled" },
  { leadId: "CRM-leads-2", leadName: "Samira Noor", type: "Meeting", agent: "Nadia Karim", dueDate: "2026-12-14", priority: "Medium", notes: "Review 12-month installment quotation", status: "Scheduled" }
];

const DEFAULT_COMMUNICATIONS = [
  { leadId: "CRM-leads-1", leadName: "Arif Mahmud", type: "Phone Call", agent: "Samiul Hasan", date: "2026-12-06", outcome: "Interested", summary: "Reviewed floor plan and requested Saturday visit." },
  { leadId: "CRM-leads-2", leadName: "Samira Noor", type: "Site Visit", agent: "Nadia Karim", date: "2026-12-05", outcome: "Follow-up Required", summary: "Visited Uptown Heights sample unit; asked for payment plan." }
];

const DEFAULT_QUOTES = [
  { quoteNo: "QT-2026-101", leadId: "CRM-leads-1", customerName: "Arif Mahmud", project: "Lakeview Residence", unit: "Apt 7B (1,850 sqft)", basePrice: 14500000, discountPct: 3, finalPrice: 14065000, bookingAmount: 500000, validUntil: "2026-12-31", version: 1, status: "Sent" },
  { quoteNo: "QT-2026-102", leadId: "CRM-leads-2", customerName: "Samira Noor", project: "Uptown Heights", unit: "Apt 4A (1,350 sqft)", basePrice: 9800000, discountPct: 7, finalPrice: 9114000, bookingAmount: 350000, validUntil: "2026-12-28", version: 1, status: "Approval Pending" }
];

const DEFAULT_TICKETS = [
  { ticketNo: "TKT-101", customerName: "Arif Mahmud", subject: "Updated floor plan PDF request", category: "Documentation", priority: "Medium", assignedTo: "Samiul Hasan", status: "Open", createdAt: "2026-12-07T10:00:00Z" }
];

const DEFAULT_PAYMENTS = [
  { paymentRef: "PAY-3001", customerName: "Samira Noor", project: "Uptown Heights", amount: 500000, method: "Bank Transfer", date: "2026-12-04", status: "Verified" }
];

const escapeHTML = value => String(value ?? "").replace(
  /[&<>"']/g,
  character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[character])
);

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const money = value => `৳${Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;

function formatDate(value) {
  if (!value) return "—";
  const parsed = new Date(String(value).includes("T") ? value : `${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return escapeHTML(value);
  return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function readRaw(key, fallback = []) {
  try {
    const val = JSON.parse(localStorage.getItem(key) || "null");
    return val === null ? fallback : val;
  } catch {
    return fallback;
  }
}

function writeRaw(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function readRecords(area) {
  const key = AREAS[area] ? PREFIX + AREAS[area].key : PREFIX + area;
  const rows = readRaw(key, []);
  return Array.isArray(rows) ? rows : [];
}

function writeRecords(area, records) {
  const key = AREAS[area] ? PREFIX + AREAS[area].key : PREFIX + area;
  writeRaw(key, records);
}

function createId(prefix = "CRM") {
  return globalThis.crypto?.randomUUID?.() || `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getAgentOptions() {
  const employees = readRaw("erp-hrms-employees", []);
  const fromHrms = employees
    .filter(e => e.status !== "Resigned")
    .map(e => e.name)
    .filter(Boolean);
  return [...new Set([...fromHrms, "Samiul Hasan", "Nadia Karim", "Tanvir Ahmed"])];
}

function getProjectOptions() {
  const listA = readRaw("estatepro_workspace_projects", []);
  const listB = readRaw("estatepro_project_part_a_v1", []);
  const names = [...(Array.isArray(listA) ? listA : []), ...(Array.isArray(listB) ? listB : [])]
    .map(p => p.name || p.projectName || p.title)
    .filter(Boolean);
  return [...new Set([...names, "Lakeview Residence", "Uptown Heights", "Central Business Tower", "Green Valley Residency"])];
}

function seedDemoData() {
  Object.entries(DEMO_RECORDS).forEach(([area, records]) => {
    const key = PREFIX + AREAS[area].key;
    const saved = readRaw(key, null);
    if (!saved || (Array.isArray(saved) && saved.length === 0)) {
      writeRecords(area, records.map((record, index) => ({
        id: `CRM-${area}-${index + 1}`,
        createdAt: new Date().toISOString(),
        ...record
      })));
    }
  });

  const seedSub = (subKey, defaults) => {
    const existing = readRaw(PREFIX + subKey, null);
    if (!existing || (Array.isArray(existing) && !existing.length)) {
      writeRaw(PREFIX + subKey, defaults.map((item, idx) => ({ id: `CRM-${subKey}-${idx + 1}`, ...item })));
    }
  };
  seedSub("followups", DEFAULT_FOLLOWUPS);
  seedSub("communications", DEFAULT_COMMUNICATIONS);
  seedSub("quotes", DEFAULT_QUOTES);
  seedSub("tickets", DEFAULT_TICKETS);
  seedSub("payments", DEFAULT_PAYMENTS);
  if (!Array.isArray(readRaw(`${PREFIX}notes`, null))) {
    writeRaw(`${PREFIX}notes`, []);
  }

  const scores = readRaw(`${PREFIX}lead_scores`, null);
  if (!scores || typeof scores !== "object") {
    writeRaw(`${PREFIX}lead_scores`, {
      "CRM-leads-1": { budgetFit: 88, locationMatch: 92, urgency: 85 },
      "CRM-leads-2": { budgetFit: 72, locationMatch: 80, urgency: 68 }
    });
  }

  localStorage.setItem(DEMO_SEED_KEY, "true");
}

function normalizeLead(lead) {
  const stage = lead.stage || (
    PIPELINE_STAGES.includes(lead.status) ? lead.status :
      lead.status === "Qualified" ? "Qualified" :
        lead.status === "Contacted" ? "Contacted" : "New"
  );
  return {
    leadType: lead.leadType || "Buyer",
    stage,
    assignedAgent: lead.assignedAgent || lead.owner || "Samiul Hasan",
    followup: lead.followup || "",
    stageHistory: Array.isArray(lead.stageHistory) ? lead.stageHistory : [{ stage, at: lead.createdAt || new Date().toISOString(), by: "System" }],
    ...lead
  };
}

function calculateLeadScore(leadId) {
  const scoresMap = readRaw(`${PREFIX}lead_scores`, {});
  const profile = scoresMap[leadId];
  const comms = readRecords("communications").filter(c => c.leadId === leadId);
  const followups = readRecords("followups").filter(f => f.leadId === leadId);
  const completedTasks = followups.filter(f => f.status === "Completed").length;
  const positiveComms = comms.filter(c => ["Interested", "Follow-up Required", "Completed"].includes(c.outcome)).length;
  const interactionScore = Math.min(100, comms.length * 12 + completedTasks * 15 + positiveComms * 10);

  if (!profile) {
    if (!interactionScore) return null;
    const total = Math.round(50 * 0.8 + interactionScore * 0.2);
    return {
      total,
      priority: total >= 75 ? "High" : total >= 45 ? "Medium" : "Low",
      tier: total >= 75 ? "Hot" : total >= 45 ? "Warm" : "Cold",
      breakdown: { budgetFit: 50, locationMatch: 50, urgency: 50, interactionScore }
    };
  }
  const budgetFit = Number(profile.budgetFit ?? 50);
  const locationMatch = Number(profile.locationMatch ?? 50);
  const urgency = Number(profile.urgency ?? 40);
  const total = Math.round(budgetFit * 0.3 + locationMatch * 0.25 + urgency * 0.25 + interactionScore * 0.2);
  return {
    total,
    priority: total >= 75 ? "High" : total >= 45 ? "Medium" : "Low",
    tier: total >= 75 ? "Hot" : total >= 45 ? "Warm" : "Cold",
    breakdown: { budgetFit, locationMatch, urgency, interactionScore }
  };
}

function scorePillHTML(leadId) {
  const score = calculateLeadScore(leadId);
  if (!score) return '<span class="crm-score-pill crm-score-cold">Unscored</span>';
  const cls = score.tier === "Hot" ? "crm-score-hot" : score.tier === "Warm" ? "crm-score-warm" : "crm-score-cold";
  return `<span class="crm-score-pill ${cls}">${score.total} · ${score.tier}</span>`;
}

function renderField([name, label, type, required], value = "", datalistOptions = null) {
  const reqAttr = required ? "required" : "";
  if (type === "textarea") {
    return `<label class="erp-field"><span>${escapeHTML(label)}</span><textarea name="${escapeHTML(name)}" ${reqAttr}>${escapeHTML(value)}</textarea></label>`;
  }
  if (type.startsWith("select:")) {
    const opts = type.slice(7).split("|").map(opt =>
      `<option value="${escapeHTML(opt)}" ${opt === value ? "selected" : ""}>${escapeHTML(opt)}</option>`
    ).join("");
    return `<label class="erp-field"><span>${escapeHTML(label)}</span><select name="${escapeHTML(name)}" ${reqAttr}>${opts}</select></label>`;
  }
  if (datalistOptions && datalistOptions.length) {
    const dlId = `crm-dl-${name}-${Math.random().toString(36).slice(2, 6)}`;
    return `<label class="erp-field"><span>${escapeHTML(label)}</span><input name="${escapeHTML(name)}" list="${dlId}" type="${escapeHTML(type)}" value="${escapeHTML(value)}" ${reqAttr}><datalist id="${dlId}">${datalistOptions.map(o => `<option value="${escapeHTML(o)}">`).join("")}</datalist></label>`;
  }
  return `<label class="erp-field"><span>${escapeHTML(label)}</span><input name="${escapeHTML(name)}" type="${escapeHTML(type)}" value="${escapeHTML(value)}" ${reqAttr}></label>`;
}

function exportRecords(area, customRows = null) {
  const records = customRows || readRecords(area);
  if (!records.length) {
    alert("No records to export.");
    return;
  }
  const headers = [...new Set(records.flatMap(r => Object.keys(r)))];
  const csv = [
    headers.join(","),
    ...records.map(record => headers.map(header =>
      `"${String(typeof record[header] === "object" && record[header] !== null ? JSON.stringify(record[header]) : (record[header] ?? "")).replace(/"/g, '""')}"`
    ).join(","))
  ].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `crm-${area}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function initCRMModule(root, roleId = "sales", user = {}, area) {
  const config = AREAS[area];
  if (!config) {
    throw new Error(`Unknown CRM module: ${area}`);
  }

  seedDemoData();
  let query = "";
  let modal = null;
  let leadsViewMode = "list"; // "list" | "kanban"
  let filterType = "All";
  let filterStage = "All";
  let filterAgent = "All";
  let filterStatus = "All";
  let commTypeFilter = "All";
  let selectedCustomerId = readRecords("customers")[0]?.id || null;
  let customerSubTab = "overview"; // "overview" | "bookings" | "payments" | "tickets" | "quotes" | "notes" | "timeline"

  const can = action => permissions.can(roleId, area, action);

  function getNotesFor(entityType, recordId, fallbackText = "") {
    const allNotes = readRecords("notes").filter(n => n.entityType === entityType && n.recordId === recordId);
    if (!allNotes.length && fallbackText && String(fallbackText).trim()) {
      return [{
        id: `seed-note-${recordId}`,
        entityType,
        recordId,
        text: fallbackText,
        author: "Record Note",
        role: "",
        createdAt: "",
        isInlineSeed: true
      }];
    }
    return allNotes;
  }

  function notesCountFor(entityType, recordId, fallbackText = "") {
    return getNotesFor(entityType, recordId, fallbackText).length;
  }

  function notesBtnHTML(entityType, recordId, label, fallbackText = "") {
    const count = notesCountFor(entityType, recordId, fallbackText);
    return `<button type="button" class="erp-btn erp-btn-small crm-notes-btn" data-open-notes data-notes-entity="${escapeHTML(entityType)}" data-notes-id="${escapeHTML(recordId)}" data-notes-label="${escapeHTML(label || "")}">Notes${count ? ` (${count})` : ""}</button>`;
  }

  function addNoteEntry(entityType, recordId, recordLabel, text) {
    const clean = String(text || "").trim();
    if (!clean) return;
    const allNotes = readRecords("notes");
    const entry = {
      id: createId("NOTE"),
      entityType,
      recordId,
      recordLabel: recordLabel || recordId,
      text: clean,
      author: user?.name || roleId,
      role: roleId,
      createdAt: new Date().toISOString()
    };
    allNotes.unshift(entry);
    writeRecords("notes", allNotes);

    // Sync latest note summary onto parent CRM collection record if present
    const areaKey = AREAS[entityType] ? AREAS[entityType].key : entityType;
    const parentRows = readRaw(PREFIX + areaKey, []);
    if (Array.isArray(parentRows)) {
      const idx = parentRows.findIndex(r => r.id === recordId);
      if (idx >= 0) {
        parentRows[idx].notes = clean;
        parentRows[idx].updatedAt = new Date().toISOString();
        writeRaw(PREFIX + areaKey, parentRows);
      }
    }
    audit("note", entityType, { id: recordId, name: recordLabel }, `Added CRM note on ${recordLabel || entityType}: ${clean.slice(0, 80)}`);
  }

  function openNotesModal(entityType, recordId, recordLabel) {
    const areaKey = AREAS[entityType] ? AREAS[entityType].key : entityType;
    const parentRows = readRaw(PREFIX + areaKey, []);
    const parent = Array.isArray(parentRows) ? parentRows.find(r => r.id === recordId) : null;
    const notesList = getNotesFor(entityType, recordId, parent?.notes || "");

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" style="max-width:620px">
      <div class="erp-modal-head">
        <div>
          <h2>Notes — ${escapeHTML(recordLabel || entityType)}</h2>
          <small style="color:var(--muted)">Module: ${escapeHTML(entityType)} · ${notesList.length} note(s)</small>
        </div>
        <button type="button" data-close aria-label="Close">×</button>
      </div>
      <form data-note-add-form style="margin-bottom:14px">
        <label class="erp-field">
          <span>Add New Note</span>
          <textarea name="noteText" rows="3" required placeholder="Write follow-up updates, client preferences, internal remarks..."></textarea>
        </label>
        <div class="erp-modal-actions" style="margin-top:8px">
          <button type="button" class="erp-btn erp-btn-secondary" data-close>Close</button>
          <button type="submit" class="erp-btn erp-btn-primary">Save Note</button>
        </div>
      </form>
      <div class="crm-notes-list">
        ${notesList.length ? notesList.map(n => `
          <div class="crm-note-item">
            <div class="crm-note-meta">
              <strong>${escapeHTML(n.author || "User")}${n.role ? ` (${escapeHTML(n.role)})` : ""}</strong>
              <span>${n.createdAt ? formatDate(String(n.createdAt).slice(0, 10)) : "Saved Note"}</span>
            </div>
            <p>${escapeHTML(n.text)}</p>
            ${!n.isInlineSeed ? `<button type="button" class="erp-btn erp-btn-small" data-del-note="${escapeHTML(n.id)}">Delete</button>` : ""}
          </div>
        `).join("") : '<div class="erp-empty">No notes recorded yet. Add the first note above.</div>'}
      </div>
    </section>`;
    root.appendChild(modal);

    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-note-add-form]")?.addEventListener("submit", event => {
      event.preventDefault();
      const text = String(new FormData(event.currentTarget).get("noteText") || "").trim();
      if (!text) return;
      addNoteEntry(entityType, recordId, recordLabel, text);
      modal.remove();
      openNotesModal(entityType, recordId, recordLabel);
      render();
    });
    modal.querySelectorAll("[data-del-note]").forEach(btn => {
      btn.addEventListener("click", () => {
        const remaining = readRecords("notes").filter(n => n.id !== btn.dataset.delNote);
        writeRecords("notes", remaining);
        modal.remove();
        openNotesModal(entityType, recordId, recordLabel);
        render();
      });
    });
  }

  function audit(action, entity, record, summary) {
    try {
      storage.logActivity?.({
        module: "crm",
        entity,
        entityId: record?.id || "",
        action,
        summary: summary || `${action} ${entity} ${record?.name || record?.sellerName || record?.lead || ""}`,
        actorId: user?.id || "",
        actorName: user?.name || roleId,
        actorRole: roleId
      });
    } catch (err) {
      console.warn("CRM audit failed:", err);
    }
  }

  function emitNotify({ title, message, category = "task", role = "sales", type = "info", targetModule = area }) {
    try {
      notifications.create({
        title,
        message,
        category,
        type,
        recipientRole: role,
        module: targetModule,
        actionUrl: routeUrl(targetModule)
      });
    } catch (err) {
      console.warn("CRM notification skipped:", err);
    }
  }

  function syncLeadAndPipeline(lead, byUser = user?.name || roleId) {
    const normalized = normalizeLead(lead);
    const pipeline = readRecords("lead-pipeline");
    const existingIndex = pipeline.findIndex(p => p.leadId === normalized.id || p.lead === normalized.name);
    const payload = {
      leadId: normalized.id,
      lead: normalized.name,
      property: normalized.interestedIn || "General Property",
      owner: normalized.assignedAgent || "Sales Team",
      value: Number(normalized.budget || 0),
      nextFollowUp: normalized.followup || "",
      status: normalized.stage
    };
    if (existingIndex >= 0) {
      pipeline[existingIndex] = { ...pipeline[existingIndex], ...payload, updatedAt: new Date().toISOString() };
    } else {
      pipeline.unshift({ id: createId("CRM-PIPE"), ...payload, createdAt: new Date().toISOString() });
    }
    writeRecords("lead-pipeline", pipeline);
    return normalized;
  }

  function moveLeadStage(leadId, nextStage) {
    if (!can("edit")) return;
    const leads = readRecords("leads").map(normalizeLead);
    const lead = leads.find(l => l.id === leadId);
    if (!lead || lead.stage === nextStage) return;
    lead.stage = nextStage;
    if (nextStage === "Qualified") lead.status = "Qualified";
    else if (nextStage === "Contacted") lead.status = "Contacted";
    else if (nextStage === "Lost") lead.status = "Unqualified";
    lead.stageHistory = [...(lead.stageHistory || []), { stage: nextStage, at: new Date().toISOString(), by: user?.name || roleId }];
    lead.updatedAt = new Date().toISOString();
    writeRecords("leads", leads);
    syncLeadAndPipeline(lead);
    audit("stage-change", "leads", lead, `Moved lead ${lead.name} to ${nextStage}.`);

    if (nextStage === "Won") {
      emitNotify({
        title: "Lead Won — Ready for Booking Conversion",
        message: `${lead.name} moved to Won (${lead.interestedIn || "Property"}). Convert to Customer & Sales Booking.`,
        category: "task",
        role: "sales",
        type: "success",
        targetModule: "leads"
      });
    }
    render();
  }

  function ensureCustomerFromLead(lead) {
    const customers = readRecords("customers");
    let customer = customers.find(c =>
      (lead.email && c.email && c.email.toLowerCase() === lead.email.toLowerCase()) ||
      (lead.phone && c.phone && c.phone.replace(/\D/g, "") === lead.phone.replace(/\D/g, "")) ||
      c.name.toLowerCase() === String(lead.name || "").toLowerCase()
    );
    if (!customer) {
      customer = {
        id: createId("CRM-CUST"),
        name: lead.name,
        email: lead.email || "",
        phone: lead.phone || "",
        customerType: lead.leadType === "Seller" ? "Seller" : "Buyer",
        preferredContact: "Phone",
        sourceLeadId: lead.id,
        status: "Active",
        createdAt: new Date().toISOString()
      };
      customers.unshift(customer);
      writeRecords("customers", customers);
      audit("create", "customers", customer, `Converted lead ${lead.name} to Customer.`);
    }
    return customer;
  }

  function openConvertToBookingModal(leadOrQuote) {
    const isQuote = Boolean(leadOrQuote.quoteNo);
    const defaultName = isQuote ? leadOrQuote.customerName : (leadOrQuote.name || leadOrQuote.lead);
    const defaultPhone = leadOrQuote.phone || readRecords("customers").find(c => c.name === defaultName)?.phone || "";
    const defaultEmail = leadOrQuote.email || readRecords("customers").find(c => c.name === defaultName)?.email || "";
    const defaultProject = isQuote ? leadOrQuote.project : (leadOrQuote.interestedIn || leadOrQuote.property || getProjectOptions()[0]);
    const defaultUnit = isQuote ? leadOrQuote.unit : "Unit A-01";
    const defaultPrice = isQuote ? leadOrQuote.finalPrice : (leadOrQuote.budget || leadOrQuote.value || 10000000);

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true">
      <div class="erp-modal-head"><h2>Convert to Customer &amp; Sales Booking</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-convert-form><div class="erp-form-grid">
        ${renderField(["customer", "Customer Name", "text", true], defaultName)}
        ${renderField(["phone", "Phone Number", "text", true], defaultPhone)}
        ${renderField(["email", "Email", "email", false], defaultEmail)}
        ${renderField(["project", "Project", "text", true], defaultProject, getProjectOptions())}
        ${renderField(["unit", "Unit / Plot", "text", true], defaultUnit)}
        ${renderField(["area", "Area / Size", "text", false], "1,500 sqft")}
        ${renderField(["price", "Final Agreed Price (BDT)", "number", true], defaultPrice)}
        ${renderField(["bookingDate", "Booking Date", "date", true], todayISO())}
        ${renderField(["salesPerson", "Assigned Sales Executive", "text", true], user?.name || "Samiul Hasan", getAgentOptions())}
      </div>
      <div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Confirm Booking &amp; Sync</button></div></form>
    </section>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-convert-form]").addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(event.currentTarget));
      const customer = ensureCustomerFromLead({
        id: leadOrQuote.leadId || leadOrQuote.id,
        name: fd.customer,
        email: fd.email,
        phone: fd.phone,
        leadType: "Buyer"
      });

      const bookings = readRaw(SALES_BOOKINGS_KEY, []);
      const bookingRef = `BK-${Date.now().toString().slice(-5)}`;
      const booking = {
        id: createId("BK"),
        bookingRef,
        customer: fd.customer,
        phone: fd.phone,
        project: fd.project,
        unit: fd.unit,
        area: fd.area || "—",
        price: Number(fd.price || 0),
        bookingDate: fd.bookingDate || todayISO(),
        salesPerson: fd.salesPerson,
        sourceQuoteNo: isQuote ? leadOrQuote.quoteNo : undefined,
        status: "Booked",
        createdAt: new Date().toISOString()
      };
      bookings.unshift(booking);
      writeRaw(SALES_BOOKINGS_KEY, bookings);

      // Move source lead to Won
      if (leadOrQuote.id || leadOrQuote.leadId) {
        const leads = readRecords("leads").map(normalizeLead);
        const target = leads.find(l => l.id === (leadOrQuote.leadId || leadOrQuote.id) || l.name === fd.customer);
        if (target) {
          target.stage = "Won";
          target.status = "Qualified";
          target.stageHistory = [...(target.stageHistory || []), { stage: "Won", at: new Date().toISOString(), by: user?.name || roleId }];
          writeRecords("leads", leads);
          syncLeadAndPipeline(target);
        }
      }
      if (isQuote) {
        const quotes = readRecords("quotes");
        const q = quotes.find(item => item.id === leadOrQuote.id);
        if (q) {
          q.status = "Accepted";
          q.bookingRef = bookingRef;
          writeRecords("quotes", quotes);
        }
      }

      audit("convert", "sales-bookings", booking, `Created Sales Booking ${bookingRef} from CRM for ${fd.customer}.`);
      emitNotify({
        title: "New Sales Booking Created from CRM",
        message: `${bookingRef} for ${fd.customer} (${fd.project} · ${fd.unit}) at ${money(fd.price)}.`,
        category: "task",
        role: "accounts",
        type: "success",
        targetModule: "sales-bookings"
      });
      modal.remove();
      selectedCustomerId = customer.id;
      render();
      alert(`Customer ${customer.name} synced & Sales Booking ${bookingRef} created!`);
    });
  }

  function formatBytes(bytes) {
    const n = Number(bytes || 0);
    if (!n) return "0 KB";
    if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  async function saveSellerVaultDoc(file, docTypeMeta, seller) {
    if (!file || !file.size) return null;
    if (file.size > VAULT_FILE_MAX_SIZE) {
      throw new Error(`${docTypeMeta.label} exceeds 10 MB limit.`);
    }
    if (!isVaultFileTypeAllowed(file)) {
      throw new Error(`${docTypeMeta.label}: unsupported file format. Use PDF, PNG, JPG, WEBP, DOC/DOCX, XLS/XLSX or CAD.`);
    }
    const fileId = createId("VFILE");
    await saveVaultFile(fileId, file);
    try {
      const vaultDoc = storage.create("vault_documents", {
        name: `${seller.sellerName || "Seller"} - ${docTypeMeta.label} (${file.name})`,
        category: docTypeMeta.category || "Deed",
        project: seller.location || "Seller Listing Intake",
        fileId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
        version: 1,
        versions: [],
        accessRoles: [...new Set(["admin", "sales", "legal", "management", roleId].filter(Boolean))],
        uploadedBy: user?.id || "",
        uploadedByName: user?.name || roleId,
        is_deleted: false
      });
      return {
        vaultId: vaultDoc.id,
        fileId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
        uploadedAt: new Date().toISOString(),
        uploadedBy: user?.name || roleId
      };
    } catch (err) {
      await deleteVaultFile(fileId).catch(() => {});
      throw err;
    }
  }

  async function openOrDownloadSellerDoc(docMeta, forceDownload = false) {
    if (!docMeta?.fileId) {
      alert("File reference not found in Document Vault.");
      return;
    }
    const blob = await getVaultFile(docMeta.fileId);
    if (!blob) {
      alert("Uploaded file binary was not found in browser storage.");
      return;
    }
    const url = URL.createObjectURL(blob);
    if (forceDownload) {
      const a = document.createElement("a");
      a.href = url;
      a.download = docMeta.fileName || "seller-document";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } else {
      window.open(url, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
  }

  function summarizeUploadedDocs(uploadedDocs = {}) {
    const names = SELLER_DOC_TYPES
      .filter(dt => uploadedDocs?.[dt.key])
      .map(dt => `${dt.label}: ${uploadedDocs[dt.key].fileName}`);
    return names.length ? names.join("; ") : "";
  }

  function sendSellerToLegal(sellerId) {
    const sellers = readRecords("seller-intake");
    const seller = sellers.find(s => s.id === sellerId);
    if (!seller) return;

    const uploaded = seller.uploadedDocs || {};
    const checkList = ["Deed", "Mutation", "Tax receipt", "NID", "Power of Attorney (POA)", "Land map", "Khatian", "Other supporting document"];
    const legalDocs = checkList.map(name => {
      const matchType = SELLER_DOC_TYPES.find(dt => dt.legalCheck === name);
      const docMeta = matchType ? uploaded[matchType.key] : null;
      return {
        name,
        checked: Boolean(docMeta),
        reference: docMeta ? `Vault:${docMeta.vaultId} (${docMeta.fileName})` : ""
      };
    });

    const legalPropertyType = ["Land", "Apartment", "Commercial"].includes(seller.propertyType)
      ? seller.propertyType
      : "Land";

    const listings = readRaw(LEGAL_LISTINGS_KEY, []);
    let listing = listings.find(l => l.sellerIntakeId === seller.id || l.id === seller.legalListingId);
    if (!listing) {
      listing = {
        id: createId("LEG"),
        sellerIntakeId: seller.id,
        title: `${seller.propertyType} · ${seller.location} (${seller.sellerName})`,
        seller: seller.sellerName,
        phone: seller.phone,
        email: seller.email,
        propertyType: legalPropertyType,
        location: seller.location,
        price: Number(seller.askingPrice || 0),
        visibility: "Internal",
        documents: legalDocs,
        notes: seller.docsSummary || summarizeUploadedDocs(uploaded) || "Submitted via CRM Seller Listing Intake.",
        status: "Legal Review",
        riskFlag: false,
        createdAt: new Date().toISOString()
      };
      listings.unshift(listing);
    } else {
      listing.documents = legalDocs;
      listing.status = "Legal Review";
      listing.updatedAt = new Date().toISOString();
    }
    writeRaw(LEGAL_LISTINGS_KEY, listings);

    seller.legalListingId = listing.id;
    seller.status = "Under Review";
    seller.sentToLegalAt = new Date().toISOString();
    writeRecords("seller-intake", sellers);

    ensureCustomerFromLead({
      name: seller.sellerName,
      email: seller.email,
      phone: seller.phone,
      leadType: "Seller"
    });

    audit("handoff", "seller-intake", seller, `Sent seller listing "${seller.sellerName}" to Legal Verification.`);
    emitNotify({
      title: "Seller Listing Sent for Legal Verification",
      message: `${seller.sellerName} (${seller.propertyType} at ${seller.location}) requires Legal checklist verification.`,
      category: "task",
      role: "legal",
      type: "warning",
      targetModule: "legal-verification"
    });
    render();
  }

  function openSellerDocsModal(sellerId) {
    const sellers = readRecords("seller-intake");
    const seller = sellers.find(s => s.id === sellerId);
    if (!seller) return;
    const uploaded = seller.uploadedDocs || {};
    const legalListings = readRaw(LEGAL_LISTINGS_KEY, []);
    const hasLegal = legalListings.some(l => l.sellerIntakeId === seller.id || l.id === seller.legalListingId);

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" style="max-width:740px">
      <div class="erp-modal-head">
        <div>
          <h2>Seller Documents — ${escapeHTML(seller.sellerName)}</h2>
          <small style="color:var(--muted)">${escapeHTML(seller.propertyType)} · ${escapeHTML(seller.location)} · Stored in Document Vault</small>
        </div>
        <button type="button" data-close aria-label="Close">×</button>
      </div>
      <div class="crm-doc-grid">
        ${SELLER_DOC_TYPES.map(dt => {
          const doc = uploaded[dt.key];
          return `<div class="crm-doc-slot">
            <div class="crm-doc-slot-head">
              <strong>${escapeHTML(dt.label)}</strong>
              <span class="crm-badge ${doc ? "crm-doc-pill-ok" : "crm-doc-pill-miss"}">${doc ? "Uploaded" : "Missing"}</span>
            </div>
            ${doc ? `<small>${escapeHTML(doc.fileName)} · ${formatBytes(doc.fileSize)}<br>Uploaded ${formatDate(String(doc.uploadedAt || "").slice(0, 10))} by ${escapeHTML(doc.uploadedBy || "Staff")}</small>` : `<small>No ${escapeHTML(dt.label)} file uploaded yet.</small>`}
            ${can("edit") || can("create") ? `<input type="file" data-slot-upload="${escapeHTML(dt.key)}" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx">` : ""}
            ${doc ? `<div class="erp-row-actions">
              <button type="button" class="erp-btn erp-btn-small" data-slot-view="${escapeHTML(dt.key)}">View</button>
              <button type="button" class="erp-btn erp-btn-small" data-slot-dl="${escapeHTML(dt.key)}">Download</button>
              ${can("edit") ? `<button type="button" class="erp-btn erp-btn-small" data-slot-del="${escapeHTML(dt.key)}">Remove</button>` : ""}
            </div>` : ""}
          </div>`;
        }).join("")}
      </div>
      <div class="erp-modal-actions" style="margin-top:16px">
        <button type="button" class="erp-btn erp-btn-secondary" data-close>Close</button>
        ${can("edit") && !hasLegal ? `<button type="button" class="erp-btn erp-btn-primary" data-modal-send-legal="${escapeHTML(seller.id)}">Send to Legal Verification</button>` : ""}
      </div>
    </section>`;
    root.appendChild(modal);

    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelectorAll("[data-slot-upload]").forEach(input => {
      input.addEventListener("change", async () => {
        const file = input.files?.[0];
        const key = input.dataset.slotUpload;
        const meta = SELLER_DOC_TYPES.find(d => d.key === key);
        if (!file || !meta) return;
        try {
          const savedDoc = await saveSellerVaultDoc(file, meta, seller);
          const allSellers = readRecords("seller-intake");
          const target = allSellers.find(s => s.id === seller.id);
          if (!target) return;
          target.uploadedDocs = { ...(target.uploadedDocs || {}), [key]: savedDoc };
          target.docsSummary = summarizeUploadedDocs(target.uploadedDocs);
          target.updatedAt = new Date().toISOString();
          writeRecords("seller-intake", allSellers);
          audit("upload", "seller-intake", target, `Uploaded ${meta.label} (${file.name}) for seller ${target.sellerName}.`);
          modal.remove();
          openSellerDocsModal(seller.id);
          render();
        } catch (err) {
          alert(err.message || "Could not upload document.");
        }
      });
    });
    modal.querySelectorAll("[data-slot-view]").forEach(btn => btn.addEventListener("click", () => {
      const doc = uploaded[btn.dataset.slotView];
      if (doc) openOrDownloadSellerDoc(doc, false);
    }));
    modal.querySelectorAll("[data-slot-dl]").forEach(btn => btn.addEventListener("click", () => {
      const doc = uploaded[btn.dataset.slotDl];
      if (doc) openOrDownloadSellerDoc(doc, true);
    }));
    modal.querySelectorAll("[data-slot-del]").forEach(btn => btn.addEventListener("click", async () => {
      const key = btn.dataset.slotDel;
      const doc = uploaded[key];
      if (!doc) return;
      try {
        if (doc.vaultId) storage.delete?.("vault_documents", doc.vaultId);
        if (doc.fileId) await deleteVaultFile(doc.fileId);
      } catch (err) {
        console.warn("Vault cleanup note:", err);
      }
      const allSellers = readRecords("seller-intake");
      const target = allSellers.find(s => s.id === seller.id);
      if (target?.uploadedDocs) {
        delete target.uploadedDocs[key];
        target.docsSummary = summarizeUploadedDocs(target.uploadedDocs);
        writeRecords("seller-intake", allSellers);
      }
      modal.remove();
      openSellerDocsModal(seller.id);
      render();
    }));
    modal.querySelector("[data-modal-send-legal]")?.addEventListener("click", () => {
      modal.remove();
      sendSellerToLegal(seller.id);
    });
  }

  function openLeadDetailsModal(leadId) {
    const leads = readRecords("leads").map(normalizeLead);
    const lead = leads.find(l => l.id === leadId);
    if (!lead) return;
    const comms = readRecords("communications").filter(c => c.leadId === lead.id);
    const followups = readRecords("followups").filter(f => f.leadId === lead.id);
    const quotes = readRecords("quotes").filter(q => q.leadId === lead.id || q.customerName === lead.name);

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" style="max-width:780px">
      <div class="erp-modal-head">
        <div>
          <h2>${escapeHTML(lead.name)} <span class="crm-badge ${lead.leadType === "Seller" ? "crm-badge-seller" : "crm-badge-buyer"}">${escapeHTML(lead.leadType)}</span></h2>
          <small style="color:var(--muted)">${escapeHTML(lead.leadCode)} · Stage: ${escapeHTML(lead.stage)} · ${scorePillHTML(lead.id)}</small>
        </div>
        <button type="button" data-close aria-label="Close">×</button>
      </div>

      <div class="crm-detail-grid">
        <div class="crm-detail-box"><label>Contact</label><strong>${escapeHTML(lead.phone || "—")} · ${escapeHTML(lead.email || "—")}</strong></div>
        <div class="crm-detail-box"><label>Interest &amp; Budget</label><strong>${escapeHTML(lead.interestedIn || "—")} · ${money(lead.budget)}</strong></div>
        <div class="crm-detail-box"><label>Source &amp; Agent</label><strong>${escapeHTML(lead.source)} · Assigned: ${escapeHTML(lead.assignedAgent || "Unassigned")}</strong></div>
        <div class="crm-detail-box"><label>Next Follow-up &amp; Activity</label><strong>${lead.followup ? formatDate(lead.followup) : "Not scheduled"} · ${comms.length} logs · ${followups.length} tasks</strong></div>
      </div>

      ${lead.notes ? `<div class="crm-detail-box" style="margin-bottom:16px"><label>Notes / Requirements</label><p style="margin:0;font-size:13px">${escapeHTML(lead.notes)}</p></div>` : ""}

      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px">
        ${can("edit") ? `
          <select class="crm-filter-select" data-modal-stage aria-label="Move Stage">
            ${PIPELINE_STAGES.map(st => `<option value="${escapeHTML(st)}" ${lead.stage === st ? "selected" : ""}>Move to: ${escapeHTML(st)}</option>`).join("")}
          </select>
          <button type="button" class="erp-btn erp-btn-secondary" data-lead-followup>+ Schedule Follow-up</button>
          <button type="button" class="erp-btn erp-btn-secondary" data-lead-comm>+ Log Communication</button>
          <button type="button" class="erp-btn erp-btn-secondary" data-lead-quote>+ Create Quotation</button>
          <button type="button" class="erp-btn erp-btn-secondary" data-lead-visit>+ Schedule Visit</button>
          <button type="button" class="erp-btn erp-btn-secondary" data-lead-notes>+ Notes (${notesCountFor("leads", lead.id, lead.notes)})</button>
          <button type="button" class="erp-btn erp-btn-primary" data-lead-convert>Convert to Customer / Booking</button>
        ` : `<button type="button" class="erp-btn erp-btn-secondary" data-lead-notes>Notes (${notesCountFor("leads", lead.id, lead.notes)})</button>`}
      </div>

      <h3 style="font-size:13px;margin:0 0 8px">Stage History Timeline</h3>
      <div class="crm-timeline" style="margin-bottom:14px">
        ${(lead.stageHistory || []).slice().reverse().map(ev => `
          <div class="crm-timeline-item">
            <strong>Stage → ${escapeHTML(ev.stage)}</strong>
            <small>${formatDate(String(ev.at || "").slice(0, 10))} · by ${escapeHTML(ev.by || "System")}</small>
          </div>
        `).join("")}
      </div>

      ${quotes.length ? `<h3 style="font-size:13px;margin:12px 0 8px">Linked Quotations (${quotes.length})</h3>
      <div class="hrms-upcoming">${quotes.map(q => `<div class="crm-timeline-item"><strong>${escapeHTML(q.quoteNo)} · ${escapeHTML(q.project)} (${escapeHTML(q.unit)})</strong><small>${money(q.finalPrice)} (${q.discountPct}% discount) · Status: ${escapeHTML(q.status)}</small></div>`).join("")}</div>` : ""}
    </section>`;
    root.appendChild(modal);

    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-modal-stage]")?.addEventListener("change", event => {
      modal.remove();
      moveLeadStage(lead.id, event.target.value);
    });
    modal.querySelector("[data-lead-followup]")?.addEventListener("click", () => { modal.remove(); openFollowupModal(lead); });
    modal.querySelector("[data-lead-comm]")?.addEventListener("click", () => { modal.remove(); openCommunicationModal(lead); });
    modal.querySelector("[data-lead-quote]")?.addEventListener("click", () => { modal.remove(); openQuotationModal(lead); });
    modal.querySelector("[data-lead-visit]")?.addEventListener("click", () => { modal.remove(); openVisitModalForLead(lead); });
    modal.querySelector("[data-lead-notes]")?.addEventListener("click", () => { modal.remove(); openNotesModal("leads", lead.id, lead.name); });
    modal.querySelector("[data-lead-convert]")?.addEventListener("click", () => { modal.remove(); openConvertToBookingModal(lead); });
  }

  function openFollowupModal(preLead = null) {
    const leads = readRecords("leads").map(normalizeLead);
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true">
      <div class="erp-modal-head"><h2>Schedule Follow-up</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-fup-form><div class="erp-form-grid">
        <label class="erp-field"><span>Lead *</span><select name="leadId" required>
          ${leads.map(l => `<option value="${escapeHTML(l.id)}" ${preLead?.id === l.id ? "selected" : ""}>${escapeHTML(l.name)} (${escapeHTML(l.phone)})</option>`).join("")}
        </select></label>
        ${renderField(["type", "Follow-up Type", "select:Call|Meeting|WhatsApp|Email|Site Visit", true], "Call")}
        ${renderField(["dueDate", "Due Date", "date", true], todayISO())}
        ${renderField(["priority", "Priority", "select:High|Medium|Low", true], "High")}
        ${renderField(["agent", "Assigned Agent", "text", true], preLead?.assignedAgent || user?.name || "Samiul Hasan", getAgentOptions())}
        ${renderField(["notes", "Action Notes", "textarea", true], "")}
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Save Follow-up</button></div></form>
    </section>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-fup-form]").addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(event.currentTarget));
      const lead = leads.find(l => l.id === fd.leadId);
      const record = {
        id: createId("FUP"),
        leadId: fd.leadId,
        leadName: lead?.name || "Lead",
        type: fd.type,
        dueDate: fd.dueDate,
        priority: fd.priority,
        agent: fd.agent,
        notes: fd.notes,
        status: "Scheduled",
        createdAt: new Date().toISOString()
      };
      const fups = readRecords("followups");
      fups.unshift(record);
      writeRecords("followups", fups);
      if (lead) {
        lead.followup = fd.dueDate;
        writeRecords("leads", leads);
        syncLeadAndPipeline(lead);
      }
      audit("create", "followups", record, `Scheduled ${fd.type} follow-up with ${record.leadName} on ${fd.dueDate}.`);
      emitNotify({
        title: "Follow-up Deadline Scheduled",
        message: `${fd.type} follow-up with ${record.leadName} due ${formatDate(fd.dueDate)} (${fd.priority} priority).`,
        category: "deadline",
        role: "sales",
        targetModule: "followups"
      });
      modal.remove();
      render();
    });
  }

  function openCommunicationModal(preLead = null) {
    const leads = readRecords("leads").map(normalizeLead);
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true">
      <div class="erp-modal-head"><h2>Log Communication</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-comm-form><div class="erp-form-grid">
        <label class="erp-field"><span>Lead / Customer *</span><select name="leadId" required>
          ${leads.map(l => `<option value="${escapeHTML(l.id)}" ${preLead?.id === l.id ? "selected" : ""}>${escapeHTML(l.name)} (${escapeHTML(l.leadCode)})</option>`).join("")}
        </select></label>
        ${renderField(["type", "Channel", "select:Phone Call|Email|WhatsApp|Meeting|Site Visit", true], "Phone Call")}
        ${renderField(["date", "Date", "date", true], todayISO())}
        ${renderField(["agent", "Logged By", "text", true], user?.name || preLead?.assignedAgent || "Samiul Hasan", getAgentOptions())}
        ${renderField(["outcome", "Outcome", "select:Interested|Follow-up Required|Completed|Not Reachable|Not Interested", true], "Interested")}
        ${renderField(["summary", "Discussion Summary", "textarea", true], "")}
        ${renderField(["notes", "Internal Notes", "textarea", false], "")}
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Log Interaction</button></div></form>
    </section>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-comm-form]").addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(event.currentTarget));
      const lead = leads.find(l => l.id === fd.leadId);
      const record = {
        id: createId("COM"),
        leadId: fd.leadId,
        leadName: lead?.name || "Lead",
        type: fd.type,
        date: fd.date,
        agent: fd.agent,
        outcome: fd.outcome,
        summary: fd.summary,
        notes: fd.notes || "",
        createdAt: new Date().toISOString()
      };
      const comms = readRecords("communications");
      comms.unshift(record);
      writeRecords("communications", comms);
      if (lead && lead.stage === "New") {
        lead.stage = "Contacted";
        lead.status = "Contacted";
        lead.stageHistory = [...(lead.stageHistory || []), { stage: "Contacted", at: new Date().toISOString(), by: fd.agent }];
        writeRecords("leads", leads);
        syncLeadAndPipeline(lead);
      }
      audit("create", "communications", record, `Logged ${fd.type} with ${record.leadName}: ${fd.outcome}.`);
      modal.remove();
      render();
    });
  }

  function openQuotationModal(preLead = null) {
    const leads = readRecords("leads").filter(l => (l.leadType || "Buyer") === "Buyer");
    const defaultLead = preLead || leads[0];
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true">
      <div class="erp-modal-head"><h2>Create Quotation &amp; Offer</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-quote-form>
        <div class="erp-form-grid">
          <label class="erp-field"><span>Buyer Lead *</span><select name="leadId" required>
            ${leads.map(l => `<option value="${escapeHTML(l.id)}" ${defaultLead?.id === l.id ? "selected" : ""}>${escapeHTML(l.name)} — Budget ${money(l.budget)}</option>`).join("")}
          </select></label>
          ${renderField(["project", "Project", "text", true], defaultLead?.interestedIn || getProjectOptions()[0], getProjectOptions())}
          ${renderField(["unit", "Unit / Apartment No", "text", true], "Apt 6A (1,650 sqft)")}
          ${renderField(["basePrice", "Base Price (BDT)", "number", true], defaultLead?.budget || 12000000)}
          ${renderField(["discountPct", "Discount (%)", "number", true], 2)}
          ${renderField(["bookingAmount", "Booking Money (BDT)", "number", true], 500000)}
          ${renderField(["validUntil", "Valid Until", "date", true], todayISO())}
          ${renderField(["notes", "Offer Notes & Terms", "textarea", false], "")}
        </div>
        <div class="crm-quote-summary" data-quote-calc>
          <div><span>Net Final Price</span><strong data-calc-net>${money(defaultLead?.budget || 12000000)}</strong></div>
          <div><span>Discount Amount</span><strong data-calc-disc>৳0</strong></div>
          <div><span>Approval Rule</span><strong data-calc-rule>Standard (&lt;=5%)</strong></div>
        </div>
        <div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Generate Quotation</button></div>
      </form>
    </section>`;
    root.appendChild(modal);
    const form = modal.querySelector("[data-quote-form]");
    const updateCalc = () => {
      const base = Number(form.querySelector('[name="basePrice"]').value || 0);
      const disc = Math.max(0, Math.min(50, Number(form.querySelector('[name="discountPct"]').value || 0)));
      const discAmt = Math.round((base * disc) / 100);
      const net = Math.max(0, base - discAmt);
      form.querySelector("[data-calc-net]").textContent = money(net);
      form.querySelector("[data-calc-disc]").textContent = `${money(discAmt)} (${disc}%)`;
      form.querySelector("[data-calc-rule]").textContent = disc > 5 ? "Requires Management Approval (>5%)" : "Standard (Sales Approved)";
    };
    form.querySelector('[name="basePrice"]').addEventListener("input", updateCalc);
    form.querySelector('[name="discountPct"]').addEventListener("input", updateCalc);
    updateCalc();

    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      const base = Number(fd.basePrice || 0);
      const disc = Number(fd.discountPct || 0);
      const finalPrice = Math.max(0, Math.round(base * (1 - disc / 100)));
      const lead = leads.find(l => l.id === fd.leadId);
      const quotes = readRecords("quotes");
      const version = quotes.filter(q => q.leadId === fd.leadId).length + 1;
      const needsApproval = disc > 5;
      const quote = {
        id: createId("QT"),
        quoteNo: `QT-${new Date().getFullYear()}-${String(101 + quotes.length)}`,
        leadId: fd.leadId,
        customerName: lead?.name || "Buyer",
        project: fd.project,
        unit: fd.unit,
        basePrice: base,
        discountPct: disc,
        finalPrice,
        bookingAmount: Number(fd.bookingAmount || 0),
        validUntil: fd.validUntil,
        notes: fd.notes || "",
        version,
        status: needsApproval ? "Approval Pending" : "Approved",
        createdAt: new Date().toISOString()
      };
      quotes.unshift(quote);
      writeRecords("quotes", quotes);
      audit("create", "quotes", quote, `Created ${quote.quoteNo} (${disc}% discount) for ${quote.customerName}.`);
      if (needsApproval) {
        emitNotify({
          title: "Quotation Discount Approval Needed",
          message: `${quote.quoteNo} for ${quote.customerName} proposes ${disc}% discount (${money(finalPrice)}) and requires management approval.`,
          category: "approval",
          role: "management",
          type: "warning",
          targetModule: "quotations"
        });
      }
      modal.remove();
      render();
    });
  }

  function openVisitModalForLead(lead) {
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true">
      <div class="erp-modal-head"><h2>Schedule Site Visit — ${escapeHTML(lead.name)}</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-visit-form><div class="erp-form-grid">
        ${renderField(["property", "Property / Project", "text", true], lead.interestedIn || getProjectOptions()[0], getProjectOptions())}
        ${renderField(["scheduledAt", "Visit Date", "date", true], todayISO())}
        ${renderField(["visitTime", "Time", "time", false], "11:00")}
        ${renderField(["agent", "Assigned Agent", "text", true], lead.assignedAgent || user?.name || "Samiul Hasan", getAgentOptions())}
        ${renderField(["feedback", "Preparation / Client Preferences", "textarea", false], "")}
        ${renderField(["notes", "Notes", "textarea", false], "")}
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Schedule Site Visit</button></div></form>
    </section>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-visit-form]").addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(event.currentTarget));
      const visits = readRecords("visits");
      const visit = {
        id: createId("VST"),
        leadId: lead.id,
        lead: lead.name,
        property: fd.property,
        scheduledAt: fd.scheduledAt,
        visitTime: fd.visitTime || "11:00",
        agent: fd.agent,
        feedback: fd.feedback,
        notes: fd.notes || "",
        status: "Scheduled",
        createdAt: new Date().toISOString()
      };
      visits.unshift(visit);
      writeRecords("visits", visits);
      audit("create", "site_visits", visit, `Scheduled site visit for ${lead.name} at ${fd.property}.`);
      emitNotify({
        title: "Site Visit Scheduled",
        message: `${lead.name} visiting ${fd.property} on ${formatDate(fd.scheduledAt)} (${fd.agent}).`,
        category: "deadline",
        role: "sales",
        targetModule: "visits"
      });
      modal.remove();
      render();
    });
  }

  function openLeadScoreModal(lead) {
    const scoresMap = readRaw(`${PREFIX}lead_scores`, {});
    const existing = scoresMap[lead.id] || { budgetFit: 65, locationMatch: 70, urgency: 60 };
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true">
      <div class="erp-modal-head"><h2>Lead Score Assessment — ${escapeHTML(lead.name)}</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-score-form><div class="erp-form-grid">
        ${renderField(["budgetFit", "Budget Fit (0-100, Weight 30%)", "number", true], existing.budgetFit)}
        ${renderField(["locationMatch", "Location Match (0-100, Weight 25%)", "number", true], existing.locationMatch)}
        ${renderField(["urgency", "Purchase Urgency (0-100, Weight 25%)", "number", true], existing.urgency)}
      </div>
      <p style="font-size:12px;color:var(--muted);margin:10px 0">Remaining 20% score is computed automatically from logged communications and completed follow-ups.</p>
      <div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Save Score Profile</button></div></form>
    </section>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-score-form]").addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(event.currentTarget));
      scoresMap[lead.id] = {
        budgetFit: Math.max(0, Math.min(100, Number(fd.budgetFit || 0))),
        locationMatch: Math.max(0, Math.min(100, Number(fd.locationMatch || 0))),
        urgency: Math.max(0, Math.min(100, Number(fd.urgency || 0)))
      };
      writeRaw(`${PREFIX}lead_scores`, scoresMap);
      modal.remove();
      render();
    });
  }

  function openForm(record = null) {
    if (!can(record ? "edit" : "create")) return;
    const editingRecord = record && area === "leads" ? normalizeLead(record) : record;

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    const agents = getAgentOptions();
    const projects = getProjectOptions();

    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" aria-labelledby="crm-form-title">
      <div class="erp-modal-head">
        <h2 id="crm-form-title">${editingRecord ? "Edit" : "Add"} ${escapeHTML(config.title)} record</h2>
        <button type="button" data-close aria-label="Close">×</button>
      </div>
      <div data-dup-warning></div>
      <form data-form>
        <div class="erp-form-grid">${config.fields.map(field => {
          const [fname] = field;
          let dl = null;
          if (["assignedAgent", "owner", "agent"].includes(fname)) dl = agents;
          if (["interestedIn", "property"].includes(fname)) dl = projects;
          const val = editingRecord?.[fname] ?? (fname === "leadCode" && !editingRecord ? `LEAD-${Date.now().toString().slice(-4)}` : "");
          return renderField(field, val, dl);
        }).join("")}</div>
        ${area === "seller-intake" ? `
          <div class="crm-doc-section">
            <h3>Seller Property Documents (Deed, Khatian, Namjari, Land Tax Receipt)</h3>
            <div class="crm-doc-grid">
              ${SELLER_DOC_TYPES.map(dt => {
                const existingDoc = editingRecord?.uploadedDocs?.[dt.key];
                return `<div class="crm-doc-slot">
                  <div class="crm-doc-slot-head">
                    <strong>${escapeHTML(dt.label)}</strong>
                    <span class="crm-badge ${existingDoc ? "crm-doc-pill-ok" : "crm-doc-pill-miss"}">${existingDoc ? "Uploaded" : "Optional"}</span>
                  </div>
                  ${existingDoc ? `<small>Current: ${escapeHTML(existingDoc.fileName)} (${formatBytes(existingDoc.fileSize)})</small>` : "<small>Upload PDF or image (max 10 MB)</small>"}
                  <input type="file" name="doc_${escapeHTML(dt.key)}" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx">
                </div>`;
              }).join("")}
            </div>
          </div>
        ` : ""}
        <div class="erp-modal-actions">
          <button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button>
          <button type="submit" class="erp-btn erp-btn-primary">Save record</button>
        </div>
      </form>
    </section>`;
    root.appendChild(modal);

    const form = modal.querySelector("[data-form]");
    const warnBox = modal.querySelector("[data-dup-warning]");
    if (area === "leads") {
      const checkDuplicate = () => {
        const phoneVal = (form.querySelector('[name="phone"]')?.value || "").replace(/\D/g, "");
        const emailVal = (form.querySelector('[name="email"]')?.value || "").trim().toLowerCase();
        const others = readRecords("leads").filter(l => !editingRecord || l.id !== editingRecord.id);
        const dup = others.find(l =>
          (phoneVal.length >= 6 && String(l.phone || "").replace(/\D/g, "") === phoneVal) ||
          (emailVal && String(l.email || "").toLowerCase() === emailVal)
        );
        warnBox.innerHTML = dup
          ? `<div class="crm-warn-banner">Possible duplicate lead detected: <strong>${escapeHTML(dup.name)}</strong> (${escapeHTML(dup.phone)} / ${escapeHTML(dup.email)}).</div>`
          : "";
      };
      form.querySelector('[name="phone"]')?.addEventListener("input", checkDuplicate);
      form.querySelector('[name="email"]')?.addEventListener("input", checkDuplicate);
    }

    modal.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => modal.remove()));
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const values = {};
      formData.forEach((v, k) => {
        if (!(v instanceof File)) values[k] = v;
      });
      const records = readRecords(area);

      let saved;
      if (area === "leads") {
        const nextStage = values.stage || "New";
        values.status = nextStage === "Lost" ? "Unqualified"
          : ["Qualified", "Viewing", "Negotiation", "Won"].includes(nextStage) ? "Qualified"
          : nextStage === "Contacted" ? "Contacted" : "New";
      }

      let uploadedDocs = editingRecord?.uploadedDocs ? { ...editingRecord.uploadedDocs } : {};
      if (area === "seller-intake") {
        try {
          for (const dt of SELLER_DOC_TYPES) {
            const file = formData.get(`doc_${dt.key}`);
            if (file instanceof File && file.size > 0) {
              uploadedDocs[dt.key] = await saveSellerVaultDoc(file, dt, values);
            }
          }
          values.uploadedDocs = uploadedDocs;
          if (!String(values.docsSummary || "").trim() || Object.keys(uploadedDocs).length) {
            const autoSummary = summarizeUploadedDocs(uploadedDocs);
            if (autoSummary) values.docsSummary = autoSummary;
          }
        } catch (err) {
          alert(err.message || "Could not upload seller document.");
          return;
        }
      }

      if (editingRecord) {
        const index = records.findIndex(item => item.id === editingRecord.id);
        if (index < 0) return;
        const prevStage = records[index].stage;
        const stageHistory = Array.isArray(records[index].stageHistory) ? [...records[index].stageHistory] : [];
        if (area === "leads" && values.stage && prevStage !== values.stage) {
          stageHistory.push({ stage: values.stage, at: new Date().toISOString(), by: user?.name || roleId });
        }
        records[index] = { ...records[index], ...values, ...(area === "leads" ? { stageHistory } : {}), updatedAt: new Date().toISOString() };
        saved = records[index];
      } else {
        saved = {
          id: createId(),
          ...values,
          ...(area === "leads" ? { stageHistory: [{ stage: values.stage || "New", at: new Date().toISOString(), by: user?.name || roleId }] } : {}),
          createdAt: new Date().toISOString()
        };
        records.unshift(saved);
      }

      writeRecords(area, records);
      if (area === "leads") {
        syncLeadAndPipeline(saved);
        if (!editingRecord && saved.assignedAgent) {
          emitNotify({
            title: "New Lead Assigned",
            message: `${saved.name} (${saved.leadType || "Buyer"}) assigned to ${saved.assignedAgent}.`,
            category: "task",
            role: "sales",
            targetModule: "leads"
          });
        }
      }
      if (area === "seller-intake" && saved.status === "Under Review" && !saved.legalListingId) {
        sendSellerToLegal(saved.id);
      }
      audit(record ? "update" : "create", config.key, saved);
      modal.remove();
      modal = null;
      render();
    });
  }

  /* ---------- SUB-TAB RENDERERS ---------- */

  function renderFollowupsPanel() {
    const fups = readRecords("followups").filter(f => JSON.stringify(f).toLowerCase().includes(query.toLowerCase()));
    const today = todayISO();
    const total = fups.length || 1;
    const completed = fups.filter(f => f.status === "Completed").length;
    const overdue = fups.filter(f => f.status !== "Completed" && f.dueDate && f.dueDate < today).length;
    const dueToday = fups.filter(f => f.status !== "Completed" && f.dueDate === today).length;
    const slaPct = Math.round(((total - overdue) / total) * 100);

    return `<div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Overdue Tasks</span><strong>${overdue}</strong></article>
        <article class="erp-stat-card"><span>Due Today</span><strong>${dueToday}</strong></article>
        <article class="erp-stat-card"><span>Completed</span><strong>${completed}</strong></article>
        <article class="erp-stat-card"><span>SLA On-Time Rate</span><strong>${slaPct}%</strong></article>
      </div>
      <div class="erp-card">
        <div class="erp-card-header">
          <div><h2>Follow-up Schedule &amp; SLA</h2><p>Linked to active leads. Completing a follow-up logs a communication automatically.</p></div>
          <div class="crm-filter-bar">
            ${can("create") ? '<button class="erp-btn erp-btn-primary" data-open-followup>+ Schedule Follow-up</button>' : ""}
            <input class="erp-search" data-search placeholder="Search follow-ups..." value="${escapeHTML(query)}">
          </div>
        </div>
        <div class="crm-sla-track"><div class="crm-sla-fill" style="width:${slaPct}%"></div></div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Lead</th><th>Type</th><th>Due Date</th><th>Priority</th><th>Agent</th><th>Notes</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          ${fups.length ? fups.map(f => {
            const isOverdue = f.status !== "Completed" && f.dueDate < today;
            const st = isOverdue ? "Overdue" : f.status;
            return `<tr>
              <td><strong>${escapeHTML(f.leadName)}</strong></td>
              <td>${escapeHTML(f.type)}</td>
              <td>${formatDate(f.dueDate)}</td>
              <td>${escapeHTML(f.priority)}</td>
              <td>${escapeHTML(f.agent)}</td>
              <td>${escapeHTML(f.notes)}</td>
              <td><span class="erp-status">${escapeHTML(st)}</span></td>
              <td class="erp-row-actions">
                ${f.status !== "Completed" && can("edit") ? `<button class="erp-btn erp-btn-small" data-complete-fup="${escapeHTML(f.id)}">Mark Completed</button>` : escapeHTML(f.outcome || "Done")}
                ${notesBtnHTML("followups", f.id, `${f.leadName} (${f.type})`, f.notes)}
              </td>
            </tr>`;
          }).join("") : '<tr><td colspan="8" class="erp-empty">No follow-ups scheduled.</td></tr>'}
        </tbody></table></div>
      </div>`;
  }

  function renderCommunicationsPanel() {
    let comms = readRecords("communications").filter(c => JSON.stringify(c).toLowerCase().includes(query.toLowerCase()));
    if (commTypeFilter !== "All") comms = comms.filter(c => c.type === commTypeFilter);

    return `<div class="erp-card">
      <div class="erp-card-header">
        <div><h2>Communication Log</h2><p>Calls, WhatsApp, emails, meetings &amp; site visit notes linked to Lead Score.</p></div>
        <div class="crm-filter-bar">
          <select class="crm-filter-select" data-comm-type>
            ${["All", "Phone Call", "Email", "WhatsApp", "Meeting", "Site Visit"].map(t => `<option value="${escapeHTML(t)}" ${commTypeFilter === t ? "selected" : ""}>${t === "All" ? "All Channels" : t}</option>`).join("")}
          </select>
          ${can("create") ? '<button class="erp-btn erp-btn-primary" data-open-comm>+ Log Communication</button>' : ""}
          <input class="erp-search" data-search placeholder="Search logs..." value="${escapeHTML(query)}">
        </div>
      </div>
      <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Date</th><th>Lead</th><th>Channel</th><th>Agent</th><th>Outcome</th><th>Summary</th><th>Notes</th></tr></thead><tbody>
        ${comms.length ? comms.map(c => `<tr>
          <td>${formatDate(c.date)}</td>
          <td><strong>${escapeHTML(c.leadName)}</strong></td>
          <td><span class="crm-badge">${escapeHTML(c.type)}</span></td>
          <td>${escapeHTML(c.agent)}</td>
          <td><span class="erp-status">${escapeHTML(c.outcome)}</span></td>
          <td>${escapeHTML(c.summary)}</td>
          <td class="erp-row-actions">${notesBtnHTML("communication-log", c.id, `${c.leadName} — ${c.type}`, c.notes)}</td>
        </tr>`).join("") : '<tr><td colspan="7" class="erp-empty">No communication entries logged yet.</td></tr>'}
      </tbody></table></div>
    </div>`;
  }

  function renderLeadScoringPanel() {
    const leads = readRecords("leads").map(normalizeLead).filter(l => JSON.stringify(l).toLowerCase().includes(query.toLowerCase()));
    const scored = leads.map(l => ({ lead: l, score: calculateLeadScore(l.id) }));
    const hotCount = scored.filter(x => x.score && x.score.total >= 75).length;
    const warmCount = scored.filter(x => x.score && x.score.total >= 45 && x.score.total < 75).length;

    return `<div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Total Evaluated Leads</span><strong>${leads.length}</strong></article>
        <article class="erp-stat-card"><span>Hot Priority (&ge;75)</span><strong>${hotCount}</strong></article>
        <article class="erp-stat-card"><span>Warm Priority (45-74)</span><strong>${warmCount}</strong></article>
      </div>
      <div class="erp-card">
        <div class="erp-card-header"><div><h2>Lead Scoring Matrix</h2><p>Weighted calculation: Budget Fit (30%) + Location (25%) + Urgency (25%) + Live Interactions (20%).</p></div><input class="erp-search" data-search placeholder="Search leads..." value="${escapeHTML(query)}"></div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Lead</th><th>Type</th><th>Stage</th><th>Budget</th><th>Score</th><th>Breakdown</th><th>Actions</th></tr></thead><tbody>
          ${scored.length ? scored.map(({ lead, score }) => `<tr>
            <td><strong>${escapeHTML(lead.name)}</strong><br><small style="color:var(--muted)">${escapeHTML(lead.phone)}</small></td>
            <td>${escapeHTML(lead.leadType)}</td>
            <td><span class="erp-status">${escapeHTML(lead.stage)}</span></td>
            <td>${money(lead.budget)}</td>
            <td>${scorePillHTML(lead.id)}</td>
            <td>${score ? `<small>B:${score.breakdown.budgetFit} · L:${score.breakdown.locationMatch} · U:${score.breakdown.urgency} · I:${score.breakdown.interactionScore}</small>` : "<small>Not assessed</small>"}</td>
            <td class="erp-row-actions">
              ${can("edit") ? `<button class="erp-btn erp-btn-small" data-score-lead="${escapeHTML(lead.id)}">Rate Lead</button>` : ""}
              ${notesBtnHTML("leads", lead.id, lead.name, lead.notes)}
            </td>
          </tr>`).join("") : '<tr><td colspan="7" class="erp-empty">No leads found.</td></tr>'}
        </tbody></table></div>
      </div>`;
  }

  function renderQuotationsPanel() {
    const quotes = readRecords("quotes").filter(q => JSON.stringify(q).toLowerCase().includes(query.toLowerCase()));
    const canApproveQuote = permissions.can(roleId, "quotations", "approve") || permissions.can(roleId, "leads", "approve");
    return `<div class="erp-card">
      <div class="erp-card-header">
        <div><h2>Quotations &amp; Offers</h2><p>Discounts &gt;5% require Management approval before sending to the customer.</p></div>
        <div class="crm-filter-bar">
          ${can("create") ? '<button class="erp-btn erp-btn-primary" data-open-quote>+ Create Quotation</button>' : ""}
          <input class="erp-search" data-search placeholder="Search quotations..." value="${escapeHTML(query)}">
        </div>
      </div>
      <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Quote #</th><th>Buyer</th><th>Project &amp; Unit</th><th>Base Price</th><th>Discount</th><th>Net Price</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${quotes.length ? quotes.map(q => `<tr>
          <td><strong>${escapeHTML(q.quoteNo)}</strong> (v${Number(q.version || 1)})</td>
          <td>${escapeHTML(q.customerName)}</td>
          <td>${escapeHTML(q.project)}<br><small style="color:var(--muted)">${escapeHTML(q.unit)}</small></td>
          <td>${money(q.basePrice)}</td>
          <td>${escapeHTML(q.discountPct)}%</td>
          <td><strong>${money(q.finalPrice)}</strong></td>
          <td><span class="erp-status">${escapeHTML(q.status)}</span></td>
          <td class="erp-row-actions">
            ${q.status === "Approval Pending" && canApproveQuote ? `<button class="erp-btn erp-btn-small" data-quote-action="Approved" data-id="${escapeHTML(q.id)}">Approve</button>` : ""}
            ${q.status === "Approved" && can("edit") ? `<button class="erp-btn erp-btn-small" data-quote-action="Sent" data-id="${escapeHTML(q.id)}">Send Quote</button>` : ""}
            ${q.status === "Sent" && can("edit") ? `<button class="erp-btn erp-btn-small" data-quote-convert="${escapeHTML(q.id)}">Accept → Booking</button>` : ""}
            ${q.bookingRef ? `<small>Booking: ${escapeHTML(q.bookingRef)}</small>` : ""}
            ${notesBtnHTML("quotations", q.id, `${q.quoteNo} — ${q.customerName}`, q.notes)}
          </td>
        </tr>`).join("") : '<tr><td colspan="8" class="erp-empty">No quotations generated yet.</td></tr>'}
      </tbody></table></div>
    </div>`;
  }

  function renderPipelineKanban(items, isLeadMode = false) {
    return `<div class="crm-kanban-grid">
      ${PIPELINE_STAGES.map(stage => {
        const cards = items.filter(item => (isLeadMode ? item.stage : item.status) === stage);
        const totalVal = cards.reduce((sum, item) => sum + Number(item.budget || item.value || 0), 0);
        const nextIdx = PIPELINE_STAGES.indexOf(stage) + 1;
        const nextStage = nextIdx < PIPELINE_STAGES.length - 1 ? PIPELINE_STAGES[nextIdx] : null;
        return `<section class="crm-kanban-col">
          <div class="crm-kanban-col-head">
            <div><strong>${escapeHTML(stage)}</strong><div style="font-size:11px;color:var(--muted)">${money(totalVal)}</div></div>
            <span>${cards.length}</span>
          </div>
          ${cards.length ? cards.map(card => {
            const title = card.name || card.lead;
            const sub = card.interestedIn || card.property || "—";
            const owner = card.assignedAgent || card.owner || "Unassigned";
            const val = Number(card.budget || card.value || 0);
            const cid = card.leadId || card.id;
            const noteEntity = card.leadId || isLeadMode ? "leads" : "lead-pipeline";
            return `<article class="crm-kanban-card">
              <div style="display:flex;justify-content:space-between;gap:6px;align-items:center">
                <strong>${escapeHTML(title)}</strong>
                ${card.leadType ? `<span class="crm-badge ${card.leadType === "Seller" ? "crm-badge-seller" : "crm-badge-buyer"}">${escapeHTML(card.leadType)}</span>` : ""}
              </div>
              <small>${escapeHTML(sub)}</small>
              <small>Agent: ${escapeHTML(owner)} · ${money(val)}</small>
              ${scorePillHTML(cid)}
              <div class="crm-kanban-card-actions">
                ${can("edit") && nextStage ? `<button class="erp-btn erp-btn-small" data-pipe-move="${escapeHTML(cid)}" data-next-stage="${escapeHTML(nextStage)}">→ ${escapeHTML(nextStage)}</button>` : ""}
                ${can("edit") ? `<button class="erp-btn erp-btn-small" data-pipe-book="${escapeHTML(card.id)}">Convert → Booking</button>` : ""}
                ${notesBtnHTML(noteEntity, cid, title, card.notes)}
                ${isLeadMode ? `<button class="erp-btn erp-btn-small" data-view-lead="${escapeHTML(card.id)}">Details</button>` : ""}
              </div>
            </article>`;
          }).join("") : '<small style="color:var(--muted);padding:6px 0">No items in this stage.</small>'}
        </section>`;
      }).join("")}
    </div>`;
  }

  function renderCustomer360() {
    const customers = readRecords("customers").filter(c =>
      JSON.stringify(c).toLowerCase().includes(query.toLowerCase()) &&
      (filterStatus === "All" || c.status === filterStatus)
    );
    const activeCust = customers.find(c => c.id === selectedCustomerId) || customers[0] || null;
    if (activeCust) selectedCustomerId = activeCust.id;

    const bookings = readRaw(SALES_BOOKINGS_KEY, []);
    const payments = readRecords("payments");
    const tickets = readRecords("tickets");
    const quotes = readRecords("quotes");
    const comms = readRecords("communications");
    const visits = readRecords("visits");

    const matchName = item => activeCust && (
      String(item.customer || item.customerName || item.lead || item.leadName || "").toLowerCase() === activeCust.name.toLowerCase()
    );
    const custBookings = bookings.filter(matchName);
    const custPayments = payments.filter(matchName);
    const custTickets = tickets.filter(matchName);
    const custQuotes = quotes.filter(matchName);
    const custComms = comms.filter(matchName);
    const custVisits = visits.filter(matchName);

    const paidTotal = custPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const openTickets = custTickets.filter(t => t.status !== "Resolved").length;

    let tabBody = '<div class="erp-empty">Select a customer to view their 360° profile.</div>';
    if (activeCust) {
      if (customerSubTab === "overview") {
        tabBody = `<div class="crm-profile-grid">
          <div class="crm-profile-item"><span>Full Name</span><strong>${escapeHTML(activeCust.name)}</strong></div>
          <div class="crm-profile-item"><span>Customer Type</span><strong>${escapeHTML(activeCust.customerType)}</strong></div>
          <div class="crm-profile-item"><span>Status</span><strong>${escapeHTML(activeCust.status)}</strong></div>
          <div class="crm-profile-item"><span>Phone</span><strong>${escapeHTML(activeCust.phone)}</strong></div>
          <div class="crm-profile-item"><span>Email</span><strong>${escapeHTML(activeCust.email)}</strong></div>
          <div class="crm-profile-item"><span>Preferred Contact</span><strong>${escapeHTML(activeCust.preferredContact || "Phone")}</strong></div>
          <div class="crm-profile-item"><span>NID / Passport</span><strong>${escapeHTML(activeCust.nid || "—")}</strong></div>
          <div class="crm-profile-item"><span>Address</span><strong>${escapeHTML(activeCust.address || "—")}</strong></div>
        </div>
        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
          ${can("edit") ? `<button class="erp-btn erp-btn-secondary" data-edit="${escapeHTML(activeCust.id)}">Edit Profile</button>` : ""}
          ${can("create") ? `<button class="erp-btn erp-btn-primary" data-cust-book="${escapeHTML(activeCust.id)}">+ Create Booking</button>` : ""}
        </div>`;
      } else if (customerSubTab === "bookings") {
        tabBody = `<div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center">
          <strong>Property Bookings (${custBookings.length})</strong>
          ${can("create") ? `<button class="erp-btn erp-btn-primary" data-cust-book="${escapeHTML(activeCust.id)}">+ New Booking</button>` : ""}
        </div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Ref</th><th>Project</th><th>Unit</th><th>Price</th><th>Date</th><th>Status</th></tr></thead><tbody>
          ${custBookings.length ? custBookings.map(b => `<tr><td><strong>${escapeHTML(b.bookingRef)}</strong></td><td>${escapeHTML(b.project)}</td><td>${escapeHTML(b.unit)}</td><td>${money(b.price)}</td><td>${formatDate(b.bookingDate)}</td><td><span class="erp-status">${escapeHTML(b.status)}</span></td></tr>`).join("") : '<tr><td colspan="6" class="erp-empty">No bookings linked yet.</td></tr>'}
        </tbody></table></div>`;
      } else if (customerSubTab === "payments") {
        tabBody = `<div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center">
          <strong>Payment History (${money(paidTotal)} collected)</strong>
          ${can("create") ? `<button class="erp-btn erp-btn-primary" data-add-payment="${escapeHTML(activeCust.id)}">+ Record Payment</button>` : ""}
        </div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Ref</th><th>Project</th><th>Amount</th><th>Method</th><th>Date</th><th>Status</th></tr></thead><tbody>
          ${custPayments.length ? custPayments.map(p => `<tr><td>${escapeHTML(p.paymentRef)}</td><td>${escapeHTML(p.project)}</td><td><strong>${money(p.amount)}</strong></td><td>${escapeHTML(p.method)}</td><td>${formatDate(p.date)}</td><td><span class="erp-status">${escapeHTML(p.status)}</span></td></tr>`).join("") : '<tr><td colspan="6" class="erp-empty">No payments recorded.</td></tr>'}
        </tbody></table></div>`;
      } else if (customerSubTab === "tickets") {
        tabBody = `<div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center">
          <strong>Support Tickets (${custTickets.length})</strong>
          ${can("create") ? `<button class="erp-btn erp-btn-primary" data-add-ticket="${escapeHTML(activeCust.id)}">+ Raise Ticket</button>` : ""}
        </div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Ticket #</th><th>Subject</th><th>Category</th><th>Priority</th><th>Status</th><th>Action</th></tr></thead><tbody>
          ${custTickets.length ? custTickets.map(t => `<tr><td>${escapeHTML(t.ticketNo)}</td><td>${escapeHTML(t.subject)}</td><td>${escapeHTML(t.category)}</td><td>${escapeHTML(t.priority)}</td><td><span class="erp-status">${escapeHTML(t.status)}</span></td><td>${t.status !== "Resolved" && can("edit") ? `<button class="erp-btn erp-btn-small" data-resolve-ticket="${escapeHTML(t.id)}">Resolve</button>` : "Closed"}</td></tr>`).join("") : '<tr><td colspan="6" class="erp-empty">No support tickets found.</td></tr>'}
        </tbody></table></div>`;
      } else if (customerSubTab === "quotes") {
        tabBody = `<div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Quote #</th><th>Project</th><th>Unit</th><th>Net Price</th><th>Status</th><th>Notes</th></tr></thead><tbody>
          ${custQuotes.length ? custQuotes.map(q => `<tr><td>${escapeHTML(q.quoteNo)}</td><td>${escapeHTML(q.project)}</td><td>${escapeHTML(q.unit)}</td><td>${money(q.finalPrice)}</td><td><span class="erp-status">${escapeHTML(q.status)}</span></td><td>${notesBtnHTML("quotations", q.id, q.quoteNo, q.notes)}</td></tr>`).join("") : '<tr><td colspan="6" class="erp-empty">No quotations for this customer.</td></tr>'}
        </tbody></table></div>`;
      } else if (customerSubTab === "notes") {
        const custNotes = getNotesFor("customers", activeCust.id, activeCust.notes);
        tabBody = `<form data-cust-note-form style="margin-bottom:14px">
            <label class="erp-field">
              <span>Add Customer Note</span>
              <textarea name="noteText" rows="3" required placeholder="Add call summary, preference, document feedback or internal note..."></textarea>
            </label>
            <div style="margin-top:8px"><button type="submit" class="erp-btn erp-btn-primary">Save Note</button></div>
          </form>
          <div class="crm-notes-list">
            ${custNotes.length ? custNotes.map(n => `
              <div class="crm-note-item">
                <div class="crm-note-meta">
                  <strong>${escapeHTML(n.author || "User")}${n.role ? ` (${escapeHTML(n.role)})` : ""}</strong>
                  <span>${n.createdAt ? formatDate(String(n.createdAt).slice(0, 10)) : "Saved Note"}</span>
                </div>
                <p>${escapeHTML(n.text)}</p>
                ${!n.isInlineSeed ? `<button type="button" class="erp-btn erp-btn-small" data-del-cust-note="${escapeHTML(n.id)}">Delete</button>` : ""}
              </div>
            `).join("") : '<div class="erp-empty">No notes recorded for this customer yet.</div>'}
          </div>`;
      } else if (customerSubTab === "timeline") {
        const custNotes = getNotesFor("customers", activeCust.id, activeCust.notes);
        const events = [
          ...custBookings.map(b => ({ date: b.bookingDate, title: `Booking ${b.bookingRef}`, detail: `${b.project} · ${b.unit} (${money(b.price)})` })),
          ...custPayments.map(p => ({ date: p.date, title: `Payment ${p.paymentRef}`, detail: `${money(p.amount)} via ${p.method}` })),
          ...custVisits.map(v => ({ date: v.scheduledAt, title: `Site Visit (${v.status})`, detail: `${v.property} — ${v.feedback || "No notes"}` })),
          ...custComms.map(c => ({ date: c.date, title: `${c.type} (${c.outcome})`, detail: c.summary })),
          ...custTickets.map(t => ({ date: String(t.createdAt || "").slice(0, 10), title: `Ticket ${t.ticketNo}: ${t.subject}`, detail: `Status: ${t.status}` })),
          ...custNotes.map(n => ({ date: String(n.createdAt || "").slice(0, 10), title: `Note by ${n.author || "Staff"}`, detail: n.text }))
        ].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
        tabBody = `<div class="crm-timeline">${events.length ? events.map(ev => `<div class="crm-timeline-item"><strong>${escapeHTML(ev.title)}</strong><small>${formatDate(ev.date)} · ${escapeHTML(ev.detail)}</small></div>`).join("") : '<div class="erp-empty">No timeline events yet.</div>'}</div>`;
      }
    }

    return `<div class="crm-split-layout">
      <div class="erp-card">
        <div class="erp-card-header"><div><h2>Directory (${customers.length})</h2></div></div>
        <input class="erp-search" style="width:100%" data-search placeholder="Search customers..." value="${escapeHTML(query)}">
        <div class="crm-cust-list">
          ${customers.map(c => `
            <button type="button" class="crm-cust-card${activeCust?.id === c.id ? " is-active" : ""}" data-select-cust="${escapeHTML(c.id)}">
              <strong>${escapeHTML(c.name)}</strong>
              <small>${escapeHTML(c.customerType)} · ${escapeHTML(c.phone)}</small>
              <small>Status: ${escapeHTML(c.status)}</small>
            </button>
          `).join("") || '<div class="erp-empty">No customers found.</div>'}
        </div>
      </div>

      <div>
        ${activeCust ? `
          <div class="crm-hero-card">
            <div class="crm-hero-top">
              <div>
                <span class="erp-section-eyebrow">CUSTOMER 360° PROFILE</span>
                <h2>${escapeHTML(activeCust.name)}</h2>
                <p>${escapeHTML(activeCust.customerType)} · ${escapeHTML(activeCust.phone)} · ${escapeHTML(activeCust.email)}</p>
              </div>
              <div style="display:flex;gap:8px;align-items:center">
                ${notesBtnHTML("customers", activeCust.id, activeCust.name, activeCust.notes)}
                <span class="erp-status">${escapeHTML(activeCust.status)}</span>
              </div>
            </div>
            <div class="erp-stat-grid" style="margin:0">
              <article class="erp-stat-card"><span>Total Bookings</span><strong>${custBookings.length}</strong></article>
              <article class="erp-stat-card"><span>Payments Collected</span><strong>${money(paidTotal)}</strong></article>
              <article class="erp-stat-card"><span>Quotations</span><strong>${custQuotes.length}</strong></article>
              <article class="erp-stat-card"><span>Open Tickets</span><strong>${openTickets}</strong></article>
            </div>
          </div>
          <div class="crm-tabs">
            ${[
              ["overview", "Overview & Profile"],
              ["bookings", `Bookings (${custBookings.length})`],
              ["payments", `Payments (${custPayments.length})`],
              ["tickets", `Support Tickets (${custTickets.length})`],
              ["quotes", `Quotations (${custQuotes.length})`],
              ["notes", `Notes (${notesCountFor("customers", activeCust.id, activeCust.notes)})`],
              ["timeline", "Activity Timeline"]
            ].map(([tid, label]) => `<button type="button" data-cust-tab="${tid}" class="${customerSubTab === tid ? "is-active" : ""}">${escapeHTML(label)}</button>`).join("")}
          </div>
          <div class="erp-card">${tabBody}</div>
        ` : '<div class="erp-card"><div class="erp-empty">Add or convert a lead to view Customer 360°.</div></div>'}
      </div>
    </div>`;
  }

  function render() {
    const allRecords = readRecords(area);
    let mainContent = "";
    const toolbarBtns = [];
    if (can("create") && area !== "lead-scoring") {
      toolbarBtns.push('<button class="erp-btn erp-btn-primary" data-add>+ Add Record</button>');
    }
    if (can("export")) toolbarBtns.push('<button class="erp-btn erp-btn-secondary" data-export>Export CSV</button>');

    if (area === "leads") {
      const normalized = allRecords.map(normalizeLead);
      const filtered = normalized.filter(r =>
        JSON.stringify(r).toLowerCase().includes(query.toLowerCase()) &&
        (filterType === "All" || r.leadType === filterType) &&
        (filterStage === "All" || r.stage === filterStage) &&
        (filterAgent === "All" || r.assignedAgent === filterAgent)
      );
      const agents = ["All", ...new Set([...getAgentOptions(), ...normalized.map(l => l.assignedAgent).filter(Boolean)])];

      mainContent = `
        <div class="erp-stat-grid">
          <article class="erp-stat-card"><span>Total Leads</span><strong>${normalized.length}</strong></article>
          <article class="erp-stat-card"><span>Qualified / Viewing</span><strong>${normalized.filter(l => ["Qualified", "Viewing", "Negotiation"].includes(l.stage)).length}</strong></article>
          <article class="erp-stat-card"><span>Won Leads</span><strong>${normalized.filter(l => l.stage === "Won").length}</strong></article>
        </div>
        <div class="erp-card">
          <div class="erp-card-header">
            <div><h2>Lead Register</h2><p>Duplicate phone/email checks, Stage History, Lead Notes &amp; instant handoffs.</p></div>
            <div class="crm-filter-bar">
              <button type="button" class="erp-btn ${leadsViewMode === "list" ? "erp-btn-primary" : "erp-btn-secondary"}" data-leads-view="list">List</button>
              <button type="button" class="erp-btn ${leadsViewMode === "kanban" ? "erp-btn-primary" : "erp-btn-secondary"}" data-leads-view="kanban">Pipeline</button>
              <select class="crm-filter-select" data-filter-type>${["All", "Buyer", "Seller"].map(v => `<option value="${v}" ${filterType === v ? "selected" : ""}>${v === "All" ? "All Types" : v}</option>`).join("")}</select>
              <select class="crm-filter-select" data-filter-stage>${["All", ...PIPELINE_STAGES].map(v => `<option value="${v}" ${filterStage === v ? "selected" : ""}>${v === "All" ? "All Stages" : v}</option>`).join("")}</select>
              <select class="crm-filter-select" data-filter-agent>${agents.map(a => `<option value="${escapeHTML(a)}" ${filterAgent === a ? "selected" : ""}>${escapeHTML(a === "All" ? "All Agents" : a)}</option>`).join("")}</select>
              <input class="erp-search" data-search placeholder="Search leads..." value="${escapeHTML(query)}">
            </div>
          </div>
          ${leadsViewMode === "kanban" ? renderPipelineKanban(filtered, true) : `<div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Lead</th><th>Type</th><th>Interest &amp; Budget</th><th>Score</th><th>Stage</th><th>Agent</th><th>Actions</th></tr></thead><tbody>
            ${filtered.length ? filtered.map(lead => `<tr>
              <td><strong>${escapeHTML(lead.name)}</strong><br><small style="color:var(--muted)">${escapeHTML(lead.leadCode)} · ${escapeHTML(lead.phone)}</small></td>
              <td><span class="crm-badge ${lead.leadType === "Seller" ? "crm-badge-seller" : "crm-badge-buyer"}">${escapeHTML(lead.leadType)}</span></td>
              <td>${escapeHTML(lead.interestedIn || "—")}<br><small style="color:var(--muted)">${money(lead.budget)}</small></td>
              <td>${scorePillHTML(lead.id)}</td>
              <td><span class="erp-status">${escapeHTML(lead.stage)}</span></td>
              <td>${escapeHTML(lead.assignedAgent || "—")}</td>
              <td class="erp-row-actions">
                <button class="erp-btn erp-btn-small" data-view-lead="${escapeHTML(lead.id)}">View 360°</button>
                ${notesBtnHTML("leads", lead.id, lead.name, lead.notes)}
                ${can("edit") ? `<button class="erp-btn erp-btn-small" data-edit="${escapeHTML(lead.id)}">Edit</button>` : ""}
              </td>
            </tr>`).join("") : '<tr><td colspan="7" class="erp-empty">No leads match your filters.</td></tr>'}
          </tbody></table></div>`}
        </div>`;
    } else if (area === "lead-pipeline") {
      const filtered = allRecords.filter(r => JSON.stringify(r).toLowerCase().includes(query.toLowerCase()));
      mainContent = `<div class="erp-card">
        <div class="erp-card-header"><div><h2>Sales Pipeline Board</h2><p>Advance stages, capture deal notes or convert deals directly into Sales Bookings &amp; Customers.</p></div><input class="erp-search" data-search placeholder="Filter deals..." value="${escapeHTML(query)}"></div>
        ${renderPipelineKanban(filtered, false)}
      </div>`;
    } else if (area === "followups") {
      mainContent = renderFollowupsPanel();
    } else if (area === "communication-log") {
      mainContent = renderCommunicationsPanel();
    } else if (area === "lead-scoring") {
      mainContent = renderLeadScoringPanel();
    } else if (area === "quotations") {
      mainContent = renderQuotationsPanel();
    } else if (area === "customers") {
      mainContent = renderCustomer360();
    } else if (area === "seller-intake") {
      const legalListings = readRaw(LEGAL_LISTINGS_KEY, []);
      const filtered = allRecords.filter(r =>
        JSON.stringify(r).toLowerCase().includes(query.toLowerCase()) &&
        (filterType === "All" || r.propertyType === filterType)
      );
      mainContent = `<div class="erp-stat-grid">
          <article class="erp-stat-card"><span>Total Seller Intakes</span><strong>${allRecords.length}</strong></article>
          <article class="erp-stat-card"><span>Sent to Legal Verification</span><strong>${allRecords.filter(s => s.legalListingId || s.status === "Under Review").length}</strong></article>
          <article class="erp-stat-card"><span>Accepted Listings</span><strong>${allRecords.filter(s => s.status === "Accepted").length}</strong></article>
        </div>
        <div class="erp-card">
          <div class="erp-card-header">
            <div><h2>Seller Property Intake</h2><p>Connected directly to Legal Verification (${LEGAL_LISTINGS_KEY}).</p></div>
            <div class="crm-filter-bar">
              <select class="crm-filter-select" data-filter-type>${["All", "Apartment", "Land", "Commercial", "House"].map(v => `<option value="${v}" ${filterType === v ? "selected" : ""}>${v === "All" ? "All Property Types" : v}</option>`).join("")}</select>
              <input class="erp-search" data-search placeholder="Search seller listings..." value="${escapeHTML(query)}">
            </div>
          </div>
          <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Seller</th><th>Property</th><th>Location</th><th>Asking Price</th><th>Documents</th><th>Intake Status</th><th>Legal Sync</th><th>Actions</th></tr></thead><tbody>
            ${filtered.length ? filtered.map(s => {
              const leg = legalListings.find(l => l.sellerIntakeId === s.id || l.id === s.legalListingId);
              const legStatus = leg ? leg.status : "Not Sent";
              const docsCount = SELLER_DOC_TYPES.filter(dt => s.uploadedDocs?.[dt.key]).length;
              const docPills = SELLER_DOC_TYPES.map(dt => {
                const ok = Boolean(s.uploadedDocs?.[dt.key]);
                return `<span class="crm-badge ${ok ? "crm-doc-pill-ok" : "crm-doc-pill-miss"}">${escapeHTML(dt.label.split(" ")[0])} ${ok ? "✓" : "—"}</span>`;
              }).join("");
              return `<tr>
                <td><strong>${escapeHTML(s.sellerName)}</strong><br><small style="color:var(--muted)">${escapeHTML(s.phone)}</small></td>
                <td>${escapeHTML(s.propertyType)}<br><small style="color:var(--muted)">${escapeHTML(s.sizeSqft || "—")}</small></td>
                <td>${escapeHTML(s.location)}</td>
                <td>${money(s.askingPrice)}</td>
                <td><div class="crm-doc-pills">${docPills}</div></td>
                <td><span class="erp-status">${escapeHTML(s.status)}</span></td>
                <td><span class="crm-badge">${escapeHTML(legStatus)}</span></td>
                <td class="erp-row-actions">
                  <button class="erp-btn erp-btn-small" data-seller-docs="${escapeHTML(s.id)}">Docs (${docsCount}/4)</button>
                  ${can("edit") && !leg ? `<button class="erp-btn erp-btn-small" data-send-legal="${escapeHTML(s.id)}">Send to Legal</button>` : ""}
                  ${leg ? `<a class="erp-btn erp-btn-small" href="${escapeHTML(routeUrl("legal-verification"))}">Open Legal</a>` : ""}
                  ${notesBtnHTML("seller-intake", s.id, s.sellerName, s.notes)}
                  ${can("edit") ? `<button class="erp-btn erp-btn-small" data-edit="${escapeHTML(s.id)}">Edit</button>` : ""}
                </td>
              </tr>`;
            }).join("") : '<tr><td colspan="8" class="erp-empty">No seller intakes match your filter.</td></tr>'}
          </tbody></table></div>
        </div>`;
    } else if (area === "visits") {
      const filtered = allRecords.filter(r =>
        JSON.stringify(r).toLowerCase().includes(query.toLowerCase()) &&
        (filterStatus === "All" || r.status === filterStatus)
      );
      mainContent = `<div class="erp-stat-grid">
          <article class="erp-stat-card"><span>Total Visits</span><strong>${allRecords.length}</strong></article>
          <article class="erp-stat-card"><span>Scheduled</span><strong>${allRecords.filter(v => v.status === "Scheduled").length}</strong></article>
          <article class="erp-stat-card"><span>Completed</span><strong>${allRecords.filter(v => v.status === "Completed").length}</strong></article>
        </div>
        <div class="erp-card">
          <div class="erp-card-header">
            <div><h2>Site Visits Register</h2><p>Completing a visit records a Communication Log entry &amp; boosts Lead Score.</p></div>
            <div class="crm-filter-bar">
              <select class="crm-filter-select" data-filter-status>${["All", "Scheduled", "Completed", "Rescheduled", "Cancelled"].map(v => `<option value="${v}" ${filterStatus === v ? "selected" : ""}>${v === "All" ? "All Statuses" : v}</option>`).join("")}</select>
              <input class="erp-search" data-search placeholder="Search visits..." value="${escapeHTML(query)}">
            </div>
          </div>
          <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Lead / Customer</th><th>Property</th><th>Visit Date &amp; Time</th><th>Agent</th><th>Feedback</th><th>Status</th><th>Actions</th></tr></thead><tbody>
            ${filtered.length ? filtered.map(v => `<tr>
              <td><strong>${escapeHTML(v.lead)}</strong></td>
              <td>${escapeHTML(v.property)}</td>
              <td>${formatDate(v.scheduledAt)} ${escapeHTML(v.visitTime || "")}</td>
              <td>${escapeHTML(v.agent)}</td>
              <td>${escapeHTML(v.feedback || "—")}</td>
              <td><span class="erp-status">${escapeHTML(v.status)}</span></td>
              <td class="erp-row-actions">
                ${v.status !== "Completed" && can("edit") ? `<button class="erp-btn erp-btn-small" data-complete-visit="${escapeHTML(v.id)}">Complete Visit</button>` : ""}
                ${notesBtnHTML("visits", v.id, `${v.lead} — ${v.property}`, v.notes)}
                ${can("edit") ? `<button class="erp-btn erp-btn-small" data-edit="${escapeHTML(v.id)}">Edit</button>` : ""}
              </td>
            </tr>`).join("") : '<tr><td colspan="7" class="erp-empty">No site visits found.</td></tr>'}
          </tbody></table></div>
        </div>`;
    }

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div>
          <span class="erp-section-eyebrow">CUSTOMER RELATIONSHIPS</span>
          <h1>${escapeHTML(config.title)}</h1>
          <p>Connected CRM workspace across Leads, Pipeline, Follow-ups, Communication Log, Scoring, Quotations, Legal Intake &amp; Bookings.</p>
        </div>
        <div class="erp-module-actions">${toolbarBtns.join("")}</div>
      </div>
      ${mainContent}
    </section>`;

    // Bind common listeners
    root.querySelector("[data-search]")?.addEventListener("input", event => {
      query = event.target.value;
      const cursor = event.target.selectionStart;
      render();
      const s = root.querySelector("[data-search]");
      s?.focus();
      s?.setSelectionRange(cursor, cursor);
    });
    root.querySelector("[data-add]")?.addEventListener("click", () => {
      if (area === "followups") return openFollowupModal();
      if (area === "communication-log") return openCommunicationModal();
      if (area === "quotations") return openQuotationModal();
      openForm();
    });
    root.querySelector("[data-export]")?.addEventListener("click", () => {
      if (area === "lead-scoring") {
        const rows = readRecords("leads").map(normalizeLead).map(l => {
          const s = calculateLeadScore(l.id);
          return {
            leadCode: l.leadCode,
            name: l.name,
            leadType: l.leadType,
            stage: l.stage,
            budget: l.budget,
            score: s ? s.total : "",
            tier: s ? s.tier : "Unscored",
            notes: l.notes || ""
          };
        });
        return exportRecords("lead-scoring", rows);
      }
      exportRecords(area);
    });
    root.querySelectorAll("[data-edit]").forEach(btn => btn.addEventListener("click", () => {
      const rec = readRecords(area).find(item => item.id === btn.dataset.edit);
      if (rec) openForm(rec);
    }));
    root.querySelectorAll("[data-open-notes]").forEach(btn => btn.addEventListener("click", () => {
      openNotesModal(btn.dataset.notesEntity, btn.dataset.notesId, btn.dataset.notesLabel);
    }));

    // Bind filters & view toggles
    root.querySelectorAll("[data-leads-view]").forEach(b => b.addEventListener("click", () => { leadsViewMode = b.dataset.leadsView; render(); }));
    root.querySelector("[data-filter-type]")?.addEventListener("change", e => { filterType = e.target.value; render(); });
    root.querySelector("[data-filter-stage]")?.addEventListener("change", e => { filterStage = e.target.value; render(); });
    root.querySelector("[data-filter-agent]")?.addEventListener("change", e => { filterAgent = e.target.value; render(); });
    root.querySelector("[data-filter-status]")?.addEventListener("change", e => { filterStatus = e.target.value; render(); });
    root.querySelector("[data-comm-type]")?.addEventListener("change", e => { commTypeFilter = e.target.value; render(); });

    root.querySelectorAll("[data-view-lead]").forEach(b => b.addEventListener("click", () => openLeadDetailsModal(b.dataset.viewLead)));
    root.querySelectorAll("[data-pipe-move]").forEach(b => b.addEventListener("click", () => {
      const cid = b.dataset.pipeMove;
      const next = b.dataset.nextStage;
      const leads = readRecords("leads");
      if (leads.some(l => l.id === cid)) moveLeadStage(cid, next);
      else {
        const pipe = readRecords("lead-pipeline");
        const p = pipe.find(x => x.id === cid);
        if (p) { p.status = next; writeRecords("lead-pipeline", pipe); render(); }
      }
    }));
    root.querySelectorAll("[data-pipe-book]").forEach(b => b.addEventListener("click", () => {
      const item = readRecords("leads").find(l => l.id === b.dataset.pipeBook) ||
        readRecords("lead-pipeline").find(p => p.id === b.dataset.pipeBook);
      if (item) openConvertToBookingModal(item);
    }));

    // Follow-up & Comm & Score & Quote actions
    root.querySelector("[data-open-followup]")?.addEventListener("click", () => openFollowupModal());
    root.querySelector("[data-open-comm]")?.addEventListener("click", () => openCommunicationModal());
    root.querySelector("[data-open-quote]")?.addEventListener("click", () => openQuotationModal());
    root.querySelectorAll("[data-score-lead]").forEach(b => b.addEventListener("click", () => {
      const l = readRecords("leads").find(x => x.id === b.dataset.scoreLead);
      if (l) openLeadScoreModal(l);
    }));
    root.querySelectorAll("[data-complete-fup]").forEach(b => b.addEventListener("click", () => {
      const fups = readRecords("followups");
      const f = fups.find(x => x.id === b.dataset.completeFup);
      if (!f) return;
      const outcome = window.prompt("Follow-up outcome notes:", "Client responded positively") ?? "Completed";
      f.status = "Completed";
      f.outcome = outcome;
      f.completedAt = new Date().toISOString();
      writeRecords("followups", fups);
      const comms = readRecords("communications");
      comms.unshift({
        id: createId("COM"),
        leadId: f.leadId,
        leadName: f.leadName,
        type: f.type,
        date: todayISO(),
        agent: user?.name || f.agent,
        outcome: "Completed",
        summary: `Follow-up completed: ${outcome}`,
        createdAt: new Date().toISOString()
      });
      writeRecords("communications", comms);
      audit("complete", "followups", f, `Completed follow-up with ${f.leadName}.`);
      render();
    }));

    root.querySelectorAll("[data-quote-action]").forEach(b => b.addEventListener("click", () => {
      const quotes = readRecords("quotes");
      const q = quotes.find(x => x.id === b.dataset.id);
      if (!q) return;
      q.status = b.dataset.quoteAction;
      q.updatedAt = new Date().toISOString();
      writeRecords("quotes", quotes);
      if (q.status === "Approved") {
        emitNotify({
          title: "Quotation Approved",
          message: `${q.quoteNo} (${q.discountPct}% discount) for ${q.customerName} was approved. Ready to send.`,
          category: "approval",
          role: "sales",
          type: "success",
          targetModule: "quotations"
        });
      }
      render();
    }));
    root.querySelectorAll("[data-quote-convert]").forEach(b => b.addEventListener("click", () => {
      const q = readRecords("quotes").find(x => x.id === b.dataset.quoteConvert);
      if (q) openConvertToBookingModal(q);
    }));

    // Customer 360 listeners
    root.querySelectorAll("[data-select-cust]").forEach(b => b.addEventListener("click", () => { selectedCustomerId = b.dataset.selectCust; render(); }));
    root.querySelectorAll("[data-cust-tab]").forEach(b => b.addEventListener("click", () => { customerSubTab = b.dataset.custTab; render(); }));
    root.querySelector("[data-cust-note-form]")?.addEventListener("submit", event => {
      event.preventDefault();
      const text = String(new FormData(event.currentTarget).get("noteText") || "").trim();
      const cust = readRecords("customers").find(c => c.id === selectedCustomerId);
      if (!cust || !text) return;
      addNoteEntry("customers", cust.id, cust.name, text);
      render();
    });
    root.querySelectorAll("[data-del-cust-note]").forEach(b => b.addEventListener("click", () => {
      writeRecords("notes", readRecords("notes").filter(n => n.id !== b.dataset.delCustNote));
      render();
    }));
    root.querySelectorAll("[data-cust-book]").forEach(b => b.addEventListener("click", () => {
      const c = readRecords("customers").find(x => x.id === b.dataset.custBook);
      if (c) openConvertToBookingModal({ name: c.name, email: c.email, phone: c.phone, interestedIn: getProjectOptions()[0], budget: 10000000 });
    }));
    root.querySelectorAll("[data-add-payment]").forEach(b => b.addEventListener("click", () => {
      const c = readRecords("customers").find(x => x.id === b.dataset.addPayment);
      if (!c) return;
      const amtStr = window.prompt(`Record payment amount (BDT) from ${c.name}:`, "500000");
      if (!amtStr) return;
      const payments = readRecords("payments");
      payments.unshift({
        id: createId("PAY"),
        paymentRef: `PAY-${Date.now().toString().slice(-5)}`,
        customerName: c.name,
        project: getProjectOptions()[0],
        amount: Number(amtStr || 0),
        method: "Bank Transfer",
        date: todayISO(),
        status: "Verified"
      });
      writeRecords("payments", payments);
      emitNotify({ title: "Customer Payment Recorded", message: `${money(amtStr)} received from ${c.name}.`, category: "task", role: "accounts", type: "success", targetModule: "customers" });
      render();
    }));
    root.querySelectorAll("[data-add-ticket]").forEach(b => b.addEventListener("click", () => {
      const c = readRecords("customers").find(x => x.id === b.dataset.addTicket);
      if (!c) return;
      const subject = window.prompt(`Support ticket subject for ${c.name}:`, "Handover documentation query");
      if (!subject) return;
      const tickets = readRecords("tickets");
      tickets.unshift({
        id: createId("TKT"),
        ticketNo: `TKT-${101 + tickets.length}`,
        customerName: c.name,
        subject,
        category: "General Support",
        priority: "Medium",
        assignedTo: user?.name || "Sales Team",
        status: "Open",
        createdAt: new Date().toISOString()
      });
      writeRecords("tickets", tickets);
      emitNotify({ title: "Customer Support Ticket Opened", message: `${c.name}: ${subject}`, category: "task", role: "sales", targetModule: "customers" });
      render();
    }));
    root.querySelectorAll("[data-resolve-ticket]").forEach(b => b.addEventListener("click", () => {
      const tickets = readRecords("tickets");
      const t = tickets.find(x => x.id === b.dataset.resolveTicket);
      if (t) { t.status = "Resolved"; t.resolvedAt = new Date().toISOString(); writeRecords("tickets", tickets); render(); }
    }));

    // Seller intake documents & Legal handoff
    root.querySelectorAll("[data-seller-docs]").forEach(b => b.addEventListener("click", () => openSellerDocsModal(b.dataset.sellerDocs)));
    root.querySelectorAll("[data-send-legal]").forEach(b => b.addEventListener("click", () => sendSellerToLegal(b.dataset.sendLegal)));

    // Site visit completion -> communication log
    root.querySelectorAll("[data-complete-visit]").forEach(b => b.addEventListener("click", () => {
      const visits = readRecords("visits");
      const v = visits.find(x => x.id === b.dataset.completeVisit);
      if (!v) return;
      const feedback = window.prompt("Visit feedback / outcome notes:", v.feedback || "Client liked the property layout.") ?? v.feedback;
      v.status = "Completed";
      v.feedback = feedback;
      v.completedAt = new Date().toISOString();
      writeRecords("visits", visits);
      const lead = readRecords("leads").find(l => String(l.name || "").toLowerCase() === String(v.lead || "").toLowerCase());
      const comms = readRecords("communications");
      comms.unshift({
        id: createId("COM"),
        leadId: lead?.id || v.leadId || "",
        leadName: v.lead,
        type: "Site Visit",
        date: todayISO(),
        agent: v.agent || user?.name || "Sales Team",
        outcome: "Interested",
        summary: `Completed site visit at ${v.property}: ${feedback}`,
        createdAt: new Date().toISOString()
      });
      writeRecords("communications", comms);
      audit("complete", "site_visits", v, `Completed site visit for ${v.lead} at ${v.property}.`);
      emitNotify({
        title: "Site Visit Completed",
        message: `${v.lead} completed viewing ${v.property}. Feedback logged to Communication Log.`,
        category: "task",
        role: "sales",
        type: "success",
        targetModule: "visits"
      });
      render();
    }));
  }

  render();
  return {
    destroy() {
      modal?.remove();
      root.innerHTML = "";
    },
    refresh: render
  };
}

export const initLeadsModule = (root, role, user) => initCRMModule(root, role, user, "leads");
export const initLeadPipelineModule = (root, role, user) => initCRMModule(root, role, user, "lead-pipeline");
export const initFollowupsModule = (root, role, user) => initCRMModule(root, role, user, "followups");
export const initCommunicationLogModule = (root, role, user) => initCRMModule(root, role, user, "communication-log");
export const initLeadScoringModule = (root, role, user) => initCRMModule(root, role, user, "lead-scoring");
export const initQuotationsModule = (root, role, user) => initCRMModule(root, role, user, "quotations");
export const initCustomersModule = (root, role, user) => initCRMModule(root, role, user, "customers");
export const initSellerIntakeModule = (root, role, user) => initCRMModule(root, role, user, "seller-intake");
export const initSiteVisitsModule = (root, role, user) => initCRMModule(root, role, user, "visits");
