
/* =========================================================
   ESTATEPRO - AUDIT TRAIL
   Read-only activity history
   Search / filter / export
========================================================= */

import { storage } from "../assets/js/core/storage.js";
import { permissions } from "../assets/js/core/permissions.js";
import { auth } from "../assets/js/core/auth.js";

let root;
let role;
let user;

let search = "";
let actionFilter = "All";
let moduleFilter = "All";
let dateFilter = "";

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
    return permissions.can(role, "audit", action);
}

function getActionTone(action) {
    const normalized = String(action || "").toUpperCase();

    if (/(REJECT|DENY|DELETE|REMOVE|ARCHIVE|FAIL|ERROR)/.test(normalized)) {
        return "danger";
    }

    if (/(APPROVE|CREATE|UPLOAD|COMPLETE|SUCCESS|NEW_VERSION)/.test(normalized)) {
        return "success";
    }

    if (/(UPDATE|EDIT|PENDING|SUBMIT)/.test(normalized)) {
        return "warning";
    }

    if (/(DOWNLOAD|VIEW|EXPORT|READ)/.test(normalized)) {
        return "info";
    }

    return "neutral";
}

function getLogs() {
    return storage.getAuditLogs(5000);
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString("en-GB");
}

function getFilteredLogs() {

    const logs = getLogs();

    return logs.filter(item => {

        const searchable = [
            item.user_id,
            item.action,
            item.collection,
            item.record_id,
            item.description
        ].join(" ").toLowerCase();

        const matchesSearch = searchable.includes(
            search.toLowerCase()
        );

        const matchesAction =
            actionFilter === "All" ||
            item.action === actionFilter;

        const matchesModule =
            moduleFilter === "All" ||
            item.collection === moduleFilter;

        const matchesDate =
            !dateFilter ||
            item.created_at?.slice(0, 10) === dateFilter;

        return (
            matchesSearch &&
            matchesAction &&
            matchesModule &&
            matchesDate
        );
    });
}

