
/* =========================================================
   ESTATEPRO - NOTIFICATION MANAGEMENT
   Simple category-based notification center

   Features:
   - All / Approval / Task / Deadline
   - Mark all as read
   - Delete all
   - Individual mark as read
   - Individual delete
   - User-specific read and delete state
========================================================= */

import { notifications } from "../assets/js/core/notifications.js";
import { permissions } from "../assets/js/core/permissions.js";
import { auth } from "../assets/js/core/auth.js";

let root;
let role;
let user;

let activeCategory = "all";

const $ = selector => root.querySelector(selector);

const CATEGORIES = [
    { id: "all", label: "All" },
    { id: "approval", label: "Approval" },
    { id: "task", label: "Task" },
    { id: "deadline", label: "Deadline" }
];

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function can(action) {
    return permissions.can(role, "notifications", action);
}

function formatDate(value) {
    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : new Intl.DateTimeFormat("en", {
            dateStyle: "medium",
            timeStyle: "short"
        }).format(date);
}

/* ---------------------------------------------------------
   USER-SPECIFIC STATE
--------------------------------------------------------- */

function isReadByCurrentUser(item) {
    if (Array.isArray(item.readBy)) {
        return item.readBy.includes(user.id || user.userId);
    }

    // Backward compatibility with older notifications.
    return Boolean(item.read);
}

function isDeletedForCurrentUser(item) {
    if (!Array.isArray(item.deletedFor)) {
        return false;
    }

    return item.deletedFor.includes(user.id || user.userId);
}

/* ---------------------------------------------------------
   NOTIFICATION DATA
--------------------------------------------------------- */

function getItems() {
    return notifications.getAll({
        limit: 1000
    }).filter(item => {
        const category = String(item.category || "").toLowerCase();

        const supportedCategory = [
            "approval",
            "task",
            "deadline"
        ].includes(category);

        return supportedCategory && !isDeletedForCurrentUser(item);
    });
}

function getFilteredItems(items) {
    if (activeCategory === "all") {
        return items;
    }

    return items.filter(item =>
        String(item.category || "").toLowerCase() === activeCategory
    );
}

function getCategoryLabel(category) {
    const labels = {
        approval: "Approval",
        task: "Task",
        deadline: "Deadline"
    };

    return labels[String(category || "").toLowerCase()] || "Task";
}

/* ---------------------------------------------------------
   RENDER PAGE
--------------------------------------------------------- */

