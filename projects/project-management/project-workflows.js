import { permissions } from "../../assets/js/core/permissions.js";
<<<<<<< HEAD
import { storage } from "../../assets/js/core/storage.js";
import { routeUrl } from "../../assets/js/core/routes.js";
=======
>>>>>>> 7249f9c (create real-estate inventory)
import {
  createReceivable,
  postTransaction,
  recognizeRevenue
} from "../../finance/accounting.js";

const STATE_KEY = "estatepro_project_part_a_v1";
const INVENTORY_KEY = "estatepro_inventory_state_v2";
const FINANCE_PREFIX = "estatepro_phase5_";
<<<<<<< HEAD
const TEAM_KEY = "saas-team";
const KATHA_TO_ACRE = 0.0165;
const BOQ_MIGRATION_KEY = "estatepro_boq_dynamic_fields_migration_v1";
const STANDARD_PHASES = ["Piling", "Structure", "Brickwork", "Plaster", "MEP", "Finishing"];

const APPROVAL_STEPS = [
  { role: "engineer", label: "Engineer", allowedRoles: ["engineer", "civil_engineer", "site_engineer"] },
  { role: "project_manager", label: "Project Manager", allowedRoles: ["project_manager"] },
  { role: "management", label: "Management", allowedRoles: ["management"] }
];

const LAND_STAGES = ["Lead", "Negotiation", "Legal Check", "Booking", "Sold"];

const CONSTRUCTION_TEMPLATE = [
  { name: "Piling", offsetDays: 14 },
  { name: "Structure", offsetDays: 45 },
  { name: "Brickwork", offsetDays: 75 },
  { name: "Plaster", offsetDays: 105 },
  { name: "MEP", offsetDays: 135 },
  { name: "Finishing", offsetDays: 165 }
];

const SECTION_META = {
  overview: { title: "Project Overview", subtitle: "Portfolio progress, late milestones, approval gate queue, risks and project costs.", perm: "projects" },
  projects: { title: "Project Setup", subtitle: "Location, land area, approvals, phases, PM ownership, budget and timeline.", perm: "project-setup" },
  milestones: { title: "Project Milestones", subtitle: "Track project phases, due dates, progress and sequential gate approvals.", perm: "milestones" },
  tasks: { title: "Tasks & Work Orders", subtitle: "Assign milestone-linked work orders to engineers and contractors.", perm: "tasks" },
  contractors: { title: "Contractors", subtitle: "Contractor profiles, contracts, approved measurement bills and performance.", perm: "contractors" },
  updates: { title: "Daily Site Updates", subtitle: "Labour, weather, materials, delays and photo proof linked to milestones.", perm: "daily-updates" },
  risks: { title: "Issue / Risk Register", subtitle: "Track safety, delays, shortages and escalations with assigned action owners.", perm: "project-issues" },
  boq: { title: "BOQ Tracking", subtitle: "Live BOQ vs approved Inventory Material Issue Notes and PR raising.", perm: "boq" },
  parcels: { title: "Land Sales", subtitle: "Shared parcel tracking pipeline: Lead → Negotiation → Legal Check → Booking → Sold.", perm: "project-land-sales" },
  finance: { title: "Project Financials", subtitle: "Budget vs Actual, project costing and immutable financial log.", perm: "project-financials" },
  reports: { title: "Project Reports", subtitle: "Progress, late milestones, Project Setup budget variance and completion forecast.", perm: "project-reports" },
  "approval-gate": { title: "Approval Gate", subtitle: "Sequential Engineer → Project Manager → Management milestone sign-off queue.", perm: "approval-gate" }
};

const HUB_SECTIONS = [
  { moduleId: "project-setup", title: "Project Setup", desc: "Create projects, assign PMs & budgets" },
  { moduleId: "milestones", title: "Project Milestones", desc: "Templates, due dates & late tracking" },
  { moduleId: "tasks", title: "Tasks & Work Orders", desc: "Milestone-linked engineer tasks" },
  { moduleId: "contractors", title: "Contractors", desc: "Contracts & measurement bills" },
  { moduleId: "daily-updates", title: "Daily Site Updates", desc: "Site logs, labour & photo proof" },
  { moduleId: "project-issues", title: "Issue / Risk Register", desc: "Safety, delays & mitigation" },
  { moduleId: "boq", title: "BOQ Tracking", desc: "Live usage vs plan & Raise PR" },
  { moduleId: "project-land-sales", title: "Land Sales", desc: "Shared parcel tracking stages" },
  { moduleId: "project-financials", title: "Financials", desc: "Budgets, costing & ledger log" },
  { moduleId: "project-reports", title: "Project Reports", desc: "Budget variance & late milestones" },
  { moduleId: "approval-gate", title: "Approval Gate", desc: "Engineer → PM → Management queue" },
  { moduleId: "architect", title: "Architect Portal", desc: "Drawings & spec release control" }
];

const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

=======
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
>>>>>>> 7249f9c (create real-estate inventory)
const money = value => `৳${Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
const newId = prefix => `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`;
const today = () => new Date().toISOString().slice(0, 10);

<<<<<<< HEAD
function addDays(isoDate, days) {
  const base = isoDate ? new Date(`${isoDate}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return today();
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

function showToast(message, type = "success") {
  let stack = document.querySelector(".pw-toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "pw-toast-stack";
    document.body.appendChild(stack);
  }
  const toast = document.createElement("div");
  toast.className = `pw-toast ${type === "error" ? "is-error" : ""}`;
  toast.textContent = message;
  stack.appendChild(toast);
  setTimeout(() => toast.remove(), 3600);
}