function render() {

    const logs = getLogs();
    const filtered = getFilteredLogs();

    const modules = [
        ...new Set(
            logs.map(item => item.collection).filter(Boolean)
        )
    ];

    const actions = [
        ...new Set(
            logs.map(item => item.action).filter(Boolean)
        )
    ];

    const today = new Date().toISOString().slice(0, 10);

    const todayCount = logs.filter(item =>
        item.created_at?.slice(0, 10) === today
    ).length;

    root.innerHTML = `
        <section class="audit-module">

            <header class="audit-header">
                <div>
                    <span class="audit-eyebrow">SYSTEM GOVERNANCE</span>
                    <h1>Audit Trail</h1>
                    <p>Monitor user activities and system changes.</p>
                </div>

                ${
                    can("export")
                    ? `<button
                        class="audit-export"
                        data-action="export">
                        Export CSV
                       </button>`
                    : ""
                }
            </header>

            <div class="audit-stats">

                <article>
                    <span>Total Activities</span>
                    <strong>${logs.length}</strong>
                </article>

                <article>
                    <span>Today's Activities</span>
                    <strong>${todayCount}</strong>
                </article>

                <article>
                    <span>Active Modules</span>
                    <strong>${modules.length}</strong>
                </article>

                <article>
                    <span>Filtered Results</span>
                    <strong>${filtered.length}</strong>
                </article>

            </div>

            <div class="audit-filters">

                <input
                    id="audit-search"
                    type="search"
                    placeholder="Search user, record or activity..."
                    value="${escapeHTML(search)}"
                >

                <select id="audit-action">
                    <option value="All">All Actions</option>

                    ${actions.map(action => `
                        <option
                            value="${escapeHTML(action)}"
                            ${actionFilter === action ? "selected" : ""}>
                            ${escapeHTML(action)}
                        </option>
                    `).join("")}
                </select>

                <select id="audit-module">
                    <option value="All">All Modules</option>

                    ${modules.map(module => `
                        <option
                            value="${escapeHTML(module)}"
                            ${moduleFilter === module ? "selected" : ""}>
                            ${escapeHTML(module)}
                        </option>
                    `).join("")}
                </select>

                <input
                    id="audit-date"
                    type="date"
                    value="${escapeHTML(dateFilter)}"
                >

                <button
                    class="audit-reset"
                    data-action="reset">
                    Reset
                </button>

            </div>

            <div class="audit-table-wrap">
                <table class="audit-table">

                    <thead>
                        <tr>
                            <th>Timestamp</th>
                            <th>User ID</th>
                            <th>Action</th>
                            <th>Module</th>
                            <th>Record ID</th>
                            <th>Description</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${
                            filtered.length
                            ? filtered.map(item => `
                                <tr>
                                    <td>${formatDate(item.created_at)}</td>
                                    <td>${escapeHTML(item.user_id)}</td>
                                    <td>
                                        <span class="audit-action audit-action--${getActionTone(item.action)}">
                                            ${escapeHTML(item.action)}
                                        </span>
                                    </td>
                                    <td>${escapeHTML(item.collection)}</td>
                                    <td>${escapeHTML(item.record_id)}</td>
                                    <td>${escapeHTML(item.description)}</td>
                                </tr>
                            `).join("")
                            : `
                                <tr>
                                    <td colspan="6" class="audit-empty">
                                        No activity found.
                                    </td>
                                </tr>
                            `
                        }
                    </tbody>

                </table>
            </div>

            <p class="audit-note">
                Audit history is read-only from this interface.
                Records are retained by the central storage service.
            </p>

        </section>
    `;

    $("#audit-search").addEventListener("input", event => {
        search = event.target.value;
        render();

        const input = $("#audit-search");
        input.focus();
        input.setSelectionRange(search.length, search.length);
    });

    $("#audit-action").onchange = event => {
        actionFilter = event.target.value;
        render();
    };

    $("#audit-module").onchange = event => {
        moduleFilter = event.target.value;
        render();
    };

    $("#audit-date").onchange = event => {
        dateFilter = event.target.value;
        render();
    };

    root.querySelector("[data-action='export']")
        ?.addEventListener("click", exportCSV);

    root.querySelector("[data-action='reset']")
        ?.addEventListener("click", () => {
            search = "";
            actionFilter = "All";
            moduleFilter = "All";
            dateFilter = "";
            render();
        });
}

function csvCell(value) {
    let text = String(value ?? "");

    // Prevent spreadsheet formula injection.
    if (/^[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
}

function exportCSV() {

    if (!can("export")) {
        alert("You do not have export permission.");
        return;
    }

    const logs = getFilteredLogs();

    const rows = [
        [
            "Timestamp",
            "User ID",
            "Action",
            "Module",
            "Record ID",
            "Description"
        ],

        ...logs.map(item => [
            item.created_at,
            item.user_id,
            item.action,
            item.collection,
            item.record_id,
            item.description
        ])
    ];

    const csv = rows.map(row =>
        row.map(csvCell).join(",")
    ).join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `estatepro-audit-${Date.now()}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    storage.logActivity(
        "AUDIT_EXPORT",
        "audit_logs",
        "csv-export",
        {
            user_id: user.id,
            description: `${logs.length} audit records exported.`
        }
    );
}

export function initAudit(container, roleId, currentUser) {

    root = container;
    role = roleId;
    user = currentUser || auth.getUser();

    if (!can("view")) {
        root.textContent = "Access denied.";
        return;
    }

    render();

    const refresh = () => render();

    window.addEventListener(
        "erp:audit-updated",
        refresh
    );

    window.addEventListener(
        "storage",
        refresh
    );

    return () => {
        window.removeEventListener(
            "erp:audit-updated",
            refresh
        );

        window.removeEventListener(
            "storage",
            refresh
        );
    };
}
