import { permissions } from "../../assets/js/core/permissions.js";
import {
  createReceivable,
  postTransaction,
  recognizeRevenue
} from "../../finance/accounting.js";

const STATE_KEY = "estatepro_project_part_a_v1";
const INVENTORY_KEY = "estatepro_inventory_state_v2";
const FINANCE_PREFIX = "estatepro_phase5_";
const APPROVAL_STEPS = [
  { role: "engineer", label: "Engineer" },
  { role: "project_manager", label: "Project Manager" },
  { role: "management", label: "Management" }
];
const LAND_STAGES = ["Lead", "Negotiation", "Legal Check", "Booking", "Sold"];
const CONSTRUCTION_TEMPLATE = [
  "Piling", "Structure", "Brickwork", "Plaster", "MEP", "Finishing"
];
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const money = value => `৳${Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
const newId = prefix => `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`;
const today = () => new Date().toISOString().slice(0, 10);

function demoState() {
  const legacy = JSON.parse(localStorage.getItem("estatepro_workspace_projects") || "null");
  const legacyProjects = Array.isArray(legacy) ? legacy : [];
  const seededProjects = [
    { id: "PRJ-001", code: "PRJ-001", name: "Lakeview Residence", location: "Uttara, Dhaka", manager: "A. Rahman", landSize: 4.2, approvals: "RAJUK approved", phases: "Piling, Structure, Brickwork, Plaster, MEP, Finishing", towers: "A, B", startDate: "2026-01-10", endDate: "2027-12-30", budget: 185000000, status: "In Progress" },
    { id: "PRJ-002", code: "PRJ-002", name: "Green Heights", location: "Bashundhara, Dhaka", manager: "S. Ahmed", landSize: 2.8, approvals: "RAJUK review", phases: "Structure, MEP, Finishing", towers: "A", startDate: "2026-03-01", endDate: "2028-03-31", budget: 142000000, status: "Planning" },
    { id: "PRJ-003", code: "PRJ-003", name: "Riverside Villas", location: "Purbachal, Dhaka", manager: "M. Karim", landSize: 6.1, approvals: "Environmental clearance pending", phases: "Land development, Structure, Finishing", towers: "Villas", startDate: "2025-05-01", endDate: "2026-12-30", budget: 96000000, status: "On Hold" }
  ];
  const projects = seededProjects.map(project => {
    const saved = legacyProjects.find(row => row.code === project.code);
    return saved ? { ...project, ...saved, id: project.id, code: project.code } : project;
  });
  return {
    version: 1,
    projects,
    milestones: [
      { id: "MS-001", projectId: "PRJ-001", name: "Piling", tower: "A", floor: "Foundation", unit: "", owner: "Site Engineer", plannedDate: "2026-12-20", progress: 100, status: "Awaiting Engineer Approval", approvals: [], approvalHistory: [] },
      { id: "MS-002", projectId: "PRJ-001", name: "Structure", tower: "A", floor: "5", unit: "", owner: "Civil Team", plannedDate: "2027-01-18", progress: 62, status: "In Progress", approvals: [], approvalHistory: [] },
      { id: "MS-003", projectId: "PRJ-001", name: "Brickwork", tower: "B", floor: "3", unit: "B-3A", owner: "Delta Builders", plannedDate: "2027-02-14", progress: 25, status: "In Progress", approvals: [], approvalHistory: [] },
      { id: "MS-004", projectId: "PRJ-002", name: "Structure", tower: "A", floor: "2", unit: "", owner: "Civil Team", plannedDate: "2027-02-20", progress: 10, status: "In Progress", approvals: [], approvalHistory: [] }
    ],
    tasks: [
      { id: "TSK-001", projectId: "PRJ-001", title: "Complete pile integrity test", scope: "Tower A / Foundation", assignedTo: "Site Engineer", contractorId: "", dueDate: "2026-12-12", dependsOn: "", status: "In Progress" },
      { id: "TSK-002", projectId: "PRJ-001", title: "Prepare basement pour work order", scope: "Tower A / B1", assignedTo: "Civil Team", contractorId: "CON-001", dueDate: "2026-12-18", dependsOn: "TSK-001", status: "Open" }
    ],
    contractors: [
      { id: "CON-001", name: "Delta Builders", trade: "Civil & structure", contact: "01711-000001", contractRef: "CTR-2026-014", projectId: "PRJ-001", contractValue: 24000000, paidAmount: 8200000, approvedBillAmount: 3200000, performance: 88, status: "Active", measurementBills: [{ id: "MB-DEMO-001", date: "2026-12-02", work: "Piling measurement 01", amount: 3200000, approvedAmount: 3200000, status: "Approved" }] },
      { id: "CON-002", name: "Northstar Plumbing", trade: "Plumbing / MEP", contact: "01819-000002", contractRef: "CTR-2026-021", projectId: "PRJ-001", contractValue: 8600000, paidAmount: 0, approvedBillAmount: 0, performance: 91, status: "Active", measurementBills: [] }
    ],
    siteUpdates: [
      { id: "UPD-DEMO-001", projectId: "PRJ-001", milestoneId: "MS-002", tower: "A", floor: "5", unit: "", date: "2026-12-06", labourCount: 34, weather: "Clear", issues: "Rebar delivery shifted by one day", materials: "Rebar 16mm — 1.2 Ton; cement — 28 bags", progress: 62, photoName: "structure-progress-demo.jpg", photoData: "" },
      { id: "UPD-DEMO-002", projectId: "PRJ-001", milestoneId: "MS-003", tower: "B", floor: "3", unit: "B-3A", date: "2026-12-05", labourCount: 18, weather: "Cloudy", issues: "No safety incident", materials: "Brick — 850 pcs", progress: 25, photoName: "brickwork-progress-demo.jpg", photoData: "" }
    ],
    risks: [
      { id: "RSK-001", projectId: "PRJ-001", kind: "Delay", title: "Rebar delivery slippage", severity: "Medium", owner: "Procurement Lead", dueDate: "2026-12-10", mitigation: "Confirm split delivery with vendor", status: "Open" },
      { id: "RSK-002", projectId: "PRJ-003", kind: "Approval", title: "Environmental clearance", severity: "High", owner: "M. Karim", dueDate: "2026-12-20", mitigation: "Submit revised drainage plan", status: "Escalated" }
    ],
    boq: [
      { id: "BOQ-001", projectId: "PRJ-001", boqRef: "BOQ-CIV-014", itemCode: "MAT-101", description: "Foundation concrete cement", tower: "A", phase: "Piling", unit: "Bag", plannedQty: 180, rate: 535 },
      { id: "BOQ-002", projectId: "PRJ-001", boqRef: "BOQ-STR-021", itemCode: "MAT-102", description: "Column reinforcement", tower: "A", phase: "Structure", unit: "Ton", plannedQty: 10, rate: 90500 },
      { id: "BOQ-003", projectId: "PRJ-001", boqRef: "BOQ-PLB-008", itemCode: "MAT-103", description: "Rainwater drainage pipe", tower: "B", phase: "MEP", unit: "Length", plannedQty: 36, rate: 780 }
    ],
    parcels: [
      { id: "PAR-001", projectId: "PRJ-003", parcel: "Plot V-12", customer: "Nusrat Jahan", area: 2400, price: 18500000, stage: "Booking", updatedAt: "2026-12-04", bookingRevenuePosted: false },
      { id: "PAR-002", projectId: "PRJ-003", parcel: "Plot V-13", customer: "Fahim Chowdhury", area: 2200, price: 17200000, stage: "Negotiation", updatedAt: "2026-12-05", bookingRevenuePosted: false },
      { id: "PAR-003", projectId: "PRJ-003", parcel: "Plot V-14", customer: "Open lead", area: 2000, price: 16000000, stage: "Lead", updatedAt: "2026-12-06", bookingRevenuePosted: false }
    ]
  };
}

function ensureMinimumProjectCollections(state) {
  let changed = false;
  const topUp = (collection, create) => {
    while (collection.length < 7) {
      collection.push(create(collection.length + 1));
      changed = true;
    }
  };
  topUp(state.projects, index => ({
    id: `PRJ-DEMO-${String(index).padStart(3, "0")}`,
    code: `PRJ-DEMO-${String(index).padStart(3, "0")}`,
    name: `Demo Development Project ${index}`,
    location: "Dhaka",
    manager: "Demo Project Manager",
    landSize: 1,
    approvals: "Planning review",
    phases: "Piling, Structure, Finishing",
    towers: "A",
    startDate: "2026-12-01",
    endDate: "2027-12-31",
    budget: 10000000,
    status: "Planning"
  }));
  const projectId = state.projects[0]?.id || "PRJ-001";
  topUp(state.milestones, index => ({
    id: `MS-DEMO-${String(index).padStart(3, "0")}`,
    projectId,
    name: `Demo milestone ${index}`,
    tower: "A",
    floor: "1",
    owner: "Site Engineer",
    plannedDate: "2027-01-15",
    progress: 0,
    status: "Planned",
    approvals: [],
    approvalHistory: []
  }));
  topUp(state.tasks, index => ({
    id: `TSK-DEMO-${String(index).padStart(3, "0")}`,
    projectId,
    title: `Demo project task ${index}`,
    scope: "Tower A",
    assignedTo: "Site Team",
    contractorId: "",
    dueDate: "2026-12-20",
    dependsOn: "",
    status: "Open"
  }));
  topUp(state.contractors, index => ({
    id: `CON-DEMO-${String(index).padStart(3, "0")}`,
    name: `Demo Contractor ${index}`,
    trade: "General construction",
    contact: "01700000000",
    contractRef: `CTR-DEMO-${String(index).padStart(3, "0")}`,
    projectId,
    contractValue: 1000000,
    paidAmount: 0,
    approvedBillAmount: 0,
    performance: 80,
    status: "Active",
    measurementBills: []
  }));
  topUp(state.siteUpdates, index => ({
    id: `UPD-DEMO-${String(index).padStart(3, "0")}`,
    projectId,
    milestoneId: state.milestones[0]?.id || "",
    tower: "A",
    floor: String(index),
    date: "2026-12-08",
    labourCount: 0,
    weather: "Clear",
    issues: "No issues reported",
    materials: "Prototype sample update",
    progress: 0,
    photoName: "",
    photoData: ""
  }));
  topUp(state.risks, index => ({
    id: `RSK-PROJECT-DEMO-${String(index).padStart(3, "0")}`,
    projectId,
    kind: "Other",
    title: `Demo project risk ${index}`,
    severity: "Low",
    owner: "Project Manager",
    dueDate: "2026-12-30",
    mitigation: "Review and update during project meeting.",
    status: "Open"
  }));
  topUp(state.boq, index => ({
    id: `BOQ-DEMO-${String(index).padStart(3, "0")}`,
    projectId,
    boqRef: `BOQ-DEMO-${String(index).padStart(3, "0")}`,
    itemCode: "MAT-101",
    description: `Demo construction item ${index}`,
    tower: "A",
    phase: "Structure",
    unit: "pcs",
    plannedQty: 1,
    rate: 0
  }));
  topUp(state.parcels, index => ({
    id: `PAR-DEMO-${String(index).padStart(3, "0")}`,
    projectId,
    parcel: `Demo Plot ${index}`,
    customer: "Open lead",
    area: 1000,
    price: 0,
    stage: "Lead",
    updatedAt: "2026-12-08",
    bookingRevenuePosted: false
  }));
  return changed;
}

function seedFinanceDemo(currentState) {
  const marker = "estatepro_project_finance_demo_v1";
  const policies = readRows("revenue_policies");
  if (!policies.some(item => item.status === "Active")) {
    policies.unshift({
      id: "POL-DEMO-001",
      name: "Standard Project 20-60-20",
      bookingPercent: 20,
      installmentPercent: 60,
      handoverPercent: 20,
      effectiveFrom: "2020-01-01",
      status: "Active",
      notes: "Seeded demonstration policy.",
      createdAt: new Date().toISOString()
    });
    localStorage.setItem(FINANCE_PREFIX + "revenue_policies", JSON.stringify(policies));
  }
  if (localStorage.getItem(marker)) return;
  const collections = ["financial_log", "costs", "budgets"];
  if (collections.some(key => readRows(key).length > 0)) {
    localStorage.setItem(marker, "skipped");
    return;
  }
  localStorage.setItem(FINANCE_PREFIX + "budgets", JSON.stringify([
    { id: "BUD-DEMO-001", project: "Lakeview Residence", tower: "A", budgetHead: "Structure", period: "2026", budgetAmount: 18000000, createdAt: new Date().toISOString() }
  ]));
  postTransaction({
    date: "2026-12-02", reference: "PROJECT-DEMO-COST-001",
    description: "Demonstration structural work cost", project: "Lakeview Residence",
    tower: "A", phase: "Structure", unit: "A-5B", vendor: "Delta Builders",
    source: "Project Costing",
    lines: [
      { account: "Construction Expense", debit: 1250000, credit: 0, budgetHead: "Structure" },
      { account: "Accounts Payable", debit: 0, credit: 1250000, budgetHead: "Structure" }
    ]
  });
  const parcel = currentState.parcels.find(item => item.id === "PAR-001");
  if (parcel) {
    createReceivable({
      customer: parcel.customer,
      installmentRef: `${parcel.id}-BOOKING`,
      bookingRef: parcel.id,
      project: projectName(currentState, parcel.projectId),
      unit: parcel.parcel,
      date: parcel.updatedAt || today(),
      dueDate: parcel.updatedAt || today(),
      amount: Number(parcel.price),
      description: `Booked land parcel — ${parcel.parcel}`,
      source: "Land Sale Booking",
      sourceId: `land-parcel:${parcel.id}`
    });
    recognizeRevenue("Booking", parcel.price, {
      reference: "REVREC-PAR-001-BOOKING",
      project: projectName(currentState, parcel.projectId),
      customer: parcel.customer,
      unit: parcel.parcel
    });
    parcel.bookingRevenuePosted = true;
    saveState(currentState);
  }
  localStorage.setItem(marker, "seeded");
}

function ensureBookedParcelFinance(currentState) {
  const activePolicy = readRows("revenue_policies").some(
    item => item.status === "Active"
  );
  if (!activePolicy) return;

  const receivables = readRows("ar");
  const journals = readRows("journals");
  let changed = false;

  currentState.parcels
    .filter(parcel => ["Booking", "Sold"].includes(parcel.stage))
    .forEach(parcel => {
      const installmentRef = `${parcel.id}-BOOKING`;
      const sourceId = `land-parcel:${parcel.id}`;
      const receivableExists = receivables.some(item =>
        item.sourceId === sourceId ||
        item.installmentRef === installmentRef
      );

      if (!receivableExists) {
        createReceivable({
          customer: parcel.customer,
          installmentRef,
          bookingRef: parcel.id,
          project: projectName(currentState, parcel.projectId),
          unit: parcel.parcel,
          date: parcel.updatedAt || today(),
          dueDate: parcel.updatedAt || today(),
          amount: Number(parcel.price),
          description: `Booked land parcel — ${parcel.parcel}`,
          source: "Land Sale Booking",
          sourceId
        });
      }

      const revenueReference = `REVREC-${parcel.id}-BOOKING`;
      if (!journals.some(item =>
        item.reference === revenueReference &&
        item.status === "Posted"
      )) {
        recognizeRevenue("Booking", parcel.price, {
          reference: revenueReference,
          date: parcel.updatedAt || today(),
          project: projectName(currentState, parcel.projectId),
          customer: parcel.customer,
          unit: parcel.parcel
        });
      }
      if (parcel.stage === "Sold") {
        const handoverReference = `REVREC-${parcel.id}-HANDOVER`;
        if (!journals.some(item =>
          item.reference === handoverReference &&
          item.status === "Posted"
        )) {
          recognizeRevenue("Handover", parcel.price, {
            reference: handoverReference,
            date: parcel.updatedAt || today(),
            project: projectName(currentState, parcel.projectId),
            customer: parcel.customer,
            unit: parcel.parcel
          });
        }
      }

      if (!parcel.bookingRevenuePosted) {
        parcel.bookingRevenuePosted = true;
        changed = true;
      }
      if (!parcel.bookingReceivablePosted) {
        parcel.bookingReceivablePosted = true;
        changed = true;
      }
    });

  if (changed) saveState(currentState);
}

function loadState() {
  const stored = localStorage.getItem(STATE_KEY);
  if (!stored) {
    const state = demoState();
    saveState(state);
    return state;
  }
  const state = JSON.parse(stored);
  const collections = ["projects", "milestones", "tasks", "contractors", "siteUpdates", "risks", "boq", "parcels"];
  if (!state || typeof state !== "object" || collections.some(key => !Array.isArray(state[key]))) {
    throw new Error("Project workspace data is invalid. Export or repair the saved project data before continuing.");
  }
  if (ensureMinimumProjectCollections(state)) saveState(state);
  return state;
}

function saveState(state) {
  ensureMinimumProjectCollections(state);
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

function readRows(key) {
  const raw = localStorage.getItem(FINANCE_PREFIX + key);
  if (!raw) return [];
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows)) throw new Error(`Saved ${key} records are invalid.`);
  return rows;
}

function projectName(state, id) {
  return state.projects.find(project => project.id === id)?.name || id || "—";
}

function approvedUsage() {
  const raw = localStorage.getItem(INVENTORY_KEY);
  if (!raw) return [];
  const inventory = JSON.parse(raw);
  return Array.isArray(inventory.issues) ? inventory.issues.filter(issue => issue.status === "Approved") : [];
}

function issueForLine(line) {
  return approvedUsage().filter(issue =>
    issue.boqRef === line.boqRef &&
    (!issue.projectId || issue.projectId === line.projectId) &&
    (!issue.project || issue.project === line.projectId || issue.project === projectName(loadState(), line.projectId))
  );
}

function actualQty(line) {
  return issueForLine(line).reduce((sum, issue) => sum + Number(issue.quantity || 0), 0);
}

function scopeProgress(state, projectId, tower = "", floor = "", unit = "") {
  const rows = state.milestones.filter(item =>
    (!projectId || item.projectId === projectId) &&
    (!tower || item.tower === tower) &&
    (!floor || item.floor === floor) &&
    (!unit || item.unit === unit)
  );
  return rows.length ? Math.round(rows.reduce((sum, item) => sum + Number(item.progress || 0), 0) / rows.length) : 0;
}

function financialSummary() {
  const log = readRows("financial_log");
  const costs = readRows("costs");
  const budgets = readRows("budgets");
  const policies = readRows("revenue_policies");
  return { log, costs, budgets, policies };
}

function actualForBudget(budget, costs) {
  return costs.filter(cost => {
    if (cost.project !== budget.project || cost.budgetHead !== budget.budgetHead) return false;
    if (budget.tower && cost.tower !== budget.tower) return false;
    const period = String(budget.period || "");
    if (/^\d{4}$/.test(period)) return String(cost.date || "").startsWith(period);
    if (/^\d{4}-\d{2}$/.test(period)) return String(cost.date || "").startsWith(period);
    return true;
  }).reduce((sum, cost) => sum + Number(cost.amount || 0), 0);
}

const PROJECT_FIELDS = [
  { key: "name", label: "Project name", required: true },
  { key: "code", label: "Project code", required: true },
  { key: "location", label: "Location", required: true },
  { key: "landSize", label: "Land size (acres)", type: "number", min: 0, required: true },
  { key: "approvals", label: "Approvals status", required: true },
  { key: "phases", label: "Phases (comma separated)", type: "textarea", wide: true },
  { key: "towers", label: "Towers / blocks (comma separated)" },
  { key: "manager", label: "Project manager", required: true },
  { key: "startDate", label: "Start date", type: "date" },
  { key: "endDate", label: "Target completion", type: "date" },
  { key: "budget", label: "Approved budget (৳)", type: "number", min: 0 },
  { key: "status", label: "Project status", type: "select", options: ["Planning", "In Progress", "On Hold", "Completed"] }
];
const MILESTONE_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "name", label: "Milestone", type: "select", options: CONSTRUCTION_TEMPLATE, required: true },
  { key: "tower", label: "Tower / block", required: true },
  { key: "floor", label: "Floor / level" },
  { key: "unit", label: "Unit (optional)" },
  { key: "owner", label: "Engineer / contractor", required: true },
  { key: "plannedDate", label: "Planned date", type: "date", required: true },
  { key: "progress", label: "Progress (%)", type: "number", min: 0, max: 100, required: true }
];
const TASK_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "title", label: "Task / work order", required: true },
  { key: "scope", label: "Tower / floor / unit", required: true },
  { key: "assignedTo", label: "Assigned engineer", required: true },
  { key: "contractorId", label: "Contractor", type: "contractor" },
  { key: "dueDate", label: "Due date", type: "date", required: true },
  { key: "dependsOn", label: "Depends on", type: "task" }
];
const CONTRACTOR_FIELDS = [
  { key: "name", label: "Contractor name", required: true },
  { key: "trade", label: "Trade / specialty", required: true },
  { key: "contact", label: "Contact", required: true },
  { key: "contractRef", label: "Contract reference", required: true },
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "contractValue", label: "Contract value (৳)", type: "number", min: 0 },
  { key: "performance", label: "Performance score (%)", type: "number", min: 0, max: 100 },
  { key: "status", label: "Status", type: "select", options: ["Active", "On Hold", "Completed"] }
];
const UPDATE_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "milestoneId", label: "Milestone", type: "milestone", required: true },
  { key: "date", label: "Update date", type: "date", required: true },
  { key: "labourCount", label: "Labour count", type: "number", min: 0, required: true },
  { key: "weather", label: "Weather", type: "select", options: ["Clear", "Cloudy", "Rain", "Hot", "Other"] },
  { key: "progress", label: "Milestone progress (%)", type: "number", min: 0, max: 100, required: true },
  { key: "issues", label: "Issues / delay reasons", type: "textarea", wide: true },
  { key: "materials", label: "Materials used", type: "textarea", wide: true },
  { key: "photo", label: "Photo proof", type: "file", accept: "image/*" }
];
const RISK_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "kind", label: "Issue / risk type", type: "select", options: ["Safety", "Delay", "Shortage", "Quality", "Approval", "Escalation"], required: true },
  { key: "title", label: "Issue / risk", required: true },
  { key: "severity", label: "Severity", type: "select", options: ["Low", "Medium", "High", "Critical"], required: true },
  { key: "owner", label: "Action owner", required: true },
  { key: "dueDate", label: "Action due date", type: "date", required: true },
  { key: "mitigation", label: "Mitigation / action", type: "textarea", wide: true },
  { key: "status", label: "Status", type: "select", options: ["Open", "In Progress", "Escalated", "Resolved"] }
];
const BOQ_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "boqRef", label: "BOQ reference", required: true },
  { key: "itemCode", label: "Inventory item code", required: true },
  { key: "description", label: "BOQ item", required: true },
  { key: "tower", label: "Tower / block" },
  { key: "phase", label: "Phase", required: true },
  { key: "unit", label: "Unit", required: true },
  { key: "plannedQty", label: "BOQ quantity", type: "number", min: 0, required: true },
  { key: "rate", label: "Budget rate (৳)", type: "number", min: 0 }
];
const PARCEL_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "parcel", label: "Land parcel / plot", required: true },
  { key: "customer", label: "Lead / customer", required: true },
  { key: "area", label: "Area (sq ft)", type: "number", min: 0, required: true },
  { key: "price", label: "Agreed price (৳)", type: "number", min: 0, required: true }
];
const BUDGET_FIELDS = [
  { key: "project", label: "Project name", required: true },
  { key: "tower", label: "Tower / block" },
  { key: "budgetHead", label: "Budget head", required: true },
  { key: "period", label: "Period (YYYY or YYYY-MM)", required: true },
  { key: "budgetAmount", label: "Approved budget (৳)", type: "number", min: 0, required: true }
];
const POLICY_FIELDS = [
  { key: "name", label: "Policy name", required: true },
  { key: "bookingPercent", label: "Booking recognition (%)", type: "number", min: 0, max: 100, required: true },
  { key: "installmentPercent", label: "Installment recognition (%)", type: "number", min: 0, max: 100, required: true },
  { key: "handoverPercent", label: "Handover recognition (%)", type: "number", min: 0, max: 100, required: true },
  { key: "effectiveFrom", label: "Effective from", type: "date", required: true },
  { key: "status", label: "Status", type: "select", options: ["Active", "Inactive"] },
  { key: "notes", label: "Notes", type: "textarea", wide: true }
];
const COST_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "tower", label: "Tower / block" },
  { key: "unit", label: "Unit (optional)" },
  { key: "phase", label: "Phase", required: true },
  { key: "budgetHead", label: "Budget head", required: true },
  { key: "vendor", label: "Vendor / contractor", required: true },
  { key: "reference", label: "Invoice / source reference", required: true },
  { key: "amount", label: "Cost amount (৳)", type: "number", min: 0.01, required: true },
  { key: "date", label: "Cost date", type: "date", required: true },
  { key: "note", label: "Note", type: "textarea", wide: true }
];
const REVENUE_FIELDS = [
  { key: "event", label: "Revenue event", type: "select", options: ["Booking", "Installment", "Handover"], required: true },
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "unit", label: "Unit / parcel reference" },
  { key: "customer", label: "Customer", required: true },
  { key: "reference", label: "Booking / installment reference", required: true },
  { key: "amount", label: "Event amount (৳)", type: "number", min: 0.01, required: true }
];

const SECTION_LABELS = [
  ["overview", "Overview"], ["projects", "Project Setup"], ["milestones", "Milestones"],
  ["tasks", "Tasks & Work Orders"], ["contractors", "Contractors"], ["updates", "Daily Site Updates"],
  ["risks", "Issue / Risk Register"], ["boq", "BOQ Tracking"], ["parcels", "Land Sales"],
  ["finance", "Financials"], ["reports", "Project Reports"]
];

export async function initProjectWorkspace(root, roleId, user, moduleId = "projects", startSection = "") {
  let state = loadState();
  seedFinanceDemo(state);
  ensureBookedParcelFinance(state);
  state = loadState();
  let activeSection = startSection || (moduleId === "milestones" ? "milestones" : moduleId === "land-sales" ? "parcels" : "overview");
  let notice = "";
  const can = (module, action) => permissions.can(roleId, module, action);
  const canCreate = can(moduleId, "create");

  const refresh = () => {
    state = loadState();
    root.innerHTML = renderPage();
    bindPage();
  };

  function renderPage() {
    const pageTitle = moduleId === "milestones" ? "Project Milestones" : moduleId === "land-sales" ? "Land Sale Progress" : "Project Management";
    const visibleSections = moduleId === "land-sales"
      ? SECTION_LABELS.filter(([id]) => id === "parcels")
      : moduleId === "milestones"
      ? SECTION_LABELS.filter(([id]) => ["overview", "milestones", "tasks", "updates", "risks", "boq", "reports"].includes(id))
      : SECTION_LABELS;
    const tabs = visibleSections.map(([id, label]) => `<button class="pw-tab ${activeSection === id ? "is-active" : ""}" type="button" data-section="${id}">${esc(label)}</button>`).join("");
    const overallProgress = scopeProgress(state, "");
    const pendingApprovals = state.milestones.filter(item => item.progress >= 100 && item.status !== "Completed").length;
    const activeRisks = state.risks.filter(risk => risk.status !== "Resolved").length;
    const totalCost = financialSummary().costs.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const actions = `${can(moduleId, "export") ? '<button class="pw-button pw-light" data-action="export">Export CSV</button>' : ""}${sectionAddButton()}`;
    return `<section class="pw-page">
      <header class="pw-header">
        <div><span class="pw-eyebrow">REAL ESTATE ERP / PROJECT DELIVERY</span><h1>${esc(pageTitle)}</h1><p>Construction, land-sale, approval and project financial progress in one workspace.</p></div>
        <div class="pw-toolbar">${actions}</div>
      </header>
      <nav class="pw-tabs" aria-label="Project workflow sections">${tabs}</nav>
      <div class="pw-notice" role="status" aria-live="polite">${esc(notice)}</div>
      ${activeSection === "overview" ? renderOverview(overallProgress, pendingApprovals, activeRisks, totalCost) : ""}
      ${activeSection === "projects" ? renderProjects() : ""}
      ${activeSection === "milestones" ? renderMilestones() : ""}
      ${activeSection === "tasks" ? renderTasks() : ""}
      ${activeSection === "contractors" ? renderContractors() : ""}
      ${activeSection === "updates" ? renderUpdates() : ""}
      ${activeSection === "risks" ? renderRisks() : ""}
      ${activeSection === "boq" ? renderBoq() : ""}
      ${activeSection === "parcels" ? renderParcels() : ""}
      ${activeSection === "finance" ? renderFinance() : ""}
      ${activeSection === "reports" ? renderReports() : ""}
      <p class="pw-footnote">Project workflow and demo records are saved in this browser. Finance postings use the shared append-only accounting log; this prototype is not a production ERP database.</p>
    </section>`;
  }

  function sectionAddButton() {
    if (!canCreate) return "";
    const actions = {
      projects: ["project", "＋ Add project"],
      milestones: ["milestone", "＋ Add milestone"],
      tasks: ["task", "＋ New work order"],
      contractors: ["contractor", "＋ Add contractor"],
      updates: ["update", "＋ Daily update"],
      risks: ["risk", "＋ Log issue / risk"],
      boq: ["boq", "＋ Add BOQ line"],
      parcels: ["parcel", "＋ Add land lead"],
      finance: ["cost", "＋ Record project cost"]
    };
    const selected = actions[activeSection];
    if (!selected) return "";
    if (activeSection === "finance" && !permissions.can(roleId, "project-costing", "create")) return "";
    return `<button class="pw-button pw-primary" data-action="add" data-kind="${selected[0]}">${selected[1]}</button>`;
  }

  function renderOverview(overallProgress, pendingApprovals, activeRisks, totalCost) {
    return `<div class="pw-kpis">
      ${kpi("Projects", state.projects.length, "Active portfolio")}
      ${kpi("Construction progress", `${overallProgress}%`, "Weighted milestone average")}
      ${kpi("Approval gates", pendingApprovals, "Awaiting staged approvals")}
      ${kpi("Open risks", activeRisks, "Requires action owner")}
      ${kpi("Actual project costs", money(totalCost), "Posted to financial log")}
    </div>
    <div class="pw-grid-two">
      <section class="pw-panel"><header class="pw-panel-head"><div><h2>Project progress</h2><p>Milestone completion by project, tower and floor</p></div><button class="pw-button pw-light" data-section="milestones">View milestones</button></header>
        <div class="pw-project-progress">${state.projects.map(project => {
          const progress = scopeProgress(state, project.id);
          return `<article class="pw-progress-card"><div class="pw-split"><strong>${esc(project.name)}</strong><span>${progress}%</span></div><div class="pw-progress"><i style="width:${progress}%"></i></div><small>${esc(project.location)} · Target ${esc(project.endDate || "—")}</small></article>`;
        }).join("")}</div>
      </section>
      <section class="pw-panel"><header class="pw-panel-head"><div><h2>Approval gate queue</h2><p>Engineer → Project Manager → Management</p></div></header>
        ${state.milestones.filter(item => item.progress >= 100 && item.status !== "Completed").slice(0, 5).map(item => {
          const next = APPROVAL_STEPS[item.approvals?.length || 0];
          return `<article class="pw-queue-row"><div><strong>${esc(item.name)} · ${esc(item.tower || "Project")}</strong><small>${esc(projectName(state, item.projectId))} · awaiting ${esc(next?.label || "review")}</small></div><span class="pw-badge warning">${esc(item.status)}</span></article>`;
        }).join("") || '<p class="pw-empty">No milestone is waiting for approval.</p>'}
      </section>
    </div>
    ${renderProgressScopes()}
    <div class="pw-grid-two"><section class="pw-panel"><header class="pw-panel-head"><div><h2>Land-sale pipeline</h2><p>Lead → Negotiation → Legal check → Booking → Sold</p></div><button class="pw-button pw-light" data-section="parcels">Open parcels</button></header>${renderLandSummary()}</section>
    <section class="pw-panel"><header class="pw-panel-head"><div><h2>Open project risks</h2><p>Safety, delay, shortage and escalation</p></div><button class="pw-button pw-light" data-section="risks">Open register</button></header>${state.risks.filter(item => item.status !== "Resolved").slice(0, 4).map(item => `<article class="pw-queue-row"><div><strong>${esc(item.title)}</strong><small>${esc(projectName(state, item.projectId))} · owner ${esc(item.owner)}</small></div><span class="pw-badge ${item.severity === "High" || item.severity === "Critical" ? "danger" : "warning"}">${esc(item.severity)}</span></article>`).join("") || '<p class="pw-empty">No active risks.</p>'}</section></div>`;
  }

  function renderProgressScopes() {
    const groups = new Map();
    state.milestones.forEach(item => {
      const key = [item.projectId, item.tower || "", item.floor || ""].join("|");
      const group = groups.get(key) || { projectId: item.projectId, tower: item.tower, floor: item.floor, progress: 0, count: 0 };
      group.progress += Number(item.progress || 0);
      group.count += 1;
      groups.set(key, group);
    });
    const rows = [...groups.values()].map(group => {
      const progress = Math.round(group.progress / group.count);
      return `<tr><td>${esc(projectName(state, group.projectId))}</td><td>${esc(group.tower || "Project")}</td><td>${esc(group.floor || "All floors")}</td><td><div class="pw-progress"><i style="width:${progress}%"></i></div> ${progress}%</td></tr>`;
    }).join("");
    return `<section class="pw-panel"><header class="pw-panel-head"><div><h2>Progress by scope</h2><p>Computed from the latest milestone progress, not manually entered project totals</p></div></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Project</th><th>Tower / block</th><th>Floor / level</th><th>Progress</th></tr></thead><tbody>${rows || emptyRow(4)}</tbody></table></div></section>`;
  }

  function renderProjects() {
    return panel("Project Setup", "Location, land size, approvals, phases, ownership and timeline.", ["Project", "Location", "Land acres", "Approvals", "Phases", "Timeline", "Progress", "Status", "Actions"],
      state.projects.map(project => `<tr><td><strong>${esc(project.name)}</strong><small>${esc(project.code)}</small></td><td>${esc(project.location)}</td><td>${esc(project.landSize)}</td><td>${esc(project.approvals)}</td><td>${esc(project.phases)}</td><td>${esc(project.startDate)} – ${esc(project.endDate)}</td><td>${progressCell(scopeProgress(state, project.id))}</td><td>${badge(project.status)}</td><td>${editButton("project", project.id)}</td></tr>`).join(""));
  }

  function renderMilestones() {
    const rows = state.milestones.map(item => {
      const next = APPROVAL_STEPS[item.approvals?.length || 0];
      const canApprove = item.progress >= 100 && item.status !== "Completed" && next?.role === roleId;
      return `<tr><td><strong>${esc(item.name)}</strong><small>${esc(item.owner)}</small></td><td>${esc(projectName(state, item.projectId))}</td><td>${esc(item.tower || "—")} / ${esc(item.floor || "—")} ${item.unit ? `· ${esc(item.unit)}` : ""}</td><td>${esc(item.plannedDate || "—")}</td><td>${progressCell(item.progress)}</td><td>${badge(item.status)}</td><td>${approvalTrack(item.approvals)}</td><td>${canApprove ? `<button class="pw-button pw-small pw-primary" data-action="approve" data-id="${esc(item.id)}">Approve as ${esc(next.label)}</button> <button class="pw-button pw-small pw-light" data-action="reject" data-id="${esc(item.id)}">Request changes</button>` : "—"}</td></tr>`;
    }).join("");
    return `<section class="pw-panel"><header class="pw-panel-head"><div><h2>Milestone plan & approval gate</h2><p>Completion requires sequential Engineer → Project Manager → Management approval.</p></div><button class="pw-button pw-light" data-action="template">Load construction template</button></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Milestone / owner</th><th>Project</th><th>Tower / level / unit</th><th>Planned date</th><th>Progress</th><th>Status</th><th>Approval trail</th><th>Gate action</th></tr></thead><tbody>${rows || emptyRow(8)}</tbody></table></div></section>`;
  }

  function renderTasks() {
    const rows = state.tasks.map(task => {
      const dependency = state.tasks.find(item => item.id === task.dependsOn);
      const blocked = dependency && dependency.status !== "Completed";
      const canMove = can(moduleId, "edit") && task.status !== "Completed" && !blocked;
      return `<tr><td><strong>${esc(task.title)}</strong><small>${esc(task.scope)}</small></td><td>${esc(projectName(state, task.projectId))}</td><td>${esc(task.assignedTo)}</td><td>${esc(state.contractors.find(item => item.id === task.contractorId)?.name || "—")}</td><td>${esc(task.dueDate)}</td><td>${esc(dependency?.title || "—")}${blocked ? '<small class="pw-text-danger">Dependency incomplete</small>' : ""}</td><td>${badge(task.status)}</td><td>${canMove ? `<button class="pw-button pw-small pw-light" data-action="task-next" data-id="${esc(task.id)}">${task.status === "Open" ? "Start" : "Complete"}</button>` : "—"}</td></tr>`;
    }).join("");
    return panel("Tasks & Work Orders", "Assign work to engineers and contractors with due dates and dependency checks.", ["Task / work order", "Project", "Engineer", "Contractor", "Due", "Dependency", "Status", "Action"], rows);
  }

  function renderContractors() {
    const rows = state.contractors.map(contractor => `<tr><td><strong>${esc(contractor.name)}</strong><small>${esc(contractor.trade)}</small></td><td>${esc(contractor.contact)}</td><td>${esc(contractor.contractRef)}</td><td>${esc(projectName(state, contractor.projectId))}</td><td>${money(contractor.contractValue)}</td><td>${money(contractor.approvedBillAmount || 0)}</td><td>${contractor.performance}%</td><td>${(contractor.measurementBills || []).length} bill(s)</td><td>${editButton("contractor", contractor.id)} ${can(moduleId, "edit") ? `<button class="pw-button pw-small pw-light" data-action="bill" data-id="${esc(contractor.id)}">Measure bill</button>` : ""}</td></tr>`).join("");
    return panel("Contractor Management", "Profiles, contracts, approved measurement bills and performance tracking.", ["Contractor / trade", "Contact", "Contract", "Project", "Contract value", "Approved bills", "Performance", "Bills", "Actions"], rows);
  }

  function renderUpdates() {
    const rows = [...state.siteUpdates].sort((a, b) => b.date.localeCompare(a.date)).map(update => {
      const milestone = state.milestones.find(item => item.id === update.milestoneId);
      const image = update.photoData ? `<a href="${esc(update.photoData)}" target="_blank" rel="noopener"><img class="pw-photo" src="${esc(update.photoData)}" alt="Site proof: ${esc(update.photoName)}"></a>` : esc(update.photoName || "No photo");
      return `<tr><td>${esc(update.date)}</td><td>${esc(projectName(state, update.projectId))}</td><td>${esc(milestone?.name || "—")} · ${esc(update.tower || "—")} / ${esc(update.floor || "—")}</td><td>${update.labourCount}</td><td>${esc(update.weather)}</td><td>${esc(update.materials)}</td><td>${esc(update.issues)}</td><td>${progressCell(update.progress)}</td><td>${image}</td></tr>`;
    }).join("");
    return panel("Daily Site Updates", "Labour, weather, issues, materials used and photo proof. Each update refreshes its milestone progress.", ["Date", "Project", "Milestone / scope", "Labour", "Weather", "Materials used", "Issues / delay", "Progress", "Photo"], rows);
  }

  function renderRisks() {
    const rows = state.risks.map(risk => `<tr><td>${esc(risk.kind)}</td><td><strong>${esc(risk.title)}</strong><small>${esc(risk.mitigation)}</small></td><td>${esc(projectName(state, risk.projectId))}</td><td>${badge(risk.severity)}</td><td>${esc(risk.owner)}</td><td>${esc(risk.dueDate)}</td><td>${badge(risk.status)}</td><td>${editButton("risk", risk.id)} ${risk.status !== "Resolved" ? `<button class="pw-button pw-small pw-light" data-action="resolve-risk" data-id="${esc(risk.id)}">Resolve</button>` : ""}</td></tr>`).join("");
    return panel("Issue / Risk Register", "Track safety, delays, material shortages and escalations with an action owner.", ["Type", "Issue / mitigation", "Project", "Severity", "Owner", "Due", "Status", "Actions"], rows);
  }

  function renderBoq() {
    const rows = state.boq.map(line => {
      const issues = issueForLine(line);
      const actual = issues.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
      const wastage = issues.reduce((sum, item) => sum + Number(item.wastageQty || 0), 0);
      const variance = actual - Number(line.plannedQty || 0);
      return `<tr><td>${esc(line.boqRef)}</td><td><strong>${esc(line.description)}</strong><small>${esc(line.itemCode)}</small></td><td>${esc(projectName(state, line.projectId))}</td><td>${esc(line.tower || "—")} · ${esc(line.phase)}</td><td>${line.plannedQty} ${esc(line.unit)}</td><td>${actual} ${esc(line.unit)}<small>${issues.length} approved issue(s)</small></td><td class="${variance > 0 ? "pw-text-danger" : ""}">${variance > 0 ? "+" : ""}${variance} ${esc(line.unit)}</td><td>${wastage} ${esc(line.unit)}</td><td>${editButton("boq", line.id)}</td></tr>`;
    }).join("");
    return `<section class="pw-panel"><header class="pw-panel-head"><div><h2>BOQ vs actual usage</h2><p>Actuals read only approved material issue notes from Inventory, matched by BOQ reference.</p></div></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>BOQ ref</th><th>Item / code</th><th>Project</th><th>Scope</th><th>BOQ quantity</th><th>Issued actual</th><th>Variance</th><th>Reported wastage</th><th>Actions</th></tr></thead><tbody>${rows || emptyRow(9)}</tbody></table></div><p class="pw-footnote">Pending/rejected inventory issues are excluded. BOQ reference must match the issue note’s consumption reference.</p></section>`;
  }

  function renderParcels() {
    const rows = state.parcels.map(parcel => {
      const step = LAND_STAGES.indexOf(parcel.stage);
      const next = LAND_STAGES[step + 1];
      const canMove = can("sales-bookings", "edit") || can("land-sales", "edit") || can(moduleId, "edit");
      return `<tr><td><strong>${esc(parcel.parcel)}</strong><small>${esc(projectName(state, parcel.projectId))} · ${Number(parcel.area).toLocaleString()} sq ft</small></td><td>${esc(parcel.customer)}</td><td>${money(parcel.price)}</td><td><div class="pw-stage-track">${LAND_STAGES.map((stage, index) => `<span class="${index <= step ? "done" : ""}">${esc(stage)}</span>`).join("")}</div></td><td>${badge(parcel.stage)}</td><td>${next && canMove ? `<button class="pw-button pw-small pw-primary" data-action="land-next" data-id="${esc(parcel.id)}">Move to ${esc(next)}</button>` : "—"}</td></tr>`;
    }).join("");
    return panel("Land Sale Progress", "Move parcels through Lead → Negotiation → Legal Check → Booking → Sold.", ["Parcel / project", "Lead / customer", "Agreed value", "Progress", "Current stage", "Next step"], rows);
  }

  function renderFinance() {
    const finance = financialSummary();
    const canCost = permissions.can(roleId, "project-costing", "create");
    const canBudget = permissions.can(roleId, "budgets", "create");
    const canRevenue = permissions.can(roleId, "revenue-recognition", "create");
    const budgetRows = finance.budgets.map(budget => {
      const actual = actualForBudget(budget, finance.costs);
      const variance = Number(budget.budgetAmount || 0) - actual;
      return `<tr><td>${esc(budget.project)}</td><td>${esc(budget.tower || "All")}</td><td>${esc(budget.budgetHead)}</td><td>${esc(budget.period)}</td><td>${money(budget.budgetAmount)}</td><td>${money(actual)}</td><td class="${variance < 0 ? "pw-text-danger" : "pw-text-good"}">${money(variance)}</td></tr>`;
    }).join("");
    const costRows = finance.costs.slice(0, 40).map(cost => `<tr><td>${esc(cost.date)}</td><td>${esc(cost.project)}</td><td>${esc(cost.tower || "—")} · ${esc(cost.phase || "—")}</td><td>${esc(cost.budgetHead || "—")}</td><td>${esc(cost.reference || "—")}</td><td>${money(cost.amount)}</td></tr>`).join("");
    const logRows = finance.log.slice(0, 30).map(entry => `<tr><td>${esc(entry.date)}</td><td>${esc(entry.reference)}</td><td>${esc(entry.project || "—")}</td><td>${esc(entry.tower || "—")} · ${esc(entry.unit || "—")}</td><td>${esc(entry.customer || entry.vendor || "—")}</td><td>${esc(entry.account)}</td><td>${money(entry.debit)}</td><td>${money(entry.credit)}</td><td>${entry.immutable ? '<span class="pw-badge success">Immutable</span>' : '<span class="pw-badge warning">Review</span>'}</td></tr>`).join("");
    const policy = finance.policies.find(item => item.status === "Active");
    const progress = state.parcels.filter(item => item.stage === "Sold").length;
    return `${canBudget || canRevenue ? `<div class="pw-finance-actions">
      ${canBudget ? '<button class="pw-button pw-primary" data-action="add" data-kind="budget">＋ Set project budget</button>' : ""}
      ${canRevenue ? '<button class="pw-button pw-primary" data-action="add" data-kind="policy">＋ Configure revenue policy</button><button class="pw-button pw-light" data-action="add" data-kind="revenue">Recognize booking / installment / handover</button>' : ""}
    </div>` : ""}
    <div class="pw-kpis">${kpi("Posted costs", money(finance.costs.reduce((sum, item) => sum + Number(item.amount || 0), 0)), "By project and tower")}${kpi("Financial events", finance.log.length, "Append-only log entries")}${kpi("Budget lines", finance.budgets.length, "Actuals from posted costs")}${kpi("Active revenue policy", policy?.name || "Not configured", policy ? `${policy.bookingPercent}% / ${policy.installmentPercent}% / ${policy.handoverPercent}%` : "Configure to recognize")}</div>
    <section class="pw-panel"><header class="pw-panel-head"><div><h2>Budget vs Actual</h2><p>Actual cost is matched by project, tower, budget head and period.</p></div></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Project</th><th>Tower</th><th>Budget head</th><th>Period</th><th>Budget</th><th>Actual</th><th>Variance</th></tr></thead><tbody>${budgetRows || emptyRow(7)}</tbody></table></div></section>
    <section class="pw-panel"><header class="pw-panel-head"><div><h2>Project costing</h2><p>Every posted expense is classified by project, tower, phase and budget head.</p></div>${canCost ? '<button class="pw-button pw-light" data-action="add" data-kind="cost">＋ Record cost</button>' : ""}</header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Date</th><th>Project</th><th>Tower / phase</th><th>Budget head</th><th>Reference</th><th>Amount</th></tr></thead><tbody>${costRows || emptyRow(6)}</tbody></table></div></section>
    <section class="pw-panel"><header class="pw-panel-head"><div><h2>Immutable Financial Log</h2><p>Entries cannot be edited or deleted; corrections must be posted as reversals.</p></div></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Date</th><th>Reference</th><th>Project</th><th>Tower / unit</th><th>Customer / vendor</th><th>Account</th><th>Debit</th><th>Credit</th><th>Control</th></tr></thead><tbody>${logRows || emptyRow(9)}</tbody></table></div></section>
    <p class="pw-note">${progress} land parcel(s) sold. Revenue policy: ${esc(policy?.name || "No active policy")}.</p>`;
  }

  function renderReports() {
    const finance = financialSummary();
    const todayDate = new Date(`${today()}T00:00:00`);
    const reportRows = state.projects.map(project => {
      const progress = scopeProgress(state, project.id);
      const costs = finance.costs.filter(item => item.project === project.name).reduce((sum, item) => sum + Number(item.amount || 0), 0);
      const budget = finance.budgets.filter(item => item.project === project.name).reduce((sum, item) => sum + Number(item.budgetAmount || 0), 0);
      const late = state.milestones.filter(item => item.projectId === project.id && item.status !== "Completed" && item.plannedDate && new Date(`${item.plannedDate}T00:00:00`) < todayDate).length;
      const delays = state.risks.filter(item => item.projectId === project.id && item.kind === "Delay" && item.status !== "Resolved").map(item => item.title).join("; ");
      const start = new Date(`${project.startDate || today()}T00:00:00`);
      const elapsedDays = Math.max(1, Math.ceil((todayDate - start) / 86400000));
      const forecastDate = progress > 0 ? new Date(todayDate.getTime() + elapsedDays * ((100 - progress) / progress) * 86400000).toISOString().slice(0, 10) : "Not enough data";
      const variance = budget - costs;
      return `<tr><td><strong>${esc(project.name)}</strong><small>${esc(project.code)}</small></td><td>${progressCell(progress)}</td><td>${late}</td><td>${esc(delays || "—")}</td><td>${money(costs)} / ${money(budget)}</td><td class="${variance < 0 ? "pw-text-danger" : ""}">${money(variance)}</td><td>${esc(forecastDate)}</td></tr>`;
    }).join("");
    return `<section class="pw-panel"><header class="pw-panel-head"><div><h2>Project delivery report</h2><p>Timeline, delay reasons, cost variance and completion forecast.</p></div></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Project</th><th>Progress</th><th>Late milestones</th><th>Delay reasons</th><th>Actual / budget</th><th>Cost variance</th><th>Completion forecast*</th></tr></thead><tbody>${reportRows || emptyRow(7)}</tbody></table></div><p class="pw-footnote">* Forecast extrapolates elapsed calendar days against current average milestone progress; it is an operational estimate, not a committed completion date.</p></section>`;
  }

  function renderLandSummary() {
    return state.parcels.slice(0, 5).map(parcel => {
      const current = LAND_STAGES.indexOf(parcel.stage);
      const progress = Math.round(current / (LAND_STAGES.length - 1) * 100);
      return `<article class="pw-progress-card"><div class="pw-split"><strong>${esc(parcel.parcel)} · ${esc(parcel.customer)}</strong><span>${esc(parcel.stage)}</span></div><div class="pw-stage-progress"><i style="width:${progress}%"></i></div><small>${esc(projectName(state, parcel.projectId))} · ${money(parcel.price)}</small></article>`;
    }).join("") || '<p class="pw-empty">No land parcels yet.</p>';
  }

  function panel(title, subtitle, headers, rows) {
    return `<section class="pw-panel"><header class="pw-panel-head"><div><h2>${esc(title)}</h2><p>${esc(subtitle)}</p></div></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr>${headers.map(item => `<th>${esc(item)}</th>`).join("")}</tr></thead><tbody>${rows || emptyRow(headers.length)}</tbody></table></div></section>`;
  }

  function kpi(label, value, note) {
    return `<article class="pw-kpi"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></article>`;
  }
  function emptyRow(columns) { return `<tr><td class="pw-empty" colspan="${columns}">No records yet.</td></tr>`; }
  function badge(value) {
    const tone = /completed|approved|sold|resolved|active/i.test(String(value)) ? "success" : /risk|hold|change|required|negotiation|pending|high|critical|escalated/i.test(String(value)) ? "warning" : "";
    return `<span class="pw-badge ${tone}">${esc(value || "—")}</span>`;
  }
  function progressCell(value) {
    const progress = Math.max(0, Math.min(100, Number(value) || 0));
    return `<span class="pw-progress"><i style="width:${progress}%"></i></span>${progress}%`;
  }
  function approvalTrack(approvals = []) {
    return `<div class="pw-approval-track">${APPROVAL_STEPS.map((step, index) => `<span class="${approvals[index]?.role === step.role ? "approved" : ""}">${esc(step.label)}</span>`).join("")}</div>`;
  }
  function editButton(kind, id) {
    return can(moduleId, "edit") ? `<button class="pw-button pw-small pw-light" data-action="edit" data-kind="${kind}" data-id="${esc(id)}">Edit</button>` : "—";
  }

  function bindPage() {
    root.querySelectorAll("[data-section]").forEach(button => button.addEventListener("click", () => {
      activeSection = button.dataset.section;
      notice = "";
      refresh();
    }));
    root.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => {
      const { action, kind, id } = button.dataset;
      try {
        if (action === "add") openForm(kind);
        else if (action === "edit") openForm(kind, findRecord(kind, id));
        else if (action === "approve") approveMilestone(id);
        else if (action === "reject") rejectMilestone(id);
        else if (action === "task-next") moveTask(id);
        else if (action === "resolve-risk") resolveRisk(id);
        else if (action === "land-next") advanceParcel(id);
        else if (action === "template") chooseTemplateProject();
        else if (action === "bill") openBillForm(id);
        else if (action === "export") exportCurrent();
      } catch (error) {
        showNotice(error.message || "Unable to complete that action.");
      }
    }));
  }

  function findRecord(kind, id) {
    const source = {
      project: state.projects, milestone: state.milestones, task: state.tasks,
      contractor: state.contractors, risk: state.risks, boq: state.boq,
      parcel: state.parcels
    }[kind];
    return source?.find(item => item.id === id) || null;
  }

  function fieldsFor(kind) {
    return {
      project: PROJECT_FIELDS, milestone: MILESTONE_FIELDS, task: TASK_FIELDS,
      contractor: CONTRACTOR_FIELDS, update: UPDATE_FIELDS, risk: RISK_FIELDS,
      boq: BOQ_FIELDS, parcel: PARCEL_FIELDS, budget: BUDGET_FIELDS,
      policy: POLICY_FIELDS, cost: COST_FIELDS, revenue: REVENUE_FIELDS
    }[kind] || [];
  }

  function fieldOptions(field) {
    if (field.type === "project") return state.projects.map(item => ({ value: item.id, label: item.name }));
    if (field.type === "contractor") return state.contractors.map(item => ({ value: item.id, label: item.name }));
    if (field.type === "milestone") return state.milestones.map(item => ({ value: item.id, label: `${item.name} · ${projectName(state, item.projectId)} · ${item.tower || "Project"}` }));
    if (field.type === "task") return state.tasks.filter(item => item.status !== "Completed").map(item => ({ value: item.id, label: `${item.title} (${item.status})` }));
    return (field.options || []).map(value => ({ value, label: value }));
  }

  function fieldMarkup(field, value = "") {
    const required = field.required ? "required" : "";
    const wide = field.wide ? "pw-field-wide" : "";
    const valueAttr = `value="${esc(value)}"`;
    if (field.type === "textarea") return `<label class="pw-field ${wide}"><span>${esc(field.label)}${field.required ? " *" : ""}</span><textarea name="${esc(field.key)}" ${required}>${esc(value)}</textarea></label>`;
    if (field.type === "select" || ["project", "contractor", "milestone", "task"].includes(field.type)) {
      const options = fieldOptions(field);
      return `<label class="pw-field ${wide}"><span>${esc(field.label)}${field.required ? " *" : ""}</span><select name="${esc(field.key)}" ${required}><option value="">Select…</option>${options.map(option => `<option value="${esc(option.value)}" ${String(value) === String(option.value) ? "selected" : ""}>${esc(option.label)}</option>`).join("")}</select></label>`;
    }
    if (field.type === "file") return `<label class="pw-field ${wide}"><span>${esc(field.label)}</span><input name="${esc(field.key)}" type="file" accept="${esc(field.accept || "*/*")}"><small>Image only; maximum file size 400 KB.</small></label>`;
    const min = field.min !== undefined ? `min="${field.min}"` : "";
    const max = field.max !== undefined ? `max="${field.max}"` : "";
    const step = field.type === "number" ? 'step="any"' : "";
    return `<label class="pw-field ${wide}"><span>${esc(field.label)}${field.required ? " *" : ""}</span><input name="${esc(field.key)}" type="${esc(field.type || "text")}" ${valueAttr} ${min} ${max} ${step} ${required}></label>`;
  }

  function openForm(kind, record = null) {
    const requiredPermission = kind === "budget"
      ? "budgets"
      : ["policy", "revenue"].includes(kind)
      ? "revenue-recognition"
      : kind === "cost"
      ? "project-costing"
      : moduleId;
    if (!permissions.can(roleId, requiredPermission, record ? "edit" : "create")) {
      throw new Error("You do not have permission to change this project record.");
    }
    const fields = fieldsFor(kind);
    const initial = { date: today(), status: kind === "project" ? "Planning" : "Active", ...record };
    const title = record ? "Edit record" : `Add ${kind === "cost" ? "project cost" : kind === "budget" ? "budget" : kind === "policy" ? "revenue policy" : kind === "revenue" ? "revenue event" : kind}`;
    const overlay = document.createElement("div");
    overlay.className = "pw-modal-backdrop";
    overlay.innerHTML = `<section class="pw-modal" role="dialog" aria-modal="true" aria-labelledby="pw-modal-title"><form data-modal-form><header class="pw-modal-head"><div><span class="pw-eyebrow">PROJECT WORKFLOW</span><h2 id="pw-modal-title">${esc(title)}</h2></div><button type="button" class="pw-close" data-close aria-label="Close dialog">×</button></header><div class="pw-form-grid">${fields.map(field => fieldMarkup(field, initial[field.key] ?? "")).join("")}</div><p class="pw-modal-error" role="alert"></p><footer class="pw-modal-actions"><button type="button" class="pw-button pw-light" data-close>Cancel</button><button class="pw-button pw-primary" type="submit">Save record</button></footer></form></section>`;
    document.body.append(overlay);
    const form = overlay.querySelector("[data-modal-form]");
    overlay.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => overlay.remove()));
    overlay.addEventListener("click", event => { if (event.target === overlay) overlay.remove(); });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      try {
        const data = Object.fromEntries(fields.filter(field => field.type !== "file").map(field => {
          const input = form.elements.namedItem(field.key);
          return [field.key, field.type === "number" ? Number(input.value || 0) : String(input.value || "").trim()];
        }));
        const file = form.elements.namedItem("photo")?.files?.[0];
        if (file) {
          if (!file.type.startsWith("image/")) throw new Error("Select an image file for photo proof.");
          if (file.size > 400 * 1024) throw new Error("Photo must be 400 KB or smaller to fit browser-local storage.");
          data.photoData = await fileToDataUrl(file);
          data.photoName = file.name;
        }
        saveRecord(kind, data, record);
        overlay.remove();
        notice = "Record saved.";
        refresh();
      } catch (error) {
        overlay.querySelector(".pw-modal-error").textContent = error.message || "Unable to save record.";
      }
    });
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read the selected photo."));
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
  }

  function saveRecord(kind, data, record) {
    if (kind === "project") {
      if (state.projects.some(item => item.code.toLowerCase() === data.code.toLowerCase() && item.id !== record?.id)) throw new Error("Project code must be unique.");
      if (record) Object.assign(record, data);
      else state.projects.unshift({ id: newId("PRJ"), ...data });
    } else if (kind === "milestone") {
      if (data.progress < 0 || data.progress > 100) throw new Error("Milestone progress must be between 0 and 100.");
      const milestone = { id: newId("MS"), ...data, status: data.progress >= 100 ? "Awaiting Engineer Approval" : "In Progress", approvals: [], approvalHistory: [] };
      state.milestones.unshift(milestone);
    } else if (kind === "task") {
      if (data.dependsOn) {
        const dependency = state.tasks.find(item => item.id === data.dependsOn);
        if (!dependency || dependency.projectId !== data.projectId) throw new Error("A task dependency must exist in the same project.");
        if (record && createsTaskCycle(record.id, data.dependsOn)) throw new Error("Task dependency would create a cycle.");
      }
      if (record) Object.assign(record, data);
      else state.tasks.unshift({ id: newId("TSK"), ...data, status: "Open" });
    } else if (kind === "contractor") {
      if (record) Object.assign(record, data);
      else state.contractors.unshift({ id: newId("CON"), ...data, paidAmount: 0, measurementBills: [] });
    } else if (kind === "update") {
      const milestone = state.milestones.find(item => item.id === data.milestoneId);
      if (!milestone || milestone.projectId !== data.projectId) throw new Error("Choose a milestone belonging to the selected project.");
      if (data.progress < 0 || data.progress > 100) throw new Error("Progress must be between 0 and 100.");
      const update = { id: newId("UPD"), ...data, tower: milestone.tower, floor: milestone.floor, unit: milestone.unit, photoData: data.photoData || "", photoName: data.photoName || "" };
      state.siteUpdates.unshift(update);
      milestone.progress = data.progress;
      if (data.progress >= 100) {
        milestone.status = "Awaiting Engineer Approval";
        milestone.approvals = [];
      } else {
        milestone.status = "In Progress";
        milestone.approvals = [];
      }
    } else if (kind === "risk") {
      if (record) Object.assign(record, data);
      else state.risks.unshift({ id: newId("RSK"), ...data });
    } else if (kind === "boq") {
      if (state.boq.some(item => item.boqRef.toLowerCase() === data.boqRef.toLowerCase() && item.id !== record?.id)) throw new Error("BOQ reference must be unique.");
      if (record) Object.assign(record, data);
      else state.boq.unshift({ id: newId("BOQ"), ...data });
    } else if (kind === "parcel") {
      state.parcels.unshift({ id: newId("PAR"), ...data, stage: "Lead", updatedAt: today(), bookingRevenuePosted: false });
    } else if (kind === "budget") {
      if (!/^\d{4}(?:-(0[1-9]|1[0-2]))?$/.test(String(data.period || ""))) throw new Error("Budget period must use YYYY or YYYY-MM format.");
      const rows = readRows("budgets");
      if (rows.some(item => item.project === data.project && item.tower === data.tower && item.budgetHead === data.budgetHead && item.period === data.period)) throw new Error("A budget already exists for that project, tower, head and period.");
      rows.unshift({ id: newId("BUD"), ...data, createdAt: new Date().toISOString() });
      localStorage.setItem(FINANCE_PREFIX + "budgets", JSON.stringify(rows));
    } else if (kind === "policy") {
      const total = data.bookingPercent + data.installmentPercent + data.handoverPercent;
      if (Math.abs(total - 100) > 0.001) throw new Error("Booking, installment and handover recognition percentages must total 100%.");
      const rows = readRows("revenue_policies");
      if (rows.some(item => item.name.toLowerCase() === data.name.toLowerCase())) throw new Error("A policy with this name already exists.");
      if (data.status === "Active") rows.forEach(item => { item.status = "Inactive"; });
      rows.unshift({ id: newId("POL"), ...data, createdAt: new Date().toISOString() });
      localStorage.setItem(FINANCE_PREFIX + "revenue_policies", JSON.stringify(rows));
    } else if (kind === "cost") {
      const project = state.projects.find(item => item.id === data.projectId);
      if (!project) throw new Error("Select a valid project.");
      postTransaction({
        date: data.date, reference: data.reference, description: data.note || `Project cost — ${data.budgetHead}`,
        project: project.name, tower: data.tower, phase: data.phase, unit: data.unit, vendor: data.vendor, source: "Project Costing",
        lines: [
          { account: "Construction Expense", debit: data.amount, credit: 0, budgetHead: data.budgetHead },
          { account: "Accounts Payable", debit: 0, credit: data.amount, budgetHead: data.budgetHead }
        ]
      });
    } else if (kind === "revenue") {
      const project = state.projects.find(item => item.id === data.projectId);
      if (!project) throw new Error("Select a valid project.");
      recognizeRevenue(data.event, data.amount, { reference: data.reference, project: project.name, unit: data.unit, customer: data.customer });
    }
    saveState(state);
  }

  function createsTaskCycle(taskId, dependencyId) {
    let current = dependencyId;
    const seen = new Set([taskId]);
    while (current) {
      if (seen.has(current)) return true;
      seen.add(current);
      current = state.tasks.find(item => item.id === current)?.dependsOn;
    }
    return false;
  }

  function approveMilestone(id) {
    const item = state.milestones.find(row => row.id === id);
    if (!item) throw new Error("Milestone not found.");
    const step = APPROVAL_STEPS[item.approvals?.length || 0];
    if (item.progress < 100 || item.status === "Completed") throw new Error("Milestone must reach 100% before the approval gate.");
    if (!step || step.role !== roleId) throw new Error("This approval step must be completed by the assigned role, in order.");
    const actor = user?.name || permissions.getRoleLabel(roleId);
    const approval = { role: step.role, label: step.label, approvedBy: actor, approvedAt: new Date().toISOString() };
    item.approvals = [...(item.approvals || []), approval];
    item.approvalHistory = [...(item.approvalHistory || []), { ...approval, action: "Approved" }];
    if (item.approvals.length === APPROVAL_STEPS.length) {
      item.status = "Completed";
      item.actualDate = today();
    } else {
      item.status = `Awaiting ${APPROVAL_STEPS[item.approvals.length].label} Approval`;
    }
    saveState(state);
    notice = `${step.label} approval recorded.`;
    refresh();
  }

  function rejectMilestone(id) {
    const item = state.milestones.find(row => row.id === id);
    if (!item) throw new Error("Milestone not found.");
    const step = APPROVAL_STEPS[item.approvals?.length || 0];
    if (!step || step.role !== roleId || item.progress < 100) throw new Error("Only the current approver can request changes.");
    const reason = window.prompt("Enter the reason for requesting changes:");
    if (!reason?.trim()) return;
    item.status = "Changes Required";
    item.progress = 99;
    item.approvals = [];
    item.approvalHistory = [...(item.approvalHistory || []), { role: step.role, label: step.label, approvedBy: user?.name || step.label, approvedAt: new Date().toISOString(), action: "Changes Required", reason: reason.trim() }];
    saveState(state);
    refresh();
  }

  function moveTask(id) {
    const task = state.tasks.find(item => item.id === id);
    if (!task) throw new Error("Task not found.");
    if (!can(moduleId, "edit")) throw new Error("You do not have permission to update work orders.");
    if (task.dependsOn) {
      const dependency = state.tasks.find(item => item.id === task.dependsOn);
      if (dependency && dependency.status !== "Completed") throw new Error(`Complete prerequisite "${dependency.title}" first.`);
    }
    task.status = task.status === "Open" ? "In Progress" : "Completed";
    saveState(state);
    refresh();
  }

  function resolveRisk(id) {
    if (!can(moduleId, "edit")) throw new Error("You do not have permission to update risks.");
    const risk = state.risks.find(item => item.id === id);
    if (risk) risk.status = "Resolved";
    saveState(state);
    refresh();
  }

  function advanceParcel(id) {
    const parcel = state.parcels.find(item => item.id === id);
    if (!parcel) throw new Error("Land parcel not found.");
    if (!can("sales-bookings", "edit") && !can(moduleId, "edit")) throw new Error("You do not have permission to move this parcel.");
    const index = LAND_STAGES.indexOf(parcel.stage);
    if (index < 0 || index >= LAND_STAGES.length - 1) return;
    const next = LAND_STAGES[index + 1];
    if (next === "Booking") {
      const project = state.projects.find(item => item.id === parcel.projectId);
      createReceivable({
        customer: parcel.customer,
        installmentRef: `${parcel.id}-BOOKING`,
        bookingRef: parcel.id,
        project: project?.name || "",
        unit: parcel.parcel,
        date: today(),
        dueDate: today(),
        amount: Number(parcel.price),
        description: `Booked land parcel — ${parcel.parcel}`,
        source: "Land Sale Booking",
        sourceId: `land-parcel:${parcel.id}`
      });
      recognizeRevenue("Booking", Number(parcel.price), {
        reference: `REVREC-${parcel.id}-BOOKING`,
        project: project?.name || "",
        customer: parcel.customer,
        unit: parcel.parcel
      });
      parcel.bookingRevenuePosted = true;
      parcel.bookingReceivablePosted = true;
    } else if (next === "Sold") {
      const project = state.projects.find(item => item.id === parcel.projectId);
      recognizeRevenue("Handover", Number(parcel.price), {
        reference: `REVREC-${parcel.id}-HANDOVER`,
        date: today(),
        project: project?.name || "",
        customer: parcel.customer,
        unit: parcel.parcel
      });
    }
    parcel.stage = next;
    parcel.updatedAt = today();
    saveState(state);
    refresh();
  }

  function chooseTemplateProject() {
    if (!can(moduleId, "create")) throw new Error("You do not have permission to add milestone templates.");
    const projectId = window.prompt(`Project code for the construction template:\n${state.projects.map(item => `${item.code} — ${item.name}`).join("\n")}`);
    if (!projectId) return;
    const project = state.projects.find(item => item.id === projectId || item.code === projectId);
    if (!project) throw new Error("Project code not found.");
    const towers = String(project.towers || "A").split(",").map(value => value.trim()).filter(Boolean);
    const created = [];
    towers.forEach(tower => CONSTRUCTION_TEMPLATE.forEach(name => {
      if (state.milestones.some(item => item.projectId === project.id && item.tower === tower && item.name === name)) return;
      created.push({ id: newId("MS"), projectId: project.id, name, tower, floor: "", unit: "", owner: project.manager, plannedDate: project.endDate || "", progress: 0, status: "In Progress", approvals: [], approvalHistory: [] });
    }));
    state.milestones.unshift(...created);
    saveState(state);
    refresh();
    showNotice(`${created.length} milestone(s) added from the construction template.`);
  }

  function openBillForm(contractorId) {
    const contractor = state.contractors.find(item => item.id === contractorId);
    if (!contractor) throw new Error("Contractor not found.");
    if (!can(moduleId, "edit")) throw new Error("You do not have permission to record measurement bills.");
    const overlay = document.createElement("div");
    overlay.className = "pw-modal-backdrop";
    overlay.innerHTML = `<section class="pw-modal" role="dialog" aria-modal="true"><form data-bill-form><header class="pw-modal-head"><div><span class="pw-eyebrow">CONTRACTOR MEASUREMENT</span><h2>${esc(contractor.name)} · New bill</h2></div><button type="button" class="pw-close" data-close>×</button></header><div class="pw-form-grid"><label class="pw-field"><span>Bill date *</span><input name="date" type="date" value="${today()}" required></label><label class="pw-field"><span>Measured work *</span><input name="work" required></label><label class="pw-field"><span>Claimed amount (৳) *</span><input name="amount" type="number" min="0.01" step="0.01" required></label><label class="pw-field"><span>Approved amount (৳) *</span><input name="approvedAmount" type="number" min="0" step="0.01" value="0" required></label></div><p class="pw-modal-error" role="alert"></p><footer class="pw-modal-actions"><button type="button" class="pw-button pw-light" data-close>Cancel</button><button class="pw-button pw-primary">Save bill</button></footer></form></section>`;
    document.body.append(overlay);
    overlay.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => overlay.remove()));
    overlay.querySelector("form").addEventListener("submit", event => {
      event.preventDefault();
      const form = event.currentTarget;
      const amount = Number(form.elements.amount.value);
      const approvedAmount = Number(form.elements.approvedAmount.value);
      try {
        if (approvedAmount > amount) throw new Error("Approved amount cannot exceed the claimed amount.");
        const bill = { id: newId("MB"), date: form.elements.date.value, work: form.elements.work.value.trim(), amount, approvedAmount, status: approvedAmount > 0 ? "Approved" : "Submitted" };
        contractor.measurementBills ||= [];
        contractor.measurementBills.unshift(bill);
        if (approvedAmount > 0) {
          const project = state.projects.find(item => item.id === contractor.projectId);
          postTransaction({
            date: bill.date, reference: bill.id, description: `Contractor measurement bill — ${bill.work}`,
            project: project?.name || "", phase: "Contractor Works", vendor: contractor.name, source: "Contractor Measurement",
            lines: [
              { account: "Construction Expense", debit: approvedAmount, credit: 0, budgetHead: "Contractor Works" },
              { account: "Accounts Payable", debit: 0, credit: approvedAmount, budgetHead: "Contractor Works" }
            ]
          });
          contractor.approvedBillAmount = Number(contractor.approvedBillAmount || 0) + approvedAmount;
        }
        saveState(state);
        overlay.remove();
        refresh();
        showNotice("Measurement bill saved.");
      } catch (error) {
        overlay.querySelector(".pw-modal-error").textContent = error.message || "Unable to save measurement bill.";
      }
    });
  }

  function showNotice(message) {
    notice = message;
    const target = root.querySelector(".pw-notice");
    if (target) target.textContent = message;
  }

  function exportCurrent() {
    const rowsBySection = {
      projects: state.projects, milestones: state.milestones, tasks: state.tasks,
      contractors: state.contractors, updates: state.siteUpdates, risks: state.risks,
      boq: state.boq, parcels: state.parcels
    };
    const rows = rowsBySection[activeSection] || state.projects;
    const columns = [...new Set(rows.flatMap(row => Object.keys(row).filter(key => !["photoData", "approvalHistory"].includes(key))))];
    const csv = [columns.join(","), ...rows.map(row => columns.map(key => `"${String(Array.isArray(row[key]) ? row[key].map(item => item.label || item.role || "").join("; ") : row[key] ?? "").replace(/"/g, '""')}"`).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `project-${activeSection}-${today()}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  refresh();
  return { destroy() { root.replaceChildren(); } };
}
