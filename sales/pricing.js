/* =========================================================
   SALES — PRICE BOOK & DISCOUNTS (sales/pricing.js)
   Manages unit price plans, seasonal offers & discount approvals.
========================================================= */
import { permissions } from "../assets/js/core/permissions.js";
import { getActiveApprovalWorkflow } from "../administration/approvals.js";
import {
  downloadCSV,
  esc,
  formatDate,
  getProjects,
  initSharedFinance,
  makeId,
  money,
  readCollection,
  salesAudit,
  salesNotify,
  todayISO,
  writeCollection
} from "./sales-shared.js";

export function initSalesPricingModule(root, roleId = "sales", user = {}) {
  initSharedFinance();
  if (!permissions.can(roleId, "sales-pricing", "view")) {
    root.innerHTML = `<section class="erp-module"><div class="erp-card"><h2>Access Denied</h2><p>You do not have permission to view Price Book &amp; Discounts.</p></div></section>`;
    return { destroy() {}, refresh() {} };
  }

  let query = "";
  let filterStatus = "";
  let modal = null;
  const can = action => permissions.can(roleId, "sales-pricing", action);

  function openPricingModal(record = null) {
    if (!can(record ? "edit" : "create")) return;
    const projects = getProjects();
    const units = readCollection("sales-units");
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true">
      <div class="erp-modal-head"><h2>${record ? "Edit" : "Create"} Price Plan &amp; Discount</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-price-form><div class="erp-form-grid">
        <label class="erp-field"><span>Price Plan Name *</span><input name="plan" required value="${esc(record?.plan || "Festive Offer 2026")}"></label>
        <label class="erp-field"><span>Seasonal / Offer Tag</span><input name="seasonTag" value="${esc(record?.seasonTag || "Seasonal")}" placeholder="e.g. Eid Offer / Launch Price"></label>
        <label class="erp-field"><span>Project *</span><select name="project" required>
          ${projects.map(p => `<option ${record?.project === p ? "selected" : ""}>${esc(p)}</option>`).join("")}
        </select></label>
        <label class="erp-field"><span>Unit / Type</span><input name="unit" list="dl-units" value="${esc(record?.unit || "")}" placeholder="e.g. A-7A or All 3-Bed">
          <datalist id="dl-units">${units.map(u => `<option value="${esc(u.unit)}">`).join("")}</datalist>
        </label>
        <label class="erp-field"><span>Valid From</span><input type="date" name="validFrom" value="${esc(record?.validFrom || todayISO())}"></label>
        <label class="erp-field"><span>Valid To</span><input type="date" name="validTo" value="${esc(record?.validTo || "")}"></label>
        <label class="erp-field"><span>Base Price (BDT) *</span><input type="number" min="1" name="basePrice" required value="${esc(record?.basePrice || 12500000)}"></label>
        <label class="erp-field"><span>Discount Amount (BDT)</span><input type="number" min="0" name="discount" value="${esc(record?.discount || 0)}"></label>
      </div>
      <div class="sales-summary-box">
        <div><span>Net Price</span><strong data-p-net>${money((record?.basePrice || 12500000) - (record?.discount || 0))}</strong></div>
        <div><span>Discount %</span><strong data-p-pct>0%</strong></div>
        <div><span>Approval Rule (Phase 0)</span><strong data-p-rule>No Approval Needed</strong></div>
      </div>
      <div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Save Price Plan</button></div></form>
    </section>`;
    root.appendChild(modal);

    const form = modal.querySelector("[data-price-form]");
    const wf = getActiveApprovalWorkflow?.("Sales Discount");
    const syncCalc = () => {
      const base = Number(form.basePrice.value || 0);
      const disc = Math.max(0, Number(form.discount.value || 0));
      const pct = base > 0 ? ((disc / base) * 100) : 0;
      form.querySelector("[data-p-net]").textContent = money(Math.max(0, base - disc));
      form.querySelector("[data-p-pct]").textContent = `${pct.toFixed(1)}%`;
      form.querySelector("[data-p-rule]").textContent = disc > 0
        ? (wf ? `Workflow: ${wf.name} (${wf.levels?.length || 1} level)` : (pct > 5 ? "Requires Management Approval (>5%)" : "Requires Sales/Mgr Approval"))
        : "Not Required";
    };
    form.basePrice.addEventListener("input", syncCalc);
    form.discount.addEventListener("input", syncCalc);
    syncCalc();

    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      const base = Number(fd.basePrice || 0);
      const disc = Number(fd.discount || 0);
      const pct = base > 0 ? Number(((disc / base) * 100).toFixed(2)) : 0;
      const approval = disc > 0 ? "Pending" : "Not Required";
      const rows = readCollection("sales-pricing");
      const entry = {
        id: record?.id || makeId("PRC"),
        ...fd,
        basePrice: base,
        discount: disc,
        discountPct: pct,
        approval,
        workflowId: wf?.id || "",
        approvalLevel: 0,
        createdAt: record?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      if (record) {
        const idx = rows.findIndex(r => r.id === record.id);
        if (idx >= 0) rows[idx] = entry;
      } else {
        rows.unshift(entry);
      }
      writeCollection("sales-pricing", rows);
      salesAudit(user, roleId, record ? "update" : "create", "sales_pricing", entry, `Price plan ${entry.plan} saved (${pct}% discount).`);
      if (approval === "Pending") {
        salesNotify({
          title: "Sales Discount Approval Required",
          message: `${entry.plan} (${entry.project} ${entry.unit}) proposes ${money(disc)} (${pct}%) discount.`,
          category: "approval",
          role: wf?.levels?.[0]?.roleId || "management",
          type: "warning",
          module: "sales-pricing"
        });
      }
      modal.remove();
      render();
    });
  }

  function render() {
    const pricing = readCollection("sales-pricing");
    const filtered = pricing.filter(p => JSON.stringify(p).toLowerCase().includes(query.toLowerCase()) && (!filterStatus || p.approval === filterStatus));

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div>
          <span class="erp-section-eyebrow">SALES · PRICING</span>
          <h1>Price Book &amp; Discounts</h1>
          <p>Set unit price plans, seasonal offers and level-based discount approvals.</p>
        </div>
        <div class="erp-module-actions">
          ${can("export") ? '<button type="button" class="erp-btn erp-btn-secondary" data-export>Export CSV</button>' : ""}
          ${can("create") ? '<button type="button" class="erp-btn erp-btn-primary" data-add-price>+ Add Price Plan</button>' : ""}
        </div>
      </div>

      <div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Price Plans</span><strong>${pricing.length}</strong></article>
        <article class="erp-stat-card"><span>Pending Approval</span><strong>${pricing.filter(p => p.approval === "Pending").length}</strong></article>
        <article class="erp-stat-card"><span>Approved Plans</span><strong>${pricing.filter(p => ["Approved", "Not Required"].includes(p.approval)).length}</strong></article>
        <article class="erp-stat-card"><span>Avg Discount</span><strong>${pricing.length ? (pricing.reduce((s, p) => s + Number(p.discountPct || 0), 0) / pricing.length).toFixed(1) : 0}%</strong></article>
      </div>

      <div class="erp-card">
        <div class="erp-card-header">
          <div><h2>Price Book &amp; Discount Rules</h2><p>Approved plans become selectable directly when creating unit bookings.</p></div>
          <div class="sales-filter-bar">
            <select class="sales-select" data-f-status><option value="">All Approval States</option>${["Not Required", "Pending", "Approved", "Rejected"].map(s => `<option ${filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}</select>
            <input class="erp-search" data-search placeholder="Search plan, project..." value="${esc(query)}">
          </div>
        </div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Price Plan</th><th>Project &amp; Unit</th><th>Validity</th><th>Base Price</th><th>Discount</th><th>Net Price</th><th>Approval</th><th>Actions</th></tr></thead><tbody>
          ${filtered.length ? filtered.map(p => `<tr>
            <td><strong>${esc(p.plan)}</strong><br><small style="color:var(--muted)">${esc(p.seasonTag || "Regular")}</small></td>
            <td>${esc(p.project)} · <strong>${esc(p.unit || "All Units")}</strong></td>
            <td>${formatDate(p.validFrom)} – ${formatDate(p.validTo)}</td>
            <td>${money(p.basePrice)}</td>
            <td>${money(p.discount)} (${Number(p.discountPct || 0)}%)</td>
            <td><strong>${money(Math.max(0, Number(p.basePrice) - Number(p.discount || 0)))}</strong></td>
            <td><span class="erp-status">${esc(p.approval)}</span></td>
            <td class="erp-row-actions">
              ${p.approval === "Pending" && can("approve") ? `<button class="erp-btn erp-btn-small" data-price-decide="Approved" data-id="${esc(p.id)}">Approve</button> <button class="erp-btn erp-btn-small" data-price-decide="Rejected" data-id="${esc(p.id)}">Reject</button>` : ""}
              ${can("edit") ? `<button class="erp-btn erp-btn-small" data-edit-price="${esc(p.id)}">Edit</button>` : ""}
            </td>
          </tr>`).join("") : '<tr><td colspan="8" class="erp-empty">No price plans found.</td></tr>'}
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
    root.querySelector("[data-add-price]")?.addEventListener("click", () => openPricingModal());
    root.querySelectorAll("[data-edit-price]").forEach(b => b.addEventListener("click", () => openPricingModal(pricing.find(p => p.id === b.dataset.editPrice))));
    root.querySelectorAll("[data-price-decide]").forEach(b => b.addEventListener("click", () => {
      const rows = readCollection("sales-pricing");
      const p = rows.find(x => x.id === b.dataset.id);
      if (!p) return;
      p.approval = b.dataset.priceDecide;
      p.reviewedBy = user?.name || roleId;
      p.reviewedAt = new Date().toISOString();
      writeCollection("sales-pricing", rows);
      salesAudit(user, roleId, b.dataset.priceDecide.toLowerCase(), "sales_pricing", p, `Discount plan ${p.plan} ${b.dataset.priceDecide}.`);
      salesNotify({
        title: `Discount Plan ${b.dataset.priceDecide}`,
        message: `${p.plan} (${p.project}) was ${b.dataset.priceDecide.toLowerCase()} by ${user?.name || roleId}.`,
        category: "approval",
        role: "sales",
        type: b.dataset.priceDecide === "Approved" ? "success" : "warning",
        module: "sales-pricing"
      });
      render();
    }));
    root.querySelector("[data-export]")?.addEventListener("click", () => {
      if (!pricing.length) return;
      const keys = ["plan", "seasonTag", "project", "unit", "validFrom", "validTo", "basePrice", "discount", "discountPct", "approval"];
      downloadCSV(`sales-pricing-${todayISO()}.csv`, keys, pricing.map(r => keys.map(k => r[k])));
    });
  }

  render();
  return { destroy() { modal?.remove(); root.innerHTML = ""; }, refresh: render };
}
