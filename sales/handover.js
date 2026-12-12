/* =========================================================
   SALES — HANDOVER CHECKLIST (sales/handover.js)
   Enforces financial clearance, inspection, snags & certificate.
========================================================= */
import { permissions } from "../assets/js/core/permissions.js";
import { recognizeRevenue } from "../finance/accounting.js";
import {
  bookingFinancialSummary,
  downloadCSV,
  esc,
  initSharedFinance,
  makeId,
  money,
  readCollection,
  salesAudit,
  salesNotify,
  todayISO,
  writeCollection
} from "./sales-shared.js";

export function initSalesHandoverModule(root, roleId = "sales", user = {}) {
  initSharedFinance();
  if (!permissions.can(roleId, "sales-handover", "view")) {
    root.innerHTML = `<section class="erp-module"><div class="erp-card"><h2>Access Denied</h2><p>You do not have permission to view Handover Checklist.</p></div></section>`;
    return { destroy() {}, refresh() {} };
  }

  let query = "";
  let filterStatus = "";
  let modal = null;
  const can = action => permissions.can(roleId, "sales-handover", action);

  function openHandoverModal(record = null) {
    if (!can(record ? "edit" : "create")) return;
    const bookings = readCollection("sales-bookings").filter(b => b.status !== "Cancelled");
    const defBk = record
      ? bookings.find(b => b.bookingRef === record.bookingRef) || { bookingRef: record.bookingRef, customer: record.customer, project: record.project, unit: record.unit }
      : bookings[0];
    const snags = Array.isArray(record?.snagItems) ? [...record.snagItems] : [];

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" style="max-width:720px">
      <div class="erp-modal-head"><h2>${record ? `Handover Checklist — ${esc(record.bookingRef)}` : "New Unit Handover Checklist"}</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-ho-form><div class="erp-form-grid">
        <label class="erp-field" style="grid-column:1/-1"><span>Booking *</span><select name="bookingRef" required ${record ? "disabled" : ""}>
          ${bookings.map(b => `<option value="${esc(b.bookingRef)}" ${defBk?.bookingRef === b.bookingRef ? "selected" : ""}>${esc(b.bookingRef)} — ${esc(b.customer)} (${esc(b.project)} · ${esc(b.unit)})</option>`).join("")}
        </select></label>
        <label class="erp-field"><span>Inspection Status</span><select name="inspection">${["Pending", "Passed", "Needs Work"].map(s => `<option ${(record?.inspection || "Pending") === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
        <label class="erp-field"><span>Completion Certificate</span><select name="certificate">${["Pending", "Attached to Vault", "Verified"].map(s => `<option ${(record?.certificate || "Pending") === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
      </div>
      <div class="sales-summary-box" data-ho-fin></div>
      <div style="margin-top:12px">
        <strong style="font-size:13px">Snag List Items (<span data-snag-count>${snags.length}</span>)</strong>
        <div class="sales-snag-list" data-snag-container></div>
        <div style="display:flex;gap:8px;margin-top:8px">
          <input type="text" data-snag-input placeholder="Add snag item (e.g. Balcony railing paint)..." style="flex:1;padding:8px 10px;border:1px solid var(--border)">
          <button type="button" class="erp-btn erp-btn-secondary" data-add-snag>+ Add Snag</button>
        </div>
      </div>
      <div class="erp-modal-actions" style="margin-top:16px">
        <button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button>
        <button type="submit" class="erp-btn erp-btn-primary">Save Checklist</button>
      </div></form>
    </section>`;
    root.appendChild(modal);

    const form = modal.querySelector("[data-ho-form]");
    const renderFinBox = () => {
      const ref = record ? record.bookingRef : form.bookingRef.value;
      const fin = bookingFinancialSummary(ref);
      const paidCnt = fin.installments.filter(i => i.status === "Paid").length;
      form.querySelector("[data-ho-fin]").innerHTML = `
        <div><span>Installments Paid</span><strong>${paidCnt} / ${fin.installments.length}</strong></div>
        <div><span>Outstanding Balance</span><strong>${money(fin.outstanding)}</strong></div>
        <div><span>Financial Gate</span><strong><span class="sales-gate-badge ${fin.allPaid ? "sales-gate-pass" : "sales-gate-wait"}">${fin.allPaid ? "Cleared" : "Installments Pending"}</span></strong></div>`;
    };
    const renderSnags = () => {
      form.querySelector("[data-snag-count]").textContent = snags.length;
      form.querySelector("[data-snag-container]").innerHTML = snags.length
        ? snags.map((s, idx) => `
          <div class="sales-snag-row">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
              <input type="checkbox" data-toggle-snag="${idx}" ${s.done ? "checked" : ""}>
              <span style="${s.done ? "text-decoration:line-through;color:var(--muted)" : ""}">${esc(s.text)}</span>
            </label>
            <button type="button" class="erp-btn erp-btn-small" data-del-snag="${idx}">Remove</button>
          </div>`).join("")
        : '<div style="font-size:12px;color:var(--muted);padding:4px 0">No open snag issues recorded.</div>';
      form.querySelectorAll("[data-toggle-snag]").forEach(cb => cb.addEventListener("change", () => {
        snags[Number(cb.dataset.toggleSnag)].done = cb.checked;
        renderSnags();
      }));
      form.querySelectorAll("[data-del-snag]").forEach(b => b.addEventListener("click", () => {
        snags.splice(Number(b.dataset.delSnag), 1);
        renderSnags();
      }));
    };

    form.bookingRef.addEventListener("change", renderFinBox);
    form.querySelector("[data-add-snag]").addEventListener("click", () => {
      const inp = form.querySelector("[data-snag-input]");
      const txt = inp.value.trim();
      if (!txt) return;
      snags.push({ text: txt, done: false });
      inp.value = "";
      renderSnags();
    });
    renderFinBox();
    renderSnags();

    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const ref = record ? record.bookingRef : form.bookingRef.value;
      const bk = bookings.find(b => b.bookingRef === ref) || defBk;
      const fin = bookingFinancialSummary(ref);
      const inspection = form.inspection.value;
      const certificate = form.certificate.value;
      const snagList = !snags.length ? "None" : snags.every(s => s.done) ? "Resolved" : "Open";
      const ready = fin.allPaid && inspection === "Passed" && certificate === "Verified" && snagList !== "Open";

      const rows = readCollection("sales-handover");
      const entry = {
        id: record?.id || makeId("HO"),
        bookingRef: ref,
        customer: bk.customer,
        project: bk.project,
        unit: bk.unit,
        inspection,
        snagItems: snags,
        snagList,
        certificate,
        approval: record?.approval || "Pending",
        status: record?.status === "Handed Over" ? "Handed Over" : ready ? (record?.approval === "Approved" ? "Approved" : "Ready for Approval") : "Not Ready",
        createdAt: record?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      if (record) {
        const idx = rows.findIndex(r => r.id === record.id);
        if (idx >= 0) rows[idx] = entry;
      } else {
        rows.unshift(entry);
      }
      writeCollection("sales-handover", rows);
      salesAudit(user, roleId, record ? "update" : "create", "sales_handover", entry, `Updated handover checklist for ${ref}.`);
      if (entry.status === "Ready for Approval") {
        salesNotify({
          title: "Handover Approval Requested",
          message: `${entry.bookingRef} (${entry.project} ${entry.unit}) passed inspection & financial checks.`,
          category: "approval",
          role: "management",
          type: "info",
          module: "sales-handover"
        });
      }
      modal.remove();
      render();
    });
  }

  function render() {
    const handovers = readCollection("sales-handover");
    const filtered = handovers.filter(h => JSON.stringify(h).toLowerCase().includes(query.toLowerCase()) && (!filterStatus || h.status === filterStatus));

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div>
          <span class="erp-section-eyebrow">SALES · HANDOVER</span>
          <h1>Handover Checklist</h1>
          <p>Enforce paid installments, passed inspection, resolved snags &amp; completion certificate before unit handover.</p>
        </div>
        <div class="erp-module-actions">
          ${can("export") ? '<button type="button" class="erp-btn erp-btn-secondary" data-export>Export CSV</button>' : ""}
          ${can("create") ? '<button type="button" class="erp-btn erp-btn-primary" data-add-ho>+ New Checklist</button>' : ""}
        </div>
      </div>

      <div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Handovers Tracked</span><strong>${handovers.length}</strong></article>
        <article class="erp-stat-card"><span>Ready for Approval</span><strong>${handovers.filter(h => h.status === "Ready for Approval").length}</strong></article>
        <article class="erp-stat-card"><span>Approved</span><strong>${handovers.filter(h => h.status === "Approved").length}</strong></article>
        <article class="erp-stat-card"><span>Handed Over</span><strong>${handovers.filter(h => h.status === "Handed Over").length}</strong></article>
      </div>

      <div class="erp-card">
        <div class="erp-card-header">
          <div><h2>Handover Gate &amp; Inspection Register</h2><p>A unit can only be Handed Over after 100% installment collection, Inspection Passed, Snags Resolved, Certificate Verified, and Approval.</p></div>
          <div class="sales-filter-bar">
            <select class="sales-select" data-f-status><option value="">All Statuses</option>${["Not Ready", "Ready for Approval", "Approved", "Handed Over"].map(s => `<option ${filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}</select>
            <input class="erp-search" data-search placeholder="Search booking, unit..." value="${esc(query)}">
          </div>
        </div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Booking</th><th>Customer &amp; Unit</th><th>Installments</th><th>Inspection</th><th>Snags</th><th>Certificate</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          ${filtered.length ? filtered.map(h => {
            const fin = bookingFinancialSummary(h.bookingRef);
            const paidCnt = fin.installments.filter(i => i.status === "Paid").length;
            const ready = fin.allPaid && h.inspection === "Passed" && h.certificate === "Verified" && h.snagList !== "Open";
            return `<tr>
              <td><strong>${esc(h.bookingRef)}</strong></td>
              <td><strong>${esc(h.customer)}</strong><br><small style="color:var(--muted)">${esc(h.project)} · ${esc(h.unit)}</small></td>
              <td><span class="sales-gate-badge ${fin.allPaid ? "sales-gate-pass" : "sales-gate-wait"}">${paidCnt}/${fin.installments.length} Paid</span></td>
              <td>${esc(h.inspection)}</td>
              <td>${esc(h.snagList)}</td>
              <td>${esc(h.certificate)}</td>
              <td><span class="erp-status">${esc(h.status)}</span></td>
              <td class="erp-row-actions">
                ${can("approve") && h.approval !== "Approved" && h.status !== "Handed Over" ? `<button class="erp-btn erp-btn-small" data-approve-ho="${esc(h.id)}" ${ready ? "" : 'title="Complete all gates first"'}>Approve</button>` : ""}
                ${can("edit") && h.approval === "Approved" && h.status !== "Handed Over" ? `<button class="erp-btn erp-btn-small" data-complete-ho="${esc(h.id)}">Hand Over Unit</button>` : ""}
                ${can("edit") ? `<button class="erp-btn erp-btn-small" data-edit-ho="${esc(h.id)}">Checklist</button>` : ""}
              </td>
            </tr>`;
          }).join("") : '<tr><td colspan="8" class="erp-empty">No handover checklists created yet.</td></tr>'}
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
    root.querySelector("[data-add-ho]")?.addEventListener("click", () => openHandoverModal());
    root.querySelectorAll("[data-edit-ho]").forEach(b => b.addEventListener("click", () => openHandoverModal(handovers.find(x => x.id === b.dataset.editHo))));

    root.querySelectorAll("[data-approve-ho]").forEach(b => b.addEventListener("click", () => {
      const rows = readCollection("sales-handover");
      const h = rows.find(x => x.id === b.dataset.approveHo);
      if (!h) return;
      const fin = bookingFinancialSummary(h.bookingRef);
      if (!fin.allPaid) { alert("All installments must be Paid before Handover approval."); return; }
      if (h.inspection !== "Passed" || h.certificate !== "Verified" || h.snagList === "Open") {
        alert("Inspection must be Passed, Snags Resolved/None, and Completion Certificate Verified before approval.");
        return;
      }
      h.approval = "Approved";
      h.status = "Approved";
      h.approvedBy = user?.name || roleId;
      h.approvedAt = new Date().toISOString();
      writeCollection("sales-handover", rows);
      salesAudit(user, roleId, "approve", "sales_handover", h, `Approved handover checklist for ${h.bookingRef}.`);
      salesNotify({
        title: "Handover Approved — Ready to Deliver",
        message: `${h.bookingRef} (${h.project} · ${h.unit}) approved for final unit handover.`,
        category: "approval",
        role: "sales",
        type: "success",
        module: "sales-handover"
      });
      render();
    }));

    root.querySelectorAll("[data-complete-ho]").forEach(b => b.addEventListener("click", () => {
      const rows = readCollection("sales-handover");
      const h = rows.find(x => x.id === b.dataset.completeHo);
      if (!h || h.approval !== "Approved") return;
      const fin = bookingFinancialSummary(h.bookingRef);
      h.status = "Handed Over";
      h.handedOverAt = new Date().toISOString();
      writeCollection("sales-handover", rows);

      const unitRows = readCollection("sales-units");
      unitRows.forEach(u => {
        if (u.project === h.project && u.unit === h.unit) u.status = "Handed Over";
      });
      writeCollection("sales-units", unitRows);

      const bkRows = readCollection("sales-bookings");
      bkRows.forEach(bk => {
        if (bk.bookingRef === h.bookingRef) bk.status = "Confirmed";
      });
      writeCollection("sales-bookings", bkRows);

      try {
        if (fin.totalAgreed > 0) {
          recognizeRevenue("Handover", fin.totalAgreed, {
            reference: `REVREC-${h.bookingRef}-HANDOVER`,
            date: todayISO(),
            project: h.project,
            unit: h.unit,
            customer: h.customer
          });
        }
      } catch (err) {
        console.warn("Handover revenue recognition skipped:", err?.message);
      }

      salesAudit(user, roleId, "handover", "sales_handover", h, `Completed handover of ${h.project} ${h.unit} to ${h.customer}.`);
      salesNotify({
        title: "Unit Handed Over",
        message: `${h.project} · ${h.unit} handed over to ${h.customer} (${h.bookingRef}).`,
        category: "task",
        role: "management",
        type: "success",
        module: "sales-handover"
      });
      render();
    }));

    root.querySelector("[data-export]")?.addEventListener("click", () => {
      if (!handovers.length) return;
      const keys = ["bookingRef", "customer", "project", "unit", "inspection", "snagList", "certificate", "approval", "status"];
      downloadCSV(`sales-handover-${todayISO()}.csv`, keys, handovers.map(r => keys.map(k => r[k])));
    });
  }

  render();
  return { destroy() { modal?.remove(); root.innerHTML = ""; }, refresh: render };
}
