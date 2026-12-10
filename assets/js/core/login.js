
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

export function mountLogin(container, onSuccess = () => {}) {
  if (!container) {
    throw new Error("Login container was not found.");
  }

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

  form.addEventListener("submit", event => {
    event.preventDefault();
    error.textContent = "";

    const formData = new FormData(form);

    try {
      const user = auth.login({
        name: formData.get("name"),
        roleId: formData.get("roleId")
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