function readTeamMembers() {
  try {
    const raw = JSON.parse(localStorage.getItem(TEAM_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function isMemberActive(member) {
  return String(member?.status || "Active").toLowerCase() === "active";
}

function memberRoleId(member) {
  if (member?.roleId) return String(member.roleId).toLowerCase();
  return String(member?.role || "").trim().toLowerCase().replace(/\s+/g, "_");
}

function getActiveProjectManagers() {
  return readTeamMembers().filter(member =>
    isMemberActive(member) && memberRoleId(member) === "project_manager"
  );
}

function getActiveProjectStaff() {
  const allowed = new Set(["civil_engineer", "site_engineer", "engineer", "project_manager"]);
  return readTeamMembers().filter(member =>
    isMemberActive(member) && allowed.has(memberRoleId(member))
  );
}

function formatLandArea(project) {
  const unit = project.landSizeUnit === "katha" ? "katha" : "acre";
  const val = Number(project.landSizeValue ?? project.landSize ?? 0);
  if (unit === "katha") {
    const acres = Number(project.landSize ?? (val * KATHA_TO_ACRE)).toFixed(4);
    return `${val} katha (${acres} acre)`;
  }
  return `${val} acre`;
}

function isMilestoneLate(item) {
  return Boolean(
    item?.plannedDate &&
    item.plannedDate < today() &&
    Number(item.progress || 0) < 100 &&
    item.status !== "Completed"
  );
}

=======
>>>>>>> 7249f9c (create real-estate inventory)
function demoState() {
  const legacy = JSON.parse(localStorage.getItem("estatepro_workspace_projects") || "null");
  const legacyProjects = Array.isArray(legacy) ? legacy : [];
  const seededProjects = [
<<<<<<< HEAD
    { id: "PRJ-001", code: "PRJ-001", name: "Lakeview Residence", location: "Uttara, Dhaka", manager: "Imran Hossain", landSize: 4.2, landSizeValue: 4.2, landSizeUnit: "acre", approvals: "RAJUK approved", phases: "Piling, Structure, Brickwork, Plaster, MEP, Finishing", towers: "A, B", startDate: "2026-01-10", endDate: "2027-12-30", budget: 185000000, status: "In Progress" },
    { id: "PRJ-002", code: "PRJ-002", name: "Green Heights", location: "Bashundhara, Dhaka", manager: "Imran Hossain", landSize: 2.8, landSizeValue: 2.8, landSizeUnit: "acre", approvals: "RAJUK review", phases: "Structure, MEP, Finishing", towers: "A", startDate: "2026-03-01", endDate: "2028-03-31", budget: 142000000, status: "Planning" },
    { id: "PRJ-003", code: "PRJ-003", name: "Riverside Villas", location: "Purbachal, Dhaka", manager: "Imran Hossain", landSize: 6.1, landSizeValue: 6.1, landSizeUnit: "acre", approvals: "Environmental clearance pending", phases: "Land development, Structure, Finishing", towers: "Villas", startDate: "2025-05-01", endDate: "2026-12-30", budget: 96000000, status: "On Hold" }
=======
    { id: "PRJ-001", code: "PRJ-001", name: "Lakeview Residence", location: "Uttara, Dhaka", manager: "A. Rahman", landSize: 4.2, approvals: "RAJUK approved", phases: "Piling, Structure, Brickwork, Plaster, MEP, Finishing", towers: "A, B", startDate: "2026-01-10", endDate: "2027-12-30", budget: 185000000, status: "In Progress" },
    { id: "PRJ-002", code: "PRJ-002", name: "Green Heights", location: "Bashundhara, Dhaka", manager: "S. Ahmed", landSize: 2.8, approvals: "RAJUK review", phases: "Structure, MEP, Finishing", towers: "A", startDate: "2026-03-01", endDate: "2028-03-31", budget: 142000000, status: "Planning" },
    { id: "PRJ-003", code: "PRJ-003", name: "Riverside Villas", location: "Purbachal, Dhaka", manager: "M. Karim", landSize: 6.1, approvals: "Environmental clearance pending", phases: "Land development, Structure, Finishing", towers: "Villas", startDate: "2025-05-01", endDate: "2026-12-30", budget: 96000000, status: "On Hold" }
>>>>>>> 7249f9c (create real-estate inventory)
  ];
  const projects = seededProjects.map(project => {
    const saved = legacyProjects.find(row => row.code === project.code);
    return saved ? { ...project, ...saved, id: project.id, code: project.code } : project;
  });
  return {
    version: 1,
    projects,
    milestones: [
<<<<<<< HEAD
      { id: "MS-001", projectId: "PRJ-001", name: "Piling", tower: "A", floor: "Foundation", unit: "", owner: "Kamrul Hasan", plannedDate: "2026-12-20", progress: 100, status: "Awaiting Engineer Approval", approvals: [], approvalHistory: [] },
      { id: "MS-002", projectId: "PRJ-001", name: "Structure", tower: "A", floor: "5", unit: "", owner: "Tariqul Islam", plannedDate: "2027-01-18", progress: 62, status: "In Progress", approvals: [], approvalHistory: [] },
      { id: "MS-003", projectId: "PRJ-001", name: "Brickwork", tower: "B", floor: "3", unit: "B-3A", owner: "Nabil Chowdhury", plannedDate: "2027-02-14", progress: 25, status: "In Progress", approvals: [], approvalHistory: [] },
      { id: "MS-004", projectId: "PRJ-002", name: "Structure", tower: "A", floor: "2", unit: "", owner: "Tariqul Islam", plannedDate: "2027-02-20", progress: 10, status: "In Progress", approvals: [], approvalHistory: [] }
    ],
    tasks: [
      { id: "TSK-001", projectId: "PRJ-001", milestoneId: "MS-001", title: "Complete pile integrity test", scope: "Tower A / Foundation", assignedTo: "Kamrul Hasan", contractorId: "", dueDate: "2026-12-12", dependsOn: "", status: "In Progress" },
      { id: "TSK-002", projectId: "PRJ-001", milestoneId: "MS-002", title: "Prepare basement pour work order", scope: "Tower A / B1", assignedTo: "Tariqul Islam", contractorId: "CON-001", dueDate: "2026-12-18", dependsOn: "TSK-001", status: "Open" }
=======
      { id: "MS-001", projectId: "PRJ-001", name: "Piling", tower: "A", floor: "Foundation", unit: "", owner: "Site Engineer", plannedDate: "2026-12-20", progress: 100, status: "Awaiting Engineer Approval", approvals: [], approvalHistory: [] },
      { id: "MS-002", projectId: "PRJ-001", name: "Structure", tower: "A", floor: "5", unit: "", owner: "Civil Team", plannedDate: "2027-01-18", progress: 62, status: "In Progress", approvals: [], approvalHistory: [] },
      { id: "MS-003", projectId: "PRJ-001", name: "Brickwork", tower: "B", floor: "3", unit: "B-3A", owner: "Delta Builders", plannedDate: "2027-02-14", progress: 25, status: "In Progress", approvals: [], approvalHistory: [] },
      { id: "MS-004", projectId: "PRJ-002", name: "Structure", tower: "A", floor: "2", unit: "", owner: "Civil Team", plannedDate: "2027-02-20", progress: 10, status: "In Progress", approvals: [], approvalHistory: [] }
    ],
    tasks: [
      { id: "TSK-001", projectId: "PRJ-001", title: "Complete pile integrity test", scope: "Tower A / Foundation", assignedTo: "Site Engineer", contractorId: "", dueDate: "2026-12-12", dependsOn: "", status: "In Progress" },
      { id: "TSK-002", projectId: "PRJ-001", title: "Prepare basement pour work order", scope: "Tower A / B1", assignedTo: "Civil Team", contractorId: "CON-001", dueDate: "2026-12-18", dependsOn: "TSK-001", status: "Open" }
>>>>>>> 7249f9c (create real-estate inventory)
    ],
    contractors: [
      { id: "CON-001", name: "Delta Builders", trade: "Civil & structure", contact: "01711-000001", contractRef: "CTR-2026-014", projectId: "PRJ-001", contractValue: 24000000, paidAmount: 8200000, approvedBillAmount: 3200000, performance: 88, status: "Active", measurementBills: [{ id: "MB-DEMO-001", date: "2026-12-02", work: "Piling measurement 01", amount: 3200000, approvedAmount: 3200000, status: "Approved" }] },
      { id: "CON-002", name: "Northstar Plumbing", trade: "Plumbing / MEP", contact: "01819-000002", contractRef: "CTR-2026-021", projectId: "PRJ-001", contractValue: 8600000, paidAmount: 0, approvedBillAmount: 0, performance: 91, status: "Active", measurementBills: [] }
    ],
    siteUpdates: [
<<<<<<< HEAD
      { id: "UPD-DEMO-001", projectId: "PRJ-001", milestoneId: "MS-002", engineer: "Tariqul Islam", tower: "A", floor: "5", unit: "", date: "2026-12-06", labourCount: 34, weather: "Clear", issues: "Rebar delivery shifted by one day", materials: "Rebar 16mm — 1.2 Ton; cement — 28 bags", progress: 62, photoName: "structure-progress-demo.jpg", photoData: "" },
      { id: "UPD-DEMO-002", projectId: "PRJ-001", milestoneId: "MS-003", engineer: "Kamrul Hasan", tower: "B", floor: "3", unit: "B-3A", date: "2026-12-05", labourCount: 18, weather: "Cloudy", issues: "No safety incident", materials: "Brick — 850 pcs", progress: 25, photoName: "brickwork-progress-demo.jpg", photoData: "" }
    ],
    risks: [
      { id: "RSK-001", projectId: "PRJ-001", kind: "Delay", title: "Rebar delivery slippage", severity: "Medium", owner: "Imran Hossain", dueDate: "2026-12-10", mitigation: "Confirm split delivery with vendor", status: "Open" },
      { id: "RSK-002", projectId: "PRJ-003", kind: "Approval", title: "Environmental clearance", severity: "High", owner: "Imran Hossain", dueDate: "2026-12-20", mitigation: "Submit revised drainage plan", status: "Escalated" }
=======
      { id: "UPD-DEMO-001", projectId: "PRJ-001", milestoneId: "MS-002", tower: "A", floor: "5", unit: "", date: "2026-12-06", labourCount: 34, weather: "Clear", issues: "Rebar delivery shifted by one day", materials: "Rebar 16mm — 1.2 Ton; cement — 28 bags", progress: 62, photoName: "structure-progress-demo.jpg", photoData: "" },
      { id: "UPD-DEMO-002", projectId: "PRJ-001", milestoneId: "MS-003", tower: "B", floor: "3", unit: "B-3A", date: "2026-12-05", labourCount: 18, weather: "Cloudy", issues: "No safety incident", materials: "Brick — 850 pcs", progress: 25, photoName: "brickwork-progress-demo.jpg", photoData: "" }
    ],
    risks: [
      { id: "RSK-001", projectId: "PRJ-001", kind: "Delay", title: "Rebar delivery slippage", severity: "Medium", owner: "Procurement Lead", dueDate: "2026-12-10", mitigation: "Confirm split delivery with vendor", status: "Open" },
      { id: "RSK-002", projectId: "PRJ-003", kind: "Approval", title: "Environmental clearance", severity: "High", owner: "M. Karim", dueDate: "2026-12-20", mitigation: "Submit revised drainage plan", status: "Escalated" }
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
    manager: "Imran Hossain",
    landSize: 1,
    landSizeValue: 1,
    landSizeUnit: "acre",
=======
    manager: "Demo Project Manager",
    landSize: 1,
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
    owner: "Kamrul Hasan",
=======
    owner: "Site Engineer",
>>>>>>> 7249f9c (create real-estate inventory)
    plannedDate: "2027-01-15",
    progress: 0,
    status: "Planned",
    approvals: [],
    approvalHistory: []
  }));
<<<<<<< HEAD
  const firstMilestoneId = state.milestones[0]?.id || "MS-001";
  topUp(state.tasks, index => ({
    id: `TSK-DEMO-${String(index).padStart(3, "0")}`,
    projectId,
    milestoneId: firstMilestoneId,
    title: `Demo project task ${index}`,
    scope: "Tower A",
    assignedTo: "Kamrul Hasan",
=======
  topUp(state.tasks, index => ({
    id: `TSK-DEMO-${String(index).padStart(3, "0")}`,
    projectId,
    title: `Demo project task ${index}`,
    scope: "Tower A",
    assignedTo: "Site Team",
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
    milestoneId: firstMilestoneId,
    engineer: "Kamrul Hasan",
=======
    milestoneId: state.milestones[0]?.id || "",
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
    owner: "Imran Hossain",
=======
    owner: "Project Manager",
>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
function readRows(key) {
  const raw = localStorage.getItem(FINANCE_PREFIX + key);
  if (!raw) return [];
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows)) throw new Error(`Saved ${key} records are invalid.`);
  return rows;
}

function writeFinanceRows(key, rows) {
  localStorage.setItem(FINANCE_PREFIX + key, JSON.stringify(rows));
}

function syncProjectSetupBudgets(state, preferredProjectId = "") {
  const budgets = readRows("budgets");
  let budgetsChanged = false;
  let stateChanged = false;

  state.projects.forEach(project => {
    const setupId = `BUD-SETUP-${project.id}`;
    const existing = budgets.find(item =>
      item.id === setupId ||
      (String(item.budgetHead || "").trim().toLowerCase() === "project budget" &&
        (item.projectId === project.id || String(item.project || "").trim().toLowerCase() === String(project.name || "").trim().toLowerCase()))
    );

    if (existing) {
      if (
        preferredProjectId !== project.id &&
        existing.updatedAt &&
        (!project.budgetUpdatedAt || existing.updatedAt > project.budgetUpdatedAt) &&
        Number(existing.budgetAmount) !== Number(project.budget)
      ) {
        project.budget = Number(existing.budgetAmount || 0);
        project.budgetUpdatedAt = existing.updatedAt;
        stateChanged = true;
      } else if (
        Number(existing.budgetAmount) !== Number(project.budget || 0) ||
        existing.project !== project.name ||
        existing.id !== setupId
      ) {
        existing.id = setupId;
        existing.projectId = project.id;
        existing.project = project.name;
        existing.budgetHead = "Project Budget";
        existing.period = existing.period || String(project.startDate || today()).slice(0, 4);
        existing.budgetAmount = Number(project.budget || 0);
        existing.source = "Project Setup";
        existing.updatedAt = new Date().toISOString();
        budgetsChanged = true;
      }
    } else {
      budgets.unshift({
        id: setupId,
        projectId: project.id,
        project: project.name,
        tower: "",
        budgetHead: "Project Budget",
        period: String(project.startDate || today()).slice(0, 4),
        budgetAmount: Number(project.budget || 0),
        source: "Project Setup",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      budgetsChanged = true;
    }
  });

  if (budgetsChanged) writeFinanceRows("budgets", budgets);
  if (stateChanged) localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

=======
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
    writeFinanceRows("revenue_policies", policies);
=======
    localStorage.setItem(FINANCE_PREFIX + "revenue_policies", JSON.stringify(policies));
>>>>>>> 7249f9c (create real-estate inventory)
  }
  if (localStorage.getItem(marker)) return;
  const collections = ["financial_log", "costs", "budgets"];
  if (collections.some(key => readRows(key).length > 0)) {
    localStorage.setItem(marker, "skipped");
    return;
  }
<<<<<<< HEAD
  writeFinanceRows("budgets", [
    { id: "BUD-DEMO-001", project: "Lakeview Residence", tower: "A", budgetHead: "Structure", period: "2026", budgetAmount: 18000000, createdAt: new Date().toISOString() }
  ]);
=======
  localStorage.setItem(FINANCE_PREFIX + "budgets", JSON.stringify([
    { id: "BUD-DEMO-001", project: "Lakeview Residence", tower: "A", budgetHead: "Structure", period: "2026", budgetAmount: 18000000, createdAt: new Date().toISOString() }
  ]));
>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
function readInventoryState() {
  try {
    const raw = JSON.parse(localStorage.getItem(INVENTORY_KEY) || "null");
    return raw && Array.isArray(raw.items) ? raw : { items: [], rateHistory: [], valuationMethod: "weighted-average" };
  } catch {
    return { items: [], rateHistory: [], valuationMethod: "weighted-average" };
  }
}

function inventoryQuantity(item) {
  return (item?.lots || []).reduce((sum, lot) => sum + Number(lot.quantity || 0), 0);
}

function inventoryValuationRate(item) {
  const quantity = inventoryQuantity(item);
  if (!quantity) return 0;
  if (Number.isFinite(Number(item?.weightedAverageRate))) return Number(item.weightedAverageRate);
  const lotValue = (item?.lots || []).reduce((sum, lot) => sum + Number(lot.quantity || 0) * Number(lot.unitCost || 0), 0);
  return lotValue / quantity;
}

function inventoryItemRate(inventory, item) {
  const valuation = inventoryValuationRate(item);
  if (valuation > 0) return valuation;
  const history = [...(inventory.rateHistory || [])]
    .filter(rate => rate.itemId === item.id)
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  if (history.length) return Number(history[0].unitCost || 0);
  const lots = [...(item.lots || [])].sort((a, b) => String(b.receivedDate || "").localeCompare(String(a.receivedDate || "")));
  return Number(lots[0]?.unitCost || 0);
}

function normalizePhaseName(value) {
  const cleaned = String(value || "").trim();
  if (/^bricks?\s*work$/i.test(cleaned)) return "Brickwork";
  const match = STANDARD_PHASES.find(phase => phase.toLowerCase() === cleaned.toLowerCase());
  return match || cleaned;
}

function projectMilestoneOptions(projectId) {
  const projectMilestones = stateForDynamicOptions.milestones
    .filter(milestone => milestone.projectId === projectId);
  if (projectMilestones.length) {
    return projectMilestones.map(milestone => ({
      value: milestone.id,
      label: `${milestone.name} · Tower ${milestone.tower || "—"}`,
      name: milestone.name,
      tower: milestone.tower
    }));
  }
  return STANDARD_PHASES.map(phase => ({ value: `phase:${phase}`, label: phase, name: phase, tower: "" }));
}

let stateForDynamicOptions = { milestones: [] };

function migrateBoqDynamicFields(state) {
  if (!Array.isArray(state.boq)) state.boq = [];
  stateForDynamicOptions = state;
  if (localStorage.getItem(BOQ_MIGRATION_KEY)) return false;
  let changed = false;
  for (const line of state.boq) {
    const oldPhase = line.phase;
    const phase = normalizePhaseName(oldPhase);
    if (phase !== oldPhase) {
      line.phase = phase;
      changed = true;
    }
    if (!line.milestoneId && line.projectId) {
      const match = state.milestones.find(milestone =>
        milestone.projectId === line.projectId &&
        normalizePhaseName(milestone.name) === phase &&
        (!line.tower || !milestone.tower || String(milestone.tower).toLowerCase() === String(line.tower).toLowerCase())
      );
      if (match) {
        line.milestoneId = match.id;
        changed = true;
      }
    }
  }
  localStorage.setItem(BOQ_MIGRATION_KEY, "1");
  if (changed) {
    storage.logActivity("MIGRATE_BOQ_DYNAMIC_FIELDS", "boq", "boq-migration", {
      description: "Normalised BOQ phase names and linked matching BOQ lines to project milestones.",
      changes: { phaseAliases: ["Bricks work → Brickwork"] }
    });
  }
  return changed;
}

const CONTRACTOR_MIGRATION_KEY = "estatepro_contractor_master_migration_v1";

function cleanPhone(value) {
  return String(value || "").replace(/\D/g, "");
}

function migrateContractorMaster(state) {
  if (!Array.isArray(state.contractors)) state.contractors = [];
  let changed = false;
  const migratedIds = new Set();

  const normalizeContractor = contractor => {
    const phone = cleanPhone(contractor.phone || contractor.contact);
    const assignments = Array.from(Array.isArray(contractor.assignments) ? contractor.assignments : []);
    if (contractor.projectId || contractor.contractRef) {
      const assignment = {
        id: contractor.assignmentId || newId("CA"),
        projectId: contractor.projectId || "",
        contractRef: contractor.contractRef || "",
        contractValue: Number(contractor.contractValue || 0),
        startDate: contractor.startDate || "",
        endDate: contractor.endDate || "",
        status: contractor.assignmentStatus || "Active",
        performance: Number(contractor.performance ?? 0),
        approvedBillAmount: Number(contractor.approvedBillAmount || 0),
        measurementBills: Array.isArray(contractor.measurementBills) ? contractor.measurementBills : []
      };
      assignments.push(assignment);
    }
    const normalized = {
      ...contractor,
      phone,
      email: String(contractor.email || ""),
      tinVat: String(contractor.tinVat || ""),
      bankInfo: String(contractor.bankInfo || ""),
      rating: Number(contractor.rating || 0),
      status: contractor.status || "Active",
      assignments
    };
    delete normalized.projectId;
    delete normalized.contractRef;
    delete normalized.contractValue;
    delete normalized.performance;
    delete normalized.approvedBillAmount;
    delete normalized.measurementBills;
    return normalized;
  };

  const masters = [];
  for (const contractor of state.contractors) {
    const normalized = normalizeContractor(contractor);
    const nameKey = String(normalized.name || "").trim().toLowerCase();
    const phoneKey = cleanPhone(normalized.phone);
    const duplicate = masters.find(item =>
      (nameKey && String(item.name || "").trim().toLowerCase() === nameKey) &&
      phoneKey &&
      cleanPhone(item.phone) === phoneKey
    );
    if (duplicate) {
      if (!migratedIds.has(normalized.id)) migratedIds.add(normalized.id);
      for (const assignment of normalized.assignments) {
        if (!duplicate.assignments.some(item =>
          item.contractRef === assignment.contractRef &&
          item.projectId === assignment.projectId
        )) duplicate.assignments.push(assignment);
      }
      changed = true;
    } else {
      masters.push(normalized);
      changed = changed || normalized !== contractor;
    }
  }

  state.contractors = masters;

  if (!localStorage.getItem(CONTRACTOR_MIGRATION_KEY) || changed) {
    const duplicateCount = migratedIds.size;
    if (duplicateCount > 0) {
      storage.logActivity("MIGRATE_CONTRACTOR_MASTER", "contractors", "contractor-master", {
        description: `Merged ${duplicateCount} duplicate contractor record(s) into central master records.`,
        changes: { duplicateCount }
      });
    }
  }
  localStorage.setItem(CONTRACTOR_MIGRATION_KEY, "1");
  return changed;
}

=======
>>>>>>> 7249f9c (create real-estate inventory)
function loadState() {
  const stored = localStorage.getItem(STATE_KEY);
  if (!stored) {
    const state = demoState();
<<<<<<< HEAD
    migrateContractorMaster(state);
    migrateBoqDynamicFields(state);
=======
>>>>>>> 7249f9c (create real-estate inventory)
    saveState(state);
    return state;
  }
  const state = JSON.parse(stored);
  const collections = ["projects", "milestones", "tasks", "contractors", "siteUpdates", "risks", "boq", "parcels"];
  if (!state || typeof state !== "object" || collections.some(key => !Array.isArray(state[key]))) {
    throw new Error("Project workspace data is invalid. Export or repair the saved project data before continuing.");
  }
  if (ensureMinimumProjectCollections(state)) saveState(state);
<<<<<<< HEAD
  if (migrateContractorMaster(state)) saveState(state);
  if (migrateBoqDynamicFields(state)) saveState(state);
=======
>>>>>>> 7249f9c (create real-estate inventory)
  return state;
}

function saveState(state) {
  ensureMinimumProjectCollections(state);
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

<<<<<<< HEAD
=======
function readRows(key) {
  const raw = localStorage.getItem(FINANCE_PREFIX + key);
  if (!raw) return [];
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows)) throw new Error(`Saved ${key} records are invalid.`);
  return rows;
}

>>>>>>> 7249f9c (create real-estate inventory)
function projectName(state, id) {
  return state.projects.find(project => project.id === id)?.name || id || "—";
}

function approvedUsage() {
  const raw = localStorage.getItem(INVENTORY_KEY);
  if (!raw) return [];
  const inventory = JSON.parse(raw);
  return Array.isArray(inventory.issues) ? inventory.issues.filter(issue => issue.status === "Approved") : [];
}

<<<<<<< HEAD
function issueForLine(line, state) {
  const lineRef = String(line.boqRef || "").trim().toLowerCase();
  const projName = projectName(state, line.projectId);
  return approvedUsage().filter(issue =>
    String(issue.boqRef || "").trim().toLowerCase() === lineRef &&
    (!issue.projectId || issue.projectId === line.projectId) &&
    (!issue.project || issue.project === line.projectId || issue.project === projName)
  );
}

=======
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

>>>>>>> 7249f9c (create real-estate inventory)
function scopeProgress(state, projectId, tower = "", floor = "", unit = "") {
  const rows = state.milestones.filter(item =>
    (!projectId || item.projectId === projectId) &&
    (!tower || item.tower === tower) &&
    (!floor || item.floor === floor) &&
    (!unit || item.unit === unit)
  );
  return rows.length ? Math.round(rows.reduce((sum, item) => sum + Number(item.progress || 0), 0) / rows.length) : 0;
}

<<<<<<< HEAD
function syncProjectCompletion(state, projectId) {
  const project = state.projects.find(item => item.id === projectId);
  if (!project) return;
  const projectMilestones = state.milestones.filter(item => item.projectId === projectId);
  if (!projectMilestones.length) return;
  const allCompleted = projectMilestones.every(item => item.status === "Completed");
  if (allCompleted) {
    project.status = "Completed";
  } else if (project.status === "Completed") {
    project.status = "In Progress";
  }
}

=======
>>>>>>> 7249f9c (create real-estate inventory)
function financialSummary() {
  const log = readRows("financial_log");
  const costs = readRows("costs");
  const budgets = readRows("budgets");
  const policies = readRows("revenue_policies");
  return { log, costs, budgets, policies };
}

function actualForBudget(budget, costs) {
  return costs.filter(cost => {
<<<<<<< HEAD
    if (cost.project !== budget.project) return false;
    const isSetupBudget = String(budget.budgetHead || "").trim().toLowerCase() === "project budget";
    if (!isSetupBudget && cost.budgetHead !== budget.budgetHead) return false;
=======
    if (cost.project !== budget.project || cost.budgetHead !== budget.budgetHead) return false;
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
  { key: "landSizeArea", label: "Total area", type: "area", required: true },
  { key: "approvals", label: "Approvals status", required: true },
  { key: "towers", label: "Towers / blocks (comma separated)", required: true },
  { key: "phases", label: "Phases (comma separated)", type: "textarea", wide: true },
  { key: "manager", label: "Project manager", type: "pm", required: true },
  { key: "startDate", label: "Start date", type: "date" },
  { key: "endDate", label: "Target completion", type: "date" },
  { key: "budget", label: "Approved budget", type: "number", unit: "৳", min: 0, required: true },
  { key: "status", label: "Project status", type: "select", options: ["Planning", "In Progress", "On Hold", "Completed"] }
];

const MILESTONE_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "name", label: "Milestone", type: "select", options: CONSTRUCTION_TEMPLATE.map(item => item.name), required: true },
  { key: "tower", label: "Tower / block", type: "tower", required: true },
  { key: "floor", label: "Floor / level" },
  { key: "unit", label: "Unit (optional)" },
  { key: "owner", label: "Owner / engineer", type: "staff", required: true },
  { key: "plannedDate", label: "Planned due date", type: "date", required: true },
  { key: "progress", label: "Progress", type: "number", unit: "%", min: 0, max: 100, required: true }
];

const TASK_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "milestoneId", label: "Linked milestone", type: "milestone", required: true },
  { key: "title", label: "Task / work order", required: true },
  { key: "scope", label: "Tower / floor / unit", required: true },
  { key: "assignedTo", label: "Assigned engineer", type: "staff", required: true },
=======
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
>>>>>>> 7249f9c (create real-estate inventory)
  { key: "contractorId", label: "Contractor", type: "contractor" },
  { key: "dueDate", label: "Due date", type: "date", required: true },
  { key: "dependsOn", label: "Depends on", type: "task" }
];
<<<<<<< HEAD

const CONTRACTOR_FIELDS = [
  { key: "name", label: "Contractor name", required: true },
  { key: "trade", label: "Trade / specialty", required: true, type: "select", options: ["Civil & structure", "Plumbing / MEP", "Electrical", "Finishing", "General construction", "Landscaping"] },
  { key: "phone", label: "Phone", required: true },
  { key: "email", label: "Email", required: true },
  { key: "tinVat", label: "VAT / TIN" },
  { key: "bankInfo", label: "Bank info" },
  { key: "rating", label: "Rating", type: "number", unit: "/ 5", min: 0, max: 5 },
  { key: "status", label: "Status", type: "select", options: ["Active", "Inactive"] }
];

const UPDATE_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "milestoneId", label: "Milestone", type: "milestone", required: true },
  { key: "engineer", label: "Site / civil engineer", type: "staff", required: true },
  { key: "date", label: "Update date", type: "date", required: true },
  { key: "labourCount", label: "Labour count", type: "number", unit: "workers", min: 0, required: true },
  { key: "weather", label: "Weather", type: "select", options: ["Clear", "Cloudy", "Rain", "Hot", "Other"] },
  { key: "progress", label: "Milestone progress", type: "number", unit: "%", min: 0, max: 100, required: true },
=======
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
>>>>>>> 7249f9c (create real-estate inventory)
  { key: "issues", label: "Issues / delay reasons", type: "textarea", wide: true },
  { key: "materials", label: "Materials used", type: "textarea", wide: true },
  { key: "photo", label: "Photo proof", type: "file", accept: "image/*" }
];
<<<<<<< HEAD

const RISK_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "kind", label: "Issue / risk type", type: "select", options: ["Safety", "Delay", "Shortage", "Quality", "Approval", "Escalation", "Other"], required: true },
  { key: "title", label: "Issue / risk", required: true },
  { key: "severity", label: "Severity", type: "select", options: ["Low", "Medium", "High", "Critical"], required: true },
  { key: "owner", label: "Action owner", type: "staff", required: true },
=======
const RISK_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "kind", label: "Issue / risk type", type: "select", options: ["Safety", "Delay", "Shortage", "Quality", "Approval", "Escalation"], required: true },
  { key: "title", label: "Issue / risk", required: true },
  { key: "severity", label: "Severity", type: "select", options: ["Low", "Medium", "High", "Critical"], required: true },
  { key: "owner", label: "Action owner", required: true },
>>>>>>> 7249f9c (create real-estate inventory)
  { key: "dueDate", label: "Action due date", type: "date", required: true },
  { key: "mitigation", label: "Mitigation / action", type: "textarea", wide: true },
  { key: "status", label: "Status", type: "select", options: ["Open", "In Progress", "Escalated", "Resolved"] }
];
<<<<<<< HEAD

const BOQ_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "boqRef", label: "BOQ reference", required: true },
  { key: "itemCode", label: "Inventory item code", type: "inventory", required: true },
  { key: "description", label: "BOQ item", required: true },
  { key: "tower", label: "Tower / block", type: "tower" },
  { key: "milestoneId", label: "Phase / budget head", type: "phase", required: true },
  { key: "unit", label: "Unit (e.g. Bag, Ton, pcs)", type: "select", options: ["Bag", "Ton", "Length", "Coil", "sq ft", "cft", "kg", "pcs", "m", "lot"], required: true },
  { key: "plannedQty", label: "BOQ quantity", type: "number", unitField: "unit", min: 0.01, required: true },
  { key: "rate", label: "Budget rate (৳)", type: "number", unit: "৳", min: 0, required: true }
];

=======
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
>>>>>>> 7249f9c (create real-estate inventory)
const PARCEL_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "parcel", label: "Land parcel / plot", required: true },
  { key: "customer", label: "Lead / customer", required: true },
<<<<<<< HEAD
  { key: "area", label: "Area", type: "number", unit: "sq ft", min: 1, required: true },
  { key: "price", label: "Agreed price", type: "number", unit: "৳", min: 0, required: true }
];

const BUDGET_FIELDS = [
  { key: "project", label: "Project", type: "projectName", required: true },
  { key: "tower", label: "Tower / block" },
  { key: "budgetHead", label: "Budget head", required: true },
  { key: "period", label: "Period (YYYY or YYYY-MM)", required: true },
  { key: "budgetAmount", label: "Approved budget", type: "number", unit: "৳", min: 0, required: true }
];

const POLICY_FIELDS = [
  { key: "name", label: "Policy name", required: true },
  { key: "bookingPercent", label: "Booking recognition", type: "number", unit: "%", min: 0, max: 100, required: true },
  { key: "installmentPercent", label: "Installment recognition", type: "number", unit: "%", min: 0, max: 100, required: true },
  { key: "handoverPercent", label: "Handover recognition", type: "number", unit: "%", min: 0, max: 100, required: true },
=======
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
>>>>>>> 7249f9c (create real-estate inventory)
  { key: "effectiveFrom", label: "Effective from", type: "date", required: true },
  { key: "status", label: "Status", type: "select", options: ["Active", "Inactive"] },
  { key: "notes", label: "Notes", type: "textarea", wide: true }
];
<<<<<<< HEAD

