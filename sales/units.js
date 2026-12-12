/* =========================================================
   SALES — UNIT INVENTORY (sales/units.js)
   Manages sellable units, availability, locks and booking launch.
========================================================= */
import { permissions } from "../assets/js/core/permissions.js";
import { routeUrl } from "../assets/js/core/routes.js";
import {
  downloadCSV,
  esc,
  getProjects,
  initSharedFinance,
  makeId,
  money,
  readCollection,
  salesAudit,
  syncUnitStatusFromBookings,
  todayISO,
  writeCollection
} from "./sales-shared.js";

export function initSalesUnitsModule(root, roleId = "sales", user = {}) {
  initSharedFinance();
  if (!permissions.can(roleId, "sales-units", "view")) {
    root.innerHTML = `<section class="erp-module"><div class="erp-card"><h2>Access Denied</h2><p>You do not have permission to view Unit Inventory.</p></div></section>`;
    return { destroy() {}, refresh() {} };
  }

  let query = "";
  let filterStatus = "";
  let filterProject = "";
  let modal = null;
  const can = action => permissions.can(roleId, "sales-units", action);

  function openUnitModal(record = null) {
    if (!can(record ? "edit" : "create")) return;
    const projects = getProjects();
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true">
      <div class="erp-modal-head"><h2>${record ? "Edit" : "Add"} Sellable Unit</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-unit-form><div class="erp-form-grid">
        <label class="erp-field"><span>Project *</span><select name="project" required>
          ${projects.map(p => `<option ${record?.project === p ? "selected" : ""}>${esc(p)}</option>`).join("")}
        </select></label>
        <label class="erp-field"><span>Tower / Building</span><input name="tower" value="${esc(record?.tower || "Tower A")}"></label>
        <label class="erp-field"><span>Floor</span><input name="floor" value="${esc(record?.floor || "")}"></label>
        <label class="erp-field"><span>Unit / Apartment No *</span><input name="unit" required value="${esc(record?.unit || "")}" placeholder="e.g. A-7B"></label>
        <label class="erp-field"><span>Size (sq ft) *</span><input type="number" min="1" name="area" required value="${esc(record?.area || 1450)}"></label>
        <label class="erp-field"><span>Facing</span><select name="facing">${["South", "North", "East", "West", "South-East", "North-East"].map(f => `<option ${record?.facing === f ? "selected" : ""}>${f}</option>`).join("")}</select></label>
        <label class="erp-field"><span>Base Price (BDT) *</span><input type="number" min="1" name="basePrice" required value="${esc(record?.basePrice || 12500000)}"></label>
        <label class="erp-field"><span>Unit Status</span><select name="status">${["Available", "Locked", "Booked", "Sold", "Handed Over"].map(s => `<option ${record?.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Save Unit</button></div></form>
    </section>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-unit-form]").addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(event.currentTarget));
      const rows = readCollection("sales-units");
      const data = {
        ...fd,
        area: Number(fd.area || 0),
        basePrice: Number(fd.basePrice || 0),
        manualLock: fd.status === "Locked" && !record?.bookingRef
      };
      if (record) {
        const idx = rows.findIndex(r => r.id === record.id);
        if (idx >= 0) rows[idx] = { ...rows[idx], ...data, updatedAt: new Date().toISOString() };
        salesAudit(user, roleId, "update", "sales_units", rows[idx], `Updated unit ${data.project} ${data.unit}.`);
      } else {
        const created = { id: makeId("UNIT"), ...data, bookingRef: "", createdAt: new Date().toISOString() };
        rows.unshift(created);
        salesAudit(user, roleId, "create", "sales_units", created, `Created sellable unit ${data.project} ${data.unit}.`);
      }
      writeCollection("sales-units", rows);
      modal.remove();
      render();
    });
  }

  function render() {
    const units = syncUnitStatusFromBookings();
    const filtered = units.filter(u =>
      JSON.stringify(u).toLowerCase().includes(query.toLowerCase()) &&
      (!filterStatus || u.status === filterStatus) &&
      (!filterProject || u.project === filterProject)
    );

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div>
          <span class="erp-section-eyebrow">SALES · INVENTORY</span>
          <h1>Unit Inventory</h1>
          <p>Manage sellable apartments &amp; plots, availability, base prices and reservation locks.</p>
        </div>
        <div class="erp-module-actions">
          ${can("export") ? '<button type="button" class="erp-btn erp-btn-secondary" data-export>Export CSV</button>' : ""}
          ${can("create") ? '<button type="button" class="erp-btn erp-btn-primary" data-add-unit>+ Add Unit</button>' : ""}
        </div>
      </div>

      <div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Total Units</span><strong>${units.length}</strong></article>
        <article class="erp-stat-card"><span>Available</span><strong>${units.filter(u => u.status === "Available").length}</strong></article>
        <article class="erp-stat-card"><span>Locked / Booked</span><strong>${units.filter(u => ["Locked", "Booked", "Sold"].includes(u.status)).length}</strong></article>
        <article class="erp-stat-card"><span>Handed Over</span><strong>${units.filter(u => u.status === "Handed Over").length}</strong></article>
      </div>

      <div class="erp-card">
        <div class="erp-card-header">
          <div><h2>Sellable Unit Directory</h2><p>Units lock automatically on reservation/booking and release on cancellation.</p></div>
          <div class="sales-filter-bar">
            <select class="sales-select" data-f-project><option value="">All Projects</option>${getProjects().map(p => `<option ${filterProject === p ? "selected" : ""}>${esc(p)}</option>`).join("")}</select>
            <select class="sales-select" data-f-status><option value="">All Statuses</option>${["Available", "Locked", "Booked", "Sold", "Handed Over"].map(s => `<option ${filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}</select>
            <input class="erp-search" data-search placeholder="Search unit, tower..." value="${esc(query)}">
          </div>
        </div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Project &amp; Tower</th><th>Unit</th><th>Area &amp; Facing</th><th>Base Price</th><th>Booking Ref</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          ${filtered.length ? filtered.map(u => `<tr>
            <td><strong>${esc(u.project)}</strong><br><small style="color:var(--muted)">${esc(u.tower || "—")} · Floor ${esc(u.floor || "—")}</small></td>
            <td><strong>${esc(u.unit)}</strong></td>
            <td>${esc(u.area)} sq ft · ${esc(u.facing || "—")}</td>
            <td>${money(u.basePrice)}</td>
            <td>${u.bookingRef ? `<strong>${esc(u.bookingRef)}</strong>` : "—"}</td>
            <td><span class="erp-status">${esc(u.status)}</span></td>
            <td class="erp-row-actions">
              ${u.status === "Available" && permissions.can(roleId, "sales-bookings", "create") ? `<a class="erp-btn erp-btn-small" href="${esc(routeUrl("sales-bookings"))}?bookUnit=${encodeURIComponent(u.id)}">Book Unit →</a>` : ""}
              ${can("edit") ? `<button class="erp-btn erp-btn-small" data-edit-unit="${esc(u.id)}">Edit</button>` : ""}
            </td>
          </tr>`).join("") : '<tr><td colspan="7" class="erp-empty">No units match your filters.</td></tr>'}
        </tbody></table></div>
      </div>
    </section>`;

    root.querySelector("[data-search]")?.addEventListener("input", e => {
      query = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inp = root.querySelector("[data-search]");
      inp?.focus();
      inp?.setSelectionRange(pos, pos);
    });
    root.querySelector("[data-f-status]")?.addEventListener("change", e => { filterStatus = e.target.value; render(); });
    root.querySelector("[data-f-project]")?.addEventListener("change", e => { filterProject = e.target.value; render(); });
    root.querySelector("[data-add-unit]")?.addEventListener("click", () => openUnitModal());
    root.querySelectorAll("[data-edit-unit]").forEach(b => b.addEventListener("click", () => openUnitModal(units.find(u => u.id === b.dataset.editUnit))));
    root.querySelector("[data-export]")?.addEventListener("click", () => {
      if (!units.length) return;
      const keys = ["project", "tower", "floor", "unit", "area", "facing", "basePrice", "bookingRef", "status"];
      downloadCSV(`sales-units-${todayISO()}.csv`, keys, units.map(r => keys.map(k => r[k])));
    });
  }

  render();
  return { destroy() { modal?.remove(); root.innerHTML = ""; }, refresh: render };
}
