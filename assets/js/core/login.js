
import { ROLES } from "../core/permissions.js";
import { auth } from "../core/auth.js";

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

<<<<<<< HEAD
function getActiveContractorOptions() {
  try {
    const raw = JSON.parse(localStorage.getItem("estatepro_project_part_a_v1") || "null");
    const list = Array.isArray(raw?.contractors) ? raw.contractors : [];
    const active = list.filter(c => String(c.status || "Active").toLowerCase() !== "inactive");
    if (active.length) return active.map(c => ({ id: c.id, name: c.name, trade: c.trade || "" }));
  } catch {}
  return [
    { id: "CON-001", name: "Delta Builders", trade: "Civil & structure" },
    { id: "CON-002", name: "Northstar Plumbing", trade: "Plumbing / MEP" }
  ];
}

=======
>>>>>>> 7249f9c (create real-estate inventory)
export function mountLogin(container, onSuccess = () => {}) {
  if (!container) {
    throw new Error("Login container was not found.");
  }

<<<<<<< HEAD
  const contractorOptions = getActiveContractorOptions();

=======
>>>>>>> 7249f9c (create real-estate inventory)
  container.innerHTML = `
    <main class="erp-login">
      <section class="erp-login__visual">
        <div class="erp-login__brand">
          <span class="erp-login__brand-mark">RE</span>
          <span>GENESYS REAL ESTATE ERP</span>
        </div>

        <div class="erp-login__message">
          <span class="erp-section-eyebrow">INTEGRATED BUSINESS MANAGEMENT</span>
          <h1>One workspace.<br>Every operation.</h1>
          <p>
            Manage people, customers, finance, projects and operations
            from one connected workspace.
          </p>
        </div>

        <div class="erp-login__visual-footer">
          <span>Internal Management Workspace</span>
        </div>
      </section>

      <section class="erp-login__form-side">
        <form class="erp-login__form" id="erp-login-form">
          <span class="erp-section-eyebrow">WELCOME BACK</span>
          <h2>Sign in to your workspace</h2>
          <p class="erp-login__intro">
            Choose your workspace role to continue.
          </p>

          <label for="erp-login-name">Your name</label>
          <input
            id="erp-login-name"
            name="name"
            type="text"
            placeholder="Enter your name"
            autocomplete="name"
            minlength="2"
            required
          >

          <label for="erp-login-role">Workspace role</label>
          <select id="erp-login-role" name="roleId" required>
            <option value="">Select your role</option>
            ${ROLES.map(role => `
              <option value="${escapeHTML(role.id)}">
                ${escapeHTML(role.label)}
              </option>
            `).join("")}
          </select>

<<<<<<< HEAD
          <div id="erp-login-contractor-wrap" hidden>
            <label for="erp-login-contractor">Contractor company</label>
            <select id="erp-login-contractor" name="contractorId">
              <option value="">Select your contractor company</option>
              ${contractorOptions.map(c => `
                <option value="${escapeHTML(c.id)}">
                  ${escapeHTML(c.name)}${c.trade ? ` — ${escapeHTML(c.trade)}` : ""}
                </option>
              `).join("")}
            </select>
          </div>

=======
>>>>>>> 7249f9c (create real-estate inventory)
          <p class="erp-login__error" id="erp-login-error" role="alert"></p>

          <button class="erp-button erp-button--primary erp-login__submit" type="submit">
            Enter Workspace
            <span aria-hidden="true">→</span>
          </button>

        </form>
      </section>
    </main>
  `;

  const form = container.querySelector("#erp-login-form");
  const error = container.querySelector("#erp-login-error");
<<<<<<< HEAD
  const roleSelect = container.querySelector("#erp-login-role");
  const contractorWrap = container.querySelector("#erp-login-contractor-wrap");
  const contractorSelect = container.querySelector("#erp-login-contractor");
  const nameInput = container.querySelector("#erp-login-name");

  roleSelect.addEventListener("change", () => {
    const isContractor = roleSelect.value === "contractor";
    contractorWrap.hidden = !isContractor;
    contractorSelect.required = isContractor;
  });

  contractorSelect.addEventListener("change", () => {
    if (roleSelect.value === "contractor" && contractorSelect.value && !nameInput.value.trim()) {
      const selected = contractorOptions.find(c => c.id === contractorSelect.value);
      if (selected) nameInput.value = selected.name;
    }
  });
=======
>>>>>>> 7249f9c (create real-estate inventory)

  form.addEventListener("submit", event => {
    event.preventDefault();
    error.textContent = "";

    const formData = new FormData(form);

    try {
      const user = auth.login({
        name: formData.get("name"),
<<<<<<< HEAD
        roleId: formData.get("roleId"),
        contractorId: formData.get("contractorId") || ""
=======
        roleId: formData.get("roleId")
>>>>>>> 7249f9c (create real-estate inventory)
      });

      onSuccess(user);
    } catch (err) {
      error.textContent = err.message || "Unable to sign in.";
    }
  });

  return {
    destroy() {
      container.innerHTML = "";
    }
  };
}

export default mountLogin;
