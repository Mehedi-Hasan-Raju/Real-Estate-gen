
import { notifications } from "../core/notifications.js";

<<<<<<< HEAD
=======
const REQUEST_MODULES = new Set(["comparison", "payment-requests", "bills", "requisitions"]);

>>>>>>> 7249f9c (create real-estate inventory)
function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatTime(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

export function mountNotificationPanel(container, user = {}) {
  if (!container) {
    throw new Error("Notification panel container was not found.");
  }

  const roleId = user.roleId || user.role;
  const userId = user.id || user.userId;

  function getVisibleNotifications() {
    return notifications.getAll().filter(item => {
      const roleMatches = !item.recipientRole ||
        item.recipientRole === roleId;

      const userMatches = !item.recipientUserId ||
        item.recipientUserId === userId;

      return roleMatches && userMatches;
    });
  }

  function render() {
    const items = getVisibleNotifications();
    const unreadCount = items.filter(item => !item.read).length;

    container.innerHTML = `
      <div class="erp-notification-backdrop" data-panel-action="close"></div>

      <aside class="erp-notification-panel" aria-label="Notifications">
        <div class="erp-notification-panel__header">
          <div>
            <span class="erp-section-eyebrow">ACTIVITY CENTER</span>
            <h2>Notifications</h2>
            <p>${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}</p>
          </div>

          <button
            type="button"
            class="erp-icon-button"
            data-panel-action="close"
            aria-label="Close notifications"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18"
                fill="none" stroke="currentColor"
                stroke-width="1.8" stroke-linecap="round"/>
            </svg>
          </button>
        </div>

        <div class="erp-notification-panel__toolbar">
          <button
            type="button"
            class="erp-text-button"
            data-panel-action="mark-all"
            ${unreadCount === 0 ? "disabled" : ""}
          >
            Mark all as read
          </button>
        </div>

        <div class="erp-notification-list">
          ${
            items.length
              ? items.map(item => `
                <article
                  class="erp-notification-item ${item.read ? "" : "is-unread"}"
                  data-notification-id="${escapeHTML(item.id)}"
                >
                  <span class="erp-notification-item__dot type-${escapeHTML(item.type)}"></span>

                  <div class="erp-notification-item__content">
                    <strong>${escapeHTML(item.title)}</strong>
                    <p>${escapeHTML(item.message)}</p>
                    <time>${escapeHTML(formatTime(item.createdAt))}</time>
<<<<<<< HEAD
=======
                    ${REQUEST_MODULES.has(item.module) ? `
                      <button
                        type="button"
                        class="erp-text-button"
                        data-panel-action="open-request"
                        data-module="${escapeHTML(item.module)}"
                        data-id="${escapeHTML(item.id)}"
                      >Review request</button>
                    ` : ""}
>>>>>>> 7249f9c (create real-estate inventory)
                  </div>

                  <button
                    type="button"
                    class="erp-notification-item__read"
                    data-panel-action="mark-read"
                    data-id="${escapeHTML(item.id)}"
                    ${item.read ? "disabled" : ""}
                    aria-label="Mark notification as read"
                    title="Mark as read"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 12l4 4L19 6"
                        fill="none" stroke="currentColor"
                        stroke-width="2" stroke-linecap="round"
                        stroke-linejoin="round"/>
                    </svg>
                  </button>
                </article>
              `).join("")
              : `
                <div class="erp-notification-empty">
                  <div class="erp-notification-empty__icon">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"
                        fill="none" stroke="currentColor"
                        stroke-width="1.6" stroke-linecap="round"/>
                      <path d="M10 21h4"
                        fill="none" stroke="currentColor"
                        stroke-width="1.6" stroke-linecap="round"/>
                    </svg>
                  </div>
                  <strong>You're all caught up</strong>
                  <p>New updates will appear here.</p>
                </div>
              `
          }
        </div>
      </aside>
    `;

    container.querySelectorAll('[data-panel-action]').forEach(button => {
      button.addEventListener("click", () => {
        const action = button.dataset.panelAction;

        if (action === "close") {
          destroy();
        }

        if (action === "mark-all") {
          notifications.markAllAsRead({
            recipientRole: roleId,
            recipientUserId: userId
          });
          render();
        }

        if (action === "mark-read") {
          notifications.markAsRead(button.dataset.id);
          render();
        }
<<<<<<< HEAD
=======

        if (action === "open-request") {
          notifications.markAsRead(button.dataset.id);
          window.dispatchEvent(new CustomEvent("erp:navigate", {
            detail: { moduleId: button.dataset.module }
          }));
          destroy();
        }
>>>>>>> 7249f9c (create real-estate inventory)
      });
    });
  }

  function open() {
    render();
    container.hidden = false;
    document.body.classList.add("erp-notification-open");
  }

  function destroy() {
    container.hidden = true;
    container.innerHTML = "";
    document.body.classList.remove("erp-notification-open");
  }

  return { open, close: destroy, render, destroy };
}

export default mountNotificationPanel;
