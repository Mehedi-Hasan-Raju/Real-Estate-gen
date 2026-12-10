/* =========================================================
   SALES — INSTALLMENT PLANS (sales/installments.js)
   Generates Down Payment, Quarterly & Milestone schedules.
========================================================= */
import { permissions } from "../assets/js/core/permissions.js";
import { routeUrl } from "../assets/js/core/routes.js";
import { createInstallmentReceivable } from "../finance/accounting.js";
import {
  downloadCSV,
  esc,
  formatDate,
  getProjectMilestones,
  initSharedFinance,
  makeId,
  money,
  readCollection,
  salesAudit,
  todayISO,
  writeCollection
} from "./sales-shared.js";

export function initSalesInstallmentsModule(root, roleId = "sales", user = {}) {
  initSharedFinance();
  if (!permissions.can(roleId, "sales-installments", "view")) {
    root.innerHTML = `<section class="erp-module"><div class="erp-card"><h2>Access Denied</h2><p>You do not have permission to view Installment Plans.</p></div></section>`;
    return { destroy() {}, refresh() {} };
  }

  const params = new URLSearchParams(window.location.search);
  let query = "";
  let filterStatus = "";
  let filterBookingRef = params.get("booking") || "";
  let modal = null;
  const can = action => permissions.can(roleId, "sales-installments", action);

  function openGenerateInstallmentsModal(preBookingRef = "") {
    if (!can("create")) return;
    const bookings = readCollection("sales-bookings").filter(b => b.status !== "Cancelled");
    if (!bookings.length) { alert("Create a booking before generating an installment schedule."); return; }
    const defBk = bookings.find(b => b.bookingRef === preBookingRef) || bookings[0];

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" style="max-width:660px">
      <div class="erp-modal-head"><h2>Generate Installment Plan Schedule</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-gen-form><div class="erp-form-grid">
        <label class="erp-field" style="grid-column:1/-1"><span>Select Booking *</span><select name="bookingRef" required>
          ${bookings.map(b => `<option value="${esc(b.bookingRef)}" ${b.bookingRef === defBk.bookingRef ? "selected" : ""}>${esc(b.bookingRef)} — ${esc(b.customer)} (${esc(b.project)} · ${esc(b.unit)} · ${money(b.price)})</option>`).join("")}
        </select></label>
        <label class="erp-field"><span>Schedule Template *</span><select name="template" required>
          <option value="quarterly">Down Payment + Quarterly Installments</option>
          <option value="milestone">Phase 6 Project Milestones-Based</option>
        </select></label>
        <label class="erp-field"><span>Down Payment (%)</span><input type="number" min="0" max="100" name="downPct" value="20"></label>
        <label class="erp-field"><span>Quarterly Count (if Quarterly)</span><input type="number" min="1" max="24" name="quarters" value="4"></label>
        <label class="erp-field"><span>First Due Date *</span><input type="date" name="startDate" required value="${todayISO()}"></label>
      </div>
      <div class="sales-summary-box" data-gen-preview></div>
      <div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Generate &amp; Post Schedule to AR</button></div></form>
    </section>`;
    root.appendChild(modal);

    const form = modal.querySelector("[data-gen-form]");
    const updatePreview = () => {
      const bk = bookings.find(b => b.bookingRef === form.bookingRef.value);
      const price = Number(bk?.price || 0);
      const downPct = Number(form.downPct.value || 0);
      const downAmt = Math.round((price * downPct) / 100);
      const remAmt = Math.max(0, price - downAmt);
      const msCount = form.template.value === "milestone"
        ? getProjectMilestones(bk?.project).length
        : Math.max(1, Number(form.quarters.value || 4));
      form.querySelector("[data-gen-preview]").innerHTML = `
        <div><span>Total Agreed Price</span><strong>${money(price)}</strong></div>
        <div><span>Down Payment (${downPct}%)</span><strong>${money(downAmt)}</strong></div>
        <div><span>Remaining (${msCount} slices)</span><strong>${money(Math.round(remAmt / Math.max(1, msCount)))} each</strong></div>`;
    };
    form.bookingRef.addEventListener("change", updatePreview);
    form.template.addEventListener("change", updatePreview);
    form.downPct.addEventListener("input", updatePreview);
    form.quarters.addEventListener("input", updatePreview);
    updatePreview();

    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      const bk = bookings.find(b => b.bookingRef === fd.bookingRef);
      if (!bk) return;

      const price = Number(bk.price || 0);
      const downPct = Number(fd.downPct || 0);
      const downAmt = Math.round((price * downPct) / 100);
      const remaining = Math.max(0, price - downAmt);

      const newItems = [];
      const baseDate = new Date(`${fd.startDate}T00:00:00`);
      const addSlice = (label, dueDate, amount, trigger, status = "Scheduled") => {
        if (amount <= 0) return;
        newItems.push({
          id: makeId("INS"),
          installmentRef: `INS-${bk.bookingRef.replace(/[^A-Z0-9]/gi, "")}-${newItems.length + 1}`,
          bookingRef: bk.bookingRef,
          customer: bk.customer,
          project: bk.project,
          unit: bk.unit,
          installment: label,
          dueDate,
          amount,
          trigger,
          status
        });
      };

      if (downAmt > 0) addSlice("Down Payment", fd.startDate, downAmt, "Down Payment", "Due");

      if (fd.template === "milestone") {
        const msList = getProjectMilestones(bk.project);
        const each = Math.floor(remaining / msList.length);
        msList.forEach((m, i) => {
          const amt = i === msList.length - 1 ? remaining - each * (msList.length - 1) : each;
          addSlice(m.milestone || `Milestone #${i + 1}`, m.plannedDate || fd.startDate, amt, "Milestone", m.status === "Completed" ? "Due" : "Scheduled");
        });
      } else {
        const qCount = Math.max(1, Number(fd.quarters || 4));
        const each = Math.floor(remaining / qCount);
        for (let i = 0; i < qCount; i++) {
          const d = new Date(baseDate);
          d.setMonth(d.getMonth() + (i + 1) * 3);
          const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          const amt = i === qCount - 1 ? remaining - each * (qCount - 1) : each;
          addSlice(`Quarterly Installment #${i + 1}`, iso, amt, "Quarterly", "Scheduled");
        }
      }

      let arWarnings = 0;
      newItems.forEach(item => {
        try {
          createInstallmentReceivable({
            installmentRef: item.installmentRef,
            bookingRef: item.bookingRef,
            customer: item.customer,
            project: item.project,
            unit: item.unit,
            revenueEvent: /handover/i.test(item.installment) ? "Handover" : "Installment",
            dueDate: item.dueDate,
            amount: item.amount,
            description: `${item.installment} (${item.trigger})`
          });
        } catch {
          arWarnings += 1;
        }
      });

      const all = readCollection("sales-installments");
      writeCollection("sales-installments", [...newItems, ...all]);
      salesAudit(user, roleId, "generate", "sales_installments", { id: bk.bookingRef }, `Generated ${newItems.length} installment(s) for ${bk.bookingRef}.`);
      modal.remove();
      render();
      if (arWarnings) {
        alert(`Generated ${newItems.length} installment rows. Note: Ensure an Active Revenue Recognition Policy covers all future due dates to post future AR journals.`);
      }
    });
  }

  function render() {
    const bookings = readCollection("sales-bookings");
    const installments = readCollection("sales-installments");
    const today = todayISO();
    const normalized = installments.map(i => ({
      ...i,
      displayStatus: i.status !== "Paid" && i.dueDate && i.dueDate < today ? "Overdue" : i.status
    }));
    const filtered = normalized.filter(i =>
      JSON.stringify(i).toLowerCase().includes(query.toLowerCase()) &&
      (!filterStatus || i.displayStatus === filterStatus) &&
      (!filterBookingRef || i.bookingRef === filterBookingRef)
    );

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div>
          <span class="erp-section-eyebrow">SALES · INSTALLMENTS</span>
          <h1>Installment Plans</h1>
          <p>Generate Down Payment, Quarterly &amp; Project Milestone-based payment schedules per booking.</p>
        </div>
        <div class="erp-module-actions">
          ${can("export") ? '<button type="button" class="erp-btn erp-btn-secondary" data-export>Export CSV</button>' : ""}
          ${can("create") ? '<button type="button" class="erp-btn erp-btn-primary" data-gen-inst>+ Generate Schedule</button>' : ""}
        </div>
      </div>

      <div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Scheduled Slices</span><strong>${normalized.length}</strong></article>
        <article class="erp-stat-card"><span>Paid Installments</span><strong>${normalized.filter(i => i.status === "Paid").length}</strong></article>
        <article class="erp-stat-card"><span>Due / Overdue</span><strong>${normalized.filter(i => ["Due", "Overdue"].includes(i.displayStatus)).length}</strong></article>
        <article class="erp-stat-card"><span>Total Scheduled Value</span><strong>${money(normalized.reduce((s, i) => s + Number(i.amount || 0), 0))}</strong></article>
      </div>

      <div class="erp-card">
        <div class="erp-card-header">
          <div><h2>Installment Schedule Register</h2><p>Milestone-based plans read live dates from Project Milestones.</p></div>
          <div class="sales-filter-bar">
            <select class="sales-select" data-f-booking><option value="">All Bookings</option>${bookings.map(b => `<option value="${esc(b.bookingRef)}" ${filterBookingRef === b.bookingRef ? "selected" : ""}>${esc(b.bookingRef)} (${esc(b.customer)})</option>`).join("")}</select>
            <select class="sales-select" data-f-status><option value="">All Statuses</option>${["Scheduled", "Due", "Overdue", "Paid"].map(s => `<option ${filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}</select>
            <input class="erp-search" data-search placeholder="Search installment..." value="${esc(query)}">
          </div>
        </div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Booking Ref</th><th>Customer</th><th>Installment &amp; Basis</th><th>Due Date</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          ${filtered.length ? filtered.map(i => `<tr>
            <td><strong>${esc(i.bookingRef)}</strong><br><small style="color:var(--muted)">${esc(i.project)} · ${esc(i.unit)}</small></td>
            <td>${esc(i.customer)}</td>
            <td><strong>${esc(i.installment)}</strong><br><small style="color:var(--muted)">${esc(i.trigger)}</small></td>
            <td>${formatDate(i.dueDate)}</td>
            <td><strong>${money(i.amount)}</strong></td>
            <td><span class="erp-status">${esc(i.displayStatus)}</span></td>
            <td class="erp-row-actions">
              ${i.status !== "Paid" && permissions.can(roleId, "sales-receipts", "create") ? `<a class="erp-btn erp-btn-small" href="${esc(routeUrl("sales-receipts"))}?booking=${encodeURIComponent(i.bookingRef)}&installment=${encodeURIComponent(i.id)}">Collect Receipt →</a>` : `<small>Paid ${i.paidDate ? formatDate(i.paidDate) : ""}</small>`}
            </td>
          </tr>`).join("") : '<tr><td colspan="7" class="erp-empty">No installments found. Click "+ Generate Schedule" to create a payment plan.</td></tr>'}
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
    root.querySelector("[data-f-booking]")?.addEventListener("change", e => { filterBookingRef = e.target.value; render(); });
    root.querySelector("[data-gen-inst]")?.addEventListener("click", () => openGenerateInstallmentsModal(filterBookingRef));
    root.querySelector("[data-export]")?.addEventListener("click", () => {
      if (!installments.length) return;
      const keys = ["installmentRef", "bookingRef", "customer", "project", "unit", "installment", "dueDate", "amount", "trigger", "status"];
      downloadCSV(`sales-installments-${todayISO()}.csv`, keys, installments.map(r => keys.map(k => r[k])));
    });
  }

  render();
  if (params.get("generate") === "1" && filterBookingRef) {
    openGenerateInstallmentsModal(filterBookingRef);
  }
  return { destroy() { modal?.remove(); root.innerHTML = ""; }, refresh: render };
}
