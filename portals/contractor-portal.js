import { auth } from "../assets/js/core/auth.js";

const STATE_KEY = "estatepro_project_part_a_v1";
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const money = value => `৳${Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
const today = () => new Date().toISOString().slice(0, 10);

function readState() {
  try {
    return JSON.parse(localStorage.getItem(STATE_KEY) || "null") || { projects: [], tasks: [], contractors: [], siteUpdates: [] };
  } catch {
    return { projects: [], tasks: [], contractors: [], siteUpdates: [] };
  }
}

function saveState(state) {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

export function initContractorPortal(container) {
  const session = auth.getSession();
  const user = session?.user;
  if (!user || user.roleId !== "contractor" || !user.contractorId) {
    window.location.replace("../index.html");
    return;
  }

  const state = readState();
  const contractor = state.contractors.find(item => item.id === user.contractorId);
  if (!contractor) {
    container.innerHTML = `<section class="cp-card"><h1>Contractor account not found</h1><p>This account is not linked to an active contractor master record.</p><button id="cpLogout">Sign out</button></section>`;
    container.querySelector("#cpLogout").addEventListener("click", () => auth.logout());
    return;
  }

  const projectName = projectId => state.projects.find(item => item.id === projectId)?.name || "—";
  const ownTasks = state.tasks.filter(task => task.contractorId === contractor.id);
  const ownUpdates = (state.siteUpdates || []).filter(update =>
    update.contractorId === contractor.id ||
    (update.engineer === contractor.name && ownTasks.some(task => task.projectId === update.projectId))
  );
  const ownAssignments = contractor.assignments || [];
  const ownBills = ownAssignments.flatMap(assignment =>
    (assignment.measurementBills || []).map(bill => ({ ...bill, projectId: assignment.projectId, contractRef: assignment.contractRef }))
  );

  container.innerHTML = `
    <header class="cp-header">
      <div><span class="cp-eyebrow">EXTERNAL CONTRACTOR PORTAL</span><h1>${esc(contractor.name)}</h1></div>
      <button id="cpLogout" class="cp-button cp-light" type="button">Sign out</button>
    </header>
    <main class="cp-shell">
      <section class="cp-card">
        <h2>My work orders</h2>
        <div class="cp-table-wrap"><table><thead><tr><th>Work order</th><th>Project</th><th>Due date</th><th>Status</th></tr></thead>
        <tbody>${ownTasks.length ? ownTasks.map(task => `<tr><td>${esc(task.title)}<small>${esc(task.scope)}</small></td><td>${esc(projectName(task.projectId))}</td><td>${esc(task.dueDate)}</td><td>${esc(task.status)}</td></tr>`).join("") : '<tr><td colspan="4">No work orders assigned.</td></tr>'}</tbody></table></div>
      </section>
      <section class="cp-card">
        <h2>Submit progress</h2>
        <form id="cpProgress" novalidate>
          <div class="cp-grid">
            <label>Project<select name="projectId" required><option value="">Select project</option>${ownTasks.map(task => `<option value="${esc(task.projectId)}">${esc(projectName(task.projectId))}</option>`).join("")}</select></label>
            <label>Work order<select name="taskId" required><option value="">Select work order</option>${ownTasks.map(task => `<option value="${esc(task.id)}">${esc(task.title)}</option>`).join("")}</select></label>
            <label>Photo<input name="photo" type="file" accept="image/*"></label>
            <label>% complete<div class="cp-unit"><input name="progress" type="number" min="0" max="100" required><span>%</span></div></label>
            <label>Labour<input name="labourCount" type="number" min="0" required></label>
            <label>Materials used<textarea name="materials" required></textarea></label>
          </div>
          <p id="cpProgressError" class="cp-error" role="alert"></p>
          <button class="cp-button cp-primary" type="submit">Submit progress</button>
        </form>
      </section>
      <section class="cp-card">
        <h2>My progress submissions</h2>
        <div class="cp-table-wrap"><table><thead><tr><th>Date</th><th>Project</th><th>% complete</th><th>Labour</th><th>Materials</th></tr></thead>
        <tbody>${ownUpdates.length ? ownUpdates.map(update => `<tr><td>${esc(update.date)}</td><td>${esc(projectName(update.projectId))}</td><td>${esc(update.progress)}%</td><td>${esc(update.labourCount)}</td><td>${esc(update.materials)}</td></tr>`).join("") : '<tr><td colspan="5">No progress submitted.</td></tr>'}</tbody></table></div>
      </section>
      <section class="cp-card">
        <h2>Submit measurement bill</h2>
        <form id="cpBill" novalidate>
          <div class="cp-grid">
            <label>Project assignment<select name="assignmentId" required><option value="">Select assignment</option>${ownAssignments.map(assignment => `<option value="${esc(assignment.id)}">${esc(projectName(assignment.projectId))} — ${esc(assignment.contractRef)}</option>`).join("")}</select></label>
            <label>Bill date<input name="date" type="date" value="${today()}" required></label>
            <label>Measured work<textarea name="work" required></textarea></label>
            <label>Claimed amount<div class="cp-unit"><input name="amount" type="number" min="0.01" step="0.01" required><span>৳</span></div></label>
          </div>
          <p id="cpBillError" class="cp-error" role="alert"></p>
          <button class="cp-button cp-primary" type="submit">Submit measurement bill</button>
        </form>
      </section>
      <section class="cp-card">
        <h2>My measurement bills</h2>
        <div class="cp-table-wrap"><table><thead><tr><th>Reference</th><th>Project</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>${ownBills.length ? ownBills.map(bill => `<tr><td>${esc(bill.id)}</td><td>${esc(projectName(bill.projectId))}</td><td>${money(bill.amount)}</td><td>${esc(bill.status)}</td></tr>`).join("") : '<tr><td colspan="4">No measurement bills submitted.</td></tr>'}</tbody></table></div>
      </section>
    </main>
  `;

  container.querySelector("#cpLogout").addEventListener("click", () => {
    auth.logout();
    window.location.replace("../index.html");
  });

  container.querySelector("#cpProgress").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const error = container.querySelector("#cpProgressError");
    error.textContent = "";
    try {
      const task = state.tasks.find(item => item.id === form.elements.taskId.value);
      if (!task || task.contractorId !== contractor.id) throw new Error("Select one of your assigned work orders.");
      const projectId = form.elements.projectId.value;
      if (!projectId || task.projectId !== projectId) throw new Error("The project must match the selected work order.");
      const progress = Number(form.elements.progress.value);
      if (!Number.isFinite(progress) || progress < 0 || progress > 100) throw new Error("Progress must be between 0 and 100.");
      const labourCount = Number(form.elements.labourCount.value);
      if (!Number.isFinite(labourCount) || labourCount < 0) throw new Error("Enter a valid labour count.");
      const materials = form.elements.materials.value.trim();
      if (!materials) throw new Error("Materials used is required.");
      const file = form.elements.photo.files[0];
      let photoData = "";
      if (file) {
        if (!file.type.startsWith("image/")) throw new Error("Select an image photo.");
        if (file.size > 400 * 1024) throw new Error("Photo must be 400 KB or smaller.");
        photoData = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Could not read the selected photo."));
          reader.readAsDataURL(file);
        });
      }
      const update = {
        id: `UPD-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`,
        projectId,
        milestoneId: task.milestoneId,
        contractorId: contractor.id,
        engineer: contractor.name,
        date: today(),
        tower: "",
        floor: "",
        unit: "",
        labourCount,
        weather: "Not reported",
        issues: "",
        materials,
        progress,
        photoName: file?.name || "",
        photoData
      };
      state.siteUpdates ||= [];
      state.siteUpdates.unshift(update);
      saveState(state);
      location.reload();
    } catch (saveError) {
      error.textContent = saveError.message || "Unable to submit progress.";
    }
  });

  container.querySelector("#cpBill").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const error = container.querySelector("#cpBillError");
    error.textContent = "";
    try {
      const assignment = ownAssignments.find(item => item.id === form.elements.assignmentId.value);
      if (!assignment) throw new Error("Select one of your project assignments.");
      const work = form.elements.work.value.trim();
      const amount = Number(form.elements.amount.value);
      if (!work) throw new Error("Measured work is required.");
      if (!Number.isFinite(amount) || amount <= 0) throw new Error("Claimed amount must be greater than zero.");
      const bill = {
        id: `MB-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`,
        contractorId: contractor.id,
        assignmentId: assignment.id,
        projectId: assignment.projectId,
        date: form.elements.date.value,
        work,
        amount,
        approvedAmount: 0,
        status: "Submitted",
        financePosted: false
      };
      assignment.measurementBills ||= [];
      assignment.measurementBills.unshift(bill);
      saveState(state);
      location.reload();
    } catch (saveError) {
      error.textContent = saveError.message || "Unable to submit measurement bill.";
    }
  });
}
