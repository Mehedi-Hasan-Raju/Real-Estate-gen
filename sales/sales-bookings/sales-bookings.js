/* =========================================================
   SALES — BOOKINGS (sales/sales-bookings/sales-bookings.js)
   Manages reservations, unit locks, CRM customers & Finance AR booking post.
========================================================= */
import { permissions } from "../../assets/js/core/permissions.js";
import { routeUrl } from "../../assets/js/core/routes.js";
import { createBooking } from "../../finance/accounting.js";
import {
  bookingFinancialSummary,
  downloadCSV,
  ensureCRMCustomer,
  esc,
  formatDate,
  getCRMCustomerContacts,
  getProjects,
  getSalesAgents,
  initSharedFinance,
  makeId,
  money,
  readCollection,
  salesAudit,
  salesNotify,
  syncUnitStatusFromBookings,
  todayISO,
  writeCollection
} from "../sales-shared.js";

export function initSalesBookingsModule(root, roleId = "sales", user = {}) {
  initSharedFinance();
  if (!permissions.can(roleId, "sales-bookings", "view")) {
    root.innerHTML = `<section class="erp-module"><div class="erp-card"><h2>Access Denied</h2><p>You do not have permission to view Sales &amp; Bookings.</p></div></section>`;
    return { destroy() {}, refresh() {} };
  }

  readCollection("sales-bookings")
    .filter(b => ["Booked", "Confirmed"].includes(b.status))
    .forEach(b => { try { createBooking(b); } catch {} });
  syncUnitStatusFromBookings();

  let query = "";
  let filterStatus = "";
  let modal = null;
  const can = action => permissions.can(roleId, "sales-bookings", action);

  function openBookingModal(record = null, prefillUnit = null) {
    if (!can(record ? "edit" : "create")) return;
    const customers = getCRMCustomerContacts();
    const projects = getProjects();
    const allUnits = syncUnitStatusFromBookings();
    const pricing = readCollection("sales-pricing").filter(p => ["Approved", "Not Required"].includes(p.approval));
    const agents = getSalesAgents();

    const defProject = record?.project || prefillUnit?.project || projects[0];
    const defUnit = record?.unit || prefillUnit?.unit || "";
    const defArea = record?.area || prefillUnit?.area || 1450;
    const defPrice = record?.price || prefillUnit?.basePrice || 12500000;

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" style="max-width:720px">
      <div class="erp-modal-head"><h2>${record ? `Edit Booking — ${esc(record.bookingRef)}` : "New Unit Booking / Reservation"}</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-bk-form><div class="erp-form-grid">
        <label class="erp-field"><span>Booking Ref *</span><input name="bookingRef" required value="${esc(record?.bookingRef || `BK-${Date.now().toString().slice(-5)}`)}"></label>
        <label class="erp-field"><span>Customer (CRM Synced) *</span><input name="customer" list="dl-bk-cust" required value="${esc(record?.customer || "")}" placeholder="Select or type customer name">
          <datalist id="dl-bk-cust">${customers.map(c => `<option value="${esc(c.name)}">`).join("")}</datalist>
        </label>
        <label class="erp-field"><span>Phone *</span><input name="phone" type="tel" required value="${esc(record?.phone || "")}"></label>
        <label class="erp-field"><span>Email</span><input name="email" type="email" value="${esc(record?.email || "")}"></label>
        <label class="erp-field"><span>Project *</span><select name="project" required>
          ${projects.map(p => `<option ${defProject === p ? "selected" : ""}>${esc(p)}</option>`).join("")}
        </select></label>
        <label class="erp-field"><span>Unit / Apartment *</span><select name="unit" required>
          <option value="">Select unit...</option>
          ${allUnits.filter(u => u.status === "Available" || (record && u.unit === record.unit && u.project === record.project) || (prefillUnit && u.id === prefillUnit.id))
            .map(u => `<option value="${esc(u.unit)}" data-proj="${esc(u.project)}" data-area="${u.area}" data-price="${u.basePrice}" ${(defUnit === u.unit && defProject === u.project) ? "selected" : ""}>${esc(u.project)} · ${esc(u.unit)} (${u.area} sqft · ${money(u.basePrice)})</option>`).join("")}
        </select></label>
        <label class="erp-field"><span>Area (sq ft)</span><input type="number" name="area" value="${esc(defArea)}"></label>
        <label class="erp-field"><span>Agreed Price (BDT) *</span><input type="number" min="1" name="price" required value="${esc(defPrice)}"></label>
        <label class="erp-field"><span>Booking Money (BDT)</span><input type="number" min="0" name="bookingMoney" value="${esc(record?.bookingMoney ?? Math.round(defPrice * 0.1))}"></label>
        <label class="erp-field"><span>Sales Executive *</span><input name="salesPerson" list="dl-bk-agent" required value="${esc(record?.salesPerson || user?.name || agents[0])}">
          <datalist id="dl-bk-agent">${agents.map(a => `<option value="${esc(a)}">`).join("")}</datalist>
        </label>
        <label class="erp-field"><span>Booking Date *</span><input type="date" name="bookingDate" required value="${esc(record?.bookingDate || todayISO())}"></label>
        <label class="erp-field"><span>Reservation Expiry Date</span><input type="date" name="expiryDate" value="${esc(record?.expiryDate || "")}"></label>
        <label class="erp-field"><span>Status *</span><select name="status">
          ${["Reserved", "Booked", "Agreement Pending", "Confirmed", "Cancelled"].map(s => `<option ${(record?.status || "Booked") === s ? "selected" : ""}>${s}</option>`).join("")}
        </select></label>
        <label class="erp-field"><span>Apply Approved Price Plan</span><select name="pricePlan">
          <option value="">Base Unit Price</option>
          ${pricing.map(p => `<option value="${esc(p.id)}" data-net="${Math.max(0, Number(p.basePrice) - Number(p.discount || 0))}">${esc(p.plan)} (${esc(p.project)} · -${money(p.discount)})</option>`).join("")}
        </select></label>
      </div>
      <div class="sales-banner" style="margin-top:12px">Saving as <strong>Reserved</strong> locks the unit; saving as <strong>Booked / Confirmed</strong> locks the unit, registers the CRM Customer, and posts the booking receivable &amp; revenue entry to Finance Accounting.</div>
      <div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Save Booking</button></div></form>
    </section>`;
    root.appendChild(modal);

    const form = modal.querySelector("[data-bk-form]");
    form.customer.addEventListener("input", () => {
      const match = customers.find(c => c.name.toLowerCase() === form.customer.value.trim().toLowerCase());
      if (match) {
        if (match.phone) form.phone.value = match.phone;
        if (match.email) form.email.value = match.email;
      }
    });
    form.unit.addEventListener("change", () => {
      const opt = form.unit.selectedOptions[0];
      if (!opt) return;
      if (opt.dataset.proj) form.project.value = opt.dataset.proj;
      if (opt.dataset.area) form.area.value = opt.dataset.area;
      if (opt.dataset.price) {
        form.price.value = opt.dataset.price;
        form.bookingMoney.value = Math.round(Number(opt.dataset.price) * 0.1);
      }
    });
    form.pricePlan.addEventListener("change", () => {
      const net = form.pricePlan.selectedOptions[0]?.dataset.net;
      if (net) {
        form.price.value = net;
        form.bookingMoney.value = Math.round(Number(net) * 0.1);
      }
    });

    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      try {
        if (record && ["Booked", "Confirmed"].includes(record.status) && !["Booked", "Confirmed"].includes(fd.status)) {
          throw new Error("Reverse the booking's Finance AR/journal entries in Accounting before moving a booked sale back or cancelling.");
        }
        const entry = {
          id: record?.id || makeId("BK"),
          bookingRef: fd.bookingRef.trim(),
          customer: fd.customer.trim(),
          phone: fd.phone.trim(),
          email: fd.email.trim(),
          project: fd.project,
          unit: fd.unit,
          area: Number(fd.area || 0),
          price: Number(fd.price || 0),
          bookingMoney: Number(fd.bookingMoney || 0),
          bookingDate: fd.bookingDate,
          expiryDate: fd.expiryDate,
          salesPerson: fd.salesPerson.trim(),
          status: fd.status,
          updatedAt: new Date().toISOString(),
          createdAt: record?.createdAt || new Date().toISOString()
        };

        if (["Booked", "Confirmed"].includes(entry.status)) {
          createBooking(entry);
        }
        ensureCRMCustomer(entry.customer, entry.phone, entry.email);

        const bookings = readCollection("sales-bookings");
        if (record) {
          const idx = bookings.findIndex(b => b.id === record.id);
          if (idx >= 0) bookings[idx] = entry;
        } else {
          bookings.unshift(entry);
        }
        writeCollection("sales-bookings", bookings);
        syncUnitStatusFromBookings();

        salesAudit(user, roleId, record ? "update" : "create", "sales_bookings", entry, `Booking ${entry.bookingRef} (${entry.status}) saved for ${entry.customer}.`);
        salesNotify({
          title: `Unit ${entry.status}: ${entry.bookingRef}`,
          message: `${entry.customer} — ${entry.project} ${entry.unit} (${money(entry.price)}).`,
          category: "task",
          role: "accounts",
          type: "success",
          module: "sales-bookings"
        });
        modal.remove();
        render();
      } catch (err) {
        alert(err.message || "Could not save booking.");
      }
    });
  }

  function render() {
    syncUnitStatusFromBookings();
    const bookings = readCollection("sales-bookings");
    const filtered = bookings.filter(b => JSON.stringify(b).toLowerCase().includes(query.toLowerCase()) && (!filterStatus || b.status === filterStatus));

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div>
          <span class="erp-section-eyebrow">SALES · BOOKINGS</span>
          <h1>Sales &amp; Bookings</h1>
          <p>Shared reservation &amp; booking ledger linked to Unit Inventory, CRM Customers, Installments &amp; Finance AR.</p>
        </div>
        <div class="erp-module-actions">
          ${can("export") ? '<button type="button" class="erp-btn erp-btn-secondary" data-export>Export CSV</button>' : ""}
          ${can("create") ? '<button type="button" class="erp-btn erp-btn-primary" data-add-booking>+ New Booking</button>' : ""}
        </div>
      </div>

      <div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Total Bookings</span><strong>${bookings.length}</strong></article>
        <article class="erp-stat-card"><span>Booked / Confirmed</span><strong>${bookings.filter(b => ["Booked", "Confirmed"].includes(b.status)).length}</strong></article>
        <article class="erp-stat-card"><span>Reserved (Locked)</span><strong>${bookings.filter(b => b.status === "Reserved").length}</strong></article>
        <article class="erp-stat-card"><span>Booked Value</span><strong>${money(bookings.filter(b => b.status !== "Cancelled").reduce((s, b) => s + Number(b.price || 0), 0))}</strong></article>
      </div>

      <div class="erp-card">
        <div class="erp-card-header">
          <div><h2>Bookings Register</h2><p>Each booking locks its unit and posts an Accounts Receivable entry when confirmed/booked.</p></div>
          <div class="sales-filter-bar">
            <select class="sales-select" data-f-status><option value="">All Statuses</option>${["Reserved", "Booked", "Agreement Pending", "Confirmed", "Cancelled"].map(s => `<option ${filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}</select>
            <input class="erp-search" data-search placeholder="Search booking, customer, unit..." value="${esc(query)}">
          </div>
        </div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Booking Ref</th><th>Customer</th><th>Project &amp; Unit</th><th>Agreed Price</th><th>Collected</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          ${filtered.length ? filtered.map(b => {
            const fin = bookingFinancialSummary(b.bookingRef);
            return `<tr>
              <td><strong>${esc(b.bookingRef)}</strong><br><small style="color:var(--muted)">${formatDate(b.bookingDate)}</small></td>
              <td><strong>${esc(b.customer)}</strong><br><small style="color:var(--muted)">${esc(b.phone)}</small></td>
              <td>${esc(b.project)} · <strong>${esc(b.unit)}</strong></td>
              <td>${money(b.price)}</td>
              <td><strong>${money(fin.collected)}</strong><br><small style="color:var(--muted)">Bal: ${money(fin.outstanding)}</small></td>
              <td><span class="erp-status">${esc(b.status)}</span></td>
              <td class="erp-row-actions">
                <a class="erp-btn erp-btn-small" href="${esc(routeUrl("sales-installments"))}?booking=${encodeURIComponent(b.bookingRef)}&generate=1">+ Installments</a>
                <a class="erp-btn erp-btn-small" href="${esc(routeUrl("sales-receipts"))}?booking=${encodeURIComponent(b.bookingRef)}">Collect →</a>
                ${can("edit") ? `<button class="erp-btn erp-btn-small" data-edit-booking="${esc(b.id)}">Edit</button>` : ""}
              </td>
            </tr>`;
          }).join("") : '<tr><td colspan="7" class="erp-empty">No bookings recorded yet.</td></tr>'}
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
    root.querySelector("[data-add-booking]")?.addEventListener("click", () => openBookingModal());
    root.querySelectorAll("[data-edit-booking]").forEach(b => b.addEventListener("click", () => openBookingModal(bookings.find(x => x.id === b.dataset.editBooking))));
    root.querySelector("[data-export]")?.addEventListener("click", () => {
      if (!bookings.length) return;
      const keys = ["bookingRef", "customer", "phone", "project", "unit", "area", "price", "bookingDate", "salesPerson", "status"];
      downloadCSV(`sales-bookings-${todayISO()}.csv`, keys, bookings.map(r => keys.map(k => r[k])));
    });
  }

  render();

  const bookUnitId = new URLSearchParams(window.location.search).get("bookUnit");
  if (bookUnitId) {
    const unit = readCollection("sales-units").find(u => u.id === bookUnitId);
    if (unit && unit.status === "Available") {
      openBookingModal(null, unit);
    }
  }

  return { destroy() { modal?.remove(); root.innerHTML = ""; }, refresh: render };
}