const COST_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "tower", label: "Tower / block", type: "tower" },
=======
const COST_FIELDS = [
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "tower", label: "Tower / block" },
>>>>>>> 7249f9c (create real-estate inventory)
  { key: "unit", label: "Unit (optional)" },
  { key: "phase", label: "Phase", required: true },
  { key: "budgetHead", label: "Budget head", required: true },
  { key: "vendor", label: "Vendor / contractor", required: true },
  { key: "reference", label: "Invoice / source reference", required: true },
<<<<<<< HEAD
  { key: "amount", label: "Cost amount", type: "number", unit: "৳", min: 0.01, required: true },
  { key: "date", label: "Cost date", type: "date", required: true },
  { key: "note", label: "Note", type: "textarea", wide: true }
];

=======
  { key: "amount", label: "Cost amount (৳)", type: "number", min: 0.01, required: true },
  { key: "date", label: "Cost date", type: "date", required: true },
  { key: "note", label: "Note", type: "textarea", wide: true }
];
>>>>>>> 7249f9c (create real-estate inventory)
const REVENUE_FIELDS = [
  { key: "event", label: "Revenue event", type: "select", options: ["Booking", "Installment", "Handover"], required: true },
  { key: "projectId", label: "Project", type: "project", required: true },
  { key: "unit", label: "Unit / parcel reference" },
  { key: "customer", label: "Customer", required: true },
  { key: "reference", label: "Booking / installment reference", required: true },
<<<<<<< HEAD
  { key: "amount", label: "Event amount", type: "number", unit: "৳", min: 0.01, required: true }
=======
  { key: "amount", label: "Event amount (৳)", type: "number", min: 0.01, required: true }
];

const SECTION_LABELS = [
  ["overview", "Overview"], ["projects", "Project Setup"], ["milestones", "Milestones"],
  ["tasks", "Tasks & Work Orders"], ["contractors", "Contractors"], ["updates", "Daily Site Updates"],
  ["risks", "Issue / Risk Register"], ["boq", "BOQ Tracking"], ["parcels", "Land Sales"],
  ["finance", "Financials"], ["reports", "Project Reports"]
>>>>>>> 7249f9c (create real-estate inventory)
];