function render() {
    const allItems = getItems();
    const filteredItems = getFilteredItems(allItems);

    const unreadCount = allItems.filter(item =>
        !isReadByCurrentUser(item)
    ).length;

    root.innerHTML = `
        <section class="ntf-module">

            <!-- PAGE HEADER -->
            <header class="ntf-header">

                <div>
                    <span class="ntf-eyebrow">
                        COMMUNICATION CENTER
                    </span>

                    <h1>Notifications</h1>

                    <p>
                        Stay updated with approvals, tasks and deadlines.
                    </p>
                </div>

                <div class="ntf-header-actions">

                    <button
                        type="button"
                        class="ntf-secondary"
                        data-action="mark-all"
                        ${unreadCount === 0 ? "disabled" : ""}
                    >
                        Mark All as Read
                    </button>

                    <button
                        type="button"
                        class="ntf-danger"
                        data-action="delete-all"
                        ${allItems.length === 0 ? "disabled" : ""}
                    >
                        Delete All
                    </button>

                </div>

            </header>

            <!-- CATEGORY TABS -->
            <div class="ntf-category-tabs" role="tablist" aria-label="Notification categories">

                ${CATEGORIES.map(category => `
                    <button
                        type="button"
                        role="tab"
                        class="ntf-category-tab ${
                            activeCategory === category.id ? "active" : ""
                        }"
                        data-category="${category.id}"
                        aria-selected="${activeCategory === category.id}"
                    >
                        ${category.label}
                    </button>
                `).join("")}

            </div>

            <!-- NOTIFICATION LIST -->
            <div class="ntf-list">

                ${
                    filteredItems.length
                    ? filteredItems.map(item => {
                        const isRead = isReadByCurrentUser(item);
                        const category = getCategoryLabel(item.category);

                        return `
                            <article class="ntf-card ${
                                isRead ? "" : "is-unread"
                            }">

                                <span
                                    class="ntf-indicator type-${escapeHTML(
                                        item.type || "info"
                                    )}">
                                </span>

                                <div class="ntf-content">

                                    <div class="ntf-card-heading">

                                        <strong>
                                            ${escapeHTML(item.title)}
                                        </strong>

                                        <span class="ntf-category-badge ntf-category-${escapeHTML(
                                            String(item.category || "task").toLowerCase()
                                        )}">
                                            ${escapeHTML(category)}
                                        </span>

                                    </div>

                                    <p>
                                        ${escapeHTML(item.message)}
                                    </p>

                                    <div class="ntf-meta">
                                        <span>
                                            ${escapeHTML(formatDate(item.createdAt))}
                                        </span>
                                    </div>

                                </div>

                                <div class="ntf-card-actions">

                                    ${
                                        !isRead
                                        ? `
                                            <button
                                                type="button"
                                                class="ntf-read-button"
                                                data-action="read"
                                                data-id="${escapeHTML(item.id)}"
                                            >
                                                Mark Read
                                            </button>
                                        `
                                        : `
                                            <span class="ntf-read-label">
                                                Read
                                            </span>
                                        `
                                    }

                                    <button
                                        type="button"
                                        class="ntf-delete-button"
                                        data-action="delete"
                                        data-id="${escapeHTML(item.id)}"
                                    >
                                        Delete
                                    </button>

                                </div>

                            </article>
                        `;
                    }).join("")
                    : `
                        <div class="ntf-empty">

                            <div class="ntf-empty-icon">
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

                            <h3>No notifications</h3>

                            <p>
                                There are no ${
                                    activeCategory === "all"
                                        ? ""
                                        : escapeHTML(activeCategory) + " "
                                }notifications to display.
                            </p>

                        </div>
                    `
                }

            </div>

        </section>
    `;

    attachEvents();
}

/* ---------------------------------------------------------
   EVENT LISTENERS
--------------------------------------------------------- */

function attachEvents() {

    // Category tabs
    root.querySelectorAll("[data-category]").forEach(button => {
        button.addEventListener("click", () => {
            activeCategory = button.dataset.category;
            render();
        });
    });

    // Page actions
    root.querySelectorAll("[data-action]").forEach(button => {
        button.addEventListener("click", () => {
            handleAction(
                button.dataset.action,
                button.dataset.id
            );
        });
    });
}

/* ---------------------------------------------------------
   ACTION HANDLER
--------------------------------------------------------- */

function handleAction(action, id) {

    switch (action) {

        case "read": {
            if (!id) return;

            const success = notifications.markAsRead(id);

            if (success) {
                render();
            }

            break;
        }

        case "mark-all": {
            const userId = user.id || user.userId;

            notifications.markAllAsRead({
                recipientRole: role,
                recipientUserId: userId
            });

            render();
            break;
        }

        case "delete": {
            if (!id) return;

            if (!confirm("Delete this notification?")) {
                return;
            }

            const success = notifications.remove(id);

            if (success) {
                render();
            }

            break;
        }

        case "delete-all": {
            const allItems = getItems();

            if (!allItems.length) return;

            if (!confirm("Delete all your notifications?")) {
                return;
            }

            notifications.clear();

            render();
            break;
        }

        default:
            break;
    }
}

/* ---------------------------------------------------------
   INITIALIZE MODULE
--------------------------------------------------------- */

export function initNotifications(container, roleId, currentUser) {

    root = container;
    role = roleId;
    user = currentUser || auth.getUser();

    if (!user) {
        root.textContent = "Please log in to view notifications.";
        return;
    }

    if (!can("view")) {
        root.innerHTML = `
            <section class="ntf-access-denied">
                <h2>Access Denied</h2>
                <p>You do not have permission to view notifications.</p>
            </section>
        `;

        return;
    }

    activeCategory = "all";

    render();

    const update = () => render();

    window.addEventListener(
        "erp:notifications-updated",
        update
    );

    return () => {
        window.removeEventListener(
            "erp:notifications-updated",
            update
        );
    };
}
