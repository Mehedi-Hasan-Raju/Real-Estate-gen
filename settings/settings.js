
/* =========================================================
   ESTATEPRO - NOTIFICATION SETTINGS
   Admin configures Email and SMS per role.
   In-app notifications are always enabled.
========================================================= */

import { permissions } from "../assets/js/core/permissions.js";
import { auth } from "../assets/js/core/auth.js";

const STORAGE_KEY = "saas-notification-preferences";

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function readPreferences() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        return data && typeof data === "object" ? data : {};
    } catch {
        return {};
    }
}

function savePreferences(preferences) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));

    window.dispatchEvent(
        new CustomEvent("erp:notification-preferences-updated")
    );
}

function getRolePreferences(preferences, roleId) {
    return {
        email: Boolean(preferences[roleId]?.email),
        sms: Boolean(preferences[roleId]?.sms)
    };
}

function getDeliveryLabel(email, sms) {
    if (email && sms) return "Email + SMS";
    if (email) return "Email";
    if (sms) return "SMS";
    return "In-app only";
}

export function initSettingsModule(container, roleId, currentUser) {
    const user = currentUser || auth.getUser();

    if (roleId !== "admin") {
        container.innerHTML = `
            <section class="ns-access-denied">
                <div class="ns-access-icon">!</div>
                <h2>Administrator access required</h2>
                <p>Only an administrator can configure notification delivery preferences.</p>
            </section>
        `;
        return;
    }

    let preferences = readPreferences();

    function render() {
        const roles = permissions.getRoles();

        container.innerHTML = `
            <section class="ns-module">

                <header class="ns-header">
                    <div>
                        <span class="ns-eyebrow">WORKSPACE CONFIGURATION</span>
                        <h1>Settings</h1>
                        <p>Configure how each role receives system notifications.</p>
                    </div>
                </header>

                <section class="ns-section">
                    <div class="ns-section-heading">
                        <div>
                            <h2>Notification Preferences</h2>
                            <p>Choose whether each role should receive notifications through email, SMS or both.</p>
                        </div>
                        <span class="ns-admin-label">Admin configuration</span>
                    </div>

                    <div class="ns-info">
                        <strong>In-app notifications are always enabled.</strong>
                        <span>
                            If Email and SMS are both switched off, the role will receive notifications inside the ERP only.
                        </span>
                    </div>

                    <div class="ns-table-wrap">
                        <table class="ns-table">
                            <thead>
                                <tr>
                                    <th>Role</th>
                                    <th>Email</th>
                                    <th>SMS</th>
                                </tr>
                            </thead>

                            <tbody>
                                ${
                                    roles.map(role => {
                                        const pref = getRolePreferences(
                                            preferences,
                                            role.id
                                        );

                                        return `
                                            <tr>
                                                <td>
                                                    <div class="ns-role-name">
                                                        <strong>${escapeHTML(role.label)}</strong>
                                                        <span>${escapeHTML(role.id)}</span>
                                                    </div>
                                                </td>

                                                <td>
                                                    <label class="ns-toggle">
                                                        <input
                                                            type="checkbox"
                                                            data-channel="email"
                                                            data-role="${escapeHTML(role.id)}"
                                                            ${pref.email ? "checked" : ""}
                                                            aria-label="Enable email for ${escapeHTML(role.label)}"
                                                        >
                                                        <span class="ns-toggle-track"></span>
                                                    </label>
                                                </td>

                                                <td>
                                                    <label class="ns-toggle">
                                                        <input
                                                            type="checkbox"
                                                            data-channel="sms"
                                                            data-role="${escapeHTML(role.id)}"
                                                            ${pref.sms ? "checked" : ""}
                                                            aria-label="Enable SMS for ${escapeHTML(role.label)}"
                                                        >
                                                        <span class="ns-toggle-track"></span>
                                                    </label>
                                                </td>
                                            </tr>
                                        `;
                                    }).join("")
                                }
                            </tbody>
                        </table>
                    </div>

                    <div class="ns-footer">
                        <div>
                            <strong>Delivery preference</strong>
                            <p id="ns-summary">Preferences are saved automatically.</p>
                        </div>

                        <span class="ns-save-status" id="ns-save-status">
                            <span class="ns-status-dot"></span>
                            Saved
                        </span>
                    </div>
                </section>

                <section class="ns-note">
                    <h3>About email and SMS delivery</h3>
                    <p>
                        These switches store the administrator's delivery preferences.
                        Actual email and SMS delivery requires a backend notification service
                        and an email/SMS provider integration.
                    </p>
                </section>
            </section>
        `;

        container.querySelectorAll("[data-channel]").forEach(input => {
            input.addEventListener("change", () => {
                const targetRole = input.dataset.role;
                const channel = input.dataset.channel;

                preferences[targetRole] ||= {
                    email: false,
                    sms: false
                };

                preferences[targetRole][channel] = input.checked;

                savePreferences(preferences);
                updateSummary();
            });
        });

        updateSummary();
    }

    function updateSummary() {
        const roles = permissions.getRoles();

        const emailCount = roles.filter(role =>
            getRolePreferences(preferences, role.id).email
        ).length;

        const smsCount = roles.filter(role =>
            getRolePreferences(preferences, role.id).sms
        ).length;

        const summary = container.querySelector("#ns-summary");
        const status = container.querySelector("#ns-save-status");

        if (summary) {
            summary.textContent =
                `${emailCount} role(s) enabled for Email · ${smsCount} role(s) enabled for SMS.`;
        }

        if (status) {
            status.innerHTML = `
                <span class="ns-status-dot"></span>
                Saved
            `;
        }
    }

    render();
}
