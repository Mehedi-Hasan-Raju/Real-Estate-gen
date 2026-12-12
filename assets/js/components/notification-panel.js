
import { notifications } from "../core/notifications.js";

const REQUEST_MODULES = new Set([
  "comparison",
  "payment-requests",
  "bills",
  "requisitions",
  "grn",
  "inventory"
]);

/* =========================================================
   NOTIFICATION PANEL
   - User-specific read state
   - User-specific deleted state
   - Approval / Task / Deadline categories
   - Mark all as read
   - Individual mark as read
========================================================= */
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

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

/**
 * Returns whether this notification has been read
 * by the currently logged-in user.
 *
 * Supports the new readBy array and legacy read boolean.
 */
function isReadByUser(item, userId) {
  if (Array.isArray(item.readBy)) {
    return item.readBy.includes(userId);
  }

  // Backward compatibility with old notifications.
  return Boolean(item.read);
}

/**
 * Returns whether this notification was deleted
 * for the currently logged-in user.
 */
function isDeletedForUser(item, userId) {
  if (!Array.isArray(item.deletedFor)) {
    return false;
  }

  return item.deletedFor.includes(userId);
}

/**
 * Only the three supported notification categories
 * are displayed.
 */
function getCategoryLabel(category) {
  const labels = {
    approval: "Approval",
    task: "Task",
    deadline: "Deadline"
  };

  return labels[String(category || "").toLowerCase()] || "Task";
}

export function mountNotificationPanel(container, user = {}) {
  if (!container) {
    throw new Error("Notification panel container was not found.");
  }

  const roleId = user.roleId || user.role;
  const userId = user.id || user.userId;

  if (!userId) {
    throw new Error(
      "A valid user ID is required to mount the notification panel."
    );
  }

  /**
   * Get notifications visible to this user.
   *
   * The central notification service handles recipient
   * visibility. This component additionally handles
   * user-specific deleted state.
   */
  function getVisibleNotifications() {
    return notifications.getAll().filter(item => {
      const roleMatches =
        !item.recipientRole ||
        item.recipientRole === roleId;

      const userMatches =
        !item.recipientUserId ||
        item.recipientUserId === userId;

      const deletedForUser = isDeletedForUser(item, userId);

      return roleMatches && userMatches && !deletedForUser;
    });
  }

  function render() {
    const items = getVisibleNotifications();

    const unreadCount = items.filter(item =>
      !isReadByUser(item, userId)
    ).length;

    container.innerHTML = `
      <div
        class="erp-notification-backdrop"
        data-panel-action="close"
      ></div>

      <aside
        class="erp-notification-panel"
        aria-label="Notifications"
      >

        <!-- HEADER -->
        <div class="erp-notification-panel__header">
          <div>
            <span class="erp-section-eyebrow">
              ACTIVITY CENTER
            </span>

            <h2>Notifications</h2>

            <p>
              ${unreadCount}
              unread notification${unreadCount === 1 ? "" : "s"}
            </p>
          </div>

          <button
            type="button"
            class="erp-icon-button"
            data-panel-action="close"
            aria-label="Close notifications"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </div>

        <!-- TOOLBAR -->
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

        <!-- NOTIFICATION LIST -->
        <div class="erp-notification-list">

          ${
            items.length
              ? items.map(item => {
                  const read = isReadByUser(item, userId);
                  const category = getCategoryLabel(item.category);

                  return `
                    <article
                      class="
                        erp-notification-item
                        ${read ? "" : "is-unread"}
                      "
                      data-notification-id="${escapeHTML(item.id)}"
                    >

                      <span
                        class="
                          erp-notification-item__dot
                          type-${escapeHTML(item.type || "info")}
                        "
                      ></span>

                      <div class="erp-notification-item__content">

                        <strong>
                          ${escapeHTML(item.title)}
                        </strong>

                        <p>
                          ${escapeHTML(item.message)}
                        </p>

                        <div class="erp-notification-item__meta">
                          <span
                            class="
                              erp-notification-category
                              erp-notification-category--${escapeHTML(
                                String(item.category || "task").toLowerCase()
                              )}
                            "
                          >
                            ${escapeHTML(category)}
                          </span>

                          <time>
                            ${escapeHTML(formatTime(item.createdAt))}
                          </time>
                        </div>

                        ${REQUEST_MODULES.has(item.module) ? `
                          <button
                            type="button"
                            class="erp-text-button"
                            data-panel-action="open-request"
                            data-module="${escapeHTML(item.module)}"
                            data-id="${escapeHTML(item.id)}"
                          >Review request</button>
                        ` : ""}

                      </div>

                      <button
                        type="button"
                        class="erp-notification-item__read"
                        data-panel-action="mark-read"
                        data-id="${escapeHTML(item.id)}"
                        ${read ? "disabled" : ""}
                        aria-label="Mark notification as read"
                        title="${read ? "Already read" : "Mark as read"}"
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            d="M5 12l4 4L19 6"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                        </svg>
                      </button>

                    </article>
                  `;
                }).join("")
              : `
                <div class="erp-notification-empty">

                  <div class="erp-notification-empty__icon">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.6"
                        stroke-linecap="round"
                      />

                      <path
                        d="M10 21h4"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.6"
                        stroke-linecap="round"
                      />
                    </svg>
                  </div>

                  <strong>You're all caught up</strong>

                  <p>
                    New updates will appear here.
                  </p>

                </div>
              `
          }

        </div>
      </aside>
    `;

    attachEvents();
  }

  /**
   * Attach panel actions after rendering.
   */
  function attachEvents() {
    container
      .querySelectorAll("[data-panel-action]")
      .forEach(button => {
        button.addEventListener("click", () => {
          const action = button.dataset.panelAction;

          switch (action) {
            case "close":
              destroy();
              break;

            case "mark-all":
              markAllAsRead();
              break;

            case "mark-read":
              markAsRead(button.dataset.id);
              break;

            case "open-request":
              notifications.markAsRead(button.dataset.id);
              window.dispatchEvent(new CustomEvent("erp:navigate", {
                detail: { moduleId: button.dataset.module }
              }));
              destroy();
              break;

            default:
              break;
          }
        });
      });
  }

  /**
   * Mark all visible notifications as read
   * for the current user only.
   */
  function markAllAsRead() {
    notifications.markAllAsRead({
      recipientRole: roleId,
      recipientUserId: userId
    });

    render();
  }

  /**
   * Mark one notification as read
   * for the current user only.
   */
  function markAsRead(notificationId) {
    if (!notificationId) return;

    notifications.markAsRead(notificationId);

    render();
  }

  /**
   * Open the notification panel.
   */
  function open() {
    render();

    container.hidden = false;

    document.body.classList.add(
      "erp-notification-open"
    );
  }

  /**
   * Close and clear the notification panel.
   */
  function destroy() {
    container.hidden = true;
    container.innerHTML = "";

    document.body.classList.remove(
      "erp-notification-open"
    );
  }

  return {
    open,
    close: destroy,
    render,
    destroy
  };
}

export default mountNotificationPanel;
