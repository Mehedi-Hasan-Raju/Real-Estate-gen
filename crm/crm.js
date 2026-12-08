import { permissions } from "../assets/js/core/permissions.js";

const PREFIX = "erp_crm_";
const DEMO_SEED_KEY = `${PREFIX}demo_seed_v1`;
const AREAS = {
  leads: {
    title: "Lead Management",
    key: "leads",
    fields: [
      ["leadCode", "Lead ID", "text", true],
      ["name", "Lead name", "text", true],
      ["email", "Email", "email", true],
      ["phone", "Phone", "text", true],
      ["source", "Lead source", "select:Website|Referral|Walk-in|Campaign", true],
      ["interestedIn", "Interested property", "text", false],
      ["budget", "Budget", "number", false],
      ["status", "Status", "select:New|Contacted|Qualified|Unqualified", true]
    ]
  },
  "lead-pipeline": {
    title: "Lead Pipeline",
    key: "lead_pipeline",
    fields: [
      ["lead", "Lead", "text", true],
      ["property", "Property", "text", true],
      ["owner", "Assigned agent", "text", true],
      ["nextFollowUp", "Next follow-up", "date", false],
      ["status", "Pipeline stage", "select:New|Contacted|Qualified|Viewing|Negotiation|Won|Lost", true]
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
      ["askingPrice", "Asking price", "number", false],
      ["status", "Status", "select:New|Documents Pending|Under Review|Accepted|Declined", true]
    ]
  },
  visits: {
    title: "Site Visits",
    key: "site_visits",
    fields: [
      ["lead", "Lead / customer", "text", true],
      ["property", "Property", "text", true],
      ["scheduledAt", "Visit date", "date", true],
      ["agent", "Assigned agent", "text", true],
      ["feedback", "Visit feedback", "text", false],
      ["status", "Status", "select:Scheduled|Completed|Rescheduled|Cancelled", true]
    ]
  }
};

const DEMO_RECORDS = {
  leads: [
    { leadCode: "LEAD-2401", name: "Arif Mahmud", email: "arif.mahmud@example.com", phone: "+880 1700-000301", source: "Website", interestedIn: "Lakeview Residence, 3-bedroom", budget: 14500000, status: "Qualified" },
    { leadCode: "LEAD-2402", name: "Samira Noor", email: "samira.noor@example.com", phone: "+880 1700-000302", source: "Referral", interestedIn: "Uptown Heights, 2-bedroom", budget: 9800000, status: "Contacted" },
    { leadCode: "LEAD-2403", name: "Fahim Zaman", email: "fahim.zaman@example.com", phone: "+880 1700-000303", source: "Campaign", interestedIn: "Commercial office space", budget: 22000000, status: "New" }
  ],
  "lead-pipeline": [
    { lead: "Arif Mahmud", property: "Lakeview Residence", owner: "Samiul Hasan", nextFollowUp: "2026-12-09", status: "Viewing" },
    { lead: "Samira Noor", property: "Uptown Heights", owner: "Nadia Karim", nextFollowUp: "2026-12-10", status: "Negotiation" },
    { lead: "Fahim Zaman", property: "Central Business Tower", owner: "Samiul Hasan", nextFollowUp: "2026-12-12", status: "New" }
  ],
  customers: [
    { name: "Arif Mahmud", email: "arif.mahmud@example.com", phone: "+880 1700-000301", customerType: "Buyer", preferredContact: "Phone", status: "Active" },
    { name: "Samira Noor", email: "samira.noor@example.com", phone: "+880 1700-000302", customerType: "Investor", preferredContact: "Email", status: "Active" },
    { name: "Fahim Zaman", email: "fahim.zaman@example.com", phone: "+880 1700-000303", customerType: "Buyer", preferredContact: "WhatsApp", status: "Inactive" }
  ],
  "seller-intake": [
    { sellerName: "Nusrat Sultana", email: "nusrat.sultana@example.com", phone: "+880 1700-000401", propertyType: "Apartment", location: "Gulshan, Dhaka", askingPrice: 12500000, status: "Under Review" },
    { sellerName: "Imran Kabir", email: "imran.kabir@example.com", phone: "+880 1700-000402", propertyType: "Land", location: "Purbachal, Dhaka", askingPrice: 18500000, status: "Documents Pending" },
    { sellerName: "Raisa Ahmed", email: "raisa.ahmed@example.com", phone: "+880 1700-000403", propertyType: "Commercial", location: "Agrabad, Chattogram", askingPrice: 27000000, status: "Accepted" }
  ],
  visits: [
    { lead: "Arif Mahmud", property: "Lakeview Residence", scheduledAt: "2026-12-09", agent: "Samiul Hasan", feedback: "Prefers a higher floor with a lake view.", status: "Scheduled" },
    { lead: "Samira Noor", property: "Uptown Heights", scheduledAt: "2026-12-05", agent: "Nadia Karim", feedback: "Requested a second visit with family.", status: "Completed" },
    { lead: "Fahim Zaman", property: "Central Business Tower", scheduledAt: "2026-12-11", agent: "Samiul Hasan", feedback: "Waiting for customer confirmation.", status: "Rescheduled" }
  ]
};

