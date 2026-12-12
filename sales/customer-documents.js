/* =========================================================
   SALES — CUSTOMER DOCUMENTS VAULT (sales/customer-documents.js)
   Upload, view, download & verify NID, Nominee, Agreements & Receipts.
========================================================= */
import { permissions } from "../assets/js/core/permissions.js";
import { storage } from "../assets/js/core/storage.js";
import {
  deleteVaultFile,
  getVaultFile,
  isVaultFileTypeAllowed,
  saveVaultFile,
  VAULT_FILE_MAX_SIZE
} from "../assets/js/core/document-vault-files.js";
import {
  esc,
  formatBytes,
  getCRMCustomerContacts,
  initSharedFinance,
  makeId,
  readCollection,
  salesAudit,
  writeCollection
} from "./sales-shared.js";

export function initSalesDocumentsModule(root, roleId = "sales", user = {}) {
  initSharedFinance();
  if (!permissions.can(roleId, "sales-documents", "view")) {
    root.innerHTML = `<section class="erp-module"><div class="erp-card"><h2>Access Denied</h2><p>You do not have permission to view Customer Documents.</p></div></section>`;
    return { destroy() {}, refresh() {} };
  }

  let query = "";
  let filterStatus = "";
  let modal = null;
  const can = action => permissions.can(roleId, "sales-documents", action);

  function openUploadCustomerDocModal(preCustomer = "") {
    if (!can("create")) return;
    const bookings = readCollection("sales-bookings");
    const customers = getCRMCustomerContacts();
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true">
      <div class="erp-modal-head"><h2>Upload Customer Document to Vault</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-cdoc-form><div class="erp-form-grid">
        <label class="erp-field"><span>Customer *</span><input name="customer" list="dl-cdoc-cust" required value="${esc(preCustomer || customers[0]?.name || "")}">
          <datalist id="dl-cdoc-cust">${customers.map(c => `<option value="${esc(c.name)}">`).join("")}</datalist>
        </label>
        <label class="erp-field"><span>Booking Reference</span><select name="bookingRef">
          <option value="">General Customer Document</option>
          ${bookings.map(b => `<option value="${esc(b.bookingRef)}">${esc(b.bookingRef)} — ${esc(b.customer)}</option>`).join("")}
        </select></label>
        <label class="erp-field"><span>Document Type *</span><select name="documentType" required>
          ${["NID", "Photo", "Nominee", "Agreement", "Receipt", "Completion Certificate", "Other"].map(t => `<option>${t}</option>`).join("")}
        </select></label>
        <label class="erp-field"><span>Access Control *</span><select name="access" required>
          <option>Sales and Accounts</option>
          <option>Restricted</option>
          <option>Customer</option>
        </select></label>
        <label class="erp-field" style="grid-column:1/-1"><span>Select Document File (PDF, Image, Office, max 10 MB) *</span><input type="file" name="file" required accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx"></label>
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Upload to Document Vault</button></div></form>
    </section>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));

    modal.querySelector("[data-cdoc-form]").addEventListener("submit", async event => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const file = formData.get("file");
      if (!(file instanceof File) || !file.size) { alert("Select a file."); return; }
      if (file.size > VAULT_FILE_MAX_SIZE) { alert("File size must not exceed 10 MB."); return; }
      if (!isVaultFileTypeAllowed(file)) { alert("Unsupported file type for Document Vault."); return; }

      const customer = String(formData.get("customer")).trim();
      const bookingRef = String(formData.get("bookingRef") || "");
      const docType = String(formData.get("documentType"));
      const access = String(formData.get("access"));
      const fileId = makeId("VCDOC");

      try {
        await saveVaultFile(fileId, file);
        const vaultDoc = storage.create("vault_documents", {
          name: `${customer} - ${docType} (${file.name})`,
          category: docType,
          project: bookingRef || "Customer Documents",
          fileId,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type,
          version: 1,
          versions: [],
          accessRoles: [...new Set(["admin", "sales", "accounts", "management", roleId].filter(Boolean))],
          uploadedBy: user?.id || "",
          uploadedByName: user?.name || roleId,
          is_deleted: false
        });
        const rows = readCollection("sales-documents");
        const entry = {
          id: makeId("SDOC"),
          customer,
          bookingRef,
          documentType: docType,
          vaultRef: vaultDoc.id,
          fileId,
          fileName: file.name,
          fileSize: file.size,
          access,
          status: "Uploaded to Vault",
          createdAt: new Date().toISOString()
        };
        rows.unshift(entry);
        writeCollection("sales-documents", rows);
        salesAudit(user, roleId, "upload", "sales_documents", entry, `Uploaded ${docType} (${file.name}) to Document Vault for ${customer}.`);
        modal.remove();
        render();
      } catch (err) {
        await deleteVaultFile(fileId).catch(() => {});
        alert(err.message || "Upload failed.");
      }
    });
  }

  function render() {
    const docs = readCollection("sales-documents");
    const filtered = docs.filter(d => JSON.stringify(d).toLowerCase().includes(query.toLowerCase()) && (!filterStatus || d.status === filterStatus));

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div>
          <span class="erp-section-eyebrow">SALES · DOCUMENTS</span>
          <h1>Customer Documents</h1>
          <p>Central Customer Document Vault references for NID, Photo, Nominee, Agreements &amp; Receipts.</p>
        </div>
        <div class="erp-module-actions">
          ${can("create") ? '<button type="button" class="erp-btn erp-btn-primary" data-add-cdoc>+ Upload to Vault</button>' : ""}
        </div>
      </div>

      <div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Total Documents</span><strong>${docs.length}</strong></article>
        <article class="erp-stat-card"><span>Verified</span><strong>${docs.filter(d => d.status === "Verified").length}</strong></article>
        <article class="erp-stat-card"><span>Uploaded (Pending Verify)</span><strong>${docs.filter(d => d.status === "Uploaded to Vault").length}</strong></article>
        <article class="erp-stat-card"><span>Access Restricted</span><strong>${docs.filter(d => d.access === "Restricted").length}</strong></article>
      </div>

      <div class="erp-card">
        <div class="erp-card-header">
          <div><h2>Customer Document Vault</h2><p>Files are stored in IndexedDB &amp; registered in Document Vault with role access control.</p></div>
          <div class="sales-filter-bar">
            <select class="sales-select" data-f-status><option value="">All Statuses</option>${["Uploaded to Vault", "Verified", "Requested", "Expired"].map(s => `<option ${filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}</select>
            <input class="erp-search" data-search placeholder="Search customer, file..." value="${esc(query)}">
          </div>
        </div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Customer</th><th>Booking Ref</th><th>Type</th><th>File &amp; Vault ID</th><th>Access</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          ${filtered.length ? filtered.map(d => `<tr>
            <td><strong>${esc(d.customer)}</strong></td>
            <td>${esc(d.bookingRef || "—")}</td>
            <td>${esc(d.documentType)}</td>
            <td>${esc(d.fileName || "Document")}<br><small style="color:var(--muted)">${esc(d.vaultRef)}${d.fileSize ? ` · ${formatBytes(d.fileSize)}` : ""}</small></td>
            <td>${esc(d.access)}</td>
            <td><span class="erp-status">${esc(d.status)}</span></td>
            <td class="erp-row-actions">
              ${d.fileId ? `<button class="erp-btn erp-btn-small" data-view-cdoc="${esc(d.id)}">View</button> <button class="erp-btn erp-btn-small" data-dl-cdoc="${esc(d.id)}">Download</button>` : ""}
              ${d.status !== "Verified" && can("edit") ? `<button class="erp-btn erp-btn-small" data-verify-cdoc="${esc(d.id)}">Verify</button>` : ""}
            </td>
          </tr>`).join("") : '<tr><td colspan="7" class="erp-empty">No customer documents uploaded yet.</td></tr>'}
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
    root.querySelector("[data-add-cdoc]")?.addEventListener("click", () => openUploadCustomerDocModal());

    root.querySelectorAll("[data-view-cdoc]").forEach(b => b.addEventListener("click", async () => {
      const d = docs.find(x => x.id === b.dataset.viewCdoc);
      if (!d?.fileId) return;
      const blob = await getVaultFile(d.fileId);
      if (!blob) { alert("File binary not found in Vault."); return; }
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }));

    root.querySelectorAll("[data-dl-cdoc]").forEach(b => b.addEventListener("click", async () => {
      const d = docs.find(x => x.id === b.dataset.dlCdoc);
      if (!d?.fileId) return;
      const blob = await getVaultFile(d.fileId);
      if (!blob) { alert("File binary not found in Vault."); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = d.fileName || "document";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }));

    root.querySelectorAll("[data-verify-cdoc]").forEach(b => b.addEventListener("click", () => {
      const rows = readCollection("sales-documents");
      const d = rows.find(x => x.id === b.dataset.verifyCdoc);
      if (!d) return;
      d.status = "Verified";
      d.verifiedBy = user?.name || roleId;
      d.verifiedAt = new Date().toISOString();
      writeCollection("sales-documents", rows);
      salesAudit(user, roleId, "verify", "sales_documents", d, `Verified Vault document ${d.fileName} for ${d.customer}.`);
      render();
    }));
  }

  render();
  return { destroy() { modal?.remove(); root.innerHTML = ""; }, refresh: render };
}
