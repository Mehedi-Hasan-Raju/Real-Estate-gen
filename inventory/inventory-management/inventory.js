import { permissions } from "../../assets/js/core/permissions.js";

const STATE_KEY = "estatepro_inventory_state_v2";
const LEGACY_KEY = "estatepro_workspace_inventory";
const PROCUREMENT_PREFIX = "erp_proc_";
const PROCUREMENT_CATALOG_KEY = `${PROCUREMENT_PREFIX}catalog`;
const tabs = [
  ["overview", "Overview"],
  ["stores", "Warehouses / Stores"],
  ["stock", "Item stock & batches"],
  ["issues", "Material issues"],
  ["assets", "Assets"],
  ["analytics", "Analytics"],
  ["settings", "Valuation"]
];

const money = value => `৳${Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const today = () => new Date().toISOString().slice(0, 10);
const makeId = prefix => `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`;
const daysOld = date => Math.max(0, Math.floor((Date.now() - new Date(`${date}T00:00:00`).getTime()) / 86400000));

function sampleState() {
  return {
    version: 2,
    valuationMethod: "weighted-average",
    stores: [
      { id: "STORE-CENTRAL", name: "Central Store", project: "Shared", location: "Uttara, Dhaka", storekeeper: "Rafiq Hossain", status: "Active" },
      { id: "STORE-LAKEVIEW", name: "Lakeview Site Store", project: "Lakeview Residence", location: "Uttara, Dhaka", storekeeper: "Mina Akter", status: "Active" },
      { id: "STORE-GREEN", name: "Green Heights Store", project: "Green Heights", location: "Bashundhara, Dhaka", storekeeper: "Shahid Alam", status: "Active" }
    ],
    items: [
      {
        id: "ITEM-MAT-101", code: "MAT-101", name: "Portland cement", category: "Cement", unit: "Bag", reorderLevel: 100, minStock: 50,
        lots: [
          { id: "LOT-CEM-A", number: "OPEN-CEM-01", storeId: "STORE-CENTRAL", quantity: 58, unitCost: 510, receivedDate: "2026-08-20" },
          { id: "LOT-CEM-B", number: "LOT-DEC01", storeId: "STORE-CENTRAL", quantity: 60, unitCost: 535, receivedDate: "2026-12-01", grnId: "GRN-DEMO-001" }
        ]
      },
      {
        id: "ITEM-MAT-102", code: "MAT-102", name: "Rebar 16mm", category: "Steel", unit: "Ton", reorderLevel: 12, minStock: 5,
        lots: [{ id: "LOT-REB-A", number: "BATCH-RE-19", storeId: "STORE-CENTRAL", quantity: 8, unitCost: 90500, receivedDate: "2026-10-15" }]
      },
      {
        id: "ITEM-MAT-103", code: "MAT-103", name: "PVC pipe 4 inch", category: "Plumbing", unit: "Length", reorderLevel: 40, minStock: 20,
        lots: []
      },
      {
        id: "ITEM-MAT-104", code: "MAT-104", name: "Copper electrical wire", category: "Electrical", unit: "Coil", reorderLevel: 30, minStock: 10,
        lots: [{ id: "LOT-WIR-A", number: "WIRE-1102", storeId: "STORE-LAKEVIEW", quantity: 155, unitCost: 1550, receivedDate: "2026-11-02" }]
      }
    ],
    issues: [
      { id: "MIN-DEMO-001", issueNo: "MIN-26012-001", itemId: "ITEM-MAT-101", storeId: "STORE-CENTRAL", quantity: 40, wastageQty: 2, issueTo: "Lakeview Site", contractor: "Delta Builders", boqRef: "BOQ-CIV-014", purpose: "Foundation concrete", issueDate: "2026-12-02", requestedBy: "Mina Akter", status: "Approved", approvedBy: "A. Rahman" },
      { id: "MIN-DEMO-002", issueNo: "MIN-26012-002", itemId: "ITEM-MAT-102", storeId: "STORE-CENTRAL", quantity: 4, wastageQty: 0, issueTo: "Lakeview Site", contractor: "Delta Builders", boqRef: "BOQ-STR-021", purpose: "Column reinforcement", issueDate: "2026-12-04", requestedBy: "Mina Akter", status: "Approved", approvedBy: "A. Rahman" },
      { id: "MIN-DEMO-003", issueNo: "MIN-26012-003", itemId: "ITEM-MAT-103", storeId: "STORE-LAKEVIEW", quantity: 10, wastageQty: 0, issueTo: "Lakeview Site", contractor: "Northstar Plumbing", boqRef: "BOQ-PLB-008", purpose: "Rainwater drainage", issueDate: "2026-12-06", requestedBy: "Mina Akter", status: "Pending Approval" }
    ],
    assets: [
      { id: "AST-001", tag: "EQ-DRL-014", name: "Rotary hammer drill", category: "Power tool", storeId: "STORE-LAKEVIEW", assignedTo: "Civil Team A", purchaseDate: "2025-08-14", maintenanceDue: "2026-12-18", status: "Assigned" },
      { id: "AST-002", tag: "EQ-MIX-006", name: "Concrete mixer 350L", category: "Equipment", storeId: "STORE-CENTRAL", assignedTo: "Equipment Pool", purchaseDate: "2024-06-02", maintenanceDue: "2026-12-05", status: "Maintenance due" },
      { id: "AST-003", tag: "EQ-LVL-009", name: "Laser level", category: "Survey tool", storeId: "STORE-GREEN", assignedTo: "Survey Team", purchaseDate: "2025-02-20", maintenanceDue: "2027-01-15", status: "Assigned" }
      { id: "AST-001", tag: "EQ-DRL-014", serialNumber: "RH-2025-014", name: "Rotary hammer drill", category: "Power tool", storeId: "STORE-LAKEVIEW", location: "Lakeview Residence", assignedTo: "Civil Team A", assignedEmployee: "Mina Akter", condition: "Good", purchaseDate: "2025-08-14", purchaseCost: 145000, salvageValue: 14500, usefulLife: 5, maintenanceDue: "2026-12-18", maintenanceRecords: [], history: [], status: "In Use" },
      { id: "AST-002", tag: "EQ-MIX-006", serialNumber: "CM-350-006", name: "Concrete mixer 350L", category: "Equipment", storeId: "STORE-CENTRAL", location: "Central Store", assignedTo: "", assignedEmployee: "", condition: "Fair", purchaseDate: "2024-06-02", purchaseCost: 420000, salvageValue: 42000, usefulLife: 8, maintenanceDue: "2026-12-05", maintenanceRecords: [], history: [], status: "Under Maintenance" },
      { id: "AST-003", tag: "EQ-LVL-009", serialNumber: "LL-2025-009", name: "Laser level", category: "Survey tool", storeId: "STORE-GREEN", location: "Green Heights", assignedTo: "Survey Team", assignedEmployee: "Shahid Alam", condition: "Good", purchaseDate: "2025-02-20", purchaseCost: 185000, salvageValue: 18500, usefulLife: 6, maintenanceDue: "2027-01-15", maintenanceRecords: [], history: [], status: "In Use" }
    ],
    movements: [
      { id: "MOV-001", type: "Opening balance", itemId: "ITEM-MAT-101", storeId: "STORE-CENTRAL", quantity: 100, unitCost: 510, reference: "OPEN-CEM-01", date: "2026-08-20", actor: "Demo data" },
      { id: "MOV-002", type: "GRN receipt", itemId: "ITEM-MAT-101", storeId: "STORE-CENTRAL", quantity: 60, unitCost: 535, reference: "GRN-DEMO-001", date: "2026-12-01", actor: "Demo data" },
      { id: "MOV-003", type: "Issue", itemId: "ITEM-MAT-101", storeId: "STORE-CENTRAL", quantity: -40, unitCost: 519.375, weightedCost: 519.375, wastageQty: 2, reference: "MIN-26012-001", date: "2026-12-02", actor: "Demo data" },
      { id: "MOV-004", type: "Adjustment", itemId: "ITEM-MAT-101", storeId: "STORE-CENTRAL", quantity: -2, unitCost: 519.375, reference: "COUNT-DEC-01", date: "2026-12-03", actor: "Demo data", reason: "Cycle count variance" },
      { id: "MOV-005", type: "Opening balance", itemId: "ITEM-MAT-102", storeId: "STORE-CENTRAL", quantity: 12, unitCost: 90500, reference: "BATCH-RE-19", date: "2026-10-15", actor: "Demo data" },
      { id: "MOV-006", type: "Issue", itemId: "ITEM-MAT-102", storeId: "STORE-CENTRAL", quantity: -4, unitCost: 90500, reference: "MIN-26012-002", date: "2026-12-04", actor: "Demo data" },
      { id: "MOV-007", type: "Opening balance", itemId: "ITEM-MAT-103", storeId: "STORE-LAKEVIEW", quantity: 30, unitCost: 780, reference: "PVC-OPEN-01", date: "2026-09-10", actor: "Demo data" },
      { id: "MOV-008", type: "Issue", itemId: "ITEM-MAT-103", storeId: "STORE-LAKEVIEW", quantity: -30, unitCost: 780, reference: "MIN-26011-022", date: "2026-11-12", actor: "Demo data" },
      { id: "MOV-009", type: "Opening balance", itemId: "ITEM-MAT-104", storeId: "STORE-LAKEVIEW", quantity: 180, unitCost: 1550, reference: "WIRE-1102", date: "2026-11-02", actor: "Demo data" },
      { id: "MOV-010", type: "Issue", itemId: "ITEM-MAT-104", storeId: "STORE-LAKEVIEW", quantity: -25, unitCost: 1550, wastageQty: 1, reference: "MIN-26011-019", date: "2026-11-20", actor: "Demo data" }
    ],
    rateHistory: [
      { id: "RATE-001", itemId: "ITEM-MAT-101", date: "2026-08-20", unitCost: 510, source: "Opening balance" },
      { id: "RATE-002", itemId: "ITEM-MAT-101", date: "2026-12-01", unitCost: 535, source: "GRN-DEMO-001" },
      { id: "RATE-003", itemId: "ITEM-MAT-102", date: "2026-10-15", unitCost: 90500, source: "Opening balance" },
      { id: "RATE-004", itemId: "ITEM-MAT-104", date: "2026-11-02", unitCost: 1550, source: "Opening balance" }
    ],
    grnPostings: {
      "GRN-DEMO-001": { itemId: "ITEM-MAT-101", storeId: "STORE-CENTRAL", lotId: "LOT-CEM-B", quantity: 60, unitCost: 535, lotNumber: "LOT-DEC01", receivedDate: "2026-12-01" }
    }
  };
}

function readArray(key) {
  const raw = localStorage.getItem(key);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

function migrateLegacyRows(rows) {
  const state = { version: 2, valuationMethod: "weighted-average", stores: [], items: [], issues: [], assets: [], movements: [], rateHistory: [], grnPostings: {} };
  const storeIds = new Map();
  rows.forEach((row, index) => {
    const storeName = String(row.warehouse || "Central Store");
    let storeId = storeIds.get(storeName);
    if (!storeId) {
      storeId = `STORE-MIGRATED-${storeIds.size + 1}`;
      storeIds.set(storeName, storeId);
      state.stores.push({ id: storeId, name: storeName, project: storeName, location: "Not specified", storekeeper: "Unassigned", status: "Active" });
    }
    const itemId = row.id || `ITEM-MIGRATED-${index + 1}`;
    const quantity = Math.max(0, Number(row.onHand) || 0);
    const unitCost = Math.max(0, Number(row.unitCost) || 0);
    state.items.push({
      id: itemId,
      code: row.itemCode || `ITEM-${index + 1}`,
      name: row.item || "Unnamed item",
      category: row.category || "Other",
      unit: row.unit || "pcs",
      reorderLevel: Math.max(0, Number(row.reorder) || 0),
      minStock: Math.max(0, Number(row.minStock) || 0),
      lots: quantity ? [{
        id: `LOT-MIGRATED-${index + 1}`, number: "MIGRATED", storeId,
        quantity, receivedQuantity: quantity, unitCost, receivedDate: today(),
        supplier: "", grnReference: "Legacy inventory migration", expiryDate: ""
      }] : []
    });
    if (quantity) {
      state.movements.push({ id: makeId("MOV"), type: "Opening balance", itemId, storeId, quantity, unitCost, reference: "Legacy inventory migration", lotId: `LOT-MIGRATED-${index + 1}`, lotNumber: "MIGRATED", date: today(), actor: "System migration" });
      state.rateHistory.push({ id: makeId("RATE"), itemId, date: today(), unitCost, source: "Legacy inventory migration" });
    }
  });
  return state;
}

function ensureProcurementDemo(state) {
  const poKey = `${PROCUREMENT_PREFIX}purchase_orders`;
  const grnKey = `${PROCUREMENT_PREFIX}grn`;
  const orders = readArray(poKey);
  const receipts = readArray(grnKey);
  let hasDemoOrder = orders.some(order => order.poNo === "PO-DEMO-001");
  if (!orders.length) {
    orders.push({
      id: "PO-DEMO-001", poNo: "PO-DEMO-001", vendor: "Dhaka Building Supply", prNo: "PR-DEMO-001",
      project: "Lakeview Residence", budgetHead: "Civil materials", amount: 32100, quantity: 60,
      deliveryDate: "2026-12-01", status: "Received", createdAt: "2026-11-24T10:00:00.000Z"
    });
    localStorage.setItem(poKey, JSON.stringify(orders));
    hasDemoOrder = true;
  }
  if (!receipts.length && hasDemoOrder && state.items.length && state.stores.length) {
    const item = itemByCode(state, "MAT-101") || state.items[0];
    const storeId = item.lots.find(lot => lot.storeId)?.storeId || state.stores[0].id;
    const isAlreadyPosted = Boolean(state.grnPostings["GRN-DEMO-001"]);
    const grn = {
      id: "GRN-DEMO-001", grnNo: "GRN-DEMO-001", poNo: "PO-DEMO-001", receivedDate: "2026-12-01",
      receivedQty: isAlreadyPosted ? 60 : 5, acceptedQty: isAlreadyPosted ? 60 : 5, damagedQty: 0,
      qualityNotes: "Demo: accepted and added to inventory as a batch.", status: "Accepted",
      itemCode: item.code, storeId, lotNumber: isAlreadyPosted ? "LOT-DEC01" : "LOT-DEMO-01",
      unitRate: isAlreadyPosted ? 535 : averageRate(item),
      confirmed: true, confirmedBy: "Demo data", confirmedAt: "2026-12-01",
      createdAt: "2026-12-01T10:00:00.000Z"
    };
    receipts.push(grn);
    localStorage.setItem(grnKey, JSON.stringify(receipts));
    if (!isAlreadyPosted) applyGoodsReceipt(grn);
  }
}

function legacyProjection(state) {
  return state.items.map(item => {
    const quantity = item.lots.reduce((sum, lot) => sum + Number(lot.quantity || 0), 0);
    const stores = [...new Set(item.lots.map(lot => state.stores.find(store => store.id === lot.storeId)?.name).filter(Boolean))];
    const weightedRate = averageRate(item);
    return {
      id: item.id, itemCode: item.code, item: item.name, category: item.category,
      warehouse: stores.join(", ") || "No stock assigned", unit: item.unit, onHand: quantity,
      reorder: item.reorderLevel, minStock: item.minStock, unitCost: weightedRate,
      status: quantity <= Number(item.minStock || 0) ? "Out of Stock" : quantity <= Number(item.reorderLevel || 0) ? "Low Stock" : "Available"
    };
  });
}

function ensureMinimumDemoCollections(state) {
  let changed = false;
  const topUp = (collection, create) => {
    while (collection.length < 7) {
      collection.push(create(collection.length + 1));
      changed = true;
    }
  };
  topUp(state.stores, index => ({
    id: `STORE-DEMO-${String(index).padStart(3, "0")}`,
    name: `Demo Site Store ${index}`,
    project: "Green Valley Residency",
    location: "Dhaka",
    storekeeper: "Demo Storekeeper",
    status: "Active"
  }));
  topUp(state.items, index => ({
    id: `ITEM-DEMO-${String(index).padStart(3, "0")}`,
    code: `MAT-DEMO-${String(index).padStart(3, "0")}`,
    name: `Demo construction material ${index}`,
    category: "Other",
    unit: "pcs",
    reorderLevel: 10,
    minStock: 5,
    lots: []
  }));
  topUp(state.issues, index => ({
    id: `MIN-DEMO-${String(index).padStart(3, "0")}`,
    issueNo: `MIN-DEMO-${String(index).padStart(3, "0")}`,
    itemId: state.items[(index - 1) % state.items.length].id,
    storeId: state.stores[(index - 1) % state.stores.length].id,
    quantity: 1,
    issueTo: "Green Valley Residency",
    purpose: `Demo material issue ${index}`,
    issueDate: today(),
    requestedBy: "Demo Site Engineer",
    status: "Draft"
  }));
  topUp(state.assets, index => ({
    id: `AST-DEMO-${String(index).padStart(3, "0")}`,
    tag: `ASSET-DEMO-${String(index).padStart(3, "0")}`,
    name: `Demo site equipment ${index}`,
    category: "Equipment",
    storeId: state.stores[(index - 1) % state.stores.length].id,
    assignedTo: "Equipment Pool",
    purchaseDate: today(),
    maintenanceDue: today(),
    status: "Available"
  }));
  topUp(state.movements, index => ({
    id: `MOV-DEMO-${String(index).padStart(3, "0")}`,
    type: "Demo opening balance",
    itemId: state.items[(index - 1) % state.items.length].id,
    storeId: state.stores[(index - 1) % state.stores.length].id,
    quantity: 0,
    unitCost: 0,
    reference: `MOV-DEMO-${String(index).padStart(3, "0")}`,
    date: today(),
    actor: "Demo data"
  }));
  topUp(state.rateHistory, index => ({
    id: `RATE-DEMO-${String(index).padStart(3, "0")}`,
    itemId: state.items[(index - 1) % state.items.length].id,
    date: today(),
    unitCost: 0,
    source: "Prototype sample"
  }));
  return changed;
}

function writeState(state) {
  recalculateWeightedRates(state);
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
  localStorage.setItem(LEGACY_KEY, JSON.stringify(legacyProjection(state)));
}

function loadState() {
  const raw = localStorage.getItem(STATE_KEY);
  if (raw) {
    const state = JSON.parse(raw);
    if (!state || !Array.isArray(state.items) || !Array.isArray(state.stores)) {
      throw new Error("Saved inventory data is invalid. Please check the browser's inventory storage.");
    }
    state.issues ||= [];
    state.assets ||= [];
    state.movements ||= [];
    state.rateHistory ||= [];
    state.grnPostings ||= {};
    state.valuationMethod ||= "weighted-average";
    recalculateWeightedRates(state);
    if (ensureMinimumDemoCollections(state)) writeState(state);
    let assetsChanged = false;
    const savedGRNs = readArray(`${PROCUREMENT_PREFIX}grn`);
    const savedOrders = readArray(`${PROCUREMENT_PREFIX}purchase_orders`);
    state.items.forEach(item => {
      (item.lots || []).forEach(lot => {
        const grn = savedGRNs.find(row => row.id === lot.grnId);
        const order = savedOrders.find(row => row.poNo === grn?.poNo);
        const openingMovement = state.movements.find(movement =>
          movement.itemId === item.id &&
          movement.reference === lot.number &&
          movement.type === "Opening balance"
        );
        if (lot.receivedQuantity === undefined) {
          lot.receivedQuantity = Number(grn?.acceptedQty || openingMovement?.quantity || lot.quantity || 0);
          assetsChanged = true;
        }
        if (lot.supplier === undefined) {
          lot.supplier = grn?.vendor || order?.vendor || "";
          assetsChanged = true;
        }
        if (lot.grnReference === undefined) {
          lot.grnReference = grn?.grnNo || lot.grnId || lot.number || "";
          assetsChanged = true;
        }
        if (lot.expiryDate === undefined) {
          lot.expiryDate = grn?.expiryDate || "";
          assetsChanged = true;
        }
      });
    });
    state.assets.forEach(asset => {
      if (!Array.isArray(asset.maintenanceRecords)) {
        asset.maintenanceRecords = [];
        assetsChanged = true;
      }
      if (!Array.isArray(asset.history)) {
        asset.history = [];
        assetsChanged = true;
      }
      if (asset.serialNumber === undefined) {
        asset.serialNumber = "";
        assetsChanged = true;
      }
      if (asset.location === undefined) {
        asset.location = state.stores.find(store => store.id === asset.storeId)?.location || "";
        assetsChanged = true;
      }
      if (asset.assignedEmployee === undefined) {
        asset.assignedEmployee = "";
        assetsChanged = true;
      }
      if (!asset.condition) {
        asset.condition = "Good";
        assetsChanged = true;
      }
      const normalizedStatus = asset.status === "Assigned"
        ? "In Use"
        : asset.status === "Maintenance due"
          ? "Under Maintenance"
          : asset.status;
      if (normalizedStatus !== asset.status) {
        asset.status = normalizedStatus;
        assetsChanged = true;
      }
    });
    recalculateWeightedRates(state);
    if (ensureMinimumDemoCollections(state) || assetsChanged) writeState(state);
    return state;
  }
  const legacyRaw = localStorage.getItem(LEGACY_KEY);
  const legacyRows = legacyRaw ? JSON.parse(legacyRaw) : null;
  const state = Array.isArray(legacyRows) && legacyRows.length ? migrateLegacyRows(legacyRows) : sampleState();
  ensureMinimumDemoCollections(state);
  recalculateWeightedRates(state);
  writeState(state);
  ensureProcurementDemo(state);
  return state;
}

function itemByCode(state, code) {
  return state.items.find(item => item.code.toLowerCase() === String(code || "").trim().toLowerCase());
}

function addMovement(state, movement) {
  state.movements.unshift({ id: makeId("MOV"), actor: "Inventory", ...movement });
}

function applyGoodsReceipt(grn) {
  if (!grn?.id) throw new Error("The GRN needs a record ID before it can update stock.");
  const state = loadState();
  const previous = state.grnPostings[grn.id];
  const accepted = ["Accepted", "Partially Accepted"].includes(grn.status) && Number(grn.acceptedQty) > 0;
  const item = accepted ? itemByCode(state, grn.itemCode) : null;
  const store = accepted ? state.stores.find(row => row.id === grn.storeId) : null;
  const accepted = (grn.confirmed === true || grn.confirmed === undefined) &&
    ["Accepted", "Partially Accepted"].includes(grn.status) &&
    Number(grn.acceptedQty) > 0;
  let item = accepted ? itemByCode(state, grn.itemCode) : null;
  let store = accepted
    ? state.stores.find(row =>
      row.id === grn.storeId ||
      row.name.toLowerCase() === String(grn.storeId || "").trim().toLowerCase()
    )
    : null;
  const quantity = Number(grn.acceptedQty);
  const unitCost = Number(grn.unitRate);
  const lotNumber = grn.lotNumber || grn.grnNo || grn.id;
  const receivedDate = grn.receivedDate || today();
<<<<<<< HEAD
  if (accepted && !item) throw new Error(`Inventory item ${grn.itemCode || "(missing item code)"} was not found.`);
  if (accepted && !store) throw new Error(`Store ${grn.storeId || "(missing store)"} was not found.`);
=======
  if (accepted && !grn.itemCode) throw new Error("The accepted GRN needs an inventory item code.");
  if (accepted && !item) {
    let catalog = [];
    try {
      const savedCatalog = JSON.parse(localStorage.getItem(PROCUREMENT_CATALOG_KEY) || "[]");
      catalog = Array.isArray(savedCatalog) ? savedCatalog : [];
    } catch (error) {
      throw new Error(`Procurement item catalog is invalid: ${error.message}`);
    }

    const catalogItem = catalog.find(row =>
      String(row.code || "").trim().toLowerCase() ===
      String(grn.itemCode).trim().toLowerCase()
    );
    const itemCode = String(grn.itemCode).trim();
    const catalogName = String(catalogItem?.name || grn.itemName || "").trim().toLowerCase();
    item = catalogName
      ? state.items.find(row =>
        String(row.name || "").trim().toLowerCase() === catalogName
      )
      : null;

    if (item) {
      item.code = itemCode;
      item.category = catalogItem?.category || item.category;
      item.unit = catalogItem?.unit || item.unit;
      item.reorderLevel = Math.max(
        Number(item.reorderLevel) || 0,
        Number(catalogItem?.reorderLevel) || 0
      );
    } else {
      item = {
        id: makeId("ITEM"),
        code: itemCode,
        name: catalogItem?.name || grn.itemName || itemCode,
        category: catalogItem?.category || grn.category || "Other",
        unit: catalogItem?.unit || grn.unit || "pcs",
        reorderLevel: Math.max(0, Number(catalogItem?.reorderLevel) || 0),
        minStock: 0,
        lots: []
      };
      state.items.push(item);
    }
  }
  if (accepted && !store) {
    const storeLabel = String(grn.storeId || grn.storeName || "").trim();
    if (!storeLabel) throw new Error(`Store ${grn.storeId || "(missing store)"} was not found.`);

    let purchaseOrders = [];
    let requisitions = [];
    try {
      const savedOrders = JSON.parse(localStorage.getItem(`${PROCUREMENT_PREFIX}purchase_orders`) || "[]");
      const savedRequisitions = JSON.parse(localStorage.getItem(`${PROCUREMENT_PREFIX}requisitions`) || "[]");
      purchaseOrders = Array.isArray(savedOrders) ? savedOrders : [];
      requisitions = Array.isArray(savedRequisitions) ? savedRequisitions : [];
    } catch (error) {
      throw new Error(`Procurement project data is invalid: ${error.message}`);
    }
    const order = purchaseOrders.find(row => row.poNo === grn.poNo);
    const requisition = requisitions.find(row => row.prNo === order?.prNo);
    store = {
      id: storeLabel,
      name: storeLabel,
      project: grn.project || requisition?.project || order?.project || storeLabel,
      location: grn.location || "Not specified",
      storekeeper: "Unassigned",
      status: "Active"
    };
    state.stores.push(store);
  }
>>>>>>> 7249f9c (create real-estate inventory)
  if (accepted && (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(unitCost) || unitCost < 0)) {
    throw new Error("Accepted quantity must be positive and unit rate must be zero or more.");
  }

<<<<<<< HEAD
=======
  const purchaseOrder = readArray(`${PROCUREMENT_PREFIX}purchase_orders`)
    .find(order => order.poNo === grn.poNo);
  const supplier = grn.supplier || grn.vendor || purchaseOrder?.vendor || "";
  const expiryDate = grn.expiryDate || "";
>>>>>>> 7249f9c (create real-estate inventory)
  if (previous) {
    if (accepted &&
        previous.itemId === item.id &&
        previous.storeId === store.id &&
        Number(previous.quantity) === quantity &&
        Number(previous.unitCost) === unitCost &&
        previous.lotNumber === lotNumber &&
<<<<<<< HEAD
        previous.receivedDate === receivedDate) return;
=======
        previous.receivedDate === receivedDate &&
        previous.supplier === supplier &&
        previous.expiryDate === expiryDate) return;
>>>>>>> 7249f9c (create real-estate inventory)

    const oldItem = state.items.find(item => item.id === previous.itemId);
    const oldLot = oldItem?.lots.find(lot => lot.id === previous.lotId);
    if (!oldItem || !oldLot || Number(oldLot.quantity) < Number(previous.quantity)) {
      throw new Error("This GRN lot has already been consumed. Restore the issued stock before changing its accepted quantity or item.");
    }
    oldLot.quantity = Number(oldLot.quantity) - Number(previous.quantity);
    oldItem.lots = oldItem.lots.filter(lot => Number(lot.quantity) > 0);
    addMovement(state, {
      type: "GRN reversal", itemId: previous.itemId, storeId: previous.storeId, quantity: -Number(previous.quantity),
<<<<<<< HEAD
      unitCost: Number(previous.unitCost), reference: `${grn.grnNo || grn.id} reversal`, date: today()
=======
      unitCost: Number(previous.unitCost), reference: `${grn.grnNo || grn.id} reversal`,
      lotId: previous.lotId, lotNumber: previous.lotNumber,
      lotAllocations: [{
        lotId: previous.lotId, lotNumber: previous.lotNumber,
        grnId: grn.id, storeId: previous.storeId,
        quantity: Number(previous.quantity), unitCost: Number(previous.unitCost)
      }],
      date: today()
>>>>>>> 7249f9c (create real-estate inventory)
    });
    delete state.grnPostings[grn.id];
  }

  if (!accepted) {
    writeState(state);
    return;
  }

  const lotId = `LOT-${grn.id}`;
  item.lots.push({
    id: lotId, number: grn.lotNumber || grn.grnNo || grn.id, storeId: store.id, quantity, unitCost,
<<<<<<< HEAD
    receivedDate, grnId: grn.id
  });
  state.grnPostings[grn.id] = {
    itemId: item.id, storeId: store.id, lotId, quantity, unitCost,
    lotNumber, receivedDate
  };
  addMovement(state, {
    type: "GRN receipt", itemId: item.id, storeId: store.id, quantity, unitCost,
    reference: grn.grnNo || grn.id, date: receivedDate
=======
    receivedQuantity: quantity, receivedDate, supplier,
    grnId: grn.id, grnReference: grn.grnNo || grn.id,
    expiryDate
  });
  state.grnPostings[grn.id] = {
    itemId: item.id, storeId: store.id, lotId, quantity, unitCost,
    lotNumber, receivedDate, supplier, expiryDate
  };
  addMovement(state, {
    type: "GRN receipt", itemId: item.id, storeId: store.id, quantity, unitCost,
    reference: grn.grnNo || grn.id, grnId: grn.id, lotId,
    lotNumber, supplier,
    lotAllocations: [{ lotId, lotNumber, grnId: grn.id, storeId: store.id, quantity, unitCost }],
    date: receivedDate
>>>>>>> 7249f9c (create real-estate inventory)
  });
  state.rateHistory.unshift({
    id: makeId("RATE"), itemId: item.id, date: receivedDate,
    unitCost, source: grn.grnNo || grn.id
  });
  writeState(state);
}

function synchronizeReceipts() {
  const state = loadState();
  const receipts = readArray(`${PROCUREMENT_PREFIX}grn`);
  receipts.forEach(grn => {
<<<<<<< HEAD
    if (!state.grnPostings[grn.id] && ["Accepted", "Partially Accepted"].includes(grn.status) && Number(grn.acceptedQty) > 0 && grn.itemCode && grn.storeId) {
=======
    if (!state.grnPostings[grn.id] &&
        (grn.confirmed === true || grn.confirmed === undefined) &&
        ["Accepted", "Partially Accepted"].includes(grn.status) &&
        Number(grn.acceptedQty) > 0 && grn.itemCode && grn.storeId) {
>>>>>>> 7249f9c (create real-estate inventory)
      applyGoodsReceipt(grn);
    }
  });
}

<<<<<<< HEAD
=======
function inventoryStockSnapshot() {
  const state = loadState();
  return state.items.map(item => ({
    id: item.id,
    code: item.code,
    name: item.name,
    category: item.category,
    unit: item.unit,
    reorderLevel: Number(item.reorderLevel) || 0,
    minStock: Number(item.minStock) || 0,
    rate: averageRate(item),
    quantity: quantityForItem(item),
    stores: state.stores.map(store => ({
      id: store.id,
      name: store.name,
      project: store.project,
      quantity: itemStockByStore(item, store.id)
    })).filter(store => store.quantity > 0)
  }));
}

>>>>>>> 7249f9c (create real-estate inventory)
function quantityForItem(item) {
  return item.lots.reduce((sum, lot) => sum + Number(lot.quantity || 0), 0);
}

function stockValue(item, method) {
  const quantity = quantityForItem(item);
  if (!quantity) return 0;
  const lotValue = item.lots.reduce((sum, lot) => sum + Number(lot.quantity || 0) * Number(lot.unitCost || 0), 0);
  return method === "fifo" ? lotValue : quantity * averageRate(item);
}

function averageRate(item) {
  const quantity = quantityForItem(item);
  if (!quantity) return 0;
  if (Number.isFinite(Number(item.weightedAverageRate))) return Number(item.weightedAverageRate);
  return item.lots.reduce((sum, lot) => sum + Number(lot.quantity || 0) * Number(lot.unitCost || 0), 0) / quantity;
}

function recalculateWeightedRates(state) {
  state.items.forEach(item => {
    const movements = state.movements
      .filter(movement => movement.itemId === item.id)
      .map((movement, index) => ({ movement, index }))
      .sort((a, b) => String(a.movement.date || "").localeCompare(String(b.movement.date || "")) || a.index - b.index)
      .map(entry => entry.movement);
    let quantity = 0;
    let value = 0;
    movements.forEach(movement => {
      const change = Number(movement.quantity || 0);
      const cost = Number(movement.weightedCost ?? movement.unitCost) || 0;
      quantity += change;
      value += change * cost;
      if (quantity <= 0) {
        quantity = 0;
        value = 0;
      }
    });
    const lotQuantity = quantityForItem(item);
    const lotValue = item.lots.reduce((sum, lot) => sum + Number(lot.quantity || 0) * Number(lot.unitCost || 0), 0);
    item.weightedAverageRate = quantity > 0 && Math.abs(quantity - lotQuantity) < 0.00001
      ? Math.max(0, value / quantity)
      : lotQuantity ? lotValue / lotQuantity : 0;
  });
}

function storeName(state, storeId) {
  return state.stores.find(store => store.id === storeId)?.name || "Unknown store";
}

function itemName(state, itemId) {
  return state.items.find(item => item.id === itemId)?.name || "Unknown item";
}

function itemStockByStore(item, storeId) {
  return item.lots.filter(lot => lot.storeId === storeId).reduce((sum, lot) => sum + Number(lot.quantity || 0), 0);
}

<<<<<<< HEAD
=======
function compareLotPickOrder(a, b) {
  const expiryA = String(a.expiryDate || "");
  const expiryB = String(b.expiryDate || "");
  if (expiryA && expiryB && expiryA !== expiryB) return expiryA.localeCompare(expiryB);
  if (expiryA && !expiryB) return -1;
  if (!expiryA && expiryB) return 1;
  return String(a.receivedDate || "").localeCompare(String(b.receivedDate || ""));
}

>>>>>>> 7249f9c (create real-estate inventory)
function stockCondition(item) {
  const quantity = quantityForItem(item);
  if (quantity <= Number(item.minStock || 0)) return ["Critical", "bad"];
  if (quantity <= Number(item.reorderLevel || 0)) return ["Reorder", "warn"];
  return ["Healthy", "ok"];
}

function metricCard(label, value, note = "") {
  return `<article class="inv-stat"><span>${escapeHTML(label)}</span><strong>${escapeHTML(value)}</strong>${note ? `<small>${escapeHTML(note)}</small>` : ""}</article>`;
}

function table(headers, rows, emptyText = "No records yet.") {
  return `<div class="inv-table-wrap"><table class="inv-table"><thead><tr>${headers.map(header => `<th>${header}</th>`).join("")}</tr></thead><tbody>${rows || `<tr><td class="inv-empty" colspan="${headers.length}">${escapeHTML(emptyText)}</td></tr>`}</tbody></table></div>`;
}

function renderOverview(state, roleId) {
  const lowStock = state.items.filter(item => quantityForItem(item) <= Number(item.reorderLevel || 0));
  const pending = state.issues.filter(issue => issue.status === "Pending Approval");
  const stockWorth = state.items.reduce((sum, item) => sum + stockValue(item, state.valuationMethod), 0);
  const valueLabel = state.valuationMethod === "fifo" ? "FIFO" : "Weighted average";
  const lowRows = lowStock.map(item => {
    const qty = quantityForItem(item);
    const [label, tone] = stockCondition(item);
    return `<tr><td><span class="inv-primary-cell">${escapeHTML(item.code)}</span><span class="inv-secondary">${escapeHTML(item.name)}</span></td><td>${qty} ${escapeHTML(item.unit)}</td><td>${item.reorderLevel} ${escapeHTML(item.unit)}</td><td><span class="inv-pill ${tone}">${label}</span></td></tr>`;
  }).join("");
  const movementRows = state.movements.slice(0, 6).map(movement => `<tr><td>${escapeHTML(movement.date)}</td><td>${escapeHTML(movement.type)}</td><td>${escapeHTML(itemName(state, movement.itemId))}</td><td>${escapeHTML(storeName(state, movement.storeId))}</td><td>${Number(movement.quantity) > 0 ? "+" : ""}${Number(movement.quantity)} ${escapeHTML(state.items.find(item => item.id === movement.itemId)?.unit || "")}</td><td>${escapeHTML(movement.reference || "—")}</td></tr>`).join("");
  const canIssue = permissions.can(roleId, "inventory", "create");
  return `<div class="inv-stats">${metricCard("Catalog items", state.items.length)}${metricCard("Active stores", state.stores.filter(store => store.status === "Active").length)}${metricCard("Reorder alerts", lowStock.length, "Includes minimum-stock alerts")}${metricCard("Inventory value", money(stockWorth), valueLabel)}</div>
    ${lowStock.length ? `<p class="inv-alert"><strong>Stock attention:</strong> ${lowStock.length} item(s) are at or below reorder level. Items at minimum stock are marked critical.</p>` : ""}
    <div class="inv-grid-2"><section class="inv-panel"><div class="inv-panel-head"><div><h2>Stock alerts</h2><p>Current quantity against reorder level</p></div></div>${table(["Item","Available","Reorder level","Status"], lowRows, "All catalog items are above reorder level.")}</section>
    <section class="inv-panel"><div class="inv-panel-head"><div><h2>Pending material approvals</h2><p>Approved issues are deducted from batch stock</p></div>${canIssue ? '<button class="inv-btn inv-btn-primary inv-btn-sm" data-create="issue">New issue</button>' : ""}</div>${table(["Issue no.","Item","Requested for","Quantity","Status"], pending.slice(0, 5).map(issue => `<tr><td>${escapeHTML(issue.issueNo)}</td><td>${escapeHTML(itemName(state, issue.itemId))}</td><td>${escapeHTML(issue.issueTo)}</td><td>${Number(issue.quantity)} ${escapeHTML(state.items.find(item => item.id === issue.itemId)?.unit || "")}</td><td><span class="inv-pill warn">Pending approval</span></td></tr>`).join(""), "No pending approvals.")}</section></div>
    <section class="inv-panel"><div class="inv-panel-head"><div><h2>Recent stock movements</h2><p>Receipts, issues, and inventory adjustments</p></div><button class="inv-btn inv-btn-sm" data-tab="stock">View stock</button></div>${table(["Date","Movement","Item","Store","Quantity","Reference"], movementRows, "No stock movements recorded.")}</section>`;
}

function renderStores(state, canEdit) {
  const rows = state.stores.map(store => {
    const itemCount = state.items.filter(item => item.lots.some(lot => lot.storeId === store.id && Number(lot.quantity) > 0)).length;
    return `<tr><td><span class="inv-primary-cell">${escapeHTML(store.name)}</span><span class="inv-secondary">${escapeHTML(store.id)} · ${escapeHTML(store.location)}</span></td><td>${escapeHTML(store.project)}</td><td>${escapeHTML(store.storekeeper)} <span class="inv-pill info">Storekeeper</span></td><td>${itemCount} stocked item(s)</td><td><span class="inv-pill ${store.status === "Active" ? "ok" : "warn"}">${escapeHTML(store.status)}</span></td><td>${canEdit ? `<button class="inv-btn inv-btn-sm" data-edit-store="${escapeHTML(store.id)}">Edit</button>` : ""}</td></tr>`;
  }).join("");
  return `<section class="inv-panel"><div class="inv-panel-head"><div><h2>Warehouse / store setup</h2><p>Multiple project and site stores with assigned storekeepers</p></div>${canEdit ? '<button class="inv-btn inv-btn-primary" data-create="store">Add store</button>' : ""}</div>${table(["Store / ID","Project / site","Assigned storekeeper","Stock","Status",""], rows, "No stores configured.")}</section>`;
}

function renderStock(state, roleId) {
  const rows = state.items.map(item => {
    const quantity = quantityForItem(item);
<<<<<<< HEAD
    const byStore = state.stores.map(store => {
      const qty = itemStockByStore(item, store.id);
      return qty ? `<span class="inv-secondary">${escapeHTML(store.name)}: ${qty} ${escapeHTML(item.unit)}</span>` : "";
    }).filter(Boolean).join("");
    const [label, tone] = stockCondition(item);
    const lots = item.lots.filter(lot => Number(lot.quantity) > 0).map(lot => `<span class="inv-secondary">${escapeHTML(lot.number)} · ${Number(lot.quantity)} ${escapeHTML(item.unit)} · ${escapeHTML(lot.receivedDate)}</span>`).join("");
    const itemRate = state.valuationMethod === "fifo" ? (quantity ? stockValue(item, "fifo") / quantity : 0) : averageRate(item);
    return `<tr><td><span class="inv-primary-cell">${escapeHTML(item.code)}</span><span class="inv-secondary">${escapeHTML(item.name)} · ${escapeHTML(item.category)}</span></td><td>${quantity} ${escapeHTML(item.unit)}</td><td>${byStore || "—"}</td><td>${lots || "No available batch"}</td><td>${Number(item.reorderLevel || 0)} / ${Number(item.minStock || 0)} ${escapeHTML(item.unit)}</td><td>${money(itemRate)}</td><td>${money(stockValue(item, state.valuationMethod))}</td><td><span class="inv-pill ${tone}">${label}</span></td><td>${permissions.can(roleId, "inventory", "edit") ? `<button class="inv-btn inv-btn-sm" data-edit-item="${escapeHTML(item.id)}">Edit item</button>` : ""}</td></tr>`;
  }).join("");
  const rateHistory = [...state.rateHistory].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 8).map(rate => `<tr><td>${escapeHTML(rate.date)}</td><td>${escapeHTML(itemName(state, rate.itemId))}</td><td>${money(rate.unitCost)}</td><td>${escapeHTML(rate.source)}</td></tr>`).join("");
  return `<section class="inv-panel"><div class="inv-panel-head"><div><h2>Item stock & batch lots</h2><p>Accepted GRNs add batches automatically; use Procurement → GRN to receive stock</p></div><div class="inv-toolbar">${permissions.can(roleId, "inventory", "create") && roleId !== "site_engineer" ? '<button class="inv-btn inv-btn-primary" data-create="item">Add item</button><button class="inv-btn" data-create="adjustment">Record stock adjustment</button>' : ""}${permissions.can(roleId, "inventory", "export") ? '<button class="inv-btn" data-export>Export CSV</button>' : ""}</div></div>${table(["Item","On hand","Stock by store","Batch / lot and received date","Reorder / minimum","Valuation rate","Stock value","Alert",""], rows, "No catalog items.")}</section>
    <section class="inv-panel"><div class="inv-panel-head"><div><h2>Rate history</h2><p>Unit cost history captured from opening balances and accepted GRNs</p></div></div>${table(["Date","Item","Rate","Source"], rateHistory, "No rates recorded.")}</section>`;
=======
    const [label, tone] = stockCondition(item);
    const stores = state.stores.filter(store => itemStockByStore(item, store.id) > 0);
    const batchCount = item.lots.filter(lot => Number(lot.quantity) > 0).length;
    const storeLabel = stores.length > 1 ? `${stores.length} stores` : stores[0]?.name || "—";
    const status = label === "Reorder" ? "Low" : label;
    const lowStock = quantity <= Number(item.reorderLevel || 0);
    const createPR = lowStock && (permissions.can(roleId, "requisitions", "create") || permissions.can(roleId, "inventory", "create"));
    return `<tr>
      <td><span class="inv-primary-cell">${escapeHTML(item.code)}</span><span class="inv-secondary">${escapeHTML(item.name)}</span></td>
      <td>${escapeHTML(item.category)}</td>
      <td>${quantity} ${escapeHTML(item.unit)}</td>
      <td>${escapeHTML(storeLabel)}</td>
      <td>${batchCount}</td>
      <td>${Number(item.reorderLevel || 0)} <span class="inv-secondary">Minimum ${Number(item.minStock || 0)} ${escapeHTML(item.unit)}</span></td>
      <td>${money(stockValue(item, state.valuationMethod))}</td>
      <td><span class="inv-pill ${tone}">${status}</span></td>
      <td class="inv-asset-actions">
        <div class="inv-asset-menu">
          <button class="inv-menu-trigger" type="button" data-asset-menu aria-expanded="false" aria-label="Item actions">⋮</button>
          <div class="inv-menu-dropdown" hidden>
            <button type="button" data-view-stock="${escapeHTML(item.id)}">View details</button>
            ${permissions.can(roleId, "inventory", "edit") ? `<button type="button" data-edit-item="${escapeHTML(item.id)}">Edit item</button>` : ""}
            ${permissions.can(roleId, "inventory", "create") ? `
              <button type="button" data-adjust-stock="${escapeHTML(item.id)}">Stock adjustment</button>
              <button type="button" data-transfer-stock="${escapeHTML(item.id)}">Transfer stock</button>
            ` : ""}
            <button type="button" data-view-stock="${escapeHTML(item.id)}" data-stock-section="history">Stock history</button>
            <button type="button" data-view-stock="${escapeHTML(item.id)}" data-stock-section="batches">Batch details</button>
            ${createPR ? `<button type="button" data-reorder="${escapeHTML(item.id)}">Create PR</button>` : ""}
          </div>
        </div>
      </td>
    </tr>`;
  }).join("");
  return `<section class="inv-panel"><div class="inv-panel-head"><div><h2>Item stock & batches</h2><p>Only confirmed GRNs add accepted stock, with valuation and batch history.</p></div><div class="inv-toolbar">${permissions.can(roleId, "inventory", "create") ? '<button class="inv-btn" data-create="item">Add item</button><button class="inv-btn" data-create="adjustment">Stock adjustment</button><button class="inv-btn" data-create="transfer">Transfer between sites</button>' : ""}${permissions.can(roleId, "inventory", "export") ? '<button class="inv-btn" data-export>Export CSV</button>' : ""}</div></div>${table(["Item","Category","On hand","Store","Batches","Reorder / minimum","Stock value","Status","Action"], rows, "No catalog items.")}</section>`;
>>>>>>> 7249f9c (create real-estate inventory)
}

function renderIssues(state, roleId) {
  const rows = state.issues.map(issue => {
    const item = state.items.find(row => row.id === issue.itemId);
    const canApprove = permissions.can(roleId, "inventory", "approve") && issue.status === "Pending Approval";
    return `<tr><td><span class="inv-primary-cell">${escapeHTML(issue.issueNo)}</span><span class="inv-secondary">${escapeHTML(issue.issueDate)}</span></td><td>${escapeHTML(item?.code || "")}<span class="inv-secondary">${escapeHTML(item?.name || "Unknown item")}</span></td><td>${escapeHTML(issue.issueTo)}<span class="inv-secondary">${escapeHTML(issue.contractor || "")}</span></td><td>${Number(issue.quantity)} ${escapeHTML(item?.unit || "")}</td><td>${escapeHTML(issue.boqRef || "—")}<span class="inv-secondary">${escapeHTML(issue.purpose || "")}</span></td><td><span class="inv-pill ${issue.status === "Approved" ? "ok" : issue.status === "Rejected" ? "bad" : "warn"}">${escapeHTML(issue.status)}</span></td><td>${canApprove ? `<button class="inv-btn inv-btn-sm inv-btn-primary" data-approve="${escapeHTML(issue.id)}">Approve</button> <button class="inv-btn inv-btn-sm inv-btn-danger" data-reject="${escapeHTML(issue.id)}">Reject</button>` : escapeHTML(issue.approvedBy || issue.requestedBy || "—")}</td></tr>`;
  }).join("");
  return `<section class="inv-panel"><div class="inv-panel-head"><div><h2>Material issue notes</h2><p>Issues link to site / contractor and BOQ consumption; stock is deducted only after approval</p></div>${permissions.can(roleId, "inventory", "create") ? '<button class="inv-btn inv-btn-primary" data-create="issue">Create issue note</button>' : ""}</div>${table(["Issue note","Item","Issued to","Quantity","BOQ / purpose","Approval","Action / owner"], rows, "No material issue notes.")}</section>`;
}

function renderAssets(state, roleId) {
  const rows = state.assets.map(asset => {
    const overdue = asset.maintenanceDue && asset.maintenanceDue < today();
<<<<<<< HEAD
    return `<tr><td><span class="inv-primary-cell">${escapeHTML(asset.tag)}</span><span class="inv-secondary">${escapeHTML(asset.name)}</span></td><td>${escapeHTML(asset.category)}</td><td>${escapeHTML(storeName(state, asset.storeId))}</td><td>${escapeHTML(asset.assignedTo)}</td><td>${escapeHTML(asset.maintenanceDue || "Not scheduled")} ${overdue ? '<span class="inv-pill bad">Overdue</span>' : ""}</td><td><span class="inv-pill ${asset.status === "Maintenance due" || overdue ? "warn" : "ok"}">${escapeHTML(asset.status)}</span></td><td>${permissions.can(roleId, "inventory", "edit") ? `<button class="inv-btn inv-btn-sm" data-edit-asset="${escapeHTML(asset.id)}">Edit</button> <button class="inv-btn inv-btn-sm" data-maintain="${escapeHTML(asset.id)}">Log maintenance</button>` : ""}</td></tr>`;
  }).join("");
  return `<section class="inv-panel"><div class="inv-panel-head"><div><h2>Tools & equipment</h2><p>Track asset assignment and planned maintenance</p></div>${permissions.can(roleId, "inventory", "create") && roleId !== "site_engineer" ? '<button class="inv-btn inv-btn-primary" data-create="asset">Add asset</button>' : ""}</div>${table(["Asset tag","Asset","Category","Store","Assigned to","Maintenance due","Status",""], rows, "No assets registered.")}</section>`;
=======
    const purchaseCost = Number(asset.purchaseCost || 0);
    const annualDepreciation = purchaseCost && asset.usefulLife
      ? (purchaseCost - Number(asset.salvageValue || 0)) / Number(asset.usefulLife)
      : 0;
    const purchaseYear = asset.purchaseDate ? new Date(`${asset.purchaseDate}T00:00:00`).getFullYear() : new Date().getFullYear();
    const elapsedYears = Math.max(0, new Date().getFullYear() - purchaseYear);
    const bookValue = Math.max(Number(asset.salvageValue || 0), purchaseCost - (annualDepreciation * elapsedYears));
    const statusTone = asset.status === "Available" ? "ok" : asset.status === "Under Maintenance" || overdue ? "warn" : "info";
    return `<tr>
      <td><span class="inv-primary-cell">${escapeHTML(asset.tag)}</span><span class="inv-secondary">S/N ${escapeHTML(asset.serialNumber || "—")}</span></td>
      <td><span class="inv-primary-cell">${escapeHTML(asset.name)}</span><span class="inv-secondary">${escapeHTML(asset.category)}</span></td>
      <td>${escapeHTML(asset.location || storeName(state, asset.storeId))}</td>
      <td>${escapeHTML(asset.assignedEmployee || asset.assignedTo || "—")}<span class="inv-secondary">${escapeHTML(asset.assignedTo || "")}</span></td>
      <td>${escapeHTML(asset.condition || "Good")}</td>
      <td><span class="inv-pill ${statusTone}">${escapeHTML(asset.status || "Available")}</span></td>
      <td>${escapeHTML(asset.maintenanceDue || "Not scheduled")} ${overdue ? '<span class="inv-pill bad">Overdue</span>' : ""}</td>
      <td>${money(purchaseCost)}<span class="inv-secondary">Book value ${money(bookValue)}</span></td>
      <td class="inv-asset-actions">
        <div class="inv-asset-menu">
          <button class="inv-menu-trigger" type="button" data-asset-menu aria-expanded="false" aria-label="Asset actions">⋮</button>
          <div class="inv-menu-dropdown" hidden>
            <button type="button" data-view-asset="${escapeHTML(asset.id)}">View details</button>
            ${permissions.can(roleId, "inventory", "edit") ? `
              <button type="button" data-edit-asset="${escapeHTML(asset.id)}">Edit asset</button>
              <button type="button" data-assign-asset="${escapeHTML(asset.id)}">Assign / return</button>
              <button type="button" data-transfer-asset="${escapeHTML(asset.id)}">Transfer</button>
              <button type="button" data-maintain="${escapeHTML(asset.id)}">Maintenance</button>
            ` : ""}
          </div>
        </div>
      </td>
    </tr>`;
  }).join("");
  return `<section class="inv-panel"><div class="inv-panel-head"><div><h2>Asset register</h2><p>Track equipment and property assets, custody, location, condition, service and book value</p></div>${permissions.can(roleId, "inventory", "create") ? '<button class="inv-btn inv-btn-primary" data-create="asset">Add asset</button>' : ""}</div>
    ${table(["Asset tag / serial","Asset","Location","Assigned employee / project","Condition","Status","Next service","Purchase / book value","Actions"], rows, "No assets registered.")}
    <dialog class="inv-dialog inv-asset-detail-dialog" data-asset-detail><div class="inv-asset-detail"><div class="inv-dialog-head"><div><span class="inv-eyebrow">ASSET DETAILS</span><h2 data-asset-detail-title></h2></div><button type="button" class="inv-close" data-close-asset-detail aria-label="Close">×</button></div><div data-asset-detail-content></div></div></dialog>
  </section>`;
>>>>>>> 7249f9c (create real-estate inventory)
}

function renderAnalytics(state) {
  const issueMovements = state.movements.filter(movement => movement.type === "Issue");
  const issuedQty = issueMovements.reduce((sum, movement) => sum + Math.abs(Number(movement.quantity || 0)), 0);
  const wastageQty = issueMovements.reduce((sum, movement) => sum + Number(movement.wastageQty || 0), 0);
  const receiptsQty = state.movements.filter(movement => ["Opening balance", "GRN receipt", "GRN reversal"].includes(movement.type)).reduce((sum, movement) => sum + Number(movement.quantity || 0), 0);
  const shrinkageQty = state.movements.filter(movement => movement.type === "Adjustment" && Number(movement.quantity) < 0).reduce((sum, movement) => sum + Math.abs(Number(movement.quantity)), 0);
  const fast = new Map();
  issueMovements.filter(movement => daysOld(movement.date) <= 30).forEach(movement => fast.set(movement.itemId, (fast.get(movement.itemId) || 0) + Math.abs(Number(movement.quantity || 0))));
  const fastRows = [...fast.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([itemId, quantity], index) => `<tr><td>${index + 1}</td><td>${escapeHTML(itemName(state, itemId))}</td><td>${quantity} ${escapeHTML(state.items.find(item => item.id === itemId)?.unit || "")}</td></tr>`).join("");
  const lots = state.items.flatMap(item => item.lots.filter(lot => Number(lot.quantity) > 0).map(lot => ({ ...lot, item })));
  const aging = [
    ["0–30 days", lots.filter(lot => daysOld(lot.receivedDate) <= 30).reduce((sum, lot) => sum + Number(lot.quantity), 0)],
    ["31–90 days", lots.filter(lot => daysOld(lot.receivedDate) > 30 && daysOld(lot.receivedDate) <= 90).reduce((sum, lot) => sum + Number(lot.quantity), 0)],
    ["> 90 days", lots.filter(lot => daysOld(lot.receivedDate) > 90).reduce((sum, lot) => sum + Number(lot.quantity), 0)]
  ];
  return `<div class="inv-grid-4">${[
    ["Fast-moving items", fast.size, "Items issued in the last 30 days"],
    ["Wastage", `${issuedQty ? (wastageQty / issuedQty * 100).toFixed(1) : "0.0"}%`, `${wastageQty} wasted of ${issuedQty} issued`],
    ["Shrinkage", `${receiptsQty ? (shrinkageQty / receiptsQty * 100).toFixed(1) : "0.0"}%`, `${shrinkageQty} adjusted against ${receiptsQty} received`],
    ["Aged stock", `${aging[2][1]} units`, "Remaining lots older than 90 days"]
  ].map(([label, value, note]) => `<article class="inv-report-card"><h3>${escapeHTML(label)}</h3><strong>${escapeHTML(value)}</strong><p>${escapeHTML(note)}</p></article>`).join("")}</div>
  <div class="inv-grid-2"><section class="inv-panel"><div class="inv-panel-head"><div><h2>Fast-moving materials</h2><p>Approved issue quantity in the last 30 days</p></div></div>${table(["Rank","Item","Issued"], fastRows, "No approved issues in the last 30 days.")}</section>
  <section class="inv-panel"><div class="inv-panel-head"><div><h2>Stock aging</h2><p>Remaining batch quantity grouped by age</p></div></div>${table(["Age band","Quantity"], aging.map(([label, quantity]) => `<tr><td>${label}</td><td>${quantity}</td></tr>`).join(""))}</section></div>
  <p class="inv-note">Analytics use prototype movement records. Wastage is captured on approved issue notes; shrinkage is based on negative stock-count adjustments.</p>`;
}

function renderSettings(state, roleId) {
  const canEdit = permissions.can(roleId, "inventory", "edit");
  const active = state.valuationMethod === "fifo" ? "fifo" : "weighted-average";
  return `<section class="inv-panel"><div class="inv-panel-head"><div><h2>Stock valuation method</h2><p>Choose the method used to value on-hand stock; physical issue picking follows oldest available batch first</p></div></div><div style="padding:18px 20px"><label class="inv-field" style="max-width:330px">Valuation method<select class="inv-input" data-valuation ${canEdit ? "" : "disabled"}><option value="weighted-average" ${active === "weighted-average" ? "selected" : ""}>Weighted average</option><option value="fifo" ${active === "fifo" ? "selected" : ""}>FIFO</option></select></label><p class="inv-note">Rate history is retained for opening balances and accepted GRNs. Changes apply to current displayed stock value and future issue valuation.</p></div></section>`;
}

function getFormFields(kind, state, record) {
  const storeOptions = state.stores.map(store => [store.id, `${store.name} — ${store.project}`]);
  const itemOptions = state.items.map(item => [item.id, `${item.code} — ${item.name}`]);
  const projectOptions = [...new Map(state.stores.map(store => {
    const project = store.project || store.name;
    return [project, `${project} — ${store.name}`];
  })).entries()].map(([value, label]) => [value, label]);
  const definitions = {
    store: [
      ["name", "Store name", "text", true], ["project", "Project / site", "text", true],
      ["location", "Location", "text", true], ["storekeeper", "Storekeeper name", "text", true],
      ["status", "Status", "select", true, [["Active", "Active"], ["Inactive", "Inactive"]]]
    ],
    item: record ? [
      ["code", "Item code", "text", true], ["name", "Item name", "text", true],
      ["category", "Category", "select", true, ["Cement", "Steel", "Electrical", "Plumbing", "Finishing", "Other"].map(value => [value, value])],
      ["unit", "Unit", "text", true], ["reorderLevel", "Reorder level", "number", true],
      ["minStock", "Minimum stock", "number", true]
    ] : [
      ["code", "Item code", "text", true], ["name", "Item name", "text", true],
      ["category", "Category", "select", true, ["Cement", "Steel", "Electrical", "Plumbing", "Finishing", "Other"].map(value => [value, value])],
      ["unit", "Unit", "text", true], ["initialStoreId", "Opening store", "select", true, storeOptions],
      ["openingQty", "Opening quantity", "number", true], ["unitCost", "Opening unit cost (৳)", "number", true],
      ["reorderLevel", "Reorder level", "number", true], ["minStock", "Minimum stock", "number", true]
    ],
    issue: [
      ["issueTo", "Issue to site / team", "text", true], ["contractor", "Contractor", "text", false],
      ["itemId", "Item", "select", true, itemOptions], ["storeId", "Issuing store", "select", true, storeOptions],
      ["quantity", "Requested quantity", "number", true], ["wastageQty", "Expected wastage quantity", "number", false],
      ["boqRef", "BOQ / consumption reference", "text", true], ["purpose", "Work / consumption purpose", "text", true],
      ["issueDate", "Issue date", "date", true], ["requestedBy", "Requested by", "text", true]
    ],
    reorder: [
      ["itemId", "Inventory item", "lockedSelect", true, itemOptions],
      ["availableQuantity", "Available quantity", "readonly"],
      ["quantity", "Reorder quantity", "number", true],
      ["project", "Project / site", "select", true, projectOptions],
      ["budgetHead", "Budget head", "text", true],
      ["requiredBy", "Required by", "date", true],
      ["justification", "Reorder justification", "textarea", true]
    ],
    transfer: [
      ["itemId", "Item", "select", true, itemOptions],
      ["sourceStoreId", "From site / store", "select", true, storeOptions],
      ["destinationStoreId", "To site / store", "select", true, storeOptions],
      ["quantity", "Transfer quantity", "number", true],
      ["date", "Transfer date", "date", true],
      ["reference", "Transfer reference", "text", false]
    ],
    adjustment: [
      ["itemId", "Item", "select", true, itemOptions], ["storeId", "Store", "select", true, storeOptions],
      ["direction", "Adjustment direction", "select", true, [["Decrease", "Decrease stock"], ["Increase", "Increase stock"]]],
      ["quantity", "Adjustment quantity", "number", true], ["unitCost", "Unit cost for increase (৳)", "number", false],
      ["reference", "Count / adjustment reference", "text", false], ["reason", "Reason", "text", true],
      ["date", "Adjustment date", "date", true]
    ],
    asset: [
      ["tag", "Asset tag", "text", true], ["name", "Asset / equipment", "text", true],
      ["serialNumber", "Serial number", "text", false],
      ["category", "Category", "text", true], ["storeId", "Site / store", "select", true, storeOptions],
      ["location", "Location / branch", "text", true],
      ["assignedTo", "Assigned project / team", "text", false],
      ["assignedEmployee", "Assigned employee", "text", false],
      ["condition", "Condition", "select", true, [["Good", "Good"], ["Fair", "Fair"], ["Poor", "Poor"]]],
      ["purchaseDate", "Purchase date", "date", false],
      ["purchaseCost", "Purchase cost (৳)", "number", true],
      ["salvageValue", "Salvage value (৳)", "number", false],
      ["usefulLife", "Useful life (years)", "number", true],
      ["maintenanceDue", "Next maintenance due", "date", false],
      ["status", "Status", "select", true, [["Available", "Available"], ["In Use", "In Use"], ["Under Maintenance", "Under Maintenance"]]]
    ],
    assignment: [
      ["action", "Assignment action", "select", true, [["Assign", "Assign"], ["Return", "Return to store"]]],
      ["assignedTo", "Assign to project / team", "text", false],
      ["assignedEmployee", "Assigned employee", "text", false],
      ["date", "Action date", "date", true],
      ["notes", "Notes", "textarea", false]
    ],
    assetTransfer: [
      ["location", "Destination site / branch", "text", true],
      ["storeId", "Destination store", "select", false, storeOptions],
      ["date", "Transfer date", "date", true],
      ["notes", "Transfer notes", "textarea", false]
    ],
    maintenance: [
      ["serviceDate", "Service / maintenance date", "date", true],
      ["type", "Maintenance type", "select", true, [["Routine", "Routine service"], ["Repair", "Repair"], ["Inspection", "Inspection"]]],
      ["description", "Work performed / issue", "textarea", true],
      ["vendor", "Service provider", "text", false],
      ["cost", "Service cost (৳)", "number", false],
      ["condition", "Condition after service", "select", true, [["Good", "Good"], ["Fair", "Fair"], ["Poor", "Poor"]]],
      ["status", "Asset status after service", "select", true, [["Available", "Available"], ["In Use", "In Use"], ["Under Maintenance", "Under Maintenance"]]],
      ["nextServiceDate", "Next service date", "date", false]
    ]
  };
  return definitions[kind] || [];
}

function renderField([name, label, type, required, options], value) {
  const req = required ? "required" : "";
  const safeValue = escapeHTML(value ?? "");
  const requiredMark = required ? " *" : "";
  if (type === "lockedSelect") {
    return `<label class="inv-field"><span>${escapeHTML(label)}${requiredMark}</span><select disabled><option value="">Select...</option>${options.map(([optionValue, optionLabel]) => `<option value="${escapeHTML(optionValue)}" ${String(value) === String(optionValue) ? "selected" : ""}>${escapeHTML(optionLabel)}</option>`).join("")}</select><input type="hidden" name="${escapeHTML(name)}" value="${safeValue}"></label>`;
  }
  if (type === "select") {
    return `<label class="inv-field"><span>${escapeHTML(label)}${requiredMark}</span><select name="${escapeHTML(name)}" ${req}><option value="">Select...</option>${options.map(([optionValue, optionLabel]) => `<option value="${escapeHTML(optionValue)}" ${String(value) === String(optionValue) ? "selected" : ""}>${escapeHTML(optionLabel)}</option>`).join("")}</select></label>`;
  }
  if (type === "textarea") {
    return `<label class="inv-field inv-field-wide"><span>${escapeHTML(label)}${requiredMark}</span><textarea name="${escapeHTML(name)}" rows="3" ${req}>${safeValue}</textarea></label>`;
  }
  if (type === "readonly") {
    return `<label class="inv-field"><span>${escapeHTML(label)}</span><input name="${escapeHTML(name)}" type="text" value="${safeValue}" readonly></label>`;
  }
  return `<label class="inv-field"><span>${escapeHTML(label)}${requiredMark}</span><input name="${escapeHTML(name)}" type="${type}" value="${safeValue}" ${req} ${type === "number" ? 'min="0" step="any"' : ""}></label>`;
}

export async function initInventoryModule(container, roleId, user = {}) {
  loadState();
  synchronizeReceipts();
  let activeTab = "overview";
  let feedback = "";
  let assetMenuCloseBound = false;

  const render = () => {
    const state = loadState();
    const canEdit = permissions.can(roleId, "inventory", "edit");
    const content = {
      overview: renderOverview(state, roleId),
      stores: renderStores(state, canEdit),
      stock: renderStock(state, roleId),
      issues: renderIssues(state, roleId),
      assets: renderAssets(state, roleId),
      analytics: renderAnalytics(state),
      settings: renderSettings(state, roleId)
    }[activeTab];
    container.innerHTML = `<section class="inv-page">
      <header class="inv-header"><div><span class="inv-eyebrow">REAL ESTATE ERP / INVENTORY</span><h1>Inventory Management</h1><p>Stores, batches, material issues, assets and stock analytics</p></div><div class="inv-toolbar">${permissions.can(roleId, "inventory", "export") ? '<button class="inv-btn" data-export>Export stock CSV</button>' : ""}</div></header>
      <nav class="inv-tabs" aria-label="Inventory sections">${tabs.map(([id, label]) => `<button class="inv-tab" type="button" data-tab="${id}" aria-selected="${id === activeTab}">${label}</button>`).join("")}</nav>
      ${content}<p class="inv-feedback" role="status">${escapeHTML(feedback)}</p>
      <p class="inv-note">Prototype data is stored in this browser only. GRN receipts update stock in this browser; this is not connected to a production ERP database.</p>
      <dialog class="inv-dialog" data-dialog><form data-form><div class="inv-dialog-head"><div><span class="inv-eyebrow">INVENTORY RECORD</span><h2 data-dialog-title></h2></div><button type="button" class="inv-close" data-close aria-label="Close">×</button></div><div class="inv-form-grid" data-fields></div><div class="inv-dialog-actions"><button type="button" class="inv-btn" data-close>Cancel</button><button class="inv-btn inv-btn-primary" type="submit">Save record</button></div></form></dialog>
      <dialog class="inv-dialog inv-asset-detail-dialog" data-stock-detail><div class="inv-asset-detail inv-stock-detail"><div class="inv-dialog-head"><div><span class="inv-eyebrow">INVENTORY ITEM</span><h2 data-stock-detail-title></h2></div><button type="button" class="inv-close" data-close-stock aria-label="Close">×</button></div><nav class="inv-tabs" data-stock-detail-tabs aria-label="Item details"><button class="inv-tab" type="button" data-detail-tab="overview">Overview</button><button class="inv-tab" type="button" data-detail-tab="batches">Batches</button><button class="inv-tab" type="button" data-detail-tab="history">Stock history</button><button class="inv-tab" type="button" data-detail-tab="location">Location</button></nav><div data-stock-detail-content></div></div></dialog>
    </section>`;

    container.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => {
      activeTab = button.dataset.tab;
      render();
    }));
    container.querySelectorAll("[data-create]").forEach(button => button.addEventListener("click", () => openForm(button.dataset.create)));
    container.querySelectorAll("[data-edit-store]").forEach(button => button.addEventListener("click", () => {
      const row = state.stores.find(store => store.id === button.dataset.editStore);
      if (row) openForm("store", row);
    }));
    container.querySelectorAll("[data-edit-item]").forEach(button => button.addEventListener("click", () => {
      const row = state.items.find(item => item.id === button.dataset.editItem);
      if (row) openForm("item", row);
    }));
    container.querySelectorAll("[data-view-stock]").forEach(button => button.addEventListener("click", () => {
      openStockDetails(button.dataset.viewStock, button.dataset.stockSection || "overview");
    }));
    container.querySelectorAll("[data-edit-asset]").forEach(button => button.addEventListener("click", () => {
      const row = state.assets.find(asset => asset.id === button.dataset.editAsset);
      if (row) openForm("asset", row);
    }));
    container.querySelectorAll("[data-view-asset]").forEach(button => button.addEventListener("click", () => {
      openAssetDetails(button.dataset.viewAsset);
    }));
    container.querySelectorAll("[data-asset-menu]").forEach(button => button.addEventListener("click", () => {
      const currentMenu = button.parentElement.querySelector(".inv-menu-dropdown");
      const wasOpen = currentMenu && !currentMenu.hidden;
      container.querySelectorAll(".inv-menu-dropdown").forEach(menu => {
        menu.hidden = true;
      });
      container.querySelectorAll("[data-asset-menu]").forEach(trigger => {
        trigger.setAttribute("aria-expanded", "false");
      });
      if (currentMenu && !wasOpen) {
        currentMenu.hidden = false;
        button.setAttribute("aria-expanded", "true");
      }
    }));
    container.querySelectorAll(".inv-menu-dropdown button").forEach(button => button.addEventListener("click", () => {
      const menu = button.closest(".inv-asset-menu");
      menu.querySelector(".inv-menu-dropdown").hidden = true;
      menu.querySelector("[data-asset-menu]").setAttribute("aria-expanded", "false");
    }));
    if (!assetMenuCloseBound) {
      container.addEventListener("click", event => {
        if (event.target.closest(".inv-asset-menu")) return;
        container.querySelectorAll(".inv-menu-dropdown").forEach(menu => {
          menu.hidden = true;
        });
        container.querySelectorAll("[data-asset-menu]").forEach(trigger => {
          trigger.setAttribute("aria-expanded", "false");
        });
      });
      assetMenuCloseBound = true;
    }
    container.querySelectorAll("[data-assign-asset]").forEach(button => button.addEventListener("click", () => {
      const asset = state.assets.find(row => row.id === button.dataset.assignAsset);
      if (asset) openForm("assignment", asset);
    }));
    container.querySelectorAll("[data-transfer-asset]").forEach(button => button.addEventListener("click", () => {
      const asset = state.assets.find(row => row.id === button.dataset.transferAsset);
      if (asset) openForm("assetTransfer", asset);
    }));
    container.querySelectorAll("[data-reorder]").forEach(button => button.addEventListener("click", () => {
      const item = state.items.find(row => row.id === button.dataset.reorder);
      if (item) openForm("reorder", item);
    }));
    container.querySelectorAll("[data-adjust-stock]").forEach(button => button.addEventListener("click", () => {
      const item = state.items.find(row => row.id === button.dataset.adjustStock);
      if (!item) return;
      openForm("adjustment");
      const fields = container.querySelector("[data-form]");
      fields.elements.namedItem("itemId").value = item.id;
      fields.elements.namedItem("storeId").value = item.lots.find(lot => Number(lot.quantity) > 0)?.storeId || "";
    }));
    container.querySelectorAll("[data-transfer-stock]").forEach(button => button.addEventListener("click", () => {
      const item = state.items.find(row => row.id === button.dataset.transferStock);
      if (!item) return;
      openForm("transfer");
      const fields = container.querySelector("[data-form]");
      fields.elements.namedItem("itemId").value = item.id;
      fields.elements.namedItem("sourceStoreId").value = item.lots.find(lot => Number(lot.quantity) > 0)?.storeId || "";
    }));
    container.querySelectorAll("[data-approve]").forEach(button => button.addEventListener("click", () => updateIssue(button.dataset.approve, "Approved")));
    container.querySelectorAll("[data-reject]").forEach(button => button.addEventListener("click", () => updateIssue(button.dataset.reject, "Rejected")));
    container.querySelectorAll("[data-maintain]").forEach(button => button.addEventListener("click", () => {
      const asset = state.assets.find(row => row.id === button.dataset.maintain);
      if (asset) openForm("maintenance", asset);
    }));
    container.querySelectorAll("[data-export]").forEach(button => button.addEventListener("click", () => exportStock(state)));
    container.querySelector("[data-valuation]")?.addEventListener("change", event => {
      if (!canEdit) return;
      const updated = loadState();
      updated.valuationMethod = event.currentTarget.value;
      writeState(updated);
      feedback = `Valuation method changed to ${event.currentTarget.value === "fifo" ? "FIFO" : "weighted average"}.`;
      render();
    });
    container.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => container.querySelector("[data-dialog]").close()));
    container.querySelector("[data-close-asset-detail]")?.addEventListener("click", () => {
      container.querySelector("[data-asset-detail]")?.close();
    });
    container.querySelector("[data-close-stock]")?.addEventListener("click", () => {
      container.querySelector("[data-stock-detail]")?.close();
    });
    container.querySelector("[data-form]")?.addEventListener("submit", saveForm);
  };

  function openForm(kind, record = null, prefill = null) {
    if (kind === "reorder") {
      if (!permissions.can(roleId, "requisitions", "create") && !permissions.can(roleId, "inventory", "create")) return;
    } else if (!permissions.can(roleId, "inventory", record ? "edit" : "create")) return;
    const state = loadState();
    const dialog = container.querySelector("[data-dialog]");
    const form = container.querySelector("[data-form]");
    form.dataset.entity = kind;
    form.dataset.recordId = record?.id || "";
    const formTitles = {
      asset: `${record ? "Edit" : "Add"} asset`,
      assignment: "Assign / return asset",
      assetTransfer: "Transfer asset",
      maintenance: "Log maintenance / schedule service"
    };
    const title = kind === "reorder"
      ? "Create inventory reorder PR"
      : formTitles[kind] || `${record ? "Edit" : "Add"} ${kind === "issue" ? "material issue note" : kind === "transfer" ? "site stock transfer" : kind === "adjustment" ? "stock adjustment" : kind === "item" ? "inventory item" : "store"}`;
    container.querySelector("[data-dialog-title]").textContent = title;
    const fields = getFormFields(kind, state, record);
    const reorderStore = record?.lots
      ? state.stores.find(store => store.id === record.lots.find(lot => Number(lot.quantity) > 0)?.storeId)
      : null;
    const defaults = kind === "issue"
      ? { issueDate: today(), requestedBy: user?.name || "Storekeeper", wastageQty: 0, ...(prefill || {}) }
      : kind === "adjustment" ? { direction: "Decrease", quantity: 1, unitCost: 0, date: today() }
      : kind === "store" ? { status: "Active" }
      : kind === "asset" ? {
        status: record?.status || "Available",
        condition: record?.condition || "Good",
        location: record?.location || state.stores.find(store => store.id === record?.storeId)?.location || ""
      }
      : kind === "assignment" ? {
        action: "Assign",
        assignedTo: record?.assignedTo || "",
        assignedEmployee: record?.assignedEmployee || "",
        date: today(),
        notes: ""
      }
      : kind === "assetTransfer" ? {
        location: "",
        storeId: "",
        date: today(),
        notes: ""
      }
      : kind === "maintenance" ? {
        serviceDate: today(),
        type: "Routine",
        condition: record?.condition || "Good",
        status: record?.status === "Under Maintenance" ? "Under Maintenance" : record?.status || "Available",
        nextServiceDate: record?.maintenanceDue || "",
        cost: 0
      }
      : kind === "reorder" ? {
        itemId: record?.id || "",
        availableQuantity: `${quantityForItem(record)} ${record?.unit || ""}`.trim(),
        quantity: Math.max(1, Number(record?.reorderLevel || 0) - quantityForItem(record)),
        project: reorderStore?.project || reorderStore?.name || state.stores[0]?.project || state.stores[0]?.name || "",
        budgetHead: "Construction materials",
        requiredBy: today(),
        justification: "Inventory stock reached reorder level"
      }
      : { openingQty: 0, unitCost: 0, reorderLevel: 0, minStock: 0 };
    const actionForm = ["assignment", "assetTransfer", "maintenance"].includes(kind);
    container.querySelector("[data-fields]").innerHTML = fields.map(field =>
      renderField(field, actionForm ? defaults[field[0]] ?? "" : record?.[field[0]] ?? defaults[field[0]] ?? "")
    ).join("");
    if (!dialog.open) dialog.showModal();
  }

  function saveForm(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const kind = form.dataset.entity;
    const recordId = form.dataset.recordId;
    const fields = getFormFields(kind, loadState(), recordId ? { id: recordId } : null);
    const formData = new FormData(form);
    const data = {};
    fields.forEach(([key, , type]) => {
      const value = String(formData.get(key) || "").trim();
      data[key] = type === "number" ? Number(value || 0) : value;
    });
    try {
      if (kind === "store") saveStore(data, recordId);
      if (kind === "item") saveItem(data, recordId);
      if (kind === "issue") saveIssue(data);
      if (kind === "transfer") saveTransfer(data);
      if (kind === "adjustment") saveAdjustment(data);
      if (kind === "asset") saveAsset(data, recordId);
      if (["assignment", "assetTransfer", "maintenance"].includes(kind)) saveAssetAction(kind, data, recordId);
      if (kind === "reorder") saveReorder(data);
      container.querySelector("[data-dialog]").close();
      if (kind !== "reorder") feedback = "Inventory record saved.";
      render();
    } catch (error) {
      window.alert(error.message);
    }
  }

  function saveStore(data, recordId) {
    const state = loadState();
    if (state.stores.some(store => store.id !== recordId && store.name.toLowerCase() === data.name.toLowerCase())) {
      throw new Error("A store with this name already exists.");
    }
    if (recordId) {
      const store = state.stores.find(row => row.id === recordId);
      Object.assign(store, data);
    } else {
      state.stores.push({ id: makeId("STORE"), ...data });
    }
    writeState(state);
  }

  function saveItem(data, recordId) {
    const state = loadState();
    if (state.items.some(item => item.id !== recordId && item.code.toLowerCase() === data.code.toLowerCase())) {
      throw new Error("An item with this code already exists.");
    }
    if (recordId) {
      const item = state.items.find(row => row.id === recordId);
      Object.assign(item, { code: data.code, name: data.name, category: data.category, unit: data.unit, reorderLevel: data.reorderLevel, minStock: data.minStock });
    } else {
      const item = {
        id: makeId("ITEM"), code: data.code, name: data.name, category: data.category, unit: data.unit,
        reorderLevel: data.reorderLevel, minStock: data.minStock, lots: []
      };
      if (data.openingQty > 0) {
        if (!state.stores.some(store => store.id === data.initialStoreId)) throw new Error("Choose a valid opening store.");
        const lotId = makeId("LOT");
        item.lots.push({
          id: lotId, number: `OPEN-${data.code}`, storeId: data.initialStoreId,
          quantity: data.openingQty, receivedQuantity: data.openingQty,
          unitCost: data.unitCost, receivedDate: today(), supplier: "",
          grnReference: `OPEN-${data.code}`, expiryDate: ""
        });
        addMovement(state, {
          type: "Opening balance", itemId: item.id, storeId: data.initialStoreId,
          quantity: data.openingQty, unitCost: data.unitCost, reference: `OPEN-${data.code}`,
          lotId, lotNumber: `OPEN-${data.code}`,
          lotAllocations: [{ lotId, lotNumber: `OPEN-${data.code}`, storeId: data.initialStoreId, quantity: data.openingQty, unitCost: data.unitCost }],
          date: today()
        });
        state.rateHistory.unshift({ id: makeId("RATE"), itemId: item.id, date: today(), unitCost: data.unitCost, source: `OPEN-${data.code}` });
      }
      state.items.push(item);
    }
    writeState(state);
  }

  function saveIssue(data) {
    const state = loadState();
    const item = state.items.find(row => row.id === data.itemId);
    if (!item) throw new Error("Choose a valid inventory item.");
    if (!state.stores.some(store => store.id === data.storeId)) throw new Error("Choose a valid issuing store.");
    if (data.quantity <= 0) throw new Error("Requested quantity must be greater than zero.");
    if (data.wastageQty < 0 || data.wastageQty > data.quantity) throw new Error("Expected wastage must be between zero and the requested quantity.");
    const issueNo = `MIN-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${String(state.issues.length + 1).padStart(3, "0")}`;
    state.issues.unshift({ id: makeId("ISSUE"), issueNo, ...data, status: "Pending Approval" });
    writeState(state);
  }

  function saveTransfer(data) {
    const state = loadState();
    const item = state.items.find(row => row.id === data.itemId);
    if (!item) throw new Error("Choose a valid inventory item.");
    if (!state.stores.some(store => store.id === data.sourceStoreId)) throw new Error("Choose a valid source site / store.");
    if (!state.stores.some(store => store.id === data.destinationStoreId)) throw new Error("Choose a valid destination site / store.");
    if (data.sourceStoreId === data.destinationStoreId) throw new Error("Choose two different sites / stores.");
    if (!Number.isFinite(data.quantity) || data.quantity <= 0) throw new Error("Transfer quantity must be greater than zero.");

    const available = itemStockByStore(item, data.sourceStoreId);
    if (data.quantity > available) {
      throw new Error(`Transfer exceeds available stock. Available: ${available} ${item.unit}.`);
    }

    const transferId = makeId("XFER");
    const reference = data.reference || transferId;
    let remaining = data.quantity;
    let totalValue = 0;
    const lotAllocations = [];
    const sourceLots = item.lots
      .filter(lot => lot.storeId === data.sourceStoreId && Number(lot.quantity) > 0)
      .sort(compareLotPickOrder);

    sourceLots.forEach(lot => {
      if (remaining <= 0) return;
      const moved = Math.min(remaining, Number(lot.quantity));
      lot.quantity = Number(lot.quantity) - moved;
      remaining -= moved;
      totalValue += moved * Number(lot.unitCost || 0);
      lotAllocations.push({
        lotId: lot.id,
        lotNumber: lot.number,
        grnId: lot.grnId || "",
        storeId: lot.storeId,
        quantity: moved,
        unitCost: Number(lot.unitCost || 0)
      });
      item.lots.push({
        ...lot,
        id: makeId("LOT"),
        number: lot.number || "LOT",
        originLotId: lot.originLotId || lot.id,
        storeId: data.destinationStoreId,
        quantity: moved,
        receivedQuantity: moved,
        transferId
      });
    });

    if (remaining > 0) throw new Error(`Unable to allocate the full transfer quantity. Remaining: ${remaining} ${item.unit}.`);
    item.lots = item.lots.filter(lot => Number(lot.quantity) > 0);
    const unitCost = totalValue / data.quantity;
    addMovement(state, {
      type: "Transfer out",
      itemId: item.id,
      storeId: data.sourceStoreId,
      quantity: -data.quantity,
      unitCost,
      reference,
      transferId,
      destinationStoreId: data.destinationStoreId,
      lotAllocations,
      date: data.date,
      actor: user?.name || "Inventory"
    });
    addMovement(state, {
      type: "Transfer in",
      itemId: item.id,
      storeId: data.destinationStoreId,
      quantity: data.quantity,
      unitCost,
      reference,
      transferId,
      sourceStoreId: data.sourceStoreId,
      lotAllocations,
      date: data.date,
      actor: user?.name || "Inventory"
    });
    writeState(state);
  }

  function saveAdjustment(data) {
    const state = loadState();
    const item = state.items.find(row => row.id === data.itemId);
    if (!item) throw new Error("Choose a valid inventory item.");
    if (!state.stores.some(store => store.id === data.storeId)) throw new Error("Choose a valid store.");
    if (!Number.isFinite(data.quantity) || data.quantity <= 0) throw new Error("Adjustment quantity must be greater than zero.");
    const reference = data.reference || `COUNT-${today().replace(/-/g, "")}`;
    let unitCost = Number(data.unitCost || 0);
    let weightedCost = averageRate(item);
    const lotAllocations = [];
    if (data.direction === "Decrease") {
      const available = itemStockByStore(item, data.storeId);
      if (data.quantity > available) throw new Error(`Adjustment exceeds available stock. Available: ${available} ${item.unit}.`);
      let remaining = data.quantity;
      let fifoCost = 0;
      item.lots.filter(lot => lot.storeId === data.storeId && Number(lot.quantity) > 0)
        .sort(compareLotPickOrder)
        .forEach(lot => {
          if (!remaining) return;
          const taken = Math.min(remaining, Number(lot.quantity));
          fifoCost += taken * Number(lot.unitCost);
          lot.quantity = Number(lot.quantity) - taken;
          remaining -= taken;
          lotAllocations.push({
            lotId: lot.id,
            lotNumber: lot.number,
            grnId: lot.grnId || "",
            storeId: lot.storeId,
            quantity: taken,
            unitCost: Number(lot.unitCost || 0)
          });
        });
      if (remaining > 0) throw new Error(`Unable to allocate the full adjustment quantity. Remaining: ${remaining} ${item.unit}.`);
      item.lots = item.lots.filter(lot => Number(lot.quantity) > 0);
      if (state.valuationMethod === "fifo") unitCost = fifoCost / data.quantity;
    } else {
      if (!Number.isFinite(unitCost) || unitCost < 0) throw new Error("Unit cost must be zero or more.");
      const lotId = makeId("LOT");
      item.lots.push({
        id: lotId, number: reference, storeId: data.storeId, quantity: data.quantity,
        receivedQuantity: data.quantity, unitCost, receivedDate: data.date,
        supplier: "Stock adjustment", grnReference: reference, expiryDate: ""
      });
      lotAllocations.push({
        lotId, lotNumber: reference, storeId: data.storeId,
        quantity: data.quantity, unitCost
      });
      weightedCost = unitCost;
      state.rateHistory.unshift({ id: makeId("RATE"), itemId: item.id, date: data.date, unitCost, source: reference });
    }
    addMovement(state, {
      type: "Adjustment", itemId: item.id, storeId: data.storeId,
      quantity: data.direction === "Decrease" ? -data.quantity : data.quantity,
      unitCost, weightedCost, reference, reason: data.reason, lotAllocations, date: data.date,
      actor: user?.name || "Storekeeper"
    });
    writeState(state);
  }

  function saveReorder(data) {
    const state = loadState();
    const item = state.items.find(row => row.id === data.itemId);
    if (!item) throw new Error("Choose a valid inventory item.");
    if (!Number.isFinite(data.quantity) || data.quantity <= 0) throw new Error("Reorder quantity must be greater than zero.");
    const project = String(data.project || "").trim();
    const availableQuantity = quantityForItem(item);
    if (availableQuantity > Number(item.reorderLevel || 0)) {
      throw new Error("Stock is no longer at or below its reorder level. Refresh the stock list before creating a PR.");
    }
    if (!state.stores.some(store => (store.project || store.name) === project)) {
      throw new Error("Choose a valid project or site for this requisition.");
    }

    const requisitions = JSON.parse(localStorage.getItem(`${PROCUREMENT_PREFIX}requisitions`) || "[]");
    const records = Array.isArray(requisitions) ? requisitions : [];
    const prNo = `PR-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${String(records.length + 1).padStart(3, "0")}`;
    const existing = records.find(record =>
      record.item === item.name &&
      ["Draft", "Pending Approval", "Approved", "RFQ in Progress", "PO Created"].includes(record.status)
    );
    if (existing) {
      throw new Error(`An open purchase requisition already exists for ${item.name}: ${existing.prNo}.`);
    }

    records.unshift({
      id: makeId("PR"),
      prNo,
      requester: user?.name || "Storekeeper",
      project,
      budgetHead: data.budgetHead,
      item: item.name,
      quantity: data.quantity,
      unit: item.unit,
      estimatedRate: averageRate(item),
      estimatedAmount: data.quantity * averageRate(item),
      requiredBy: data.requiredBy,
      justification: data.justification,
      demandSource: "Low Stock Alert",
      fulfilSource: "New Purchase",
      status: "Draft",
      inventoryItemCode: item.code,
      createdAt: new Date().toISOString()
    });
    localStorage.setItem(`${PROCUREMENT_PREFIX}requisitions`, JSON.stringify(records));
    feedback = `Purchase requisition ${prNo} created for ${item.name}.`;

    const userConfirmed = window.confirm(`${prNo} was created. Open the Procurement requisitions register now?`);
    if (userConfirmed) {
      window.location.href = "../../procurement/requisitions.html";
    }
  }

  function openStockDetails(itemId, selectedTab = "overview") {
    const state = loadState();
    const item = state.items.find(row => row.id === itemId);
    if (!item) return;
    const dialog = container.querySelector("[data-stock-detail]");
    const quantity = quantityForItem(item);
    const rate = quantity
      ? state.valuationMethod === "fifo" ? stockValue(item, "fifo") / quantity : averageRate(item)
      : 0;
    const batchRows = item.lots.map(lot => `<tr>
      <td>${escapeHTML(lot.number || "—")}</td>
      <td>${escapeHTML(storeName(state, lot.storeId))}</td>
      <td>${escapeHTML(lot.grnReference || lot.grnId || "—")}</td>
      <td>${escapeHTML(lot.supplier || "—")}</td>
      <td>${escapeHTML(lot.receivedDate || "—")}</td>
      <td>${Number(lot.receivedQuantity ?? lot.quantity ?? 0)} ${escapeHTML(item.unit)}</td>
      <td>${Number(lot.quantity || 0)} ${escapeHTML(item.unit)}</td>
      <td>${money(lot.unitCost || 0)}</td>
      <td>${escapeHTML(lot.expiryDate || "—")}</td>
    </tr>`).join("");
    const historyRows = state.movements
      .filter(movement => movement.itemId === item.id)
      .slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .map(movement => {
        const allocations = (movement.lotAllocations || []).map(allocation =>
          `${allocation.lotNumber || allocation.lotId}: ${Number(allocation.quantity)} ${item.unit}`
        ).join(", ");
        const destination = movement.destinationStoreId
          ? ` → ${storeName(state, movement.destinationStoreId)}`
          : "";
        return `<tr>
          <td>${escapeHTML(movement.date || "—")}</td>
          <td>${escapeHTML(movement.type || "—")}</td>
          <td>${Number(movement.quantity) > 0 ? "+" : ""}${Number(movement.quantity)} ${escapeHTML(item.unit)}</td>
          <td>${escapeHTML(storeName(state, movement.storeId))}${escapeHTML(destination)}</td>
          <td>${escapeHTML(movement.reference || "—")}</td>
          <td>${escapeHTML(allocations || movement.lotNumber || "—")}</td>
        </tr>`;
      }).join("");
    const locationRows = state.stores.map(store => {
      const storeQuantity = itemStockByStore(item, store.id);
      return storeQuantity > 0
        ? `<tr><td>${escapeHTML(store.name)}</td><td>${escapeHTML(store.project || "—")}</td><td>${escapeHTML(store.location || "—")}</td><td>${storeQuantity} ${escapeHTML(item.unit)}</td></tr>`
        : "";
    }).filter(Boolean).join("");
    const rateRows = state.rateHistory
      .filter(entry => entry.itemId === item.id)
      .slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .map(entry => `<tr><td>${escapeHTML(entry.date || "—")}</td><td>${money(entry.unitCost || 0)}</td><td>${escapeHTML(entry.source || "—")}</td></tr>`)
      .join("");
    const views = {
      overview: `<dl class="inv-asset-detail-grid">
        <div><dt>Item code</dt><dd>${escapeHTML(item.code)}</dd></div>
        <div><dt>Category</dt><dd>${escapeHTML(item.category || "—")}</dd></div>
        <div><dt>Unit</dt><dd>${escapeHTML(item.unit || "—")}</dd></div>
        <div><dt>Total on hand</dt><dd>${quantity} ${escapeHTML(item.unit)}</dd></div>
        <div><dt>Reorder level</dt><dd>${Number(item.reorderLevel || 0)} ${escapeHTML(item.unit)}</dd></div>
        <div><dt>Minimum stock</dt><dd>${Number(item.minStock || 0)} ${escapeHTML(item.unit)}</dd></div>
        <div><dt>Valuation rate</dt><dd>${money(rate)} / ${escapeHTML(item.unit)}</dd></div>
        <div><dt>Stock value</dt><dd>${money(stockValue(item, state.valuationMethod))}</dd></div>
        <div><dt>Valuation method</dt><dd>${state.valuationMethod === "fifo" ? "FIFO" : "Weighted average"}</dd></div>
      </dl><section class="inv-asset-detail-section"><h3>Rate history</h3>${table(["Date","Unit rate","Source"], rateRows, "No rates recorded for this item.")}</section>`,
      batches: `<section class="inv-asset-detail-section"><h3>Batch details</h3>${table(["Batch","Store","GRN reference","Supplier","Received","Received qty","Available qty","Unit rate","Expiry"], batchRows, "No batches recorded for this item.")}</section>`,
      history: `<section class="inv-asset-detail-section"><h3>Stock transaction history</h3>${table(["Date","Movement","Quantity","Store","Reference","Batch allocation"], historyRows, "No stock movements recorded for this item.")}</section>`,
      location: `<section class="inv-asset-detail-section"><h3>Stock by location</h3>${table(["Store","Project / site","Location","Available"], locationRows, "No stock is currently available at any store.")}</section>`
    };
    const activeTab = Object.prototype.hasOwnProperty.call(views, selectedTab) ? selectedTab : "overview";
    dialog.querySelector("[data-stock-detail-title]").textContent = `${item.name} · ${item.code}`;
    dialog.querySelector("[data-stock-detail-content]").innerHTML = views[activeTab];
    dialog.querySelectorAll("[data-detail-tab]").forEach(button => {
      button.setAttribute("aria-selected", String(button.dataset.detailTab === activeTab));
      button.onclick = () => openStockDetails(item.id, button.dataset.detailTab);
    });
    if (!dialog.open) dialog.showModal();
  }

  function saveAsset(data, recordId) {
    const state = loadState();
    if (!state.stores.some(store => store.id === data.storeId)) {
      throw new Error("Choose a valid site / store.");
    }
    if (Number(data.salvageValue || 0) > Number(data.purchaseCost || 0)) {
      throw new Error("Salvage value cannot exceed purchase cost.");
    }
    if (state.assets.some(asset => asset.id !== recordId && asset.tag.toLowerCase() === data.tag.toLowerCase())) {
      throw new Error("An asset with this tag already exists.");
    }
    if (data.serialNumber && state.assets.some(asset =>
      asset.id !== recordId &&
      String(asset.serialNumber || "").trim().toLowerCase() === data.serialNumber.toLowerCase()
    )) {
      throw new Error("An asset with this serial number already exists.");
    }
    if (recordId) {
      const asset = state.assets.find(row => row.id === recordId);
      if (!asset) throw new Error("The asset no longer exists.");
      const previousAssignee = [asset.assignedTo, asset.assignedEmployee].filter(Boolean).join(" / ");
      Object.assign(asset, data);
      const updatedAssignee = [asset.assignedTo, asset.assignedEmployee].filter(Boolean).join(" / ");
      if (previousAssignee !== updatedAssignee) {
        recordAssetHistory(asset, "Assignment updated", `${previousAssignee || "Unassigned"} → ${updatedAssignee || "Unassigned"}`);
      }
      recordAssetHistory(asset, "Asset details updated", "Asset master information edited");
    } else {
      const asset = { id: makeId("ASSET"), ...data, maintenanceRecords: [], history: [] };
      recordAssetHistory(asset, "Asset registered", `${asset.name} added to the asset register`);
      state.assets.unshift(asset);
    }
    writeState(state);
  }

  function recordAssetHistory(asset, action, notes, date = today()) {
    asset.history ||= [];
    asset.history.unshift({
      id: makeId("AST-HIST"),
      action,
      notes,
      date,
      actor: user?.name || "Inventory"
    });
  }

  function saveAssetAction(kind, data, assetId) {
    const state = loadState();
    const asset = state.assets.find(row => row.id === assetId);
    if (!asset) throw new Error("The asset no longer exists.");
    asset.history ||= [];
    asset.maintenanceRecords ||= [];

    if (kind === "assignment") {
      if (data.action === "Assign") {
        if (asset.status === "Under Maintenance") {
          throw new Error("An asset under maintenance cannot be assigned.");
        }
        if (!data.assignedTo && !data.assignedEmployee) {
          throw new Error("Enter an employee, project or team to assign the asset to.");
        }
        const target = [data.assignedTo, data.assignedEmployee].filter(Boolean).join(" / ");
        asset.assignedTo = data.assignedTo;
        asset.assignedEmployee = data.assignedEmployee;
        asset.status = "In Use";
        recordAssetHistory(asset, "Assigned", `Assigned to ${target}. ${data.notes || ""}`.trim(), data.date);
      } else {
        const previous = [asset.assignedTo, asset.assignedEmployee].filter(Boolean).join(" / ") || "Current assignee";
        asset.assignedTo = "";
        asset.assignedEmployee = "";
        asset.status = "Available";
        recordAssetHistory(asset, "Returned", `Returned by ${previous}. ${data.notes || ""}`.trim(), data.date);
      }
    }

    if (kind === "assetTransfer") {
      const destination = String(data.location || "").trim();
      if (!destination) throw new Error("Enter the destination site or branch.");
      const from = asset.location || storeName(state, asset.storeId);
      asset.location = destination;
      if (data.storeId) {
        if (!state.stores.some(store => store.id === data.storeId)) {
          throw new Error("Choose a valid destination store.");
        }
        asset.storeId = data.storeId;
      }
      recordAssetHistory(
        asset,
        "Transferred",
        `Moved from ${from} to ${destination}. ${data.notes || ""}`.trim(),
        data.date
      );
    }

    if (kind === "maintenance") {
      if (!String(data.description || "").trim()) throw new Error("Describe the maintenance work or issue.");
      if (data.nextServiceDate && data.nextServiceDate < data.serviceDate) {
        throw new Error("Next service date cannot be before the maintenance date.");
      }
      const record = {
        id: makeId("MAINT"),
        serviceDate: data.serviceDate,
        type: data.type,
        description: data.description.trim(),
        vendor: data.vendor,
        cost: Number(data.cost || 0),
        condition: data.condition,
        status: data.status,
        nextServiceDate: data.nextServiceDate
      };
      asset.maintenanceRecords.unshift(record);
      asset.lastMaintenance = data.serviceDate;
      asset.maintenanceDue = data.nextServiceDate || asset.maintenanceDue || "";
      asset.condition = data.condition;
      asset.status = data.status;
      recordAssetHistory(
        asset,
        data.type === "Routine" ? "Maintenance recorded" : `${data.type} recorded`,
        `${data.description.trim()}${data.vendor ? ` · Provider: ${data.vendor}` : ""}${data.cost ? ` · Cost: ${money(data.cost)}` : ""}${data.nextServiceDate ? ` · Next service: ${data.nextServiceDate}` : ""}`,
        data.serviceDate
      );
    }

    writeState(state);
  }

  function openAssetDetails(assetId) {
    const state = loadState();
    const asset = state.assets.find(row => row.id === assetId);
    if (!asset) return;
    const dialog = container.querySelector("[data-asset-detail]");
    if (!dialog) return;
    const maintenance = (asset.maintenanceRecords || []).map(record => `
      <tr>
        <td>${escapeHTML(record.serviceDate || "—")}</td>
        <td>${escapeHTML(record.type || "Service")}</td>
        <td>${escapeHTML(record.description || "—")}</td>
        <td>${money(record.cost || 0)}</td>
        <td>${escapeHTML(record.nextServiceDate || "—")}</td>
      </tr>
    `).join("");
    const history = (asset.history || []).map(entry => `
      <tr>
        <td>${escapeHTML(entry.date || "—")}</td>
        <td>${escapeHTML(entry.action || "Update")}</td>
        <td>${escapeHTML(entry.notes || "—")}</td>
        <td>${escapeHTML(entry.actor || "—")}</td>
      </tr>
    `).join("");
    container.querySelector("[data-asset-detail-title]").textContent = `${asset.name} · ${asset.tag}`;
    container.querySelector("[data-asset-detail-content]").innerHTML = `
      <dl class="inv-asset-detail-grid">
        <div><dt>Serial number</dt><dd>${escapeHTML(asset.serialNumber || "—")}</dd></div>
        <div><dt>Category</dt><dd>${escapeHTML(asset.category || "—")}</dd></div>
        <div><dt>Location / branch</dt><dd>${escapeHTML(asset.location || storeName(state, asset.storeId))}</dd></div>
        <div><dt>Store</dt><dd>${escapeHTML(storeName(state, asset.storeId))}</dd></div>
        <div><dt>Assigned employee</dt><dd>${escapeHTML(asset.assignedEmployee || "—")}</dd></div>
        <div><dt>Assigned project / team</dt><dd>${escapeHTML(asset.assignedTo || "—")}</dd></div>
        <div><dt>Condition</dt><dd>${escapeHTML(asset.condition || "Good")}</dd></div>
        <div><dt>Status</dt><dd>${escapeHTML(asset.status || "Available")}</dd></div>
        <div><dt>Next service</dt><dd>${escapeHTML(asset.maintenanceDue || "Not scheduled")}</dd></div>
        <div><dt>Purchase cost</dt><dd>${money(asset.purchaseCost || 0)}</dd></div>
      </dl>
      <section class="inv-asset-detail-section"><h3>Maintenance records</h3>
        ${table(["Date","Type","Work performed","Cost","Next service"], maintenance, "No maintenance records yet.")}
      </section>
      <section class="inv-asset-detail-section"><h3>Asset history</h3>
        ${table(["Date","Action","Details","By"], history, "No asset history recorded yet.")}
      </section>
    `;
    dialog.showModal();
  }

  function updateIssue(issueId, status) {
    if (!permissions.can(roleId, "inventory", "approve")) return;
    const state = loadState();
    const issue = state.issues.find(row => row.id === issueId);
    if (!issue || issue.status !== "Pending Approval") return;
    if (status === "Approved") {
      const item = state.items.find(row => row.id === issue.itemId);
      if (!item) {
        window.alert("This issue note refers to an inventory item that no longer exists.");
        return;
      }
      const available = itemStockByStore(item, issue.storeId);
      if (Number(issue.quantity) > available) {
        window.alert(`Insufficient stock at ${storeName(state, issue.storeId)}. Available: ${available} ${item.unit}.`);
        return;
      }
      const lots = item.lots
        .filter(lot => lot.storeId === issue.storeId && Number(lot.quantity) > 0)
        .sort(compareLotPickOrder);
      const average = averageRate(item);
      let remaining = Number(issue.quantity);
      let fifoCost = 0;
      const lotAllocations = [];
      lots.forEach(lot => {
        if (!remaining) return;
        const taken = Math.min(remaining, Number(lot.quantity));
        fifoCost += taken * Number(lot.unitCost);
        lot.quantity = Number(lot.quantity) - taken;
        remaining -= taken;
        lotAllocations.push({
          lotId: lot.id,
          lotNumber: lot.number,
          grnId: lot.grnId || "",
          storeId: lot.storeId,
          quantity: taken,
          unitCost: Number(lot.unitCost || 0)
        });
      });
      if (remaining > 0) {
        window.alert(`Unable to allocate the full issue quantity. Remaining: ${remaining} ${item.unit}.`);
        return;
      }
      item.lots = item.lots.filter(lot => Number(lot.quantity) > 0);
      const unitCost = state.valuationMethod === "fifo" ? fifoCost / Number(issue.quantity) : average;
      addMovement(state, {
        type: "Issue", itemId: item.id, storeId: issue.storeId, quantity: -Number(issue.quantity),
        unitCost, weightedCost: average, wastageQty: Number(issue.wastageQty || 0), reference: issue.issueNo,
        lotAllocations, date: issue.issueDate || today(), actor: user?.name || "Approver"
      });
      issue.approvedBy = user?.name || "Approver";
    }
    issue.status = status;
    writeState(state);
    feedback = `Issue note ${status.toLowerCase()}.`;
    render();
  }

  function exportStock(state) {
    if (!permissions.can(roleId, "inventory", "export")) return;
    const columns = ["Item code", "Item", "Category", "On hand", "Store", "Batch count", "Reorder level", "Minimum stock", "Stock value", "Status"];
    const lines = state.items.map(item => {
      const [status] = stockCondition(item);
      const stores = state.stores
        .filter(store => itemStockByStore(item, store.id) > 0)
        .map(store => store.name)
        .join("; ");
      const batchCount = item.lots.filter(lot => Number(lot.quantity) > 0).length;
      return [item.code, item.name, item.category, `${quantityForItem(item)} ${item.unit}`, stores, batchCount, item.reorderLevel, item.minStock, stockValue(item, state.valuationMethod).toFixed(2), status === "Reorder" ? "Low" : status];
    });
    const csv = [columns, ...lines].map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "estatepro-inventory-stock.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  render();
  try {
    const rawIssuePrefill = localStorage.getItem("estatepro_boq_issue_prefill");
    if (rawIssuePrefill) {
      localStorage.removeItem("estatepro_boq_issue_prefill");
      const prefill = JSON.parse(rawIssuePrefill);
      if (prefill && typeof prefill === "object" && permissions.can(roleId, "inventory", "create")) {
        const st = loadState();
        const matchedItem = st.items.find(item => String(item.code || "").toLowerCase() === String(prefill.itemCode || "").toLowerCase());
        const matchedStore = st.stores.find(store => String(store.project || "").toLowerCase() === String(prefill.issueTo || "").toLowerCase()) || st.stores[0];
        activeTab = "issues";
        render();
        openForm("issue", null, {
          ...prefill,
          itemId: matchedItem?.id || "",
          storeId: matchedStore?.id || ""
        });
      }
    }
  } catch (error) {
    console.warn("Could not load BOQ issue prefill:", error);
  }
  const onStorage = event => {
    if (![STATE_KEY, `${PROCUREMENT_PREFIX}grn`].includes(event.key)) return;
    if (event.key === `${PROCUREMENT_PREFIX}grn`) {
      try {
        synchronizeReceipts();
        feedback = "";
      } catch (error) {
        feedback = `Unable to sync accepted GRN stock: ${error.message}`;
      }
    }
    render();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

export {
  applyGoodsReceipt,
  inventoryStockSnapshot,
  synchronizeReceipts as synchronizeProcurementReceipts
};
