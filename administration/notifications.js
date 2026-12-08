
/* =========================================================
   ESTATEPRO - NOTIFICATION MANAGEMENT
   Role based notification delivery
   Read / Unread / Remove
========================================================= */

import { notifications } from "../assets/js/core/notifications.js";
import { permissions } from "../assets/js/core/permissions.js";
import { storage } from "../assets/js/core/storage.js";
import { auth } from "../assets/js/core/auth.js";

let root;
let role;
let user;

let filter = "All";
let search = "";

const $ = selector => root.querySelector(selector);

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function can(action) {
    return permissions.can(role, "notifications", action);
}

function formatDate(value) {
    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString("en-GB");
}

function getItems() {
    return notifications.getAll({
        limit: 1000
    });
}

function render() {

    const all = getItems();

    const unread = all.filter(item => !item.read).length;
    const read = all.length - unread;

    const filtered = all.filter(item => {

        const matchesFilter =
            filter === "All" ||
            (filter === "Unread" && !item.read) ||
            (filter === "Read" && item.read);

        const text = [
            item.title,
            item.message,
            item.module,
            item.type
        ].join(" ").toLowerCase();

        return (
            matchesFilter &&
            text.includes(search.toLowerCase())
        );
    });

    root.innerHTML = `
        <section class="ntf-module">

            <header class="ntf-header">
                <div>
                    <span class="ntf-eyebrow">COMMUNICATION CENTER</span>
                    <h1>Notifications</h1>
                    <p>Manage alerts, tasks and important system updates.</p>
                </div>

                ${
                    can("create")
                    ? `<div class="ntf-header-actions">
                        <button class="ntf-primary" data-action="create">
                            + Send Notification
                        </button>
                        <button class="ntf-primary" data-action="email">
                            Send Email
                        </button>
                       </div>`
                    : ""
                }
            </header>

            <div class="ntf-stats">

                <article>
                    <span>Total Notifications</span>
                    <strong>${all.length}</strong>
                </article>

                <article>
                    <span>Unread Notifications</span>
                    <strong>${unread}</strong>
                </article>

                <article>
                    <span>Read Notifications</span>
                    <strong>${read}</strong>
                </article>

            </div>

            <div class="ntf-toolbar">

                <input
                    type="search"
                    id="ntf-search"
                    placeholder="Search notifications..."
                    value="${escapeHTML(search)}"
                >

                <select id="ntf-filter">
                    ${["All", "Unread", "Read"].map(item => `
                        <option
                            value="${item}"
                            ${filter === item ? "selected" : ""}>
                            ${item}
                        </option>
                    `).join("")}
                </select>

                <button
                    class="ntf-secondary"
                    data-action="mark-all"
                    ${unread === 0 ? "disabled" : ""}>
                    Mark All as Read
                </button>

            </div>

            <div class="ntf-list">

                ${
                    filtered.length
                    ? filtered.map(item => `
                        <article class="ntf-card ${item.read ? "" : "is-unread"}">

                            <span class="ntf-indicator type-${escapeHTML(item.type)}"></span>

                            <div class="ntf-content">

                                <div class="ntf-card-heading">
                                    <strong>${escapeHTML(item.title)}</strong>
                                    <span>${escapeHTML(item.type)}</span>
                                </div>

                                <p>${escapeHTML(item.message)}</p>

                                <div class="ntf-meta">
                                    <span>Module: ${escapeHTML(item.module)}</span>
                                    <span>${formatDate(item.createdAt)}</span>
                                </div>

                            </div>

                            <div class="ntf-card-actions">

                                ${
                                    !item.read
                                    ? `<button
                                        data-action="read"
                                        data-id="${escapeHTML(item.id)}">
                                        Mark Read
                                       </button>`
                                    : `<span class="ntf-read-label">Read</span>`
                                }

                                ${
                                    can("edit")
                                    ? `<button
                                        data-action="remove"
                                        data-id="${escapeHTML(item.id)}">
                                        Remove
                                       </button>`
                                    : ""
                                }

                            </div>

                        </article>
                    `).join("")
                    : `
                        <div class="ntf-empty">
                            <h3>No notifications found</h3>
                            <p>There are no notifications in this view.</p>
                        </div>
                    `
                }

            </div>

            <div id="ntf-modal"></div>

        </section>
    `;

    $("#ntf-search").addEventListener("input", event => {
        search = event.target.value;
        render();

        const input = $("#ntf-search");
        input.focus();
        input.setSelectionRange(search.length, search.length);
    });

    $("#ntf-filter").onchange = event => {
        filter = event.target.value;
        render();
    };

    root.querySelectorAll("[data-action]").forEach(button => {
        button.addEventListener("click", () => {
            handleAction(
                button.dataset.action,
                button.dataset.id
            );
        });
    });
}

function showModal(content) {

    $("#ntf-modal").innerHTML = `
        <div class="ntf-modal-backdrop">
            <div class="ntf-modal">
                ${content}
            </div>
        </div>
    `;

    $("#ntf-modal [data-close]")?.addEventListener("click", () => {
        $("#ntf-modal").innerHTML = "";
    });
}