export async function initProjectWorkspace(root, roleId, user, moduleId = "projects", startSection = "") {
  let state = loadState();
<<<<<<< HEAD
  syncProjectSetupBudgets(state);
  seedFinanceDemo(state);
  ensureBookedParcelFinance(state);
  state = loadState();

  const resolvedSection = startSection || (moduleId === "milestones" ? "milestones" : moduleId === "land-sales" ? "parcels" : "overview");
  const activeSection = SECTION_META[resolvedSection] ? resolvedSection : "overview";

  let notice = "";
  const filters = {
    search: "",
    projectId: "",
    status: ""
  };

  function permModuleFor(section = activeSection) {
    if (section === "parcels") {
      return moduleId === "land-sales" ? "land-sales" : "project-land-sales";
    }
    if (section === "projects") {
      return moduleId === "projects" ? "projects" : "project-setup";
    }
    return SECTION_META[section]?.perm || moduleId;
  }

  function canPerm(section, action) {
    const target = permModuleFor(section);
    return permissions.can(roleId, target, action);
  }

  function canApproveStep(currentRoleId, step) {
    const activeRole = currentRoleId || roleId;
    if (!step || !Array.isArray(step.allowedRoles)) return false;
    const hasGatePerm = permissions.can(activeRole, "approval-gate", "approve") || permissions.can(activeRole, "milestones", "approve");
    if (!hasGatePerm) return false;
    if (activeRole === "admin") return true;
    return step.allowedRoles.includes(activeRole);
  }

  function auditAction(action, collection, recordId, description, changes = null) {
    try {
      storage.logActivity(action, collection, recordId, {
        user_id: user?.id || user?.name || roleId || "prototype-user",
        description,
        changes
      });
    } catch (error) {
      console.warn("Project audit log failed:", error);
    }
  }

  function navigateTo(targetModuleId) {
    window.location.href = routeUrl(targetModuleId);
  }

  const refresh = () => {
    state = loadState();
    syncProjectSetupBudgets(state);
=======
  seedFinanceDemo(state);
  ensureBookedParcelFinance(state);
  state = loadState();
  let activeSection = startSection || (moduleId === "milestones" ? "milestones" : moduleId === "land-sales" ? "parcels" : "overview");
  let notice = "";
  const can = (module, action) => permissions.can(roleId, module, action);
  const canCreate = can(moduleId, "create");

  const refresh = () => {
    state = loadState();
>>>>>>> 7249f9c (create real-estate inventory)
    root.innerHTML = renderPage();
    bindPage();
  };

  function renderPage() {
<<<<<<< HEAD
    const meta = SECTION_META[activeSection] || SECTION_META.overview;
    const pageTitle = activeSection === "parcels" && moduleId === "land-sales" ? "Land Sale Progress" : meta.title;
=======
    const pageTitle = moduleId === "milestones" ? "Project Milestones" : moduleId === "land-sales" ? "Land Sale Progress" : "Project Management";
    const visibleSections = moduleId === "land-sales"
      ? SECTION_LABELS.filter(([id]) => id === "parcels")
      : moduleId === "milestones"
      ? SECTION_LABELS.filter(([id]) => ["overview", "milestones", "tasks", "updates", "risks", "boq", "reports"].includes(id))
      : SECTION_LABELS;
    const tabs = visibleSections.map(([id, label]) => `<button class="pw-tab ${activeSection === id ? "is-active" : ""}" type="button" data-section="${id}">${esc(label)}</button>`).join("");
>>>>>>> 7249f9c (create real-estate inventory)
    const overallProgress = scopeProgress(state, "");
    const pendingApprovals = state.milestones.filter(item => item.progress >= 100 && item.status !== "Completed").length;
    const activeRisks = state.risks.filter(risk => risk.status !== "Resolved").length;
    const totalCost = financialSummary().costs.reduce((sum, item) => sum + Number(item.amount || 0), 0);
<<<<<<< HEAD
    const canExport = canPerm(activeSection, "export");
    const actions = `${canExport ? '<button class="pw-button pw-light" data-action="export">Export CSV</button>' : ""}${sectionAddButton()}`;

    return `<section class="pw-page">
      <header class="pw-header">
        <div><span class="pw-eyebrow">REAL ESTATE ERP / PROJECTS</span><h1>${esc(pageTitle)}</h1><p>${esc(meta.subtitle)}</p></div>
        <div class="pw-toolbar">${actions}</div>
      </header>
      ${notice ? `<div class="pw-notice" role="status" aria-live="polite">${esc(notice)}</div>` : '<div class="pw-notice" role="status" aria-live="polite"></div>'}
=======
    const actions = `${can(moduleId, "export") ? '<button class="pw-button pw-light" data-action="export">Export CSV</button>' : ""}${sectionAddButton()}`;
    return `<section class="pw-page">
      <header class="pw-header">
        <div><span class="pw-eyebrow">REAL ESTATE ERP / PROJECT DELIVERY</span><h1>${esc(pageTitle)}</h1><p>Construction, land-sale, approval and project financial progress in one workspace.</p></div>
        <div class="pw-toolbar">${actions}</div>
      </header>
      <nav class="pw-tabs" aria-label="Project workflow sections">${tabs}</nav>
      <div class="pw-notice" role="status" aria-live="polite">${esc(notice)}</div>
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
      ${activeSection === "approval-gate" ? renderApprovalGate() : ""}
      <p class="pw-footnote">All project sections share the same browser-local store. Financial postings append to the shared accounting log.</p>
=======
      <p class="pw-footnote">Project workflow and demo records are saved in this browser. Finance postings use the shared append-only accounting log; this prototype is not a production ERP database.</p>
>>>>>>> 7249f9c (create real-estate inventory)
    </section>`;
  }

  function sectionAddButton() {
<<<<<<< HEAD
    const actions = {
      projects: ["project", "＋ Add project", "projects"],
      milestones: ["milestone", "＋ Add milestone", "milestones"],
      tasks: ["task", "＋ New work order", "tasks"],
      contractors: ["contractor", "＋ Add contractor", "contractors"],
      updates: ["update", "＋ Daily update", "updates"],
      risks: ["risk", "＋ Log issue / risk", "risks"],
      boq: ["boq", "＋ Add BOQ line", "boq"],
      parcels: ["parcel", "＋ Add land lead", "parcels"],
      finance: ["cost", "＋ Record project cost", "finance"]
    };
    const selected = actions[activeSection];
    if (!selected) return "";
    if (!canPerm(selected[2], "create")) return "";
    return `<button class="pw-button pw-primary" data-action="add" data-kind="${selected[0]}">${selected[1]}</button>`;
  }

  function renderFilterBar({ showProject = true, statuses = [], statusLabel = "All Statuses", searchPlaceholder = "Search..." } = {}) {
    return `<div class="pw-filter-bar">
      <input type="search" data-filter-search placeholder="${esc(searchPlaceholder)}" value="${esc(filters.search)}">
      ${showProject ? `<select data-filter-project><option value="">All Projects</option>${state.projects.map(project => `<option value="${esc(project.id)}" ${filters.projectId === project.id ? "selected" : ""}>${esc(project.name)}</option>`).join("")}</select>` : ""}
      ${statuses.length ? `<select data-filter-status><option value="">${esc(statusLabel)}</option>${statuses.map(st => `<option value="${esc(st)}" ${filters.status === st ? "selected" : ""}>${esc(st)}</option>`).join("")}</select>` : ""}
    </div>`;
  }

  function matchesFilters(row, { projectField = "projectId", statusField = "status", searchText = "" } = {}) {
    if (filters.projectId && row[projectField] !== filters.projectId) return false;
    if (filters.status) {
      if (filters.status === "__LATE__") {
        if (!isMilestoneLate(row)) return false;
      } else if (String(row[statusField] || "") !== filters.status) {
        return false;
      }
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      const hay = (searchText || JSON.stringify(row)).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function renderOverview(overallProgress, pendingApprovals, activeRisks, totalCost) {
    const lateList = state.milestones.filter(isMilestoneLate);
    const gateQueue = state.milestones.filter(item => item.progress >= 100 && item.status !== "Completed");
    const visibleHubCards = HUB_SECTIONS.filter(item => permissions.canPage(roleId, item.moduleId));

    return `<div class="pw-kpis">
      ${kpi("Projects", state.projects.length, "Active portfolio")}
      ${kpi("Construction progress", `${overallProgress}%`, "Average across milestones")}
      ${kpi("Approval gates", pendingApprovals, "Awaiting staged approvals")}
      ${kpi("Late milestones", lateList.length, "Past due & under 100%")}
      ${kpi("Actual project costs", money(totalCost), `${activeRisks} open risk(s)`)}
    </div>
    ${visibleHubCards.length ? `<section class="pw-hub-grid" aria-label="Project sections">
      ${visibleHubCards.map(item => `<button type="button" class="pw-hub-card" data-nav="${esc(item.moduleId)}"><strong>${esc(item.title)}</strong><span>${esc(item.desc)}</span><b>Open →</b></button>`).join("")}
    </section>` : ""}
    <div class="pw-grid-two">
      <section class="pw-panel"><header class="pw-panel-head"><div><h2>Project progress</h2><p>Milestone completion by project</p></div>${permissions.canPage(roleId, "milestones") ? '<button class="pw-button pw-light" data-nav="milestones">View milestones</button>' : ""}</header>
        <div class="pw-project-progress">${state.projects.map(project => {
          const progress = scopeProgress(state, project.id);
          return `<article class="pw-progress-card"><div class="pw-split"><strong>${esc(project.name)}</strong><span>${progress}% · ${esc(project.status)}</span></div><div class="pw-progress"><i style="width:${progress}%"></i></div><small>${esc(project.location)} · PM: ${esc(project.manager)} · Target ${esc(project.endDate || "—")}</small></article>`;
        }).join("")}</div>
      </section>
      <section class="pw-panel"><header class="pw-panel-head"><div><h2>Approval gate queue</h2><p>Engineer → Project Manager → Management</p></div>${permissions.canPage(roleId, "approval-gate") ? '<button class="pw-button pw-light" data-nav="approval-gate">Open gate</button>' : ""}</header>
        ${gateQueue.slice(0, 6).map(item => {
          const next = APPROVAL_STEPS[item.approvals?.length || 0];
          return `<article class="pw-queue-row is-clickable" data-nav="approval-gate"><div><strong>${esc(item.name)} · Tower ${esc(item.tower || "—")}</strong><small>${esc(projectName(state, item.projectId))} · awaiting ${esc(next?.label || "review")}</small></div><span class="pw-badge warning">${esc(item.status)}</span></article>`;
        }).join("") || '<p class="pw-empty">No milestone is waiting for approval.</p>'}
      </section>
    </div>
    <div class="pw-grid-two">
      <section class="pw-panel"><header class="pw-panel-head"><div><h2>Late milestones</h2><p>Due date before today, progress under 100%, not completed</p></div>${permissions.canPage(roleId, "milestones") ? '<button class="pw-button pw-light" data-nav="milestones">Open milestones</button>' : ""}</header>
        ${lateList.slice(0, 6).map(item => `<article class="pw-queue-row is-clickable" data-nav="milestones"><div><strong>${esc(item.name)} · Tower ${esc(item.tower || "—")}</strong><small>${esc(projectName(state, item.projectId))} · Due ${esc(item.plannedDate)} · ${item.progress}%</small></div><span class="pw-badge danger">Late</span></article>`).join("") || '<p class="pw-empty">All milestones are on schedule.</p>'}
      </section>
      <section class="pw-panel"><header class="pw-panel-head"><div><h2>Open project risks</h2><p>Safety, delay, shortage and escalation</p></div>${permissions.canPage(roleId, "project-issues") ? '<button class="pw-button pw-light" data-nav="project-issues">Open register</button>' : ""}</header>
        ${state.risks.filter(item => item.status !== "Resolved").slice(0, 6).map(item => `<article class="pw-queue-row is-clickable" data-nav="project-issues"><div><strong>${esc(item.title)}</strong><small>${esc(projectName(state, item.projectId))} · owner ${esc(item.owner)}</small></div><span class="pw-badge ${item.severity === "High" || item.severity === "Critical" ? "danger" : "warning"}">${esc(item.severity)}</span></article>`).join("") || '<p class="pw-empty">No active risks.</p>'}
      </section>
    </div>
    ${renderProgressScopes()}
    <section class="pw-panel"><header class="pw-panel-head"><div><h2>Land-sale pipeline</h2><p>Lead → Negotiation → Legal Check → Booking → Sold</p></div>${permissions.canPage(roleId, "project-land-sales") ? '<button class="pw-button pw-light" data-nav="project-land-sales">Open parcels</button>' : ""}</header>${renderLandSummary()}</section>`;
=======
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
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
      return `<tr><td>${esc(projectName(state, group.projectId))}</td><td>${esc(group.tower || "Project")}</td><td>${esc(group.floor || "All floors")}</td><td>${progressCell(progress)}</td></tr>`;
    }).join("");
    return `<section class="pw-panel"><header class="pw-panel-head"><div><h2>Progress by scope</h2><p>Computed from milestone progress across projects, towers and floors</p></div></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Project</th><th>Tower / block</th><th>Floor / level</th><th>Progress</th></tr></thead><tbody>${rows || emptyRow(4, "No milestone scope records yet.")}</tbody></table></div></section>`;
  }

  function renderProjects() {
    const filtered = state.projects.filter(project =>
      matchesFilters(project, {
        projectField: "id",
        searchText: `${project.name} ${project.code} ${project.location} ${project.manager} ${project.approvals}`
      })
    );
    const rows = filtered.map(project => `<tr>
      <td><strong>${esc(project.name)}</strong><small>${esc(project.code)}</small></td>
      <td>${esc(project.location)}</td>
      <td>${esc(formatLandArea(project))}</td>
      <td>${esc(project.manager || "—")}</td>
      <td>${money(project.budget || 0)}</td>
      <td>${esc(project.startDate || "—")} – ${esc(project.endDate || "—")}</td>
      <td>${progressCell(scopeProgress(state, project.id))}</td>
      <td>${badge(project.status)}</td>
      <td>${editButton("project", project.id, "projects")}</td>
    </tr>`).join("");
    return `<section class="pw-panel">
      <header class="pw-panel-head"><div><h2>Projects Register</h2><p>${filtered.length} project(s) · Project Setup budget syncs automatically to Finance & Reports.</p></div><div class="pw-actions-cell"><button class="pw-button pw-light" data-action="assign" data-id="">Assign Contractor</button></div></header>
      ${renderFilterBar({ showProject: false, statuses: ["Planning", "In Progress", "On Hold", "Completed"], statusLabel: "All Statuses", searchPlaceholder: "Search project name, code, location, PM..." })}
      <div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Project</th><th>Location</th><th>Total area</th><th>Project manager</th><th>Budget</th><th>Timeline</th><th>Progress</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows || emptyRow(9, "No projects yet — Add project")}</tbody></table></div>
    </section>`;
  }

  function renderGateActions(item) {
    if (item.progress >= 100 && item.status !== "Completed") {
      const step = APPROVAL_STEPS[item.approvals?.length || 0];
      if (step && canApproveStep(roleId, step)) {
        return `<div class="pw-actions-cell">
          <button class="pw-button pw-small pw-primary" data-action="approve-modal" data-id="${esc(item.id)}">Approve as ${esc(step.label)}</button>
          <button class="pw-button pw-small pw-danger" data-action="reject-modal" data-id="${esc(item.id)}">Reject</button>
        </div>`;
      }
      return `<button class="pw-button pw-small pw-light" disabled title="Waiting for ${esc(step?.label || "next approval")}">Awaiting ${esc(step?.label || "Review")}</button>`;
    }
    return `<span class="pw-badge">${item.status === "Completed" ? "Gate Completed" : "In Progress"}</span>`;
  }

  function renderMilestones() {
    const filtered = state.milestones.filter(item =>
      matchesFilters(item, {
        searchText: `${item.name} ${item.owner} ${item.tower} ${item.floor} ${projectName(state, item.projectId)}`
      })
    );
    const rows = filtered.map(item => {
      const late = isMilestoneLate(item);
      return `<tr>
        <td><strong>${esc(item.name)}</strong><small>${esc(item.owner)}</small></td>
        <td>${esc(projectName(state, item.projectId))}</td>
        <td>${esc(item.tower || "—")} / ${esc(item.floor || "—")} ${item.unit ? `· ${esc(item.unit)}` : ""}</td>
        <td>${esc(item.plannedDate || "—")} ${late ? '<span class="pw-badge danger">Late</span>' : ""}</td>
        <td>${progressCell(item.progress)}</td>
        <td>${badge(item.status)}${item.rejectionReason ? `<small class="pw-text-danger">Note: ${esc(item.rejectionReason)}</small>` : ""}</td>
        <td>${approvalTrack(item.approvals)}</td>
        <td><div class="pw-actions-cell">${editButton("milestone", item.id, "milestones")}${renderGateActions(item)}</div></td>
      </tr>`;
    }).join("");
    const canTemplate = canPerm("milestones", "create");
    return `<section class="pw-panel">
      <header class="pw-panel-head">
        <div><h2>Milestone plan & approval gate</h2><p>${filtered.length} milestone(s) · Completion requires Engineer → Project Manager → Management approval.</p></div>
        ${canTemplate ? '<button class="pw-button pw-light" data-action="template">Load construction template</button>' : ""}
      </header>
      ${renderFilterBar({ statuses: ["Planned", "In Progress", "Awaiting Engineer Approval", "Awaiting Project Manager Approval", "Awaiting Management Approval", "Completed", "__LATE__"], statusLabel: "All Statuses (incl. Late)", searchPlaceholder: "Search milestone, owner, tower..." })}
      <div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Milestone / owner</th><th>Project</th><th>Tower / level / unit</th><th>Due date</th><th>Progress</th><th>Status</th><th>Approval trail</th><th>Gate action</th></tr></thead><tbody>${rows || emptyRow(8, "No milestones yet — Add milestone or load template")}</tbody></table></div>
    </section>`;
  }

  function renderApprovalGate() {
    const gated = state.milestones.filter(item =>
      (item.progress >= 100 || (item.approvalHistory && item.approvalHistory.length > 0) || item.status === "Completed") &&
      matchesFilters(item, {
        searchText: `${item.name} ${item.owner} ${item.tower} ${projectName(state, item.projectId)}`
      })
    );
    const pendingCount = state.milestones.filter(item => item.progress >= 100 && item.status !== "Completed").length;
    const completedCount = state.milestones.filter(item => item.status === "Completed").length;

    const rows = gated.map(item => {
      const late = isMilestoneLate(item);
      const historySummary = (item.approvalHistory || []).slice(-2).map(entry =>
        `${entry.label}: ${entry.action} by ${entry.approvedBy}`
      ).join(" · ");
      return `<tr>
        <td><strong>${esc(item.name)}</strong><small>${esc(item.owner)}</small></td>
        <td>${esc(projectName(state, item.projectId))}</td>
        <td>Tower ${esc(item.tower || "—")} ${item.floor ? `· Floor ${esc(item.floor)}` : ""}</td>
        <td>${esc(item.plannedDate || "—")} ${late ? '<span class="pw-badge danger">Late</span>' : ""}</td>
        <td>${progressCell(item.progress)}</td>
        <td>${badge(item.status)}${historySummary ? `<small>${esc(historySummary)}</small>` : ""}${item.rejectionReason ? `<small class="pw-text-danger">Rejected: ${esc(item.rejectionReason)}</small>` : ""}</td>
        <td>${approvalTrack(item.approvals)}</td>
        <td><div class="pw-actions-cell">${editButton("milestone", item.id, "milestones")}${renderGateActions(item)}</div></td>
      </tr>`;
    }).join("");

    return `<div class="pw-kpis">
      ${kpi("Pending at gate", pendingCount, "Awaiting Engineer / PM / Management")}
      ${kpi("Engineer stage", state.milestones.filter(item => item.progress >= 100 && (item.approvals?.length || 0) === 0 && item.status !== "Completed").length, "Civil / Site / Generic Engineer")}
      ${kpi("PM stage", state.milestones.filter(item => item.progress >= 100 && (item.approvals?.length || 0) === 1 && item.status !== "Completed").length, "Project Manager")}
      ${kpi("Management stage", state.milestones.filter(item => item.progress >= 100 && (item.approvals?.length || 0) === 2 && item.status !== "Completed").length, "Management")}
      ${kpi("Completed milestones", completedCount, "All 3 stages approved")}
    </div>
    <section class="pw-panel">
      <header class="pw-panel-head"><div><h2>Approval Gate Queue</h2><p>Milestones at 100% progress enter here. Rejection returns a milestone to In Progress at 99%.</p></div></header>
      ${renderFilterBar({ statuses: ["Awaiting Engineer Approval", "Awaiting Project Manager Approval", "Awaiting Management Approval", "Completed"], statusLabel: "All Gate Statuses", searchPlaceholder: "Search milestone, project, owner..." })}
      <div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Milestone / owner</th><th>Project</th><th>Scope</th><th>Due date</th><th>Progress</th><th>Status & history</th><th>Approval trail</th><th>Gate action</th></tr></thead><tbody>${rows || emptyRow(8, "No milestones at the approval gate yet.")}</tbody></table></div>
    </section>`;
  }

  function renderTasks() {
    const filtered = state.tasks.filter(task =>
      matchesFilters(task, {
        searchText: `${task.title} ${task.scope} ${task.assignedTo} ${projectName(state, task.projectId)}`
      })
    );
    const canEdit = canPerm("tasks", "edit");
    const rows = filtered.map(task => {
      const milestone = state.milestones.find(item => item.id === task.milestoneId);
      const dependency = state.tasks.find(item => item.id === task.dependsOn);
      const blocked = dependency && dependency.status !== "Completed";
      const canMove = canEdit && task.status !== "Completed" && !blocked;
      return `<tr>
        <td><strong>${esc(task.title)}</strong><small>${esc(task.scope)}</small></td>
        <td>${esc(projectName(state, task.projectId))}</td>
        <td>${esc(milestone ? `${milestone.name} (${milestone.tower || "—"})` : "Unlinked")}</td>
        <td>${esc(task.assignedTo)}</td>
        <td>${esc(state.contractors.find(item => item.id === task.contractorId)?.name || "—")}<small>${esc(projectName(state, task.projectId))}</small></td>
        <td>${esc(task.dueDate)}</td>
        <td>${esc(dependency?.title || "—")}${blocked ? '<small class="pw-text-danger">Dependency incomplete</small>' : ""}</td>
        <td>${badge(task.status)}</td>
        <td><div class="pw-actions-cell">
          ${editButton("task", task.id, "tasks")}
          ${canMove ? `<button class="pw-button pw-small pw-primary" data-action="task-next" data-id="${esc(task.id)}">${task.status === "Open" ? "Start" : "Complete"}</button>` : ""}
        </div></td>
      </tr>`;
    }).join("");
    return `<section class="pw-panel">
      <header class="pw-panel-head"><div><h2>Tasks & Work Orders</h2><p>${filtered.length} task(s) · Completing tasks updates linked milestone progress.</p></div></header>
      ${renderFilterBar({ statuses: ["Open", "In Progress", "Completed"], statusLabel: "All Statuses", searchPlaceholder: "Search work order, engineer, scope..." })}
      <div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Task / work order</th><th>Project</th><th>Milestone</th><th>Assigned engineer</th><th>Contractor</th><th>Due date</th><th>Dependency</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows || emptyRow(9, "No tasks yet — Add work order")}</tbody></table></div>
    </section>`;
  }

  function renderContractors() {
    const filtered = state.contractors.filter(contractor => {
      const assignmentText = (contractor.assignments || []).map(assignment =>
        `${assignment.contractRef || ""} ${projectName(state, assignment.projectId)}`
      ).join(" ");
      return matchesFilters(contractor, {
        searchText: `${contractor.name} ${contractor.trade} ${contractor.phone || contractor.contact || ""} ${assignmentText}`
      });
    });
    const canEdit = canPerm("contractors", "edit");
    const rows = filtered.map(contractor => {
      const assignments = contractor.assignments || [];
      const contractValue = assignments.reduce((sum, item) => sum + Number(item.contractValue || 0), 0);
      const approvedBills = assignments.reduce((sum, item) => sum + Number(item.approvedBillAmount || 0), 0);
      const performanceValues = assignments.map(item => Number(item.performance || 0)).filter(value => value > 0);
      const performance = performanceValues.length
        ? Math.round(performanceValues.reduce((sum, value) => sum + value, 0) / performanceValues.length)
        : Number(contractor.performance || 0);
      const projects = [...new Set(assignments.map(item => projectName(state, item.projectId)).filter(Boolean))];
      const assignmentList = assignments.length
        ? assignments.map(item => {
          const billActions = (item.measurementBills || []).filter(bill => bill.status === "Submitted").map(bill =>
            `<button class="pw-button pw-small pw-primary" data-action="approve-bill" data-id="${esc(contractor.id)}" data-bill-id="${esc(bill.id)}">Approve ${esc(bill.id)}</button>`
          ).join("");
          return `<small>${esc(projectName(state, item.projectId))} · ${esc(item.contractRef || "—")} · ${money(item.contractValue)} · Bills ${money(item.approvedBillAmount || 0)} · ${esc(item.status || "Active")} ${billActions}</small>`;
        }).join("")
        : "<small>No project assignments</small>";
      return `<tr>
        <td><strong>${esc(contractor.name)}</strong><small>${esc(contractor.trade || "—")}</small></td>
        <td>${esc(contractor.phone || contractor.contact || "—")}<small>${esc(contractor.email || "—")}</small></td>
        <td>${projects.map(name => esc(name)).join("<br>") || "—"}</td>
        <td>${money(contractValue)}</td>
        <td>${money(approvedBills)}</td>
        <td>${performance}%</td>
        <td>${assignmentList}</td>
        <td>${badge(contractor.status || "Active")}</td>
        <td><div class="pw-actions-cell">${editButton("contractor", contractor.id, "contractors")}${canEdit ? `<button class="pw-button pw-small pw-light" data-action="assign" data-id="${esc(contractor.id)}">Assign to Project</button><button class="pw-button pw-small pw-light" data-action="bill" data-id="${esc(contractor.id)}">Measure bill</button>` : ""}</div></td>
      </tr>`;
    }).join("");
    return `<section class="pw-panel">
      <header class="pw-panel-head"><div><h2>Contractor Management</h2><p>${filtered.length} contractors · Central company master records and project assignments.</p></div></header>
      ${renderFilterBar({ statuses: ["Active", "Inactive"], statusLabel: "All Statuses", searchPlaceholder: "Search contractor, trade, phone, project or contract..." })}
      <div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Contractor / trade</th><th>Contact</th><th>Projects</th><th>Total contract</th><th>Approved bills</th><th>Performance</th><th>Assignments</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows || emptyRow(9, "No contractors yet — Add contractor")}</tbody></table></div>
    </section>`;
  }

  function renderUpdates() {
    const filtered = [...state.siteUpdates]
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .filter(update =>
        matchesFilters(update, {
          statusField: "weather",
          searchText: `${update.materials} ${update.issues} ${update.engineer || ""} ${projectName(state, update.projectId)}`
        })
      );
    const rows = filtered.map(update => {
      const milestone = state.milestones.find(item => item.id === update.milestoneId);
      const image = update.photoData
        ? `<a href="${esc(update.photoData)}" target="_blank" rel="noopener"><img class="pw-photo" src="${esc(update.photoData)}" alt="Site proof: ${esc(update.photoName)}"></a>`
        : esc(update.photoName || "No photo");
      return `<tr>
        <td>${esc(update.date)}<small>${esc(update.engineer || "—")}</small></td>
        <td>${esc(projectName(state, update.projectId))}</td>
        <td>${esc(milestone?.name || "—")} · ${esc(update.tower || "—")} / ${esc(update.floor || "—")}</td>
        <td>${update.labourCount}</td>
        <td>${esc(update.weather)}</td>
        <td>${esc(update.materials)}</td>
        <td>${esc(update.issues)}</td>
        <td>${progressCell(update.progress)}</td>
        <td>${image}</td>
        <td>${editButton("update", update.id, "updates")}</td>
      </tr>`;
    }).join("");
    return `<section class="pw-panel">
      <header class="pw-panel-head"><div><h2>Daily Site Updates</h2><p>${filtered.length} update(s) · Feeds milestone progress without regressing completed milestones.</p></div></header>
      ${renderFilterBar({ statuses: ["Clear", "Cloudy", "Rain", "Hot", "Other"], statusLabel: "All Weather", searchPlaceholder: "Search materials, issues, engineer..." })}
      <div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Date / engineer</th><th>Project</th><th>Milestone / scope</th><th>Labour</th><th>Weather</th><th>Materials used</th><th>Issues / delay</th><th>Progress</th><th>Photo</th><th>Actions</th></tr></thead><tbody>${rows || emptyRow(10, "No daily updates yet — Add daily update")}</tbody></table></div>
    </section>`;
  }

  function renderRisks() {
    const filtered = state.risks.filter(risk =>
      matchesFilters(risk, {
        searchText: `${risk.title} ${risk.kind} ${risk.owner} ${risk.mitigation} ${projectName(state, risk.projectId)}`
      })
    );
    const canEdit = canPerm("risks", "edit");
    const rows = filtered.map(risk => `<tr>
      <td>${esc(risk.kind)}</td>
      <td><strong>${esc(risk.title)}</strong><small>${esc(risk.mitigation)}</small></td>
      <td>${esc(projectName(state, risk.projectId))}</td>
      <td>${badge(risk.severity)}</td>
      <td>${esc(risk.owner)}</td>
      <td>${esc(risk.dueDate)}</td>
      <td>${badge(risk.status)}</td>
      <td><div class="pw-actions-cell">${editButton("risk", risk.id, "risks")}${canEdit && risk.status !== "Resolved" ? `<button class="pw-button pw-small pw-light" data-action="resolve-risk" data-id="${esc(risk.id)}">Resolve</button>` : ""}</div></td>
    </tr>`).join("");
    return `<section class="pw-panel">
      <header class="pw-panel-head"><div><h2>Issue / Risk Register</h2><p>${filtered.length} record(s) · Track safety, delays, shortages and escalations.</p></div></header>
      ${renderFilterBar({ statuses: ["Open", "In Progress", "Escalated", "Resolved"], statusLabel: "All Statuses", searchPlaceholder: "Search issue, mitigation, owner..." })}
      <div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Type</th><th>Issue / mitigation</th><th>Project</th><th>Severity</th><th>Owner</th><th>Due date</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows || emptyRow(8, "No issues or risks logged yet.")}</tbody></table></div>
    </section>`;
  }

  function renderBoq() {
    const filtered = state.boq.filter(line =>
      matchesFilters(line, {
        statusField: "phase",
        searchText: `${line.boqRef} ${line.itemCode} ${line.description} ${line.phase} ${projectName(state, line.projectId)}`
      })
    );
    const canRaisePR = permissions.can(roleId, "procurement", "create");
    const canRequestIssue = permissions.can(roleId, "inventory", "create");
    const phases = STANDARD_PHASES;
    const inventory = readInventoryState();
    const rows = filtered.map(line => {
      const issues = issueForLine(line, state);
      const actual = issues.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
      const wastage = issues.reduce((sum, item) => sum + Number(item.wastageQty || 0), 0);
      const variance = actual - Number(line.plannedQty || 0);
      const itemValid = (inventory.items || []).some(item => item.code === line.itemCode);
      const amount = Number(line.plannedQty || 0) * Number(line.rate || 0);
      return `<tr>
        <td>${esc(line.boqRef)}</td>
        <td><strong>${esc(line.description)}</strong><small>${esc(line.itemCode)}</small>${itemValid ? "" : '<small class="pw-text-danger">Invalid item code — fix in Edit</small>'}</td>
        <td>${esc(projectName(state, line.projectId))}</td>
        <td>${esc(line.tower || "—")} · ${esc(line.phase)}</td>
        <td>${line.plannedQty} ${esc(line.unit)}</td>
        <td>${money(amount)}<small>${money(line.rate)} / ${esc(line.unit)}</small></td>
        <td>${actual} ${esc(line.unit)}<small>${issues.length} approved issue(s)</small></td>
        <td class="${variance > 0 ? "pw-text-danger" : ""}">${variance > 0 ? "+" : ""}${variance} ${esc(line.unit)}</td>
        <td>${wastage} ${esc(line.unit)}</td>
        <td><div class="pw-actions-cell">
          ${editButton("boq", line.id, "boq")}
          ${canRaisePR ? `<button class="pw-button pw-small pw-primary" data-action="raise-pr" data-id="${esc(line.id)}">Raise PR</button>` : ""}
          ${canRequestIssue ? `<button class="pw-button pw-small pw-light" data-action="request-issue" data-id="${esc(line.id)}">Request issue</button>` : ""}
        </div></td>
      </tr>`;
    }).join("");
    return `<section class="pw-panel">
      <header class="pw-panel-head"><div><h2>BOQ vs actual usage</h2><p>${filtered.length} BOQ line(s) · Actuals read ONLY approved Inventory Material Issue Notes matched by BOQ reference.</p></div></header>
      ${renderFilterBar({ statuses: phases, statusLabel: "All Phases", searchPlaceholder: "Search BOQ ref, item code, description..." })}
      <div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>BOQ ref</th><th>Item / code</th><th>Project</th><th>Scope</th><th>BOQ quantity</th><th>Amount</th><th>Issued actual</th><th>Variance</th><th>Wastage</th><th>Actions</th></tr></thead><tbody>${rows || emptyRow(10, "No BOQ lines yet — Add BOQ line")}</tbody></table></div>
      <p class="pw-footnote"><strong>Total BOQ amount:</strong> ${money(filtered.reduce((sum, line) => sum + Number(line.plannedQty || 0) * Number(line.rate || 0), 0))}</p>
      <p class="pw-footnote">Pending and rejected inventory issues are excluded from Issued Actual.</p>
    </section>`;
  }

  function renderParcels() {
    const filtered = state.parcels.filter(parcel =>
      matchesFilters(parcel, {
        statusField: "stage",
        searchText: `${parcel.parcel} ${parcel.customer} ${parcel.stage} ${projectName(state, parcel.projectId)}`
      })
    );
    const canMove = permissions.can(roleId, "sales-bookings", "edit") || permissions.can(roleId, "land-sales", "edit") || permissions.can(roleId, "project-land-sales", "edit") || canPerm("parcels", "edit");
    const rows = filtered.map(parcel => {
      const step = LAND_STAGES.indexOf(parcel.stage);
      const next = LAND_STAGES[step + 1];
      return `<tr>
        <td><strong>${esc(parcel.parcel)}</strong><small>${esc(projectName(state, parcel.projectId))} · ${Number(parcel.area).toLocaleString()} sq ft</small></td>
        <td>${esc(parcel.customer)}</td>
        <td>${money(parcel.price)}</td>
        <td><div class="pw-stage-track">${LAND_STAGES.map((stage, index) => `<span class="${index <= step ? "done" : ""}">${esc(stage)}</span>`).join("")}</div></td>
        <td>${badge(parcel.stage)}</td>
        <td>${next && canMove ? `<button class="pw-button pw-small pw-primary" data-action="land-next" data-id="${esc(parcel.id)}">Move to ${esc(next)}</button>` : "—"}</td>
      </tr>`;
    }).join("");
    return `<section class="pw-panel">
      <header class="pw-panel-head"><div><h2>Land Sale Progress</h2><p>${filtered.length} parcel(s) · Tracking only (Lead → Negotiation → Legal Check → Booking → Sold).</p></div></header>
      ${renderFilterBar({ statuses: LAND_STAGES, statusLabel: "All Stages", searchPlaceholder: "Search plot, customer, project..." })}
      <div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Parcel / project</th><th>Lead / customer</th><th>Agreed value</th><th>Pipeline progress</th><th>Current stage</th><th>Next step</th></tr></thead><tbody>${rows || emptyRow(6, "No land parcels yet — Add land lead")}</tbody></table></div>
    </section>`;
=======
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
>>>>>>> 7249f9c (create real-estate inventory)
  }

  function renderFinance() {
    const finance = financialSummary();
<<<<<<< HEAD
    const canCost = permissions.can(roleId, "project-financials", "create") || permissions.can(roleId, "project-costing", "create");
    const canBudget = permissions.can(roleId, "project-financials", "create") || permissions.can(roleId, "budgets", "create");
    const canRevenue = permissions.can(roleId, "project-financials", "create") || permissions.can(roleId, "revenue-recognition", "create");
    const selectedProjName = filters.projectId ? projectName(state, filters.projectId) : "";
    const q = filters.search.toLowerCase();

    const filteredBudgets = finance.budgets.filter(b =>
      (!selectedProjName || b.project === selectedProjName) &&
      (!q || JSON.stringify(b).toLowerCase().includes(q))
    );
    const filteredCosts = finance.costs.filter(c =>
      (!selectedProjName || c.project === selectedProjName) &&
      (!q || JSON.stringify(c).toLowerCase().includes(q))
    );
    const filteredLog = finance.log.filter(l =>
      (!selectedProjName || l.project === selectedProjName) &&
      (!q || JSON.stringify(l).toLowerCase().includes(q))
    );

    const budgetRows = filteredBudgets.map(budget => {
=======
    const canCost = permissions.can(roleId, "project-costing", "create");
    const canBudget = permissions.can(roleId, "budgets", "create");
    const canRevenue = permissions.can(roleId, "revenue-recognition", "create");
    const budgetRows = finance.budgets.map(budget => {
>>>>>>> 7249f9c (create real-estate inventory)
      const actual = actualForBudget(budget, finance.costs);
      const variance = Number(budget.budgetAmount || 0) - actual;
      return `<tr><td>${esc(budget.project)}</td><td>${esc(budget.tower || "All")}</td><td>${esc(budget.budgetHead)}</td><td>${esc(budget.period)}</td><td>${money(budget.budgetAmount)}</td><td>${money(actual)}</td><td class="${variance < 0 ? "pw-text-danger" : "pw-text-good"}">${money(variance)}</td></tr>`;
    }).join("");
<<<<<<< HEAD
    const costRows = filteredCosts.slice(0, 40).map(cost => `<tr><td>${esc(cost.date)}</td><td>${esc(cost.project)}</td><td>${esc(cost.tower || "—")} · ${esc(cost.phase || "—")}</td><td>${esc(cost.budgetHead || "—")}</td><td>${esc(cost.reference || "—")}</td><td>${money(cost.amount)}</td></tr>`).join("");
    const logRows = filteredLog.slice(0, 30).map(entry => `<tr><td>${esc(entry.date)}</td><td>${esc(entry.reference)}</td><td>${esc(entry.project || "—")}</td><td>${esc(entry.tower || "—")} · ${esc(entry.unit || "—")}</td><td>${esc(entry.customer || entry.vendor || "—")}</td><td>${esc(entry.account)}</td><td>${money(entry.debit)}</td><td>${money(entry.credit)}</td><td>${entry.immutable ? '<span class="pw-badge success">Immutable</span>' : '<span class="pw-badge warning">Review</span>'}</td></tr>`).join("");
    const policy = finance.policies.find(item => item.status === "Active");
    const soldCount = state.parcels.filter(item => item.stage === "Sold").length;

=======
    const costRows = finance.costs.slice(0, 40).map(cost => `<tr><td>${esc(cost.date)}</td><td>${esc(cost.project)}</td><td>${esc(cost.tower || "—")} · ${esc(cost.phase || "—")}</td><td>${esc(cost.budgetHead || "—")}</td><td>${esc(cost.reference || "—")}</td><td>${money(cost.amount)}</td></tr>`).join("");
    const logRows = finance.log.slice(0, 30).map(entry => `<tr><td>${esc(entry.date)}</td><td>${esc(entry.reference)}</td><td>${esc(entry.project || "—")}</td><td>${esc(entry.tower || "—")} · ${esc(entry.unit || "—")}</td><td>${esc(entry.customer || entry.vendor || "—")}</td><td>${esc(entry.account)}</td><td>${money(entry.debit)}</td><td>${money(entry.credit)}</td><td>${entry.immutable ? '<span class="pw-badge success">Immutable</span>' : '<span class="pw-badge warning">Review</span>'}</td></tr>`).join("");
    const policy = finance.policies.find(item => item.status === "Active");
    const progress = state.parcels.filter(item => item.stage === "Sold").length;
>>>>>>> 7249f9c (create real-estate inventory)
    return `${canBudget || canRevenue ? `<div class="pw-finance-actions">
      ${canBudget ? '<button class="pw-button pw-primary" data-action="add" data-kind="budget">＋ Set project budget</button>' : ""}
      ${canRevenue ? '<button class="pw-button pw-primary" data-action="add" data-kind="policy">＋ Configure revenue policy</button><button class="pw-button pw-light" data-action="add" data-kind="revenue">Recognize booking / installment / handover</button>' : ""}
    </div>` : ""}
