import { permissions } from "../../assets/js/core/permissions.js";
import { storage } from "../../assets/js/core/storage.js";
import {
  VAULT_FILE_MAX_SIZE,
  closeVaultFileStore,
  deleteVaultFile,
  getVaultFile,
  isVaultFileTypeAllowed,
  openVaultFileStore,
  saveVaultFile
} from "../../assets/js/core/document-vault-files.js";

const COLLECTION = "vault_documents";
const APPROVALS_KEY = "saas-approval-workflows";
const WORKFLOW_ID = "workflow_architect_design_release";
const ACCESS_ROLES = ["admin", "architect", "civil_engineer", "site_engineer", "project_manager", "management", "procurement", "engineer"];
const REQUIRED_STEPS = ["project_manager", "management", "procurement"];
const APPROVAL_LEVELS = [
  { id: "architect-release-pm", name: "Project Manager Review", roleId: "project_manager" },
  { id: "architect-release-management", name: "Management Approval", roleId: "management" },
  { id: "architect-release-procurement", name: "Procurement Release", roleId: "procurement" }
];
const NEW_ID = () => globalThis.crypto?.randomUUID?.() || `AR-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
const esc = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[character]));

export async function initArchitectPortal(root, roleId, user) {
  await openVaultFileStore();
  let activeTab = "drawings";
  let notice = "";

  function getWorkflow() {
    let workflows;
    try {
      workflows = JSON.parse(localStorage.getItem(APPROVALS_KEY) || "[]");
    } catch {
      throw new Error("Approval workflow configuration is invalid JSON.");
    }
    if (!Array.isArray(workflows)) throw new Error("Approval workflow configuration must be a list.");

    let workflow = workflows.find(item => item.id === WORKFLOW_ID);
    if (!workflow) {
      workflow = {
        id: WORKFLOW_ID,
        name: "Architect Design Release",
        transactionType: "Architect Design Release",
        description: "Architect drawings and material specifications require Project Manager, Management and Procurement approval before site release.",
        minAmount: "",
        maxAmount: "",
        project: "All Projects",
        budgetHead: "Not Applicable",
        status: "Active",
        levels: APPROVAL_LEVELS,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      workflows.push(workflow);
      localStorage.setItem(APPROVALS_KEY, JSON.stringify(workflows));
    }

    if (workflow.status !== "Active") throw new Error("Architect Design Release approval workflow is inactive.");
    if (workflow.levels?.map(level => level.roleId).join("|") !== REQUIRED_STEPS.join("|")) {
      throw new Error("Architect Design Release must follow Project Manager → Management → Procurement.");
    }
    return workflow;
  }

  function records() {
    return storage.getAll(COLLECTION).filter(item => item.architectManaged && !item.is_deleted);
  }

  function setNotice(message, isError = false) {
    notice = message;
    const target = root.querySelector(".ap-notice");
    if (target) {
      target.textContent = message;
      target.classList.toggle("is-error", isError);
    }
  }

  function stageLabel(record, workflow) {
    if (record.status === "Released to Site") return `Released v${record.releasedVersion}`;
    if (record.status === "Changes Requested") return "Changes Requested";
    const level = workflow.levels[Number(record.approvalLevel) || 0];
    return level ? `Awaiting ${permissions.getRoleLabel(level.roleId)} Approval` : record.status;
  }

  function currentRelease(record) {
    const version = Number(record.releasedVersion);
    if (!version) return null;
    if (version === Number(record.version)) {
      return { version, fileId: record.fileId, fileName: record.fileName };
    }
    return (record.versions || []).find(item => Number(item.version) === version) || null;
  }

  function render() {
    const workflow = getWorkflow();
    const allRecords = records();
    const drawings = allRecords.filter(item => item.designType === "Drawing");
    const specs = allRecords.filter(item => item.designType === "Material Spec Sheet");
    const feedback = allRecords.flatMap(item => (item.siteFeedback || []).map(entry => ({
      ...entry,
      documentId: item.id,
      documentName: item.name,
      project: item.project
    }))).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const activeRecords = activeTab === "drawings" ? drawings : activeTab === "specs" ? specs : feedback;
    const canUpload = permissions.can(roleId, "architect", "create") && ["architect", "civil_engineer", "admin"].includes(roleId);
    const canApprove = permissions.can(roleId, "architect", "approve");

    root.innerHTML = `
      <section class="ap-page">
        <header class="ap-header">
          <div>
            <span class="ap-eyebrow">PROJECTS / DESIGN CONTROL</span>
            <h1>Architect Portal</h1>
            <p>Vault-stored drawings and material specifications stay blocked from site use until the full approval chain releases them.</p>
          </div>
          <div class="ap-toolbar">
            ${permissions.can(roleId, "architect", "export") ? '<button class="ap-button ap-secondary" data-action="export">Export CSV</button>' : ""}
            ${canUpload ? '<button class="ap-button ap-primary" data-action="upload-drawing">＋ Upload Drawing</button><button class="ap-button ap-primary" data-action="upload-spec">＋ Upload Material Spec</button>' : ""}
          </div>
        </header>
        <div class="ap-notice ${notice ? "has-message" : ""}" role="status">${esc(notice)}</div>
        <div class="ap-stats">
          ${statCard("Drawings", drawings.length)}
          ${statCard("Material specs", specs.length)}
          ${statCard("Awaiting approval", allRecords.filter(item => item.status?.startsWith("Awaiting")).length)}
          ${statCard("Released to site", allRecords.filter(item => item.status === "Released to Site").length)}
        </div>
        <nav class="ap-tabs" aria-label="Architect workspace sections">
          <button class="${activeTab === "drawings" ? "active" : ""}" data-tab="drawings">Drawings & Revisions</button>
          <button class="${activeTab === "specs" ? "active" : ""}" data-tab="specs">Material Spec Sheets</button>
          <button class="${activeTab === "feedback" ? "active" : ""}" data-tab="feedback">Site Feedback (${feedback.length})</button>
        </nav>
        ${activeTab === "feedback" ? renderFeedback(feedback) : activeTab === "drawings" ? renderDocuments(activeRecords, workflow, "Drawing") : renderDocuments(activeRecords, workflow, "Material Spec Sheet")}
        <p class="ap-footnote">Files use the shared Document Vault. Site engineers can download only the currently released version; local prototype permissions are not server-side security.</p>
      </section>
    `;
    root.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => {
      activeTab = button.dataset.tab;
      render();
    }));
    root.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => {
      handleAction(button.dataset.action, button.dataset.id, button.dataset.version).catch(error => setNotice(error.message || "Unable to complete the action.", true));
    }));
  }

  function renderDocuments(items, workflow, designType) {
    const canApprove = permissions.can(roleId, "architect", "approve");
    const canUpload = permissions.can(roleId, "architect", "create") && ["architect", "civil_engineer", "admin"].includes(roleId);
    const isSiteOnlyEngineer = roleId === "engineer" || roleId === "site_engineer";
    const body = items.map(record => {
      const level = workflow.levels[Number(record.approvalLevel) || 0];
      const isApprover = canApprove && (roleId === "admin" || level?.roleId === roleId) && record.status?.startsWith("Awaiting");
      const release = currentRelease(record);
      const canFeedback = isSiteOnlyEngineer && permissions.can(roleId, "architect", "create") && Boolean(release);
      const fields = record.designType === "Material Spec Sheet"
        ? `<small>${esc(record.unitType)} · ${esc(record.material)} · ${esc(record.brand)} / ${esc(record.finish)}</small>`
        : `<small>${esc(record.drawingNumber || "Drawing")} · ${esc(record.revisionLabel || `v${record.version}`)}</small>`;
      return `<tr>
        <td><strong>${esc(record.name)}</strong>${fields}</td>
        <td>${esc(record.project)}</td>
        <td>v${record.version}</td>
        <td><span class="ap-status ${statusClass(record.status)}">${esc(stageLabel(record, workflow))}</span></td>
        <td>${record.approvalHistory?.length || 0} / ${workflow.levels.length}</td>
        <td>${release ? `v${release.version}` : "Not released"}</td>
        <td class="ap-actions">
          <button class="ap-button ap-small ap-secondary" data-action="details" data-id="${esc(record.id)}">History</button>
          ${permissions.can(roleId, "documents", "view") && (!isSiteOnlyEngineer || release) ? `<button class="ap-button ap-small ap-secondary" data-action="download" data-id="${esc(record.id)}" data-version="${release && isSiteOnlyEngineer ? release.version : record.version}">${isSiteOnlyEngineer ? `Download v${release.version}` : "Download current"}</button>` : ""}
          ${canUpload ? `<button class="ap-button ap-small ap-secondary" data-action="new-version" data-id="${esc(record.id)}">Upload revision</button>` : ""}
          ${isApprover ? `<button class="ap-button ap-small ap-primary" data-action="approve" data-id="${esc(record.id)}">Approve</button><button class="ap-button ap-small ap-warn" data-action="request-changes" data-id="${esc(record.id)}">Request changes</button>` : ""}
          ${canFeedback ? `<button class="ap-button ap-small ap-secondary" data-action="feedback" data-id="${esc(record.id)}">Site feedback</button>` : ""}
        </td>
      </tr>`;
    }).join("");
    const specs = designType === "Material Spec Sheet";
    return `<section class="ap-panel">
      <header class="ap-panel-head"><div><h2>${specs ? "Material Spec Sheets" : "Drawing Register"}</h2><p>${specs ? "Brands and finishes are recorded against each unit type." : "Revision history and approval state for every drawing."}</p></div></header>
      <div class="ap-table-wrap"><table class="ap-table"><thead><tr><th>${specs ? "Spec / material" : "Drawing / revision"}</th><th>Project</th><th>Version</th><th>Approval / release status</th><th>Approvals</th><th>Released version</th><th>Actions</th></tr></thead><tbody>${body || `<tr><td class="ap-empty" colspan="7">No ${specs ? "material spec sheets" : "drawings"} uploaded yet.</td></tr>`}</tbody></table></div>
    </section>`;
  }

  function renderFeedback(items) {
    const body = items.map(item => `<tr>
      <td>${esc(item.createdAt ? new Date(item.createdAt).toLocaleString() : "—")}</td>
      <td>${esc(item.documentName)}<small>${esc(item.project)}</small></td>
      <td>v${esc(item.version)}</td>
      <td><span class="ap-status ${item.type === "Change Request" ? "warning" : ""}">${esc(item.type)}</span></td>
      <td>${esc(item.author)}</td>
      <td>${esc(item.comment)}</td>
    </tr>`).join("");
    return `<section class="ap-panel"><header class="ap-panel-head"><div><h2>Engineer Site Feedback</h2><p>Comments and change requests are linked to the released version.</p></div></header>
      <div class="ap-table-wrap"><table class="ap-table"><thead><tr><th>Date</th><th>Drawing / spec</th><th>Version</th><th>Type</th><th>Engineer</th><th>Comment</th></tr></thead><tbody>${body || '<tr><td class="ap-empty" colspan="6">No site feedback has been recorded.</td></tr>'}</tbody></table></div>
    </section>`;
  }

  function statCard(label, value) {
    return `<article class="ap-stat"><span>${esc(label)}</span><strong>${esc(value)}</strong></article>`;
  }

  function statusClass(status) {
    if (status === "Released to Site") return "success";
    if (status === "Changes Requested") return "warning";
    return "pending";
  }

  function showDialog(title, body, submitLabel, onSubmit) {
    const dialog = document.createElement("dialog");
    dialog.className = "ap-dialog";
    dialog.innerHTML = `<form method="dialog" class="ap-dialog-form">
      <header class="ap-dialog-head"><div><span class="ap-eyebrow">DESIGN CONTROL</span><h2>${esc(title)}</h2></div><button type="button" class="ap-close" data-close aria-label="Close">×</button></header>
      <div class="ap-dialog-body">${body}</div>
      <p class="ap-dialog-error" role="alert"></p>
      <footer class="ap-dialog-actions"><button type="button" class="ap-button ap-secondary" data-close>Cancel</button><button type="submit" class="ap-button ap-primary">${esc(submitLabel)}</button></footer>
    </form>`;
    document.body.append(dialog);
    dialog.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => dialog.close()));
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("form").addEventListener("submit", async event => {
      event.preventDefault();
      const button = dialog.querySelector('[type="submit"]');
      button.disabled = true;
      try {
        await onSubmit(event.currentTarget);
        dialog.close();
        render();
      } catch (error) {
        dialog.querySelector(".ap-dialog-error").textContent = error.message || "Unable to save.";
        button.disabled = false;
      }
    });
    dialog.showModal();
  }

  function openUploadForm(designType, existing = null) {
    if (!permissions.can(roleId, "architect", "create") || !["architect", "civil_engineer", "admin"].includes(roleId)) {
      throw new Error("Only an architect or civil engineer can upload a drawing or revision.");
    }
    const isSpec = designType === "Material Spec Sheet";
    const input = (name, label, value = "", required = true, type = "text") => `<label class="ap-field">${esc(label)}${required ? " *" : ""}<input name="${name}" type="${type}" value="${esc(value)}" ${required ? "required" : ""} maxlength="160"></label>`;
    const previous = existing || {};
    const nextVersion = existing ? Number(existing.version) + 1 : 1;
    const body = `
      ${input("name", isSpec ? "Specification title" : "Drawing title", previous.name || "")}
      ${input("project", "Project", previous.project || "")}
      ${input("revisionLabel", "Revision label", existing ? "" : "R01")}
      ${isSpec
        ? `${input("unitType", "Unit type", previous.unitType || "")}${input("material", "Material", previous.material || "")}${input("brand", "Brand", previous.brand || "")}${input("finish", "Finish", previous.finish || "")}`
        : `${input("drawingNumber", "Drawing number", previous.drawingNumber || "")}${input("unitType", "Unit type / scope", previous.unitType || "", false)}`}
      <label class="ap-field ap-field-wide">Notes<input name="notes" maxlength="500" value="${esc(previous.notes || "")}"></label>
      <label class="ap-field ap-field-wide">File (PDF, image, Office or CAD/BIM; max 10 MB) *<input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.dwg,.dxf,.ifc,.rvt" required></label>
      <p class="ap-hint">${existing ? `Uploading creates v${nextVersion} and restarts the full approval chain.` : "The file is saved in Document Vault. Site access is held until all approvals are complete."}</p>`;
    showDialog(existing ? `Upload new version · ${existing.name}` : `Upload ${isSpec ? "material spec sheet" : "drawing"}`, body, existing ? "Submit revision" : "Submit for approval", async form => {
      const file = form.elements.file.files[0];
      if (!file) throw new Error("Select a file to continue.");
      if (file.size > VAULT_FILE_MAX_SIZE) throw new Error("File size must not exceed 10 MB.");
      if (!isVaultFileTypeAllowed(file)) throw new Error("Unsupported file type. Use PDF, image, Office or CAD/BIM documents.");
      if (isSpec && ["unitType", "material", "brand", "finish"].some(name => !form.elements[name].value.trim())) {
        throw new Error("Unit type, material, brand and finish are required for a spec sheet.");
      }
      if (existing && storage.getById(COLLECTION, existing.id)?.architectManaged !== true) throw new Error("This Vault record is no longer available.");
      const workflow = getWorkflow();
      const fileId = NEW_ID();
      await saveVaultFile(fileId, file);
      try {
        const now = new Date().toISOString();
        const fields = {
          name: form.elements.name.value.trim(),
          project: form.elements.project.value.trim(),
          category: isSpec ? "Specification" : "Drawing",
          designType,
          drawingNumber: form.elements.drawingNumber?.value.trim() || "",
          unitType: form.elements.unitType?.value.trim() || "",
          material: form.elements.material?.value.trim() || "",
          brand: form.elements.brand?.value.trim() || "",
          finish: form.elements.finish?.value.trim() || "",
          revisionLabel: form.elements.revisionLabel.value.trim(),
          notes: form.elements.notes.value.trim(),
          fileId,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type,
          architectManaged: true,
          workflowId: workflow.id,
          approvalLevel: 0,
          approvalHistory: [],
          siteFeedback: existing?.siteFeedback || [],
          status: `Awaiting ${permissions.getRoleLabel(workflow.levels[0].roleId)} Approval`,
          submittedBy: user?.name || permissions.getRoleLabel(roleId),
          submittedAt: now,
          releasedVersion: existing?.releasedVersion || null,
          accessRoles: ACCESS_ROLES
        };
        if (existing) {
          const previousVersion = {
            version: existing.version,
            fileId: existing.fileId,
            fileName: existing.fileName,
            fileSize: existing.fileSize,
            mimeType: existing.mimeType,
            createdAt: existing.updated_at || existing.created_at,
            revisionLabel: existing.revisionLabel || "",
            status: existing.status,
            released: Number(existing.releasedVersion) === Number(existing.version),
            approvalHistory: existing.approvalHistory || [],
            releasedAt: existing.releasedAt || ""
          };
          storage.update(COLLECTION, existing.id, {
            ...fields,
            version: Number(existing.version) + 1,
            versions: [...(existing.versions || []), previousVersion],
            approvalHistory: []
          });
        } else {
          storage.create(COLLECTION, {
            ...fields,
            version: 1,
            versions: [],
            releasedVersion: null,
            uploadedBy: user?.id || roleId,
            uploadedByName: user?.name || permissions.getRoleLabel(roleId)
          });
        }
        notice = existing ? `Version ${nextVersion} submitted for approval.` : "Uploaded to Document Vault and submitted for approval.";
      } catch (error) {
        try {
          await deleteVaultFile(fileId);
        } catch (cleanupError) {
          console.error("Could not remove the failed Vault upload.", cleanupError);
        }
        throw error;
      }
    });
  }

  async function handleApproval(recordId, decision, reason = "") {
    const record = storage.getById(COLLECTION, recordId);
    if (!record?.architectManaged) throw new Error("Design record not found.");
    if (!permissions.can(roleId, "architect", "approve")) throw new Error("You do not have design approval permission.");
    const workflow = getWorkflow();
    const index = Number(record.approvalLevel) || 0;
    const level = workflow.levels[index];
    if (!record.status?.startsWith("Awaiting") || !level) throw new Error("This revision is not awaiting approval.");
    if (roleId !== "admin" && roleId !== level.roleId) throw new Error(`This approval is assigned to ${permissions.getRoleLabel(level.roleId)}.`);
    const actor = user?.name || permissions.getRoleLabel(roleId);
    const history = [...(record.approvalHistory || []), {
      level: index + 1,
      levelName: level.name,
      roleId: level.roleId,
      actor,
      decision,
      reason,
      date: new Date().toISOString()
    }];
    if (decision === "Changes Requested") {
      if (!reason.trim()) throw new Error("Add a reason when requesting changes.");
      storage.update(COLLECTION, record.id, {
        status: "Changes Requested",
        approvalHistory: history,
        releasedVersion: null,
        rejectionReason: reason.trim()
      });
      notice = "Changes requested; the current revision is not released to site.";
      return;
    }
    const nextLevel = index + 1;
    const isFinal = nextLevel === workflow.levels.length;
    storage.update(COLLECTION, record.id, {
      approvalLevel: nextLevel,
      approvalHistory: history,
      status: isFinal ? "Released to Site" : `Awaiting ${permissions.getRoleLabel(workflow.levels[nextLevel].roleId)} Approval`,
      releasedVersion: isFinal ? Number(record.version) : record.releasedVersion || null,
      releasedAt: isFinal ? new Date().toISOString() : record.releasedAt || ""
    });
    notice = isFinal ? `Version ${record.version} released to site.` : `${level.name} approved.`;
  }

  function openDecisionForm(record, decision) {
    if (decision === "Approve") {
      showDialog("Approve design revision", `<p>Confirm approval for <strong>${esc(record.name)}</strong>, version ${record.version}. The next approval stage will be assigned automatically.</p>`, "Approve", async () => handleApproval(record.id, "Approved"));
      return;
    }
    showDialog("Request design changes", `<p>${esc(record.name)} · v${record.version}</p><label class="ap-field ap-field-wide">Reason for changes *<textarea name="reason" required maxlength="1000" rows="4"></textarea></label>`, "Request changes", async form => handleApproval(record.id, "Changes Requested", form.elements.reason.value));
  }

  function openFeedbackForm(record) {
    const release = currentRelease(record);
    if (!release || !["engineer", "site_engineer"].includes(roleId)) throw new Error("Only an engineer can comment on a released design.");
    const body = `<p>${esc(record.name)} · released v${release.version}</p>
      <label class="ap-field">Feedback type<select name="type"><option>Comment</option><option>Change Request</option></select></label>
      <label class="ap-field ap-field-wide">Comment / requested change *<textarea name="comment" required maxlength="1000" rows="4"></textarea></label>`;
    showDialog("Engineer site feedback", body, "Submit feedback", async form => {
      const comment = form.elements.comment.value.trim();
      if (!comment) throw new Error("Enter a comment or requested change.");
      const fresh = storage.getById(COLLECTION, record.id);
      if (!fresh?.architectManaged || !currentRelease(fresh)) throw new Error("The design is no longer released for site use.");
      const type = form.elements.type.value;
      const now = new Date().toISOString();
      const item = { type, version: Number(fresh.releasedVersion), comment, author: user?.name || "Engineer", createdAt: now };
      const updates = { siteFeedback: [...(fresh.siteFeedback || []), item] };
      if (type === "Change Request") {
        updates.status = "Changes Requested";
        updates.releasedVersion = null;
      }
      storage.update(COLLECTION, fresh.id, updates);
      notice = type === "Change Request" ? "Change request recorded; site download is blocked until re-approval." : "Site comment recorded.";
    });
  }

  function details(record) {
    const workflow = getWorkflow();
    const approvals = (record.approvalHistory || []).map(item => `<li><strong>${esc(item.levelName)}</strong> — ${esc(item.decision)} by ${esc(item.actor)} · ${esc(new Date(item.date).toLocaleString())}${item.reason ? `<p>${esc(item.reason)}</p>` : ""}</li>`).join("");
    const versions = [...(record.versions || []), { version: record.version, fileName: record.fileName, revisionLabel: record.revisionLabel, status: record.status, current: true }]
      .sort((a, b) => Number(a.version) - Number(b.version))
      .map(item => {
        const status = item.current ? stageLabel(record, workflow) : item.status || (item.released ? "Released to Site" : "Revision superseded");
        const trail = (item.approvalHistory || []).map(entry => `${entry.levelName}: ${entry.decision} (${entry.actor})`).join("; ");
        return `<li><strong>v${item.version} ${esc(item.revisionLabel || "")}</strong> — ${esc(item.fileName)} <span class="ap-status ${statusClass(status)}">${esc(status)}</span>${trail ? `<small>${esc(trail)}</small>` : ""}</li>`;
      }).join("");
    const feedback = (record.siteFeedback || []).map(item => `<li><strong>v${item.version} · ${esc(item.type)}</strong> — ${esc(item.author)}: ${esc(item.comment)}</li>`).join("");
    showDialog("Revision & approval history", `<h3>${esc(record.name)}</h3><p>${esc(record.project)} · ${esc(record.designType)} · current v${record.version}</p>
      <h4>Approval trail</h4><ol class="ap-history">${approvals || "<li>No approvals recorded.</li>"}</ol>
      <h4>Versions</h4><ol class="ap-history">${versions}</ol>
      <h4>Site feedback</h4><ul class="ap-history">${feedback || "<li>No feedback recorded.</li>"}</ul>`, "Close", async () => {});
  }

  async function download(record, version) {
    const target = Number(version);
    if (["engineer", "site_engineer"].includes(roleId) && Number(record.releasedVersion) !== target) {
      throw new Error("Site engineers can download only the currently released revision.");
    }
    const item = target === Number(record.version)
      ? { fileId: record.fileId, fileName: record.fileName }
      : (record.versions || []).find(entry => Number(entry.version) === target);
    if (!item) throw new Error("The requested Vault revision is unavailable.");
    const blob = await getVaultFile(item.fileId);
    if (!blob) throw new Error("The Vault file is missing.");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = item.fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleAction(action, id, version) {
    if (action === "upload-drawing") return openUploadForm("Drawing");
    if (action === "upload-spec") return openUploadForm("Material Spec Sheet");
    const record = storage.getById(COLLECTION, id);
    if (!record?.architectManaged) throw new Error("Design record not found.");
    if (action === "details") return details(record);
    if (action === "approve") return openDecisionForm(record, "Approve");
    if (action === "request-changes") return openDecisionForm(record, "Changes Requested");
    if (action === "feedback") return openFeedbackForm(record);
    if (action === "download") return download(record, Number(version || record.version));
    if (action === "new-version") return openUploadForm(record.designType, record);
    if (action === "export") return exportCsv(records());
  }

  function exportCsv(items) {
    if (!permissions.can(roleId, "architect", "export")) throw new Error("You do not have export permission.");
    const columns = ["name", "project", "designType", "drawingNumber", "unitType", "material", "brand", "finish", "revisionLabel", "version", "status", "releasedVersion"];
    const csv = [columns.join(","), ...items.map(item => columns.map(key => `"${String(item[key] ?? "").replace(/"/g, '""')}"`).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "architect-design-register.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  try {
    getWorkflow();
  } catch (error) {
    root.innerHTML = `<section class="ap-page"><div class="ap-error" role="alert">${esc(error.message)}</div></section>`;
    return;
  }
  render();
  return () => {
    closeVaultFileStore().catch(error => console.error("Could not close the Document Vault file store.", error));
  };
}