function createForm() {

    if (!can("create")) return;

    const senderRoleId = user?.roleId || user?.role || role;
    const roles = permissions.getRoles().filter(
        item => item.id !== senderRoleId
    );

    showModal(`
        <form id="ntf-create-form">

            <h2>Send Notification</h2>

            <label>Notification Title</label>
            <input
                name="title"
                required
                maxlength="150"
                placeholder="Enter notification title"
            >

            <label>Message</label>
            <textarea
                name="message"
                required
                maxlength="1000"
                placeholder="Write notification message..."
            ></textarea>

            <label>Notification Type</label>
            <select name="type">
                <option value="info">Information</option>
                <option value="success">Success</option>
                <option value="warning">Warning</option>
                <option value="error">Important / Error</option>
            </select>

            <label>Recipient</label>
            <select name="recipientType">
                <option value="all">All Users</option>
                <option value="role">Specific Role</option>
            </select>

            <label>Recipient Role</label>
            <select name="recipientRole" required>
                <option value="" selected disabled>Select a role</option>
                ${roles.map(item => `
                    <option value="${escapeHTML(item.id)}">
                        ${escapeHTML(item.label)}
                    </option>
                `).join("")}
            </select>

            <div class="ntf-modal-actions">
                <button type="button" data-close>Cancel</button>
                <button type="submit" class="ntf-primary">
                    Send Notification
                </button>
            </div>

        </form>
    `);

    const form = $("#ntf-create-form");

    const recipientType = form.elements.recipientType;
    const recipientRole = form.elements.recipientRole;

    function updateRecipientFields() {
        recipientRole.disabled = recipientType.value !== "role";
    }

    recipientType.addEventListener(
        "change",
        updateRecipientFields
    );

    updateRecipientFields();

    form.addEventListener("submit", event => {

        event.preventDefault();

        if (!can("create")) {
            alert("You do not have permission.");
            return;
        }

        const title = form.elements.title.value.trim();
        const message = form.elements.message.value.trim();

        if (!title || !message) return;

        const target = recipientType.value;

        const roleTarget =
            target === "role"
                ? recipientRole.value
                : null;

        if (
            target === "self" ||
            (target === "role" && roleTarget === senderRoleId)
        ) {
            alert("You cannot send a notification to yourself.");
            return;
        }

        try {

            const notification = notifications.create({
                title,
                message,
                type: form.elements.type.value,
                recipientRole: roleTarget,
                excludeCreator: true,
                module: "system"
            });

            storage.logActivity(
                "NOTIFICATION_CREATED",
                "notifications",
                notification.id,
                {
                    user_id: user.id,
                    description: `Notification created for ${target}.`
                }
            );

            $("#ntf-modal").innerHTML = "";

            render();

        } catch (error) {
            console.error(error);
            alert(error.message || "Notification could not be created.");
        }
    });
}

function createEmailForm() {

    if (!can("create")) return;

    const roles = permissions.getRoles();

    showModal(`
        <form id="ntf-email-form">

            <h2>Send Email</h2>
            <p class="ntf-modal-description">
                Choose a role and enter the email subject and description.
            </p>

            <label>Recipient Role</label>
            <select name="recipientRole" required>
                <option value="" selected disabled>Select a role</option>
                ${roles.map(item => `
                    <option value="${escapeHTML(item.id)}">
                        ${escapeHTML(item.label)}
                    </option>
                `).join("")}
            </select>

            <label>Email Subject</label>
            <input
                name="subject"
                required
                maxlength="150"
                placeholder="Enter email subject"
            >

            <label>Description</label>
            <textarea
                name="message"
                required
                maxlength="1000"
                placeholder="Write the email description..."
            ></textarea>

            <p class="ntf-email-notice" role="status" aria-live="polite" hidden>
                Email delivery is not integrated yet. Your message has not been sent.
            </p>

            <div class="ntf-modal-actions">
                <button type="button" data-close>Cancel</button>
                <button type="submit" class="ntf-primary">Send Email</button>
            </div>

        </form>
    `);

    const form = $("#ntf-email-form");

    form.addEventListener("submit", event => {
        event.preventDefault();

        if (!can("create")) {
            alert("You do not have permission.");
            return;
        }

        const roleId = form.elements.recipientRole.value;
        const subject = form.elements.subject.value.trim();
        const message = form.elements.message.value.trim();

        if (!roleId || !subject || !message) return;

        const notice = form.querySelector(".ntf-email-notice");
        notice.hidden = false;
        notice.textContent =
            `Email to ${permissions.getRoleLabel(roleId)} is ready, but delivery is not integrated yet.`;
    });
}

function handleAction(action, id) {

    if (action === "create" && can("create")) {
        createForm();
        return;
    }

    if (action === "email" && can("create")) {
        createEmailForm();
        return;
    }

    if (action === "read") {

        const success = notifications.markAsRead(id);

        if (success) render();

        return;
    }

    if (action === "mark-all") {

        notifications.markAllAsRead();

        render();

        return;
    }

    if (action === "remove" && can("edit")) {

        if (!confirm("Remove this notification?")) return;

        const success = notifications.remove(id);

        if (!success) return;

        storage.logActivity(
            "NOTIFICATION_REMOVED",
            "notifications",
            id,
            {
                user_id: user.id,
                description: "Notification removed."
            }
        );

        render();
    }
}

export function initNotifications(container, roleId, currentUser) {

    root = container;
    role = roleId;
    user = currentUser || auth.getUser();

    if (!can("view")) {
        root.textContent = "Access denied.";
        return;
    }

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