<<<<<<< HEAD
    <div class="pw-kpis">${kpi("Posted costs", money(finance.costs.reduce((sum, item) => sum + Number(item.amount || 0), 0)), "By project and tower")}${kpi("Financial events", finance.log.length, "Append-only log entries")}${kpi("Budget lines", finance.budgets.length, "Includes Project Setup sync")}${kpi("Active revenue policy", policy?.name || "Not configured", policy ? `${policy.bookingPercent}% / ${policy.installmentPercent}% / ${policy.handoverPercent}%` : "Configure to recognize")}</div>
    <section class="pw-panel">${renderFilterBar({ searchPlaceholder: "Search budget, cost reference, account..." })}<header class="pw-panel-head"><div><h2>Budget vs Actual</h2><p>Includes synced Project Setup budgets (BUD-SETUP-*) and head-level budgets.</p></div></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Project</th><th>Tower</th><th>Budget head</th><th>Period</th><th>Budget</th><th>Actual</th><th>Variance</th></tr></thead><tbody>${budgetRows || emptyRow(7, "No budget lines yet.")}</tbody></table></div></section>
    <section class="pw-panel"><header class="pw-panel-head"><div><h2>Project costing</h2><p>Every posted expense is classified by project, tower, phase and budget head.</p></div>${canCost ? '<button class="pw-button pw-light" data-action="add" data-kind="cost">＋ Record cost</button>' : ""}</header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Date</th><th>Project</th><th>Tower / phase</th><th>Budget head</th><th>Reference</th><th>Amount</th></tr></thead><tbody>${costRows || emptyRow(6, "No project costs recorded yet.")}</tbody></table></div></section>
    <section class="pw-panel"><header class="pw-panel-head"><div><h2>Immutable Financial Log</h2><p>Entries cannot be edited or deleted; corrections must be posted as reversals.</p></div></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Date</th><th>Reference</th><th>Project</th><th>Tower / unit</th><th>Customer / vendor</th><th>Account</th><th>Debit</th><th>Credit</th><th>Control</th></tr></thead><tbody>${logRows || emptyRow(9, "No financial log entries yet.")}</tbody></table></div></section>
    <p class="pw-note">${soldCount} land parcel(s) sold. Revenue policy: ${esc(policy?.name || "No active policy")}.</p>`;
=======
    <div class="pw-kpis">${kpi("Posted costs", money(finance.costs.reduce((sum, item) => sum + Number(item.amount || 0), 0)), "By project and tower")}${kpi("Financial events", finance.log.length, "Append-only log entries")}${kpi("Budget lines", finance.budgets.length, "Actuals from posted costs")}${kpi("Active revenue policy", policy?.name || "Not configured", policy ? `${policy.bookingPercent}% / ${policy.installmentPercent}% / ${policy.handoverPercent}%` : "Configure to recognize")}</div>
    <section class="pw-panel"><header class="pw-panel-head"><div><h2>Budget vs Actual</h2><p>Actual cost is matched by project, tower, budget head and period.</p></div></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Project</th><th>Tower</th><th>Budget head</th><th>Period</th><th>Budget</th><th>Actual</th><th>Variance</th></tr></thead><tbody>${budgetRows || emptyRow(7)}</tbody></table></div></section>
    <section class="pw-panel"><header class="pw-panel-head"><div><h2>Project costing</h2><p>Every posted expense is classified by project, tower, phase and budget head.</p></div>${canCost ? '<button class="pw-button pw-light" data-action="add" data-kind="cost">＋ Record cost</button>' : ""}</header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Date</th><th>Project</th><th>Tower / phase</th><th>Budget head</th><th>Reference</th><th>Amount</th></tr></thead><tbody>${costRows || emptyRow(6)}</tbody></table></div></section>
    <section class="pw-panel"><header class="pw-panel-head"><div><h2>Immutable Financial Log</h2><p>Entries cannot be edited or deleted; corrections must be posted as reversals.</p></div></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Date</th><th>Reference</th><th>Project</th><th>Tower / unit</th><th>Customer / vendor</th><th>Account</th><th>Debit</th><th>Credit</th><th>Control</th></tr></thead><tbody>${logRows || emptyRow(9)}</tbody></table></div></section>
    <p class="pw-note">${progress} land parcel(s) sold. Revenue policy: ${esc(policy?.name || "No active policy")}.</p>`;
>>>>>>> 7249f9c (create real-estate inventory)
  }

  function renderReports() {
    const finance = financialSummary();
    const todayDate = new Date(`${today()}T00:00:00`);
<<<<<<< HEAD
    const filteredProjects = state.projects.filter(project =>
      matchesFilters(project, {
        projectField: "id",
        searchText: `${project.name} ${project.code} ${project.manager}`
      })
    );
    const reportRows = filteredProjects.map(project => {
      const progress = scopeProgress(state, project.id);
      const costs = finance.costs
        .filter(item => item.project === project.name || item.projectId === project.id)
        .reduce((sum, item) => sum + Number(item.amount || 0), 0);
      const budget = Number(project.budget || 0);
      const lateMilestones = state.milestones.filter(item => item.projectId === project.id && isMilestoneLate(item));
      const lateNames = lateMilestones.map(item => `${item.name}${item.tower ? ` (${item.tower})` : ""}`).join(", ");
      const delays = state.risks
        .filter(item => item.projectId === project.id && item.kind === "Delay" && item.status !== "Resolved")
        .map(item => item.title)
        .join("; ");
      const start = new Date(`${project.startDate || today()}T00:00:00`);
      const elapsedDays = Math.max(1, Math.ceil((todayDate - start) / 86400000));
      const forecastDate = progress > 0
        ? new Date(todayDate.getTime() + elapsedDays * ((100 - progress) / progress) * 86400000).toISOString().slice(0, 10)
        : "Not enough data";
      const variance = budget - costs;

      return `<tr>
        <td><strong>${esc(project.name)}</strong><small>${esc(project.code)}</small></td>
        <td>${progressCell(progress)}</td>
        <td>${lateMilestones.length ? `<div class="pw-late-tooltip" title="${esc(lateNames)}"><span class="pw-badge danger">${lateMilestones.length} Late</span><small>${esc(lateNames)}</small></div>` : '<span class="pw-badge success">0 Late</span>'}</td>
        <td>${esc(delays || "—")}</td>
        <td>${money(costs)} / ${money(budget)}</td>
        <td class="${variance < 0 ? "pw-text-danger" : "pw-text-good"}">${money(variance)}</td>
        <td>${esc(forecastDate)}</td>
      </tr>`;
    }).join("");

    return `<section class="pw-panel">
      <header class="pw-panel-head"><div><h2>Project delivery report</h2><p>Actual cost vs Project Setup budget, late milestone names, delay reasons and forecast.</p></div></header>
      ${renderFilterBar({ showProject: true, statuses: ["Planning", "In Progress", "On Hold", "Completed"], statusLabel: "All Project Statuses", searchPlaceholder: "Search project name or code..." })}
      <div class="pw-table-wrap"><table class="pw-table"><thead><tr><th>Project</th><th>Progress</th><th>Late milestones</th><th>Delay reasons</th><th>Actual / Project Setup Budget</th><th>Cost variance</th><th>Completion forecast*</th></tr></thead><tbody>${reportRows || emptyRow(7, "No matching projects found.")}</tbody></table></div>
      <p class="pw-footnote">* Budget uses the single source of truth from Project Setup (synced as BUD-SETUP-*). Forecast extrapolates elapsed days against milestone progress.</p>
    </section>`;
=======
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
>>>>>>> 7249f9c (create real-estate inventory)
  }

  function renderLandSummary() {
    return state.parcels.slice(0, 5).map(parcel => {
      const current = LAND_STAGES.indexOf(parcel.stage);
      const progress = Math.round(current / (LAND_STAGES.length - 1) * 100);
      return `<article class="pw-progress-card"><div class="pw-split"><strong>${esc(parcel.parcel)} · ${esc(parcel.customer)}</strong><span>${esc(parcel.stage)}</span></div><div class="pw-stage-progress"><i style="width:${progress}%"></i></div><small>${esc(projectName(state, parcel.projectId))} · ${money(parcel.price)}</small></article>`;
    }).join("") || '<p class="pw-empty">No land parcels yet.</p>';
  }

