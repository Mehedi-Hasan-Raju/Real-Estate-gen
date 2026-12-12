/* =========================================================
   SALES — RECEIPTS & COLLECTIONS (sales/receipts.js)
   Collects customer payments and auto-posts to Accounting AR.
========================================================= */
import { permissions } from "../assets/js/core/permissions.js";
import { postCustomerReceipt } from "../finance/accounting.js";
import {
  bookingFinancialSummary,
  downloadCSV,
  downloadHTML,
  esc,
  formatDate,
  initSharedFinance,
  makeId,
  money,
  readCollection,
  readRaw,
  salesAudit,
  salesNotify,
  todayISO,
  writeCollection,
  writeRaw
} from "./sales-shared.js";

export function initSalesReceiptsModule(root, roleId = "sales", user = {}) {
  initSharedFinance();
  if (!permissions.can(roleId, "sales-receipts", "view")) {
    root.innerHTML = `<section class="erp-module"><div class="erp-card"><h2>Access Denied</h2><p>You do not have permission to view Receipts &amp; Collections.</p></div></section>`;
    return { destroy() {}, refresh() {} };
  }

  const params = new URLSearchParams(window.location.search);
  let query = "";
  let filterStatus = "";
  let modal = null;
  const can = action => permissions.can(roleId, "sales-receipts", action);

  function openReceiptModal(preBookingRef = "", preInstallmentId = "") {
    if (!can("create")) return;
    const bookings = readCollection("sales-bookings").filter(b => b.status !== "Cancelled");
    const defBk = bookings.find(b => b.bookingRef === preBookingRef) || bookings[0];

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" style="max-width:680px">
      <div class="erp-modal-head"><h2>Collect Installment Receipt &amp; Post to AR</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-rcpt-form><div class="erp-form-grid">
        <label class="erp-field"><span>Receipt Reference *</span><input name="receiptRef" required value="RCPT-${Date.now().toString().slice(-6)}"></label>
        <label class="erp-field"><span>Booking *</span><select name="bookingRef" required>
          ${bookings.map(b => `<option value="${esc(b.bookingRef)}" ${defBk?.bookingRef === b.bookingRef ? "selected" : ""}>${esc(b.bookingRef)} — ${esc(b.customer)} (${esc(b.unit)})</option>`).join("")}
        </select></label>
        <label class="erp-field" style="grid-column:1/-1"><span>Installment to Collect *</span><select name="installmentId" required></select></label>
        <label class="erp-field"><span>Payment Amount (BDT) *</span><input type="number" min="1" name="amount" required value="0"></label>
        <label class="erp-field"><span>Payment Date *</span><input type="date" name="date" required value="${todayISO()}"></label>
        <label class="erp-field"><span>Payment Mode *</span><select name="mode">${["Bank Transfer", "Cheque", "Cash", "Card", "Online"].map(m => `<option>${m}</option>`).join("")}</select></label>
        <label class="erp-field"><span>Bank / Cheque Reference *</span><input name="bankRef" required placeholder="e.g. TXN-88412 / Chq #2103"></label>
      </div>
      <div class="sales-summary-box" data-rcpt-summary></div>
      <div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Collect &amp; Post to Accounting AR</button></div></form>
    </section>`;
    root.appendChild(modal);

    const form = modal.querySelector("[data-rcpt-form]");
    const refreshInstallmentSelect = () => {
      const s = bookingFinancialSummary(form.bookingRef.value);
      const opts = s.unpaidInstallments;
      form.installmentId.innerHTML = opts.length
        ? opts.map(i => `<option value="${esc(i.id)}" ${i.id === preInstallmentId ? "selected" : ""}>${esc(i.installment)} — Due ${formatDate(i.dueDate)} (${money(i.amount)})</option>`).join("")
        : `<option value="__advance">Advance / Extra Collection</option>`;
      const picked = opts.find(i => i.id === form.installmentId.value) || opts[0];
      if (picked) form.amount.value = picked.amount;
      else if (s.outstanding > 0) form.amount.value = s.outstanding;

      form.querySelector("[data-rcpt-summary]").innerHTML = `
        <div><span>Total Agreed</span><strong>${money(s.totalAgreed)}</strong></div>
        <div><span>Collected So Far</span><strong>${money(s.collected)}</strong></div>
        <div><span>Remaining Balance</span><strong>${money(s.outstanding)}</strong></div>`;
    };
    form.bookingRef.addEventListener("change", refreshInstallmentSelect);
    form.installmentId.addEventListener("change", () => {
      const s = bookingFinancialSummary(form.bookingRef.value);
      const picked = s.unpaidInstallments.find(i => i.id === form.installmentId.value);
      if (picked) form.amount.value = picked.amount;
    });
    refreshInstallmentSelect();

    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      const bk = bookings.find(b => b.bookingRef === fd.bookingRef);
      if (!bk) return;
      const allInstallments = readCollection("sales-installments");
      const inst = allInstallments.find(i => i.id === fd.installmentId);
      const amount = Number(fd.amount || 0);

      try {
        postCustomerReceipt({
          reference: fd.receiptRef.trim(),
          bookingRef: bk.bookingRef,
          customer: bk.customer,
          project: bk.project,
          unit: bk.unit,
          amount,
          date: fd.date,
          mode: fd.mode,
          bankReference: fd.bankRef.trim(),
          source: "Sales Phase 8 Receipt"
        });
      } catch (err) {
        alert(err.message || "Accounting AR posting failed.");
        return;
      }

      if (inst) {
        inst.status = "Paid";
        inst.paidDate = fd.date;
        inst.receiptRef = fd.receiptRef.trim();
        writeCollection("sales-installments", allInstallments);
      }

      const receipts = readCollection("sales-receipts");
      const receiptRecord = {
        id: makeId("RCPT"),
        receiptRef: fd.receiptRef.trim(),
        bookingRef: bk.bookingRef,
        customer: bk.customer,
        installment: inst ? inst.installment : "Advance Payment",
        date: fd.date,
        amount,
        mode: fd.mode,
        bankRef: fd.bankRef.trim(),
        posting: "Posted",
        createdAt: new Date().toISOString()
      };
      receipts.unshift(receiptRecord);
      writeCollection("sales-receipts", receipts);

      const crmPayments = readRaw("erp_crm_payments", []);
      crmPayments.unshift({
        id: makeId("PAY"),
        paymentRef: receiptRecord.receiptRef,
        customerName: bk.customer,
        project: bk.project,
        amount,
        method: fd.mode,
        date: fd.date,
        status: "Verified"
      });
      writeRaw("erp_crm_payments", crmPayments);

      salesAudit(user, roleId, "post", "sales_receipts", receiptRecord, `Collected ${money(amount)} (${receiptRecord.receiptRef}) for ${bk.customer} and posted to AR.`);
      salesNotify({
        title: "Customer Payment Posted to AR",
        message: `${receiptRecord.receiptRef}: ${money(amount)} collected from ${bk.customer} (${bk.bookingRef}).`,
        category: "task",
        role: "accounts",
        type: "success",
        module: "accounts-receivable"
      });
      modal.remove();
      render();
    });
  }

  function render() {
    const bookings = readCollection("sales-bookings");
    const receipts = readCollection("sales-receipts");
    const filtered = receipts.filter(r => JSON.stringify(r).toLowerCase().includes(query.toLowerCase()) && (!filterStatus || r.posting === filterStatus));

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div>
          <span class="erp-section-eyebrow">SALES · COLLECTIONS</span>
          <h1>Receipts &amp; Collections</h1>
          <p>Collect installment payments, update CRM customer balances and post directly to Accounts Receivable.</p>
        </div>
        <div class="erp-module-actions">
          ${can("export") ? '<button type="button" class="erp-btn erp-btn-secondary" data-export>Export CSV</button>' : ""}
          ${can("create") ? '<button type="button" class="erp-btn erp-btn-primary" data-add-rcpt>+ Record Receipt &amp; Post to AR</button>' : ""}
        </div>
      </div>

      <div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Receipts Recorded</span><strong>${receipts.length}</strong></article>
        <article class="erp-stat-card"><span>Posted to AR</span><strong>${receipts.filter(r => r.posting === "Posted").length}</strong></article>
        <article class="erp-stat-card"><span>Total Collected</span><strong>${money(receipts.reduce((s, r) => s + Number(r.amount || 0), 0))}</strong></article>
        <article class="erp-stat-card"><span>Pending AR Post</span><strong>${receipts.filter(r => r.posting === "Pending").length}</strong></article>
      </div>

      <div class="erp-card">
        <div class="erp-card-header">
          <div><h2>Customer Receipt Ledger</h2><p>Collecting a receipt marks the installment Paid and auto-posts a Debit Cash / Credit AR journal.</p></div>
          <div class="sales-filter-bar">
            <select class="sales-select" data-f-status><option value="">All AR Statuses</option>${["Posted", "Pending", "Failed"].map(s => `<option ${filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}</select>
            <input class="erp-search" data-search placeholder="Search receipt, customer, ref..." value="${esc(query)}">
          </div>
        </div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Receipt Ref</th><th>Booking</th><th>Customer</th><th>Installment</th><th>Date &amp; Mode</th><th>Amount</th><th>AR Status</th><th>Actions</th></tr></thead><tbody>
          ${filtered.length ? filtered.map(r => `<tr>
            <td><strong>${esc(r.receiptRef)}</strong></td>
            <td>${esc(r.bookingRef)}</td>
            <td>${esc(r.customer)}</td>
            <td>${esc(r.installment)}</td>
            <td>${formatDate(r.date)}<br><small style="color:var(--muted)">${esc(r.mode)} · ${esc(r.bankRef || "—")}</small></td>
            <td><strong>${money(r.amount)}</strong></td>
            <td><span class="erp-status">${esc(r.posting)}</span></td>
            <td class="erp-row-actions">
              ${r.posting !== "Posted" && can("edit") ? `<button class="erp-btn erp-btn-small" data-post-rcpt="${esc(r.id)}">Post to AR</button>` : ""}
              <button class="erp-btn erp-btn-small" data-dl-rcpt="${esc(r.id)}">Receipt</button>
            </td>
          </tr>`).join("") : '<tr><td colspan="8" class="erp-empty">No customer receipts recorded yet.</td></tr>'}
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
    root.querySelector("[data-add-rcpt]")?.addEventListener("click", () => openReceiptModal());

    root.querySelectorAll("[data-post-rcpt]").forEach(b => b.addEventListener("click", () => {
      const rows = readCollection("sales-receipts");
      const r = rows.find(x => x.id === b.dataset.postRcpt);
      if (!r) return;
      const bk = bookings.find(item => item.bookingRef === r.bookingRef);
      try {
        postCustomerReceipt({
          reference: r.receiptRef,
          bookingRef: r.bookingRef,
          customer: r.customer,
          project: bk?.project || "",
          unit: bk?.unit || "",
          amount: r.amount,
          date: r.date,
          mode: r.mode,
          bankReference: r.bankRef,
          source: "Sales Phase 8 Receipt"
        });
        r.posting = "Posted";
        writeCollection("sales-receipts", rows);
        const instRows = readCollection("sales-installments");
        const matchedInst = instRows.find(i => i.bookingRef === r.bookingRef && i.installment === r.installment && i.status !== "Paid");
        if (matchedInst) {
          matchedInst.status = "Paid";
          matchedInst.paidDate = r.date;
          matchedInst.receiptRef = r.receiptRef;
          writeCollection("sales-installments", instRows);
        }
        salesAudit(user, roleId, "post", "sales_receipts", r, `Posted existing receipt ${r.receiptRef} to AR.`);
        render();
      } catch (err) {
        alert(err.message || "Could not post receipt to AR.");
      }
    }));

    root.querySelectorAll("[data-dl-rcpt]").forEach(b => b.addEventListener("click", () => {
      const r = receipts.find(x => x.id === b.dataset.dlRcpt);
      if (!r) return;
      const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Receipt ${esc(r.receiptRef)}</title>
        <body style="font:14px Arial,sans-serif;max-width:680px;margin:36px auto;color:#222;border:1px solid #ddd;padding:28px">
          <h1 style="margin:0 0 6px;color:#ed6a2c">EstatePro Official Money Receipt</h1>
          <p style="margin:0 0 18px;color:#666">Receipt Ref: <strong>${esc(r.receiptRef)}</strong> · Posting: ${esc(r.posting)}</p>
          <table style="width:100%;border-collapse:collapse"><tbody>
            <tr><td style="padding:9px;border-bottom:1px solid #eee">Customer</td><td style="padding:9px;border-bottom:1px solid #eee;text-align:right"><strong>${esc(r.customer)}</strong></td></tr>
            <tr><td style="padding:9px;border-bottom:1px solid #eee">Booking Reference</td><td style="padding:9px;border-bottom:1px solid #eee;text-align:right">${esc(r.bookingRef)}</td></tr>
            <tr><td style="padding:9px;border-bottom:1px solid #eee">Installment</td><td style="padding:9px;border-bottom:1px solid #eee;text-align:right">${esc(r.installment)}</td></tr>
            <tr><td style="padding:9px;border-bottom:1px solid #eee">Payment Mode / Ref</td><td style="padding:9px;border-bottom:1px solid #eee;text-align:right">${esc(r.mode)} (${esc(r.bankRef || "—")})</td></tr>
            <tr><td style="padding:9px;border-bottom:1px solid #eee">Payment Date</td><td style="padding:9px;border-bottom:1px solid #eee;text-align:right">${formatDate(r.date)}</td></tr>
            <tr><th style="padding:12px 9px;text-align:left;background:#fff1e9">Received Amount</th><th style="padding:12px 9px;text-align:right;background:#fff1e9">${money(r.amount)}</th></tr>
          </tbody></table>
        </body></html>`;
      downloadHTML(`${r.receiptRef}.html`, html);
    }));

    root.querySelector("[data-export]")?.addEventListener("click", () => {
      if (!receipts.length) return;
      const keys = ["receiptRef", "bookingRef", "customer", "installment", "date", "amount", "mode", "bankRef", "posting"];
      downloadCSV(`sales-receipts-${todayISO()}.csv`, keys, receipts.map(r => keys.map(k => r[k])));
    });
  }

  render();
  if (params.get("booking")) {
    openReceiptModal(params.get("booking"), params.get("installment") || "");
  }
  return { destroy() { modal?.remove(); root.innerHTML = ""; }, refresh: render };
}
