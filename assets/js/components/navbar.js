
import { ROLE_LABELS } from "../core/permissions.js";

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getInitials(name = "User") {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() || "")
    .join("");
}

export function mountNavbar(container, user = {}) {
  if (!container) {
    throw new Error("Navbar container was not found.");
  }

  const name = escapeHTML(user.name || "ERP User");
  const roleId = user.roleId || user.role || "admin";
  const role = escapeHTML(ROLE_LABELS[roleId] || roleId);
  const initials = escapeHTML(getInitials(user.name || "ERP User"));

  container.innerHTML = `
    <header class="erp-navbar">
      <div class="erp-navbar__left">
        <button
          class="erp-icon-button erp-navbar__menu"
          type="button"
          data-navbar-action="toggle-sidebar"
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16"
              fill="none" stroke="currentColor"
              stroke-width="1.8" stroke-linecap="round"/>
          </svg>
        </button>

        <div class="erp-navbar__breadcrumb">
          <span class="erp-navbar__eyebrow">WORKSPACE</span>
          <strong id="erp-current-page">Dashboard</strong>
        </div>
      </div>

      <div class="erp-navbar__right">
        <button
          class="erp-icon-button erp-navbar__notification"
          type="button"
          data-navbar-action="notifications"
          aria-label="Open notifications"
          title="Notifications"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"
              fill="none" stroke="currentColor"
              stroke-width="1.7" stroke-linecap="round"
              stroke-linejoin="round"/>
            <path d="M10 21h4"
              fill="none" stroke="currentColor"
              stroke-width="1.7" stroke-linecap="round"/>
          </svg>
          <span class="erp-notification-count" id="erp-notification-count" hidden>0</span>
        </button>

        <div class="erp-navbar__divider"></div>

        <div class="erp-user-menu">
          <div class="erp-user-avatar">${initials}</div>
          <div class="erp-user-meta">
            <strong>${name}</strong>
            <span>${role}</span>
          </div>
        </div>

        <button
          class="erp-icon-button erp-navbar__logout"
          type="button"
          data-navbar-action="logout"
          aria-label="Logout"
          title="Logout"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M10 17l5-5-5-5M15 12H3"
              fill="none" stroke="currentColor"
              stroke-width="1.8" stroke-linecap="round"
              stroke-linejoin="round"/>
            <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"
              fill="none" stroke="currentColor"
              stroke-width="1.8" stroke-linecap="round"/>
          </svg>
        </button>
      </div>
    </header>
  `;

  container.addEventListener("click", event => {
    const button = event.target.closest("[data-navbar-action]");
    if (!button) return;

    const action = button.dataset.navbarAction;

    if (action === "logout") {
      window.dispatchEvent(new CustomEvent("erp:logout"));
    }

    if (action === "notifications") {
      window.dispatchEvent(new CustomEvent("erp:notifications-open"));
    }

    if (action === "toggle-sidebar") {
      document.body.classList.toggle("erp-sidebar-collapsed");
      document.body.classList.toggle("erp-mobile-sidebar-open");
    }
  });

  return {
    setPageTitle(title) {
      const element = container.querySelector("#erp-current-page");
      if (element) element.textContent = title || "Dashboard";
    },

    setNotificationCount(count) {
      const badge = container.querySelector("#erp-notification-count");
      if (!badge) return;

      const value = Math.max(0, Number(count) || 0);
      badge.textContent = value > 99 ? "99+" : String(value);
      badge.hidden = value === 0;
    },

    destroy() {
      container.innerHTML = "";
    }
  };
}

export default mountNavbar;