<<<<<<< HEAD
  function kpi(label, value, note) {
    return `<article class="pw-kpi"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></article>`;
  }
  function emptyRow(columns, text = "No records yet.") {
    return `<tr><td class="pw-empty" colspan="${columns}">${esc(text)}</td></tr>`;
  }
  function badge(value) {
    const tone = /completed|approved|sold|resolved|active/i.test(String(value))
      ? "success"
      : /risk|hold|change|required|negotiation|pending|awaiting|high|critical|escalated/i.test(String(value))
      ? "warning"
      : "";
=======
  function panel(title, subtitle, headers, rows) {
    return `<section class="pw-panel"><header class="pw-panel-head"><div><h2>${esc(title)}</h2><p>${esc(subtitle)}</p></div></header><div class="pw-table-wrap"><table class="pw-table"><thead><tr>${headers.map(item => `<th>${esc(item)}</th>`).join("")}</tr></thead><tbody>${rows || emptyRow(headers.length)}</tbody></table></div></section>`;
  }

  function kpi(label, value, note) {
    return `<article class="pw-kpi"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></article>`;
  }
  function emptyRow(columns) { return `<tr><td class="pw-empty" colspan="${columns}">No records yet.</td></tr>`; }
  function badge(value) {
    const tone = /completed|approved|sold|resolved|active/i.test(String(value)) ? "success" : /risk|hold|change|required|negotiation|pending|high|critical|escalated/i.test(String(value)) ? "warning" : "";
>>>>>>> 7249f9c (create real-estate inventory)
    return `<span class="pw-badge ${tone}">${esc(value || "—")}</span>`;
  }
  function progressCell(value) {
    const progress = Math.max(0, Math.min(100, Number(value) || 0));
    return `<span class="pw-progress"><i style="width:${progress}%"></i></span>${progress}%`;
  }
  function approvalTrack(approvals = []) {
    return `<div class="pw-approval-track">${APPROVAL_STEPS.map((step, index) => `<span class="${approvals[index]?.role === step.role ? "approved" : ""}">${esc(step.label)}</span>`).join("")}</div>`;
  }
<<<<<<< HEAD
  function editButton(kind, id, section) {
    return canPerm(section, "edit")
      ? `<button class="pw-button pw-small pw-light" data-action="edit" data-kind="${kind}" data-id="${esc(id)}">Edit</button>`
      : "";
  }

  function bindPage() {
    root.querySelectorAll("[data-nav]").forEach(el => el.addEventListener("click", () => {
      navigateTo(el.dataset.nav);
    }));

    const searchInput = root.querySelector("[data-filter-search]");
    searchInput?.addEventListener("input", event => {
      const pos = event.target.selectionStart;
      filters.search = event.target.value;
      refresh();
      const nextInput = root.querySelector("[data-filter-search]");
      nextInput?.focus();
      if (pos !== null) nextInput?.setSelectionRange(pos, pos);
    });

    root.querySelector("[data-filter-project]")?.addEventListener("change", event => {
      filters.projectId = event.target.value;
      refresh();
    });

    root.querySelector("[data-filter-status]")?.addEventListener("change", event => {
      filters.status = event.target.value;
      refresh();
    });

=======
  function editButton(kind, id) {
    return can(moduleId, "edit") ? `<button class="pw-button pw-small pw-light" data-action="edit" data-kind="${kind}" data-id="${esc(id)}">Edit</button>` : "—";
  }

  function bindPage() {
    root.querySelectorAll("[data-section]").forEach(button => button.addEventListener("click", () => {
      activeSection = button.dataset.section;
      notice = "";
      refresh();
    }));
>>>>>>> 7249f9c (create real-estate inventory)
    root.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => {
      const { action, kind, id } = button.dataset;
      try {
        if (action === "add") openForm(kind);
        else if (action === "edit") openForm(kind, findRecord(kind, id));
<<<<<<< HEAD
        else if (action === "approve-modal") openGateDecisionModal(id, "Approve");
        else if (action === "reject-modal") openGateDecisionModal(id, "Reject");
        else if (action === "task-next") moveTask(id);
        else if (action === "resolve-risk") resolveRisk(id);
        else if (action === "land-next") advanceParcel(id);
        else if (action === "template") openTemplateModal();
        else if (action === "bill") openBillForm(id);
        else if (action === "assign") openAssignContractorForm(id);
        else if (action === "approve-bill") approveMeasurementBill(id, button.dataset.billId);
        else if (action === "raise-pr") raisePRFromBoq(id);
        else if (action === "request-issue") requestIssueFromBoq(id);
        else if (action === "export") exportCurrent();
      } catch (error) {
        showNotice(error.message || "Unable to complete that action.", true);
=======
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
>>>>>>> 7249f9c (create real-estate inventory)
      }
    }));
  }

  function findRecord(kind, id) {
    const source = {
      project: state.projects, milestone: state.milestones, task: state.tasks,
<<<<<<< HEAD
      contractor: state.contractors, update: state.siteUpdates, risk: state.risks,
      boq: state.boq, parcel: state.parcels
=======
      contractor: state.contractors, risk: state.risks, boq: state.boq,
      parcel: state.parcels
>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
  function projectTowers(projectId) {
    if (!projectId) return [];
    const proj = state.projects.find(item => item.id === projectId) || state.projects[0];
    const list = String(proj?.towers || "A").split(",").map(v => v.trim()).filter(Boolean);
    return list.length ? list : ["A"];
  }

  function fieldOptions(field, selectedProjectId = "", currentValue = "") {
    if (field.type === "project") return state.projects.map(item => ({ value: item.id, label: `${item.name} (${item.code})` }));
    if (field.type === "projectName") return state.projects.map(item => ({ value: item.name, label: `${item.name} (${item.code})` }));
    if (field.type === "contractor") return [...state.contractors]
      .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")))
      .map(item => ({
        value: item.id,
        label: `${item.name}${item.trade ? ` — ${item.trade}` : ""}${String(item.status || "Active") === "Inactive" ? " (Inactive)" : ""}`,
        disabled: String(item.status || "Active").toLowerCase() === "inactive"
      }));
    if (field.type === "phase") {
      if (!selectedProjectId) return [];
      return projectMilestoneOptions(selectedProjectId);
    }
    if (field.type === "inventory") {
      const inventory = readInventoryState();
      return (inventory.items || []).map(item => {
        const quantity = inventoryQuantity(item);
        const rate = inventoryItemRate(inventory, item);
        return {
          value: item.code,
          label: `${item.code} — ${item.name} — ${item.category || "Other"} — ${quantity} ${item.unit || ""} — ৳${rate.toLocaleString("en-BD", { maximumFractionDigits: 2 })}${quantity === 0 ? " — 0 in stock" : ""}`
        };
      });
    }
    if (field.type === "tower") {
      const towers = projectTowers(selectedProjectId);
      const opts = towers.map(t => ({ value: t, label: t }));
      if (currentValue && !towers.includes(currentValue)) opts.unshift({ value: currentValue, label: currentValue });
      return opts;
    }
    if (field.type === "milestone") {
      return state.milestones
        .filter(item => !selectedProjectId || item.projectId === selectedProjectId)
        .map(item => ({ value: item.id, label: `${item.name} · Tower ${item.tower || "—"} (${item.progress}%)` }));
    }
    if (field.type === "task") {
      return state.tasks
        .filter(item => (!selectedProjectId || item.projectId === selectedProjectId) && item.status !== "Completed")
        .map(item => ({ value: item.id, label: `${item.title} (${item.status})` }));
    }
    if (field.type === "pm") {
      const pms = getActiveProjectManagers().map(m => ({ value: m.name, label: `${m.name} (Project Manager)` }));
      if (currentValue && !pms.some(opt => opt.value === currentValue)) {
        pms.unshift({ value: currentValue, label: `${currentValue} (Assigned)` });
      }
      return pms;
    }
    if (field.type === "staff") {
      const staff = getActiveProjectStaff().map(m => ({
        value: m.name,
        label: `${m.name} (${permissions.getRoleLabel(memberRoleId(m))})`
      }));
      if (currentValue && !staff.some(opt => opt.value === currentValue)) {
        staff.unshift({ value: currentValue, label: `${currentValue} (Current)` });
      }
      return staff;
    }
    return (field.options || []).map(value => ({ value, label: value }));
  }

  function fieldMarkup(field, value = "", initial = {}) {
    const reqMark = field.required ? '<span class="pw-req">*</span>' : "";
    const requiredAttr = field.required ? "required" : "";
    const wide = field.wide ? "pw-field-wide" : "";
    const selectedProjectId = initial.projectId || "";

    if (field.type === "area") {
      const areaVal = initial.landSizeValue ?? initial.landSize ?? "";
      const areaUnit = initial.landSizeUnit === "katha" ? "katha" : "acre";
      return `<label class="pw-field ${wide}">
        <span class="pw-field-label">${esc(field.label)} ${reqMark}</span>
        <div class="pw-area-group">
          <input name="landSizeValue" type="number" min="0.0001" step="any" value="${esc(areaVal)}" required placeholder="Enter area">
          <select name="landSizeUnit" aria-label="Area unit">
            <option value="acre" ${areaUnit === "acre" ? "selected" : ""}>acres</option>
            <option value="katha" ${areaUnit === "katha" ? "selected" : ""}>katha</option>
          </select>
        </div>
        <small data-area-preview>1 katha = 0.0165 acre</small>
      </label>`;
    }

    if (field.type === "textarea") {
      return `<label class="pw-field ${wide}"><span class="pw-field-label">${esc(field.label)} ${reqMark}</span><textarea name="${esc(field.key)}" ${requiredAttr}>${esc(value)}</textarea></label>`;
    }

    if (field.type === "inventory") {
      const inventory = readInventoryState();
      const options = fieldOptions(field, selectedProjectId, value);
      return `<label class="pw-field ${wide}">
        <span class="pw-field-label">${esc(field.label)} ${reqMark}</span>
        <input name="${esc(field.key)}" list="boq-inventory-items" value="${esc(value)}" ${requiredAttr} autocomplete="off" placeholder="Search code or item name">
        <datalist id="boq-inventory-items">${options.map(option => `<option value="${esc(option.value)}">${esc(option.label)}</option>`).join("")}</datalist>
        <small data-inventory-warning></small>
      </label>`;
    }

    if (["select", "project", "projectName", "contractor", "milestone", "phase", "task", "pm", "staff", "tower"].includes(field.type)) {
      const options = fieldOptions(field, selectedProjectId, value);
      return `<label class="pw-field ${wide}"><span class="pw-field-label">${esc(field.label)} ${reqMark}</span><select name="${esc(field.key)}" ${requiredAttr}><option value="">Select…</option>${options.map(option => `<option value="${esc(option.value)}" ${option.disabled ? "disabled" : ""} ${String(value) === String(option.value) ? "selected" : ""}>${esc(option.label)}</option>`).join("")}</select></label>`;
    }

    if (field.type === "file") {
      return `<label class="pw-field ${wide}"><span class="pw-field-label">${esc(field.label)}</span><input name="${esc(field.key)}" type="file" accept="${esc(field.accept || "*/*")}"><small>Image only; maximum file size 400 KB.</small></label>`;
    }

    const min = field.min !== undefined ? `min="${field.min}"` : "";
    const max = field.max !== undefined ? `max="${field.max}"` : "";
    const step = field.type === "number" ? 'step="any"' : "";
    const unitTag = field.unit || (field.unitField ? (initial[field.unitField] || "unit") : "");
    if (field.type === "number" && unitTag) {
      return `<label class="pw-field ${wide}">
        <span class="pw-field-label">${esc(field.label)} ${reqMark}</span>
        <div class="pw-input-unit">
          <input name="${esc(field.key)}" type="number" value="${esc(value)}" ${min} ${max} ${step} ${requiredAttr}>
          <span class="pw-unit-tag" ${field.unitField ? `data-unit-mirror="${esc(field.unitField)}"` : ""}>${esc(unitTag)}</span>
        </div>
      </label>`;
    }

    return `<label class="pw-field ${wide}"><span class="pw-field-label">${esc(field.label)} ${reqMark}</span><input name="${esc(field.key)}" type="${esc(field.type || "text")}" value="${esc(value)}" ${min} ${max} ${step} ${requiredAttr}></label>`;
  }

  function openForm(kind, record = null) {
    const sectionMap = {
      project: "projects", milestone: "milestones", task: "tasks",
      contractor: "contractors", update: "updates", risk: "risks",
      boq: "boq", parcel: "parcels", budget: "finance",
      policy: "finance", cost: "finance", revenue: "finance"
    };
    const targetSection = sectionMap[kind] || activeSection;
    if (!canPerm(targetSection, record ? "edit" : "create")) {
      throw new Error("You do not have permission to modify this project record.");
    }

    const fields = fieldsFor(kind);
    const defaultProjId = kind === "boq" ? (record?.projectId || "") : (record?.projectId || filters.projectId || state.projects[0]?.id || "");
    const defaultEngineer = getActiveProjectStaff().find(m => m.name === user?.name)?.name || getActiveProjectStaff()[0]?.name || "";
    const initial = {
      date: today(),
      dueDate: addDays(today(), 7),
      plannedDate: addDays(today(), 14),
      startDate: today(),
      endDate: addDays(today(), 365),
      projectId: defaultProjId,
      engineer: defaultEngineer,
      status: kind === "project" ? "Planning" : kind === "risk" ? "Open" : "Active",
      ...record
    };
    const titleLabel = {
      project: "Project", milestone: "Milestone", task: "Task / Work Order",
      contractor: "Contractor", update: "Daily Site Update", risk: "Issue / Risk",
      boq: "BOQ Line", parcel: "Land Parcel", budget: "Project Budget",
      policy: "Revenue Policy", cost: "Project Cost", revenue: "Revenue Event"
    }[kind] || kind;
    const title = record ? `Edit ${titleLabel}` : `Add ${titleLabel}`;

    const overlay = document.createElement("div");
    overlay.className = "pw-modal-backdrop";
    overlay.innerHTML = `<section class="pw-modal" role="dialog" aria-modal="true" aria-labelledby="pw-modal-title">
      <header class="pw-modal-head">
        <div><span class="pw-eyebrow">PROJECT WORKFLOW</span><h2 id="pw-modal-title">${esc(title)}</h2></div>
        <button type="button" class="pw-close" data-close aria-label="Close dialog">×</button>
      </header>
      <form data-modal-form novalidate>
        <div class="pw-modal-body">
          <div class="pw-form-grid">${fields.map(field => fieldMarkup(field, initial[field.key] ?? "", initial)).join("")}${kind === "boq" ? '<div class="pw-field pw-field-wide"><span class="pw-field-label">Amount</span><strong data-boq-amount>৳0</strong><small data-boq-rate-note></small></div>' : ""}</div>
          <p class="pw-modal-error" role="alert"></p>
        </div>
        <footer class="pw-modal-actions">
          <button type="button" class="pw-button pw-light" data-close>Cancel</button>
          <button class="pw-button pw-primary" type="submit">Save record</button>
        </footer>
      </form>
    </section>`;
    document.body.append(overlay);

    const form = overlay.querySelector("[data-modal-form]");
    const errEl = overlay.querySelector(".pw-modal-error");
    overlay.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => overlay.remove()));
    overlay.addEventListener("click", event => { if (event.target === overlay) overlay.remove(); });

    const refreshDependentSelects = () => {
      const projId = form.elements.namedItem("projectId")?.value || "";
      ["milestoneId", "tower", "dependsOn"].forEach(name => {
        const sel = form.elements.namedItem(name);
        if (!sel || sel.tagName !== "SELECT") return;
        const fieldDef = fields.find(f => f.key === name);
        if (!fieldDef) return;
        const prev = sel.value;
        const opts = fieldOptions(fieldDef, projId, prev);
        sel.innerHTML = `<option value="">Select…</option>${opts.map(o => `<option value="${esc(o.value)}" ${String(prev) === String(o.value) ? "selected" : ""}>${esc(o.label)}</option>`).join("")}`;
      });
    };

    form.elements.namedItem("projectId")?.addEventListener("change", refreshDependentSelects);
    if (kind === "boq") {
      const projectInput = form.elements.namedItem("projectId");
      const towerInput = form.elements.namedItem("tower");
      const phaseInput = form.elements.namedItem("milestoneId");
      const itemInput = form.elements.namedItem("itemCode");
      const descriptionInput = form.elements.namedItem("description");
      const unitInput = form.elements.namedItem("unit");
      const rateInput = form.elements.namedItem("rate");
      const quantityInput = form.elements.namedItem("plannedQty");
      const amountLabel = form.querySelector("[data-boq-amount]");
      const rateNote = form.querySelector("[data-boq-rate-note]");
      let previousDescription = String(initial.description || "").trim();
      let previousItemCode = String(initial.itemCode || "").trim();

      const refreshBoqProject = (clearSelection = true) => {
        const projectId = projectInput?.value || "";
        if (towerInput) {
          const previousTower = clearSelection ? "" : (initial.tower || "");
          towerInput.innerHTML = `<option value="">Select…</option>${projectTowers(projectId).map(tower => `<option value="${esc(tower)}" ${tower === previousTower ? "selected" : ""}>${esc(tower)}</option>`).join("")}`;
          towerInput.value = previousTower;
        }
        if (phaseInput) {
          const previousMilestone = clearSelection ? "" : (initial.milestoneId || "");
          phaseInput.innerHTML = `<option value="">Select…</option>${projectId ? projectMilestoneOptions(projectId).map(option => `<option value="${esc(option.value)}" ${option.value === previousMilestone ? "selected" : ""}>${esc(option.label)}</option>`).join("") : ""}`;
          phaseInput.value = previousMilestone;
        }
      };
      projectInput?.addEventListener("change", refreshBoqProject);

      const refreshBoqItem = () => {
        const code = String(itemInput?.value || "").trim();
        const inventory = readInventoryState();
        const item = (inventory.items || []).find(row => row.code === code);
        const warning = form.querySelector("[data-inventory-warning]");
        if (!item) {
          if (warning) warning.textContent = code
            ? "This item code does not exist in Inventory. Pick an item from the list, or add it in Inventory first."
            : "";
          return;
        }
        if (warning) warning.textContent = inventoryQuantity(item) === 0 ? "0 in stock" : "";
        if (descriptionInput) {
          if (!previousDescription || previousDescription === item.name || previousDescription === previousItemCode) {
            descriptionInput.value = item.name;
          } else if (previousItemCode && previousItemCode !== code) {
            const overwrite = window.confirm(`Item changed. Replace "${previousDescription}" with "${item.name}"?`);
            if (overwrite) descriptionInput.value = item.name;
          }
        }
        if (unitInput) {
          const units = ["Bag", "Ton", "Length", "Coil", "sq ft", "cft", "kg", "pcs", "m", "lot"];
          if (item.unit && units.includes(item.unit) && !unitInput.value) unitInput.value = item.unit;
          else if (item.unit && units.includes(item.unit)) unitInput.value = item.unit;
        }
        if (rateInput) {
          const itemRate = inventoryItemRate(inventory, item);
          if (!rateInput.value || previousItemCode !== code) rateInput.value = String(Number(itemRate.toFixed(2)));
        }
        previousDescription = descriptionInput?.value || "";
        previousItemCode = code;
        updateBoqAmount();
      };

      const updateBoqAmount = () => {
        const quantity = Number(quantityInput?.value || 0);
        const rate = Number(rateInput?.value || 0);
        if (amountLabel) amountLabel.textContent = `৳${(quantity * rate).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
        const code = String(itemInput?.value || "").trim();
        const item = (readInventoryState().items || []).find(row => row.code === code);
        if (item && rateNote) {
          const itemRate = inventoryItemRate(readInventoryState(), item);
          const roundedRate = Number(itemRate.toFixed(2));
          rateNote.textContent = rate && Number(rate.toFixed(2)) !== roundedRate
            ? `Item rate is ৳${itemRate.toLocaleString("en-BD", { maximumFractionDigits: 2 })} — you entered ৳${rate.toLocaleString("en-BD", { maximumFractionDigits: 2 })}`
            : "";
        } else if (rateNote) rateNote.textContent = "";
      };

      itemInput?.addEventListener("change", refreshBoqItem);
      itemInput?.addEventListener("input", () => {
        const code = String(itemInput.value || "").trim();
        if (!code) return;
        if ((readInventoryState().items || []).some(row => row.code === code)) refreshBoqItem();
      });
      quantityInput?.addEventListener("input", updateBoqAmount);
      rateInput?.addEventListener("input", updateBoqAmount);
      refreshBoqProject(false);
      if (previousItemCode) refreshBoqItem();
      updateBoqAmount();
    }

    const updateUnitMirror = () => {
      const unitSelect = form.elements.namedItem("unit");
      const mirror = form.querySelector('[data-unit-mirror="unit"]');
      if (unitSelect && mirror) mirror.textContent = unitSelect.value || "unit";
    };
    form.elements.namedItem("unit")?.addEventListener("change", updateUnitMirror);

    const updateAreaPreview = () => {
      const valInput = form.elements.namedItem("landSizeValue");
      const unitSelect = form.elements.namedItem("landSizeUnit");
      const preview = form.querySelector("[data-area-preview]");
      if (!valInput || !unitSelect || !preview) return;
      const val = Number(valInput.value || 0);
      if (unitSelect.value === "katha") {
        preview.textContent = `1 katha = 0.0165 acre · ${val} katha = ${(val * KATHA_TO_ACRE).toFixed(4)} acres`;
      } else {
        preview.textContent = `1 katha = 0.0165 acre · ${val} acre = ${(val / KATHA_TO_ACRE).toFixed(2)} katha`;
      }
    };
    form.elements.namedItem("landSizeValue")?.addEventListener("input", updateAreaPreview);
    form.elements.namedItem("landSizeUnit")?.addEventListener("change", updateAreaPreview);
    updateAreaPreview();

    form.addEventListener("submit", async event => {
      event.preventDefault();
      errEl.textContent = "";
      try {
        for (const field of fields) {
          if (field.type === "area") {
            const val = Number(form.elements.namedItem("landSizeValue")?.value || 0);
            if (!Number.isFinite(val) || val <= 0) throw new Error("Total area must be greater than zero.");
            continue;
          }
          if (field.type === "file") continue;
          const el = form.elements.namedItem(field.key);
          const rawVal = String(el?.value || "").trim();
          if (field.required && !rawVal) {
            throw new Error(`Please enter ${field.label}.`);
          }
        }

        const data = {};
        fields.filter(field => field.type !== "file").forEach(field => {
          if (field.type === "area") {
            const val = Number(form.elements.namedItem("landSizeValue")?.value || 0);
            const unit = form.elements.namedItem("landSizeUnit")?.value === "katha" ? "katha" : "acre";
            data.landSizeValue = val;
            data.landSizeUnit = unit;
            data.landSize = unit === "katha" ? Number((val * KATHA_TO_ACRE).toFixed(4)) : val;
            return;
          }
          const input = form.elements.namedItem(field.key);
          data[field.key] = field.type === "number" ? Number(input.value || 0) : String(input.value || "").trim();
        });

=======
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
>>>>>>> 7249f9c (create real-estate inventory)
        const file = form.elements.namedItem("photo")?.files?.[0];
        if (file) {
          if (!file.type.startsWith("image/")) throw new Error("Select an image file for photo proof.");
          if (file.size > 400 * 1024) throw new Error("Photo must be 400 KB or smaller to fit browser-local storage.");
          data.photoData = await fileToDataUrl(file);
          data.photoName = file.name;
        }
<<<<<<< HEAD

        saveRecord(kind, data, record);
        overlay.remove();
        showToast(`${titleLabel} saved.`);
        showNotice(`${titleLabel} saved.`);
        refresh();
      } catch (error) {
        errEl.textContent = error.message || "Unable to save record.";
        if (kind === "contractor" && error.existingContractorId) {
          errEl.innerHTML = `${esc(error.message)} <button type="button" class="pw-button pw-small pw-primary" data-assign-existing="${esc(error.existingContractorId)}">Assign to Project</button>`;
          errEl.querySelector("[data-assign-existing]")?.addEventListener("click", event => {
            const contractorId = event.currentTarget.dataset.assignExisting;
            overlay.remove();
            openAssignContractorForm(contractorId);
          });
        }
=======
        saveRecord(kind, data, record);
        overlay.remove();
        notice = "Record saved.";
        refresh();
      } catch (error) {
        overlay.querySelector(".pw-modal-error").textContent = error.message || "Unable to save record.";
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
    const sectionMap = {
      project: "projects", milestone: "milestones", task: "tasks",
      contractor: "contractors", update: "updates", risk: "risks",
      boq: "boq", parcel: "parcels", budget: "finance",
      policy: "finance", cost: "finance", revenue: "finance"
    };
    const targetSection = sectionMap[kind] || activeSection;
    if (!canPerm(targetSection, record ? "edit" : "create")) {
      throw new Error("You do not have permission to save this record.");
    }

    if (kind === "project") {
      if (state.projects.some(item => item.code.toLowerCase() === data.code.toLowerCase() && item.id !== record?.id)) {
        throw new Error("Project code must be unique.");
      }
      if (!data.manager) throw new Error("Select an active Project Manager.");
      if (record) {
        Object.assign(record, data, { budgetUpdatedAt: new Date().toISOString() });
        syncProjectSetupBudgets(state, record.id);
        auditAction("UPDATE", "projects", record.id, `Updated project ${record.name}`);
      } else {
        const created = { id: newId("PRJ"), ...data, budgetUpdatedAt: new Date().toISOString() };
        state.projects.unshift(created);
        syncProjectSetupBudgets(state, created.id);
        auditAction("CREATE", "projects", created.id, `Created project ${created.name}`);
      }
    } else if (kind === "milestone") {
      if (data.progress < 0 || data.progress > 100) throw new Error("Milestone progress must be between 0 and 100.");
      if (record) {
        const wasCompleted = record.status === "Completed";
        Object.assign(record, data);
        if (!wasCompleted) {
          record.status = data.progress >= 100 ? "Awaiting Engineer Approval" : "In Progress";
          if (data.progress < 100) record.approvals = [];
        } else {
          record.progress = 100;
        }
      } else {
        const milestone = {
          id: newId("MS"),
          ...data,
          status: data.progress >= 100 ? "Awaiting Engineer Approval" : "In Progress",
          approvals: [],
          approvalHistory: []
        };
        state.milestones.unshift(milestone);
      }
      syncProjectCompletion(state, data.projectId);
    } else if (kind === "task") {
      const milestone = state.milestones.find(item => item.id === data.milestoneId);
      if (!milestone || milestone.projectId !== data.projectId) {
        throw new Error("Task must link to a milestone belonging to the selected project.");
      }
      if (data.contractorId) {
        const contractor = state.contractors.find(item => item.id === data.contractorId);
        if (!contractor) throw new Error("Selected contractor was not found.");
        if (String(contractor.status || "Active").toLowerCase() === "inactive") {
          throw new Error("Inactive contractors cannot be assigned to a new task.");
        }
      }
=======
    if (kind === "project") {
      if (state.projects.some(item => item.code.toLowerCase() === data.code.toLowerCase() && item.id !== record?.id)) throw new Error("Project code must be unique.");
      if (record) Object.assign(record, data);
      else state.projects.unshift({ id: newId("PRJ"), ...data });
    } else if (kind === "milestone") {
      if (data.progress < 0 || data.progress > 100) throw new Error("Milestone progress must be between 0 and 100.");
      const milestone = { id: newId("MS"), ...data, status: data.progress >= 100 ? "Awaiting Engineer Approval" : "In Progress", approvals: [], approvalHistory: [] };
      state.milestones.unshift(milestone);
    } else if (kind === "task") {
>>>>>>> 7249f9c (create real-estate inventory)
      if (data.dependsOn) {
        const dependency = state.tasks.find(item => item.id === data.dependsOn);
        if (!dependency || dependency.projectId !== data.projectId) throw new Error("A task dependency must exist in the same project.");
        if (record && createsTaskCycle(record.id, data.dependsOn)) throw new Error("Task dependency would create a cycle.");
      }
<<<<<<< HEAD
      if (record) {
        Object.assign(record, data);
        recalcMilestoneFromTasks(state, record.milestoneId);
      } else {
        const task = { id: newId("TSK"), ...data, status: "Open" };
        state.tasks.unshift(task);
        recalcMilestoneFromTasks(state, task.milestoneId);
      }
    } else if (kind === "contractor") {
      const nameKey = String(data.name || "").trim().toLowerCase();
      const phoneKey = cleanPhone(data.phone);
      const duplicate = state.contractors.find(item => {
        if (record && item.id === record.id) return false;
        const sameName = nameKey && String(item.name || "").trim().toLowerCase() === nameKey;
        const samePhone = phoneKey && cleanPhone(item.phone || item.contact) === phoneKey;
        return sameName || samePhone;
      });
      if (duplicate) {
        const error = new Error("This contractor already exists — assign it to a project instead");
        error.existingContractorId = duplicate.id;
        throw error;
      }
      if (record) Object.assign(record, data);
      else state.contractors.unshift({
        id: newId("CON"),
        ...data,
        phone: phoneKey,
        assignments: []
      });
      saveState(state);
=======
      if (record) Object.assign(record, data);
      else state.tasks.unshift({ id: newId("TSK"), ...data, status: "Open" });
    } else if (kind === "contractor") {
      if (record) Object.assign(record, data);
      else state.contractors.unshift({ id: newId("CON"), ...data, paidAmount: 0, measurementBills: [] });
>>>>>>> 7249f9c (create real-estate inventory)
    } else if (kind === "update") {
      const milestone = state.milestones.find(item => item.id === data.milestoneId);
      if (!milestone || milestone.projectId !== data.projectId) throw new Error("Choose a milestone belonging to the selected project.");
      if (data.progress < 0 || data.progress > 100) throw new Error("Progress must be between 0 and 100.");
<<<<<<< HEAD
      if (record) {
        Object.assign(record, data, {
          tower: milestone.tower,
          floor: milestone.floor,
          unit: milestone.unit,
          photoData: data.photoData || record.photoData || "",
          photoName: data.photoName || record.photoName || ""
        });
      } else {
        const update = {
          id: newId("UPD"),
          ...data,
          tower: milestone.tower,
          floor: milestone.floor,
          unit: milestone.unit,
          photoData: data.photoData || "",
          photoName: data.photoName || ""
        };
        state.siteUpdates.unshift(update);
      }
      if (milestone.status !== "Completed") {
        milestone.progress = data.progress;
        if (data.progress >= 100) {
          if (!/^Awaiting (Project Manager|Management) Approval$/i.test(milestone.status)) {
            milestone.status = "Awaiting Engineer Approval";
            milestone.approvals = [];
          }
        } else {
          milestone.status = "In Progress";
          milestone.approvals = [];
        }
      }
      syncProjectCompletion(state, data.projectId);
=======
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
>>>>>>> 7249f9c (create real-estate inventory)
    } else if (kind === "risk") {
      if (record) Object.assign(record, data);
      else state.risks.unshift({ id: newId("RSK"), ...data });
    } else if (kind === "boq") {
<<<<<<< HEAD
      if (state.boq.some(item => item.boqRef.toLowerCase() === data.boqRef.toLowerCase() && item.id !== record?.id)) {
        throw new Error("BOQ reference must be unique.");
      }
      if (!data.projectId) throw new Error("Please select a project.");
      const inventory = readInventoryState();
      const item = (inventory.items || []).find(row => row.code === String(data.itemCode || "").trim());
      if (!item) throw new Error("This item code does not exist in Inventory. Pick an item from the list, or add it in Inventory first.");
      if (!String(data.description || "").trim()) throw new Error("BOQ item is required.");
      if (!String(data.milestoneId || "").trim()) throw new Error("Please select a phase for the selected project.");
      let phase = "";
      if (String(data.milestoneId).startsWith("phase:")) {
        phase = String(data.milestoneId).slice(6);
      } else {
        const milestone = state.milestones.find(row => row.id === data.milestoneId);
        if (!milestone || milestone.projectId !== data.projectId) throw new Error("Select a milestone belonging to the selected project.");
        phase = normalizePhaseName(milestone.name);
        data.tower = data.tower || milestone.tower || "";
      }
      data.phase = normalizePhaseName(phase);
      data.itemCode = item.code;
      data.unit = data.unit || item.unit || "";
      data.rate = Number(data.rate || 0);
      data.plannedQty = Number(data.plannedQty || 0);
      if (!data.unit) throw new Error("Unit is required.");
      if (data.plannedQty < 0) throw new Error("BOQ quantity must be 0 or greater.");
=======
      if (state.boq.some(item => item.boqRef.toLowerCase() === data.boqRef.toLowerCase() && item.id !== record?.id)) throw new Error("BOQ reference must be unique.");
>>>>>>> 7249f9c (create real-estate inventory)
      if (record) Object.assign(record, data);
      else state.boq.unshift({ id: newId("BOQ"), ...data });
    } else if (kind === "parcel") {
      state.parcels.unshift({ id: newId("PAR"), ...data, stage: "Lead", updatedAt: today(), bookingRevenuePosted: false });
    } else if (kind === "budget") {
<<<<<<< HEAD
      if (!/^\d{4}(?:-(0[1-9]|1[0-2]))?$/.test(String(data.period || ""))) {
        throw new Error("Budget period must use YYYY or YYYY-MM format.");
      }
      const rows = readRows("budgets");
      const isProjectBudget = String(data.budgetHead || "").trim().toLowerCase() === "project budget";
      if (isProjectBudget) {
        const proj = state.projects.find(p => p.name.toLowerCase() === data.project.toLowerCase());
        if (proj) {
          proj.budget = Number(data.budgetAmount || 0);
          proj.budgetUpdatedAt = new Date().toISOString();
          syncProjectSetupBudgets(state, proj.id);
        }
      } else {
        if (rows.some(item => item.project === data.project && item.tower === data.tower && item.budgetHead === data.budgetHead && item.period === data.period)) {
          throw new Error("A budget already exists for that project, tower, head and period.");
        }
        rows.unshift({ id: newId("BUD"), ...data, createdAt: new Date().toISOString() });
        writeFinanceRows("budgets", rows);
      }
=======
      if (!/^\d{4}(?:-(0[1-9]|1[0-2]))?$/.test(String(data.period || ""))) throw new Error("Budget period must use YYYY or YYYY-MM format.");
      const rows = readRows("budgets");
      if (rows.some(item => item.project === data.project && item.tower === data.tower && item.budgetHead === data.budgetHead && item.period === data.period)) throw new Error("A budget already exists for that project, tower, head and period.");
      rows.unshift({ id: newId("BUD"), ...data, createdAt: new Date().toISOString() });
      localStorage.setItem(FINANCE_PREFIX + "budgets", JSON.stringify(rows));
>>>>>>> 7249f9c (create real-estate inventory)
    } else if (kind === "policy") {
      const total = data.bookingPercent + data.installmentPercent + data.handoverPercent;
      if (Math.abs(total - 100) > 0.001) throw new Error("Booking, installment and handover recognition percentages must total 100%.");
      const rows = readRows("revenue_policies");
      if (rows.some(item => item.name.toLowerCase() === data.name.toLowerCase())) throw new Error("A policy with this name already exists.");
      if (data.status === "Active") rows.forEach(item => { item.status = "Inactive"; });
      rows.unshift({ id: newId("POL"), ...data, createdAt: new Date().toISOString() });
<<<<<<< HEAD
      writeFinanceRows("revenue_policies", rows);
=======
      localStorage.setItem(FINANCE_PREFIX + "revenue_policies", JSON.stringify(rows));
>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
  function recalcMilestoneFromTasks(currentState, milestoneId) {
    if (!milestoneId) return;
    const milestone = currentState.milestones.find(item => item.id === milestoneId);
    if (!milestone || milestone.status === "Completed") return;
    const linked = currentState.tasks.filter(item => item.milestoneId === milestoneId);
    if (!linked.length) return;
    const completed = linked.filter(item => item.status === "Completed").length;
    const pct = Math.round((completed / linked.length) * 100);
    milestone.progress = pct;
    if (pct >= 100) {
      if (!/^Awaiting (Project Manager|Management) Approval$/i.test(milestone.status)) {
        milestone.status = "Awaiting Engineer Approval";
        milestone.approvals = [];
      }
    } else {
      milestone.status = "In Progress";
      milestone.approvals = [];
    }
    syncProjectCompletion(currentState, milestone.projectId);
  }

=======
>>>>>>> 7249f9c (create real-estate inventory)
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

<<<<<<< HEAD
  function openGateDecisionModal(id, decision) {
    const item = state.milestones.find(row => row.id === id);
    if (!item) throw new Error("Milestone not found.");
    const step = APPROVAL_STEPS[item.approvals?.length || 0];
    if (item.progress < 100 || item.status === "Completed") {
      throw new Error("Milestone must reach 100% before the approval gate.");
    }
    if (!step || !canApproveStep(roleId, step)) {
      throw new Error(`Only ${step?.label || "the assigned stage"} (or Admin) can act on this stage.`);
    }

    const isReject = decision === "Reject";
    const trailMarkup = (item.approvalHistory || []).length
      ? item.approvalHistory.map(entry => `<li><strong>${esc(entry.label)}</strong> — ${esc(entry.action)} by ${esc(entry.approvedBy)} (${new Date(entry.approvedAt).toLocaleString()})${entry.comment || entry.reason ? `: ${esc(entry.comment || entry.reason)}` : ""}</li>`).join("")
      : "<li>No prior gate actions yet.</li>";

    const overlay = document.createElement("div");
    overlay.className = "pw-modal-backdrop";
    overlay.innerHTML = `<section class="pw-modal" role="dialog" aria-modal="true" aria-labelledby="pw-gate-title">
      <header class="pw-modal-head">
        <div><span class="pw-eyebrow">APPROVAL GATE · ${esc(step.label.toUpperCase())} STAGE</span><h2 id="pw-gate-title">${isReject ? "Reject Milestone" : `Approve as ${esc(step.label)}`}</h2></div>
        <button type="button" class="pw-close" data-close aria-label="Close dialog">×</button>
      </header>
      <form data-gate-form novalidate>
        <div class="pw-modal-body">
          <div class="pw-form-grid">
            <div class="pw-field"><span>Milestone</span><div class="pw-note">${esc(item.name)} · Tower ${esc(item.tower || "—")}</div></div>
            <div class="pw-field"><span>Project</span><div class="pw-note">${esc(projectName(state, item.projectId))}</div></div>
            <label class="pw-field pw-field-wide">
              <span class="pw-field-label">${isReject ? 'Rejection reason <span class="pw-req">*</span>' : "Approval comment (optional)"}</span>
              <textarea name="note" ${isReject ? "required" : ""} placeholder="${isReject ? "Explain what needs correction (returns milestone to 99% In Progress)..." : "Optional verification note..."}"></textarea>
            </label>
            <div class="pw-field pw-field-wide"><span>Approval history</span><ul class="pw-note" style="padding-left:22px;margin:0">${trailMarkup}</ul></div>
          </div>
          <p class="pw-modal-error" role="alert"></p>
        </div>
        <footer class="pw-modal-actions">
          <button type="button" class="pw-button pw-light" data-close>Cancel</button>
          <button type="submit" class="pw-button ${isReject ? "pw-danger" : "pw-primary"}">${isReject ? "Reject to 99%" : `Confirm ${esc(step.label)} Approval`}</button>
        </footer>
      </form>
    </section>`;
    document.body.append(overlay);
    overlay.querySelectorAll("[data-close]").forEach(btn => btn.addEventListener("click", () => overlay.remove()));
    overlay.addEventListener("click", event => { if (event.target === overlay) overlay.remove(); });
    overlay.querySelector("[data-gate-form]").addEventListener("submit", event => {
      event.preventDefault();
      const note = String(event.currentTarget.elements.note.value || "").trim();
      try {
        if (isReject) {
          rejectMilestone(id, note);
        } else {
          approveMilestone(id, note);
        }
        overlay.remove();
      } catch (error) {
        overlay.querySelector(".pw-modal-error").textContent = error.message;
      }
    });
  }

  function approveMilestone(id, comment = "") {
=======
  function approveMilestone(id) {
>>>>>>> 7249f9c (create real-estate inventory)
    const item = state.milestones.find(row => row.id === id);
    if (!item) throw new Error("Milestone not found.");
    const step = APPROVAL_STEPS[item.approvals?.length || 0];
    if (item.progress < 100 || item.status === "Completed") throw new Error("Milestone must reach 100% before the approval gate.");
<<<<<<< HEAD
    if (!step || !canApproveStep(roleId, step)) {
      throw new Error("This approval step must be completed by the assigned role, in order.");
    }
    const actor = user?.name || permissions.getRoleLabel(roleId);
    const approval = {
      role: step.role,
      actorRole: roleId,
      label: step.label,
      approvedBy: actor,
      approvedAt: new Date().toISOString(),
      comment: String(comment || "").trim()
    };
    item.approvals = [...(item.approvals || []), approval];
    item.approvalHistory = [...(item.approvalHistory || []), { ...approval, action: "Approved" }];
    item.rejectionReason = "";
=======
    if (!step || step.role !== roleId) throw new Error("This approval step must be completed by the assigned role, in order.");
    const actor = user?.name || permissions.getRoleLabel(roleId);
    const approval = { role: step.role, label: step.label, approvedBy: actor, approvedAt: new Date().toISOString() };
    item.approvals = [...(item.approvals || []), approval];
    item.approvalHistory = [...(item.approvalHistory || []), { ...approval, action: "Approved" }];
>>>>>>> 7249f9c (create real-estate inventory)
    if (item.approvals.length === APPROVAL_STEPS.length) {
      item.status = "Completed";
      item.actualDate = today();
    } else {
      item.status = `Awaiting ${APPROVAL_STEPS[item.approvals.length].label} Approval`;
    }
<<<<<<< HEAD
    syncProjectCompletion(state, item.projectId);
    saveState(state);
    auditAction("APPROVE_MILESTONE", "project_milestones", item.id, `${step.label} approved milestone ${item.name} (${projectName(state, item.projectId)})`, { comment: approval.comment, status: item.status });
    showToast(`${step.label} approval recorded.`);
    showNotice(`${step.label} approval recorded.`);
    refresh();
  }

  function rejectMilestone(id, reason = "") {
    const item = state.milestones.find(row => row.id === id);
    if (!item) throw new Error("Milestone not found.");
    const step = APPROVAL_STEPS[item.approvals?.length || 0];
    if (!step || !canApproveStep(roleId, step) || item.progress < 100) {
      throw new Error("Only the current approver can reject this milestone.");
    }
    const cleanReason = String(reason || "").trim();
    if (!cleanReason) throw new Error("Please enter a rejection reason.");
    const actor = user?.name || permissions.getRoleLabel(roleId);
    item.status = "In Progress";
    item.progress = 99;
    item.approvals = [];
    item.rejectionReason = cleanReason;
    item.approvalHistory = [...(item.approvalHistory || []), {
      role: step.role,
      actorRole: roleId,
      label: step.label,
      approvedBy: actor,
      approvedAt: new Date().toISOString(),
      action: "Rejected",
      reason: cleanReason
    }];
    syncProjectCompletion(state, item.projectId);
    saveState(state);
    auditAction("REJECT_MILESTONE", "project_milestones", item.id, `${step.label} rejected milestone ${item.name}: ${cleanReason}`, { reason: cleanReason });
    showToast("Milestone returned to In Progress (99%).");
    showNotice("Milestone returned to In Progress (99%).");
=======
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
>>>>>>> 7249f9c (create real-estate inventory)
    refresh();
  }

  function moveTask(id) {
<<<<<<< HEAD
    if (!canPerm("tasks", "edit")) throw new Error("You do not have permission to update work orders.");
    const task = state.tasks.find(item => item.id === id);
    if (!task) throw new Error("Task not found.");
    if (task.status === "Completed") return;
=======
    const task = state.tasks.find(item => item.id === id);
    if (!task) throw new Error("Task not found.");
    if (!can(moduleId, "edit")) throw new Error("You do not have permission to update work orders.");
>>>>>>> 7249f9c (create real-estate inventory)
    if (task.dependsOn) {
      const dependency = state.tasks.find(item => item.id === task.dependsOn);
      if (dependency && dependency.status !== "Completed") throw new Error(`Complete prerequisite "${dependency.title}" first.`);
    }
    task.status = task.status === "Open" ? "In Progress" : "Completed";
<<<<<<< HEAD
    recalcMilestoneFromTasks(state, task.milestoneId);
    saveState(state);
    auditAction("UPDATE_TASK", "project_tasks", task.id, `Task "${task.title}" moved to ${task.status}`);
    showToast(`Task marked ${task.status}.`);
=======
    saveState(state);
>>>>>>> 7249f9c (create real-estate inventory)
    refresh();
  }

  function resolveRisk(id) {
<<<<<<< HEAD
    if (!canPerm("risks", "edit")) throw new Error("You do not have permission to update risks.");
    const risk = state.risks.find(item => item.id === id);
    if (!risk) throw new Error("Issue / risk not found.");
    risk.status = "Resolved";
    saveState(state);
    auditAction("RESOLVE_RISK", "project_risks", risk.id, `Resolved issue/risk: ${risk.title}`);
    showToast("Issue / risk resolved.");
=======
    if (!can(moduleId, "edit")) throw new Error("You do not have permission to update risks.");
    const risk = state.risks.find(item => item.id === id);
    if (risk) risk.status = "Resolved";
    saveState(state);
>>>>>>> 7249f9c (create real-estate inventory)
    refresh();
  }

  function advanceParcel(id) {
<<<<<<< HEAD
    const canMove = permissions.can(roleId, "sales-bookings", "edit") || permissions.can(roleId, "land-sales", "edit") || permissions.can(roleId, "project-land-sales", "edit") || canPerm("parcels", "edit");
    if (!canMove) throw new Error("You do not have permission to move this parcel.");
    const parcel = state.parcels.find(item => item.id === id);
    if (!parcel) throw new Error("Land parcel not found.");
=======
    const parcel = state.parcels.find(item => item.id === id);
    if (!parcel) throw new Error("Land parcel not found.");
    if (!can("sales-bookings", "edit") && !can(moduleId, "edit")) throw new Error("You do not have permission to move this parcel.");
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
    auditAction("ADVANCE_LAND_STAGE", "land_parcels", parcel.id, `Moved ${parcel.parcel} to ${next}`);
    showToast(`${parcel.parcel} moved to ${next}.`);
    refresh();
  }

  function openTemplateModal() {
    if (!canPerm("milestones", "create")) throw new Error("You do not have permission to load milestone templates.");
    const initialProj = state.projects.find(p => p.id === filters.projectId) || state.projects[0];
    if (!initialProj) throw new Error("Create a project first before loading a milestone template.");

    const staffOpts = getActiveProjectStaff();
    const overlay = document.createElement("div");
    overlay.className = "pw-modal-backdrop";
    overlay.innerHTML = `<section class="pw-modal" role="dialog" aria-modal="true" aria-labelledby="pw-tpl-title">
      <header class="pw-modal-head">
        <div><span class="pw-eyebrow">MILESTONE TEMPLATE</span><h2 id="pw-tpl-title">Load Construction Template</h2></div>
        <button type="button" class="pw-close" data-close aria-label="Close dialog">×</button>
      </header>
      <form data-tpl-form novalidate>
        <div class="pw-modal-body">
          <div class="pw-form-grid">
            <label class="pw-field"><span class="pw-field-label">Project <span class="pw-req">*</span></span>
              <select name="projectId" required>${state.projects.map(p => `<option value="${esc(p.id)}" ${p.id === initialProj.id ? "selected" : ""}>${esc(p.name)} (${esc(p.code)})</option>`).join("")}</select>
            </label>
            <label class="pw-field"><span class="pw-field-label">Template start date <span class="pw-req">*</span></span>
              <input name="startDate" type="date" value="${esc(initialProj.startDate || today())}" required>
            </label>
            <label class="pw-field"><span class="pw-field-label">Default milestone owner <span class="pw-req">*</span></span>
              <select name="owner" required>${staffOpts.map(m => `<option value="${esc(m.name)}" ${m.name === initialProj.manager ? "selected" : ""}>${esc(m.name)} (${esc(permissions.getRoleLabel(memberRoleId(m)))})</option>`).join("")}</select>
            </label>
            <div class="pw-field pw-field-wide">
              <span class="pw-field-label">Towers / blocks <span class="pw-req">*</span></span>
              <div class="pw-check-list" data-tower-list></div>
              <small>Loads Piling (+14d), Structure (+45d), Brickwork (+75d), Plaster (+105d), MEP (+135d), Finishing (+165d). Existing milestones are skipped.</small>
            </div>
          </div>
          <p class="pw-modal-error" role="alert"></p>
        </div>
        <footer class="pw-modal-actions">
          <button type="button" class="pw-button pw-light" data-close>Cancel</button>
          <button type="submit" class="pw-button pw-primary">Load 6 milestones</button>
        </footer>
      </form>
    </section>`;
    document.body.append(overlay);

    const form = overlay.querySelector("[data-tpl-form]");
    const towerBox = overlay.querySelector("[data-tower-list]");
    const renderTowers = () => {
      const proj = state.projects.find(p => p.id === form.elements.projectId.value) || initialProj;
      const towers = projectTowers(proj.id);
      form.elements.startDate.value = proj.startDate || today();
      towerBox.innerHTML = towers.map(t => `<label class="pw-check-pill"><input type="checkbox" name="towers" value="${esc(t)}" checked> Tower ${esc(t)}</label>`).join("");
    };
    renderTowers();
    form.elements.projectId.addEventListener("change", renderTowers);
    overlay.querySelectorAll("[data-close]").forEach(btn => btn.addEventListener("click", () => overlay.remove()));
    overlay.addEventListener("click", event => { if (event.target === overlay) overlay.remove(); });

    form.addEventListener("submit", event => {
      event.preventDefault();
      const errEl = overlay.querySelector(".pw-modal-error");
      errEl.textContent = "";
      try {
        const projectId = form.elements.projectId.value;
        const startDate = form.elements.startDate.value;
        const owner = form.elements.owner.value;
        const selectedTowers = [...form.querySelectorAll('input[name="towers"]:checked')].map(el => el.value);
        if (!projectId) throw new Error("Select a project.");
        if (!startDate) throw new Error("Select a start date.");
        if (!selectedTowers.length) throw new Error("Select at least one tower.");

        const created = [];
        selectedTowers.forEach(tower => {
          CONSTRUCTION_TEMPLATE.forEach(step => {
            const exists = state.milestones.some(item =>
              item.projectId === projectId &&
              String(item.tower || "").toLowerCase() === tower.toLowerCase() &&
              String(item.name || "").toLowerCase() === step.name.toLowerCase()
            );
            if (exists) return;
            created.push({
              id: newId("MS"),
              projectId,
              name: step.name,
              tower,
              floor: "",
              unit: "",
              owner: owner || "Site Engineer",
              plannedDate: addDays(startDate, step.offsetDays),
              progress: 0,
              status: "In Progress",
              approvals: [],
              approvalHistory: []
            });
          });
        });

        state.milestones.unshift(...created);
        syncProjectCompletion(state, projectId);
        saveState(state);
        overlay.remove();
        const msg = created.length
          ? `${created.length} milestone(s) added from the construction template.`
          : "All construction template milestones already exist for the selected tower(s).";
        showToast(msg);
        showNotice(msg);
        refresh();
      } catch (error) {
        errEl.textContent = error.message;
      }
    });
  }

  function raisePRFromBoq(boqId) {
    if (!permissions.can(roleId, "procurement", "create")) {
      throw new Error("You do not have permission to create Purchase Requisitions.");
    }
    const line = state.boq.find(item => item.id === boqId);
    if (!line) throw new Error("BOQ line not found.");
    const actual = issueForLine(line, state).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const remainingQty = Math.max(1, Number(line.plannedQty || 0) - actual);
    const prefill = {
      project: projectName(state, line.projectId),
      budgetHead: line.phase || "Construction",
      item: `${line.itemCode} — ${line.description}`,
      quantity: remainingQty,
      unit: line.unit,
      estimatedRate: Number(line.rate || 0),
      estimatedAmount: Number((remainingQty * Number(line.rate || 0)).toFixed(2)),
      requiredBy: addDays(today(), 7),
      justification: `BOQ ${line.boqRef} remaining quantity (${remainingQty} ${line.unit})`,
      boqRef: line.boqRef
    };
    localStorage.setItem("estatepro_boq_pr_prefill", JSON.stringify(prefill));
    navigateTo("procurement");
  }

  function requestIssueFromBoq(boqId) {
    if (!permissions.can(roleId, "inventory", "create")) {
      throw new Error("You do not have permission to create Material Issue Notes.");
    }
    const line = state.boq.find(item => item.id === boqId);
    if (!line) throw new Error("BOQ line not found.");
    const actual = issueForLine(line, state).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const remainingQty = Math.max(1, Number(line.plannedQty || 0) - actual);
    localStorage.setItem("estatepro_boq_issue_prefill", JSON.stringify({
      boqRef: line.boqRef,
      itemCode: line.itemCode,
      issueTo: projectName(state, line.projectId),
      quantity: remainingQty,
      purpose: `${line.phase || "Site"} — ${line.description}`
    }));
    navigateTo("inventory");
  }

  function approveMeasurementBill(contractorId, billId) {
    if (!permissions.can(roleId, "contractors", "approve") && !permissions.can(roleId, "project-financials", "approve")) {
      throw new Error("Only a permitted PM/approver can approve this measurement bill.");
    }
    const contractor = state.contractors.find(item => item.id === contractorId);
    if (!contractor) throw new Error("Contractor not found.");
    for (const assignment of contractor.assignments || []) {
      const bill = (assignment.measurementBills || []).find(item => item.id === billId);
      if (!bill) continue;
      if (bill.status !== "Submitted") throw new Error("This measurement bill is not awaiting approval.");
      const approvedAmount = Number(bill.submittedApprovedAmount ?? bill.amount ?? 0);
      bill.approvedAmount = approvedAmount;
      bill.status = "Approved";
      bill.financePosted = true;
      assignment.approvedBillAmount = Number(assignment.approvedBillAmount || 0) + approvedAmount;
      const project = state.projects.find(item => item.id === assignment.projectId);
      postTransaction({
        date: bill.date,
        reference: bill.id,
        description: `Contractor measurement bill — ${bill.work}`,
        project: project?.name || "",
        phase: "Contractor Works",
        vendor: contractor.name,
        source: "Contractor Measurement",
        lines: [
          { account: "Construction Expense", debit: approvedAmount, credit: 0, budgetHead: "Contractor Works" },
          { account: "Accounts Payable", debit: 0, credit: approvedAmount, budgetHead: "Contractor Works" }
        ]
      });
      saveState(state);
      auditAction("APPROVE_MEASUREMENT_BILL", "contractor_bills", bill.id, `PM approved ${contractor.name} bill ${bill.id}; Finance posting completed`);
      showToast("Measurement bill approved and posted to Finance.");
      refresh();
      return;
    }
    throw new Error("Measurement bill not found.");
  }

  function openAssignContractorForm(contractorId = "", preselectedProjectId = "") {
    if (!canPerm("contractors", "edit")) throw new Error("You do not have permission to assign contractors.");
    const overlay = document.createElement("div");
    overlay.className = "pw-modal-backdrop";
    const contractorOptions = [...state.contractors].sort((a, b) => String(a.name).localeCompare(String(b.name)))
      .map(item => `<option value="${esc(item.id)}" ${item.id === contractorId ? "selected" : ""}>${esc(item.name)} — ${esc(item.trade || "")}</option>`).join("");
    const projectOptions = state.projects.map(item => `<option value="${esc(item.id)}" ${item.id === preselectedProjectId ? "selected" : ""}>${esc(item.name)} (${esc(item.code)})</option>`).join("");
    overlay.innerHTML = `<section class="pw-modal" role="dialog" aria-modal="true">
      <header class="pw-modal-head"><div><span class="pw-eyebrow">PROJECT ASSIGNMENT</span><h2>Assign contractor to project</h2></div><button type="button" class="pw-close" data-close>×</button></header>
      <form data-assignment-form novalidate>
        <div class="pw-modal-body"><div class="pw-form-grid">
          <label class="pw-field"><span class="pw-field-label">Contractor <span class="pw-req">*</span></span><select name="contractorId" required ${contractorId ? "disabled" : ""}><option value="">Select contractor…</option>${contractorOptions}</select></label>
          <label class="pw-field"><span class="pw-field-label">Project <span class="pw-req">*</span></span><select name="projectId" required><option value="">Select project…</option>${projectOptions}</select></label>
          <label class="pw-field"><span class="pw-field-label">Contract reference <span class="pw-req">*</span></span><input name="contractRef" required placeholder="CTR-2026-014"></label>
          <label class="pw-field"><span class="pw-field-label">Contract value <span class="pw-req">*</span></span><div class="pw-input-unit"><input name="contractValue" type="number" min="0.01" step="0.01" required><span class="pw-unit-tag">৳</span></div></label>
          <label class="pw-field"><span class="pw-field-label">Trade / scope</span><input name="scope"></label>
          <label class="pw-field"><span class="pw-field-label">Status</span><select name="status"><option>Active</option><option>On Hold</option><option>Completed</option></select></label>
          <label class="pw-field"><span class="pw-field-label">Start date</span><input name="startDate" type="date"></label>
          <label class="pw-field"><span class="pw-field-label">End date</span><input name="endDate" type="date"></label>
          <label class="pw-field"><span class="pw-field-label">Performance score</span><div class="pw-input-unit"><input name="performance" type="number" min="0" max="100" value="0"><span class="pw-unit-tag">%</span></div></label>
          <label class="pw-field"><span class="pw-field-label">Approved bills</span><div class="pw-input-unit"><input name="approvedBillAmount" type="number" min="0" value="0"><span class="pw-unit-tag">৳</span></div></label>
        </div><p class="pw-modal-error" role="alert"></p></div>
        <footer class="pw-modal-actions"><button type="button" class="pw-button pw-light" data-close>Cancel</button><button class="pw-button pw-primary" type="submit">Save assignment</button></footer>
      </form>
    </section>`;
    document.body.append(overlay);
    overlay.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => overlay.remove()));
    overlay.addEventListener("click", event => { if (event.target === overlay) overlay.remove(); });
    overlay.querySelector("form").addEventListener("submit", event => {
      event.preventDefault();
      const form = event.currentTarget;
      const error = form.closest(".pw-modal").querySelector(".pw-modal-error");
      try {
        const selectedContractorId = contractorId || form.elements.contractorId.value;
        const projectId = form.elements.projectId.value;
        const contractRef = form.elements.contractRef.value.trim();
        const contractValue = Number(form.elements.contractValue.value);
        if (!selectedContractorId) throw new Error("Please select a contractor.");
        if (!projectId) throw new Error("Please select a project.");
        if (!contractRef) throw new Error("Contract reference is required.");
        if (!Number.isFinite(contractValue) || contractValue <= 0) throw new Error("Contract value must be greater than zero.");
        const contractor = state.contractors.find(item => item.id === selectedContractorId);
        if (!contractor) throw new Error("Contractor not found.");
        const duplicate = (contractor.assignments || []).find(item =>
          item.projectId === projectId && String(item.contractRef).toLowerCase() === contractRef.toLowerCase()
        );
        if (duplicate) throw new Error("This contract reference already exists for the selected project.");
        contractor.assignments ||= [];
        contractor.assignments.unshift({
          id: newId("CA"),
          projectId,
          contractRef,
          contractValue,
          scope: form.elements.scope.value.trim(),
          startDate: form.elements.startDate.value,
          endDate: form.elements.endDate.value,
          status: form.elements.status.value,
          performance: Number(form.elements.performance.value || 0),
          approvedBillAmount: Number(form.elements.approvedBillAmount.value || 0),
          measurementBills: []
        });
        saveState(state);
        auditAction("ASSIGN_CONTRACTOR", "contractor_assignments", selectedContractorId, `Assigned ${contractor.name} to ${projectName(state, projectId)} (${contractRef})`);
        overlay.remove();
        showToast("Contractor assignment saved.");
        refresh();
      } catch (saveError) {
        error.textContent = saveError.message || "Unable to save assignment.";
      }
    });
  }

  function openBillForm(contractorId) {
    if (!canPerm("contractors", "edit")) throw new Error("You do not have permission to record measurement bills.");
    const contractor = state.contractors.find(item => item.id === contractorId);
    if (!contractor) throw new Error("Contractor not found.");
    const assignments = contractor.assignments || [];
    if (!assignments.length) throw new Error("Assign this contractor to a project before adding a measurement bill.");
    const assignmentOptions = assignments.map(item =>
      `<option value="${esc(item.id)}">${esc(projectName(state, item.projectId))} — ${esc(item.contractRef || "—")}</option>`
    ).join("");
    const overlay = document.createElement("div");
    overlay.className = "pw-modal-backdrop";
    overlay.innerHTML = `<section class="pw-modal" role="dialog" aria-modal="true">
      <header class="pw-modal-head"><div><span class="pw-eyebrow">CONTRACTOR MEASUREMENT</span><h2>${esc(contractor.name)} · New measurement bill</h2></div><button type="button" class="pw-close" data-close>×</button></header>
      <form data-bill-form novalidate>
        <div class="pw-modal-body">
          <div class="pw-form-grid">
            <label class="pw-field pw-field-wide"><span class="pw-field-label">Project assignment <span class="pw-req">*</span></span><select name="assignmentId" required><option value="">Select assignment…</option>${assignmentOptions}</select></label>
            <label class="pw-field"><span class="pw-field-label">Bill date <span class="pw-req">*</span></span><input name="date" type="date" value="${today()}" required></label>
            <label class="pw-field"><span class="pw-field-label">Measured work <span class="pw-req">*</span></span><input name="work" required></label>
            <label class="pw-field"><span class="pw-field-label">Claimed amount <span class="pw-req">*</span></span><div class="pw-input-unit"><input name="amount" type="number" min="0.01" step="0.01" required><span class="pw-unit-tag">৳</span></div></label>
            <label class="pw-field"><span class="pw-field-label">Verified amount</span><div class="pw-input-unit"><input name="approvedAmount" type="number" min="0" step="0.01" value="0"><span class="pw-unit-tag">৳</span></div></label>
          </div>
          <p class="pw-modal-error" role="alert"></p>
        </div>
        <footer class="pw-modal-actions"><button type="button" class="pw-button pw-light" data-close>Cancel</button><button class="pw-button pw-primary" type="submit">Submit bill</button></footer>
      </form>
    </section>`;
    document.body.append(overlay);
    overlay.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => overlay.remove()));
    overlay.addEventListener("click", event => { if (event.target === overlay) overlay.remove(); });
=======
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
>>>>>>> 7249f9c (create real-estate inventory)
    overlay.querySelector("form").addEventListener("submit", event => {
      event.preventDefault();
      const form = event.currentTarget;
      const amount = Number(form.elements.amount.value);
      const approvedAmount = Number(form.elements.approvedAmount.value);
<<<<<<< HEAD
      const work = form.elements.work.value.trim();
      try {
        const assignmentId = form.elements.assignmentId.value;
        if (!assignmentId) throw new Error("Please select a project assignment.");
        if (!work) throw new Error("Measured work description is required.");
        if (!Number.isFinite(amount) || amount <= 0) throw new Error("Claimed amount must be greater than zero.");
        if (approvedAmount > amount) throw new Error("Approved amount cannot exceed the claimed amount.");
        const assignment = assignments.find(item => item.id === assignmentId);
        if (!assignment) throw new Error("Assignment not found.");
        const bill = {
          id: newId("MB"),
          contractorId: contractor.id,
          assignmentId,
          projectId: assignment.projectId,
          date: form.elements.date.value,
          work,
          amount,
          approvedAmount: 0,
          submittedApprovedAmount: approvedAmount,
          status: "Submitted",
          financePosted: false
        };
        assignment.measurementBills ||= [];
        assignment.measurementBills.unshift(bill);
        saveState(state);
        auditAction("SUBMIT_MEASUREMENT_BILL", "contractor_bills", bill.id, `Submitted ${contractor.name} measurement bill ${bill.id} for PM verification`);
        overlay.remove();
        showToast("Measurement bill saved.");
        showNotice("Measurement bill saved.");
        refresh();
=======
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
>>>>>>> 7249f9c (create real-estate inventory)
      } catch (error) {
        overlay.querySelector(".pw-modal-error").textContent = error.message || "Unable to save measurement bill.";
      }
    });
  }

<<<<<<< HEAD
  function showNotice(message, isError = false) {
    notice = message;
    const target = root.querySelector(".pw-notice");
    if (target) {
      target.textContent = message;
      target.classList.toggle("pw-text-danger", isError);
    }
    if (isError) showToast(message, "error");
  }

  function exportCurrent() {
    if (!canPerm(activeSection, "export")) throw new Error("You do not have permission to export this view.");
    const rowsBySection = {
      projects: state.projects, milestones: state.milestones, "approval-gate": state.milestones,
      tasks: state.tasks, contractors: state.contractors, updates: state.siteUpdates,
      risks: state.risks, boq: state.boq, parcels: state.parcels, reports: state.projects
=======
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
>>>>>>> 7249f9c (create real-estate inventory)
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
<<<<<<< HEAD
    showToast("CSV exported.");
=======
>>>>>>> 7249f9c (create real-estate inventory)
  }

  refresh();
  return { destroy() { root.replaceChildren(); } };
}