const escapeHTML = value => String(value ?? "").replace(
  /[&<>"']/g,
  character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]
);

function readRecords(area) {
  try {
    const records = JSON.parse(localStorage.getItem(PREFIX + AREAS[area].key) || "[]");
    return Array.isArray(records) ? records : [];
  } catch (error) {
    console.error(`Could not read CRM ${area} records:`, error);
    return [];
  }
}

function writeRecords(area, records) {
  localStorage.setItem(PREFIX + AREAS[area].key, JSON.stringify(records));
}

function seedDemoData() {
  if (localStorage.getItem(DEMO_SEED_KEY)) return;

  Object.entries(DEMO_RECORDS).forEach(([area, records]) => {
    const key = PREFIX + AREAS[area].key;
    const saved = localStorage.getItem(key);

    if (saved === null) {
      writeRecords(area, records.map((record, index) => ({
        id: `CRM-${area}-${index + 1}`,
        ...record
      })));
      return;
    }

    try {
      const current = JSON.parse(saved);
      if (Array.isArray(current) && current.length === 0) {
        writeRecords(area, records.map((record, index) => ({
          id: `CRM-${area}-${index + 1}`,
          ...record
        })));
      }
    } catch (error) {
      console.error(`Could not seed CRM demo data for "${area}":`, error);
    }
  });

  localStorage.setItem(DEMO_SEED_KEY, "true");
}

function renderField([name, label, type, required], value = "") {
  const requiredAttribute = required ? "required" : "";

  if (type === "textarea") {
    return `<label class="erp-field"><span>${escapeHTML(label)}</span><textarea name="${name}" ${requiredAttribute}>${escapeHTML(value)}</textarea></label>`;
  }

  if (type.startsWith("select:")) {
    const options = type.slice(7).split("|").map(option =>
      `<option value="${escapeHTML(option)}" ${option === value ? "selected" : ""}>${escapeHTML(option)}</option>`
    ).join("");

    return `<label class="erp-field"><span>${escapeHTML(label)}</span><select name="${name}" ${requiredAttribute}>${options}</select></label>`;
  }

  return `<label class="erp-field"><span>${escapeHTML(label)}</span><input name="${name}" type="${type}" value="${escapeHTML(value)}" ${requiredAttribute}></label>`;
}

function createId() {
  return `CRM-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function exportRecords(area) {
  const records = readRecords(area);
  if (!records.length) return;

  const headers = Object.keys(records[0]);
  const csv = [
    headers.join(","),
    ...records.map(record => headers.map(header =>
      `"${String(record[header] ?? "").replace(/"/g, '""')}"`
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
  const can = action => permissions.can(roleId, area, action);

  function render() {
    const allRecords = readRecords(area);
    const records = allRecords.filter(record =>
      JSON.stringify(record).toLowerCase().includes(query.toLowerCase())
    );
    const tableFields = config.fields
      .filter(([name]) => name !== "status")
      .slice(0, 5);
    const activeCount = allRecords.filter(record =>
      ["active", "qualified", "won", "accepted", "completed", "scheduled"]
        .includes(String(record.status || "").toLowerCase())
    ).length;

    root.innerHTML = `
      <section class="erp-module">
        <div class="erp-module-heading">
          <div>
            <span class="erp-section-eyebrow">CUSTOMER RELATIONSHIPS</span>
            <h1>${escapeHTML(config.title)}</h1>
            <p>Manage prospects, customers and property enquiries.</p>
          </div>
          <div class="erp-module-actions">
            ${can("create") ? '<button class="erp-btn erp-btn-primary" data-add>+ Add Record</button>' : ""}
            ${can("export") ? '<button class="erp-btn erp-btn-secondary" data-export>Export CSV</button>' : ""}
          </div>
        </div>
        <div class="erp-stat-grid">
          <article class="erp-stat-card"><span>Total records</span><strong>${allRecords.length}</strong></article>
          <article class="erp-stat-card"><span>Active / progressing</span><strong>${activeCount}</strong></article>
          <article class="erp-stat-card"><span>Search results</span><strong>${records.length}</strong></article>
        </div>
        <div class="erp-card">
          <div class="erp-card-header">
            <div><h2>${escapeHTML(config.title)} register</h2><p>Search, create, update and track records.</p></div>
            <input class="erp-search" data-search placeholder="Search records..." value="${escapeHTML(query)}">
          </div>
          <div class="erp-table-wrap">
            <table class="erp-table">
              <thead><tr>${tableFields.map(field => `<th>${escapeHTML(field[1])}</th>`).join("")}<th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${records.length ? records.map(record => `
                  <tr>
                    ${tableFields.map(field => `<td>${escapeHTML(record[field[0]] || "—")}</td>`).join("")}
                    <td><span class="erp-status" data-status="${escapeHTML(record.status || "Recorded")}">${escapeHTML(record.status || "Recorded")}</span></td>
                    <td class="erp-row-actions">${can("edit") ? `<button class="erp-btn erp-btn-small" data-edit="${escapeHTML(record.id)}">Edit</button>` : "—"}</td>
                  </tr>
                `).join("") : `<tr><td colspan="7" class="erp-empty">No records found.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;

    root.querySelector("[data-search]")?.addEventListener("input", event => {
      query = event.target.value;
      const cursor = event.target.selectionStart;
      render();
      const search = root.querySelector("[data-search]");
      search?.focus();
      search?.setSelectionRange(cursor, cursor);
    });

    root.querySelector("[data-add]")?.addEventListener("click", () => openForm());
    root.querySelector("[data-export]")?.addEventListener("click", () => exportRecords(area));
    root.querySelectorAll("[data-edit]").forEach(button => {
      button.addEventListener("click", () => {
        const record = allRecords.find(item => item.id === button.dataset.edit);
        if (record) openForm(record);
      });
    });
  }

  function openForm(record = null) {
    if (!can(record ? "edit" : "create")) return;

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `
      <section class="erp-modal" role="dialog" aria-modal="true" aria-labelledby="crm-form-title">
        <div class="erp-modal-head">
          <h2 id="crm-form-title">${record ? "Edit" : "Add"} ${escapeHTML(config.title)} record</h2>
          <button type="button" data-close aria-label="Close">×</button>
        </div>
        <form data-form>
          <div class="erp-form-grid">${config.fields.map(field =>
            renderField(field, record?.[field[0]] ?? "")
          ).join("")}</div>
          <div class="erp-modal-actions">
            <button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button>
            <button type="submit" class="erp-btn erp-btn-primary">Save record</button>
          </div>
        </form>
      </section>
    `;
    root.appendChild(modal);

    modal.querySelectorAll("[data-close]").forEach(button => {
      button.addEventListener("click", () => modal.remove());
    });
    modal.querySelector("[data-form]").addEventListener("submit", event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(event.currentTarget));
      const records = readRecords(area);

      if (record) {
        const index = records.findIndex(item => item.id === record.id);
        if (index < 0) return;
        records[index] = { ...records[index], ...values, updatedAt: new Date().toISOString() };
      } else {
        records.unshift({ id: createId(), ...values, createdAt: new Date().toISOString() });
      }

      writeRecords(area, records);
      modal.remove();
      modal = null;
      render();
    });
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

export const initLeadsModule = (root, role, user) =>
  initCRMModule(root, role, user, "leads");
export const initLeadPipelineModule = (root, role, user) =>
  initCRMModule(root, role, user, "lead-pipeline");
export const initCustomersModule = (root, role, user) =>
  initCRMModule(root, role, user, "customers");
export const initSellerIntakeModule = (root, role, user) =>
  initCRMModule(root, role, user, "seller-intake");
export const initSiteVisitsModule = (root, role, user) =>
  initCRMModule(root, role, user, "visits");
