
/* =========================================================
   ESTATEPRO - DOCUMENT VAULT
   IndexedDB binary storage
   Central metadata storage
   Version history and access control
========================================================= */

import { storage } from "../assets/js/core/storage.js";
import { permissions } from "../assets/js/core/permissions.js";
import { auth } from "../assets/js/core/auth.js";
import { notifications } from "../assets/js/core/notifications.js";
import {
    VAULT_FILE_MAX_SIZE,
    closeVaultFileStore,
    deleteVaultFile,
    getVaultFile,
    isVaultFileTypeAllowed,
    openVaultFileStore,
    saveVaultFile
} from "../assets/js/core/document-vault-files.js";

const COLLECTION = "vault_documents";

const CATEGORIES = [
    "Deed",
    "Contract",
    "NOC",
    "Drawing",
    "Specification",
    "Invoice",
    "Finance",
    "NID",
    "Other"
];

let root;
let user;
let role;

let search = "";
let categoryFilter = "All";
let projectFilter = "";
let documents = [];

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
    return permissions.can(role, "documents", action);
}

function canAccessDocument(doc) {
    const roles = doc.accessRoles;

    if (!Array.isArray(roles) || roles.length === 0) {
        return role === "admin";
    }

    return roles.includes("all") || roles.includes(role);
}

function releasedVersionEntry(doc) {
    const version = Number(doc.releasedVersion);
    if (!version) return null;
    if (version === Number(doc.version)) {
        return { version, fileId: doc.fileId, fileName: doc.fileName };
    }
    return (doc.versions || []).find(item => Number(item.version) === version) || null;
}

function getVisibleDocuments() {
    return storage.getAll(COLLECTION).filter(doc =>
        !doc.is_deleted && canAccessDocument(doc)
    );
}

function audit(action, doc, description, changes = null) {
    return storage.logActivity(
        action,
        COLLECTION,
        doc.id,
        {
            user_id: user.id,
            description,
            changes
        }
    );
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString("en-GB");
}

function formatSize(bytes) {
    if (!bytes) return "0 KB";

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function loadDocuments() {
    documents = getVisibleDocuments();
    render();
}

function render() {

    const projectName = doc =>
        String(doc.project || "").trim() || "General";
    const projects = [
        ...new Set(documents.map(projectName))
    ].sort((a, b) => a.localeCompare(b));

    const filtered = documents.filter(doc => {

        const text = [
            doc.name,
            doc.category,
            doc.project,
            doc.fileName
        ].join(" ").toLowerCase();

        const matchesSearch = text.includes(search.toLowerCase());

        const matchesCategory =
            categoryFilter === "All" ||
            doc.category === categoryFilter;

        const matchesProject =
            !projectFilter ||
            projectName(doc) === projectFilter;

        return matchesSearch && matchesCategory && matchesProject;
    });

    const totalVersions = documents.reduce(
        (total, doc) => total + 1 + (doc.versions?.length || 0),
        0
    );

    root.innerHTML = `
        <section class="dv-module">

            <header class="dv-header">
                <div>
                    <span class="dv-eyebrow">RECORDS & EVIDENCE</span>
                    <h1>Document Vault</h1>
                    <p>Centralized document and evidence management.</p>
                </div>

                ${
                    can("create")
                    ? `<button class="dv-primary" data-action="upload">
                        + Upload Document
                    </button>`
                    : ""
                }
            </header>

            <div class="dv-stats">
                <article>
                    <span>Total Documents</span>
                    <strong>${documents.length}</strong>
                </article>

                <article>
                    <span>Categories</span>
                    <strong>${new Set(documents.map(d => d.category)).size}</strong>
                </article>

                <article>
                    <span>Total Versions</span>
                    <strong>${totalVersions}</strong>
                </article>

                <article>
                    <span>My Role</span>
                    <strong>${escapeHTML(permissions.getRoleLabel(role))}</strong>
                </article>
            </div>

            <div class="dv-toolbar">
                <input
                    id="dv-search"
                    type="search"
                    placeholder="Search documents..."
                    value="${escapeHTML(search)}"
                >

                <select id="dv-category">
                    ${["All", ...CATEGORIES].map(category => `
                        <option
                            value="${escapeHTML(category)}"
                            ${categoryFilter === category ? "selected" : ""}>
                            ${escapeHTML(category)}
                        </option>
                    `).join("")}
                </select>

                <select id="dv-project">
                    <option value="">All Projects</option>
                    ${projects.map(project => `
                        <option
                            value="${escapeHTML(project)}"
                            ${projectFilter === project ? "selected" : ""}>
                            ${escapeHTML(project)}
                        </option>
                    `).join("")}
                </select>
            </div>

            <div class="dv-table-wrap">
                <table class="dv-table">
                    <thead>
                        <tr>
                            <th>Document</th>
                            <th>Category</th>
                            <th>Project</th>
                            <th>Version</th>
                            <th>Size</th>
                            <th>Uploaded By</th>
                            <th>Uploaded At</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${
                            filtered.length
                            ? filtered.map(doc => {
                                const siteEngineer = role === "engineer" && doc.architectManaged;
                                const released = siteEngineer ? releasedVersionEntry(doc) : null;
                                return `
                                <tr>
                                    <td>
                                        <strong>${escapeHTML(doc.name)}</strong>
                                        <small>${escapeHTML(doc.fileName)}</small>
                                    </td>

                                    <td>${escapeHTML(doc.category)}${doc.architectManaged ? `<small>${escapeHTML(doc.status || "Pending")} · ${doc.releasedVersion ? `site release v${doc.releasedVersion}` : "not released"}</small>` : ""}</td>
                                    <td>${escapeHTML(doc.project || "General")}</td>
                                    <td>v${doc.version}</td>
                                    <td>${formatSize(doc.fileSize)}</td>
                                    <td>${escapeHTML(doc.uploadedByName)}</td>
                                    <td>${formatDate(doc.created_at)}</td>

                                    <td class="dv-actions">

                                        ${
                                            can("view") && (!siteEngineer || released)
                                            ? `<button data-action="${siteEngineer ? "download-release" : "download"}" data-id="${doc.id}">
                                                ${siteEngineer ? `Download released v${released.version}` : "Download"}
                                            </button>`
                                            : siteEngineer
                                                ? '<button type="button" disabled>Not released</button>'
                                                : ""
                                        }

                                        ${
                                            can("view")
                                            ? `<button data-action="versions" data-id="${doc.id}">
                                                Versions
                                            </button>`
                                            : ""
                                        }

                                        ${
                                            can("edit") && !doc.architectManaged
                                            ? `<button data-action="version" data-id="${doc.id}">
                                                New Version
                                            </button>`
                                            : ""
                                        }

                                        ${
                                            can("edit") && !doc.architectManaged
                                            ? `<button data-action="edit" data-id="${doc.id}">
                                                Edit
                                            </button>`
                                            : ""
                                        }

                                        ${
                                            can("edit")
                                            ? `<button data-action="archive" data-id="${doc.id}">
                                                Archive
                                            </button>`
                                            : ""
                                        }

                                    </td>
                                </tr>
                            `}).join("")
                            : `<tr><td colspan="8" class="dv-empty">
                                No documents found.
                            </td></tr>`
                        }
                    </tbody>
                </table>
            </div>

            <div id="dv-modal"></div>

        </section>
    `;

    $("#dv-search").addEventListener("input", event => {
        search = event.target.value;
        render();

        const input = $("#dv-search");
        input.focus();
        input.setSelectionRange(search.length, search.length);
    });

    $("#dv-category").addEventListener("change", event => {
        categoryFilter = event.target.value;
        render();
    });

    $("#dv-project").addEventListener("change", event => {
        projectFilter = event.target.value;
        render();
    });

    root.querySelectorAll("[data-action]").forEach(button => {
        button.addEventListener("click", () => {
            handleAction(button.dataset.action, button.dataset.id);
        });
    });
}

function showModal(content) {
    $("#dv-modal").innerHTML = `
        <div class="dv-modal-backdrop">
            <div class="dv-modal">
                ${content}
            </div>
        </div>
    `;

    $("#dv-modal [data-close]")?.addEventListener("click", () => {
        $("#dv-modal").innerHTML = "";
    });
}

function uploadForm(existing = null) {

    if (existing?.architectManaged) {
        alert("Architect-controlled files must be revised and re-approved in the Architect Portal.");
        return;
    }

    if (existing && !can("edit")) return;
    if (!existing && !can("create")) return;

    const roleOptions = permissions.getRoles()
        .map(item => `
            <label class="dv-role-option">
                <input
                    type="checkbox"
                    name="accessRoles"
                    value="${escapeHTML(item.id)}"
                    ${existing?.accessRoles?.includes(item.id) ? "checked" : ""}
                    ${!existing && item.id === role ? "checked" : ""}>
                <span>${escapeHTML(item.label)}</span>
            </label>
        `).join("");

    showModal(`
        <form id="dv-upload-form">

            <h2>${existing ? "Upload New Version" : "Upload Document"}</h2>

            ${
                existing
                ? `<p class="dv-modal-description">
                    Current version: v${existing.version}
                   </p>`
                : `
                    <label>Document Title</label>
                    <input
                        name="name"
                        required
                        maxlength="150"
                        value="${escapeHTML(existing?.name || "")}"
                    >

                    <label>Category</label>
                    <select name="category" required>
                        ${CATEGORIES.map(category => `
                            <option
                                value="${category}"
                                ${existing?.category === category ? "selected" : ""}>
                                ${category}
                            </option>
                        `).join("")}
                    </select>

                    <label>Project Name</label>
                    <input
                        name="project"
                        maxlength="150"
                        value="${escapeHTML(existing?.project || "")}"
                    >

                    <fieldset class="dv-role-list">
                        <legend>Access Roles</legend>
                        ${roleOptions}
                    </fieldset>
                    <small>Choose who can access this document.</small>
                `
            }

            <label>Select File (Maximum 10 MB)</label>
            <input type="file" name="file" required>

            <div class="dv-modal-actions">
                <button type="button" data-close>Cancel</button>
                <button type="submit" class="dv-primary">Save Document</button>
            </div>

        </form>
    `);

    $("#dv-upload-form").addEventListener("submit", async event => {

        event.preventDefault();

        const form = event.currentTarget;
        const file = form.elements.file.files[0];

        if (!file) return;

        if (file.size > VAULT_FILE_MAX_SIZE) {
            alert("File size must not exceed 10 MB.");
            return;
        }

        if (!isVaultFileTypeAllowed(file)) {
            alert("Unsupported file type.");
            return;
        }

        const accessRoles = existing
            ? []
            : Array.from(
                form.querySelectorAll('input[name="accessRoles"]:checked')
            ).map(input => input.value);

        if (!existing && !accessRoles.length) {
            alert("Select at least one access role.");
            return;
        }

        const submitButton = form.querySelector('[type="submit"]');
        submitButton.disabled = true;

        const fileId = crypto.randomUUID();

        try {

            await saveVaultFile(fileId, file);

            if (existing) {

                const previousVersion = {
                    version: existing.version,
                    fileId: existing.fileId,
                    fileName: existing.fileName,
                    fileSize: existing.fileSize,
                    mimeType: existing.mimeType,
                    createdAt: existing.updated_at || existing.created_at
                };

                storage.update(COLLECTION, existing.id, {
                    fileId,
                    fileName: file.name,
                    fileSize: file.size,
                    mimeType: file.type,
                    version: existing.version + 1,
                    versions: [
                        ...(existing.versions || []),
                        previousVersion
                    ]
                });

                const updated = storage.getById(COLLECTION, existing.id);

                audit(
                    "DOCUMENT_NEW_VERSION",
                    updated,
                    `New version ${updated.version} uploaded.`
                );

            } else {
                const record = storage.create(COLLECTION, {
                    name: form.elements.name.value.trim(),
                    category: form.elements.category.value,
                    project: form.elements.project.value.trim(),

                    fileId,
                    fileName: file.name,
                    fileSize: file.size,
                    mimeType: file.type,

                    version: 1,
                    versions: [],

                    accessRoles,

                    uploadedBy: user.id,
                    uploadedByName: user.name,

                    is_deleted: false
                });

                audit(
                    "DOCUMENT_UPLOAD",
                    record,
                    "New document uploaded."
                );

            }

            notifications.create({
                title: "Document uploaded",
                message: `${file.name} was uploaded to Document Vault.`,
                type: "success",
                module: "documents",
                recipientRole: "admin"
            });

            $("#dv-modal").innerHTML = "";
            loadDocuments();

        } catch (error) {

            try {
                await deleteVaultFile(fileId);
            } catch (cleanupError) {
                console.error("Could not remove the failed Vault upload.", cleanupError);
            }
            console.error(error);
            alert(error.message || "Document upload failed.");

            submitButton.disabled = false;
        }
    });
}

async function downloadFile(fileId, fileName, doc, version = doc.version) {

    if (!can("view") || !canAccessDocument(doc)) {
        alert("Access denied.");
        return;
    }

    if (role === "engineer" && doc.architectManaged && Number(doc.releasedVersion) !== Number(version)) {
        throw new Error("Site engineers can download only the currently released architect revision.");
    }

    const blob = await getVaultFile(fileId);

    if (!blob) {
        throw new Error("File data not found.");
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    audit(
        "DOCUMENT_DOWNLOAD",
        doc,
        `Downloaded ${fileName}.`
    );
}

function showVersions(doc) {

    if (!can("view") || !canAccessDocument(doc)) return;

    const versions = [
        ...(doc.versions || []),
        {
            version: doc.version,
            fileId: doc.fileId,
            fileName: doc.fileName,
            createdAt: doc.updated_at || doc.created_at,
            current: true
        }
    ].sort((a, b) => b.version - a.version);

    showModal(`
        <h2>Version History</h2>
        <p class="dv-modal-description">${escapeHTML(doc.name)}</p>

        <div class="dv-version-list">
            ${versions.map(version => {
                const canDownloadVersion = !doc.architectManaged || role !== "engineer" || Number(doc.releasedVersion) === Number(version.version);
                return `
                <div class="dv-version-item">
                    <div>
                        <strong>Version ${version.version}</strong>
                        <small>${escapeHTML(version.fileName)}</small>
                        <small>${formatDate(version.createdAt)}</small>
                    </div>

                    <div>
                        ${
                            version.current && canDownloadVersion
                            ? `<span class="dv-current">${doc.architectManaged && role === "engineer" ? "Released current" : "Current"}</span>`
                            : !canDownloadVersion
                                ? `<span>Not released</span>`
                                : `<button
                                data-version-download="${escapeHTML(version.fileId)}"
                                data-version-name="${escapeHTML(version.fileName)}"
                                data-version="${version.version}">
                                Download
                               </button>`
                        }
                    </div>
                </div>
            `}).join("")}
        </div>

        <div class="dv-modal-actions">
            <button data-close>Close</button>
        </div>
    `);

    $("#dv-modal").querySelectorAll("[data-version-download]")
        .forEach(button => {
            button.addEventListener("click", async () => {
                try {
                    await downloadFile(
                        button.dataset.versionDownload,
                        button.dataset.versionName,
                        doc,
                        Number(button.dataset.version)
                    );
                } catch (error) {
                    alert(error.message);
                }
            });
        });
}

function editDocument(doc) {

    if (!can("edit") || !canAccessDocument(doc)) return;

    showModal(`
        <form id="dv-edit-form">

            <h2>Edit Document Details</h2>

            <label>Document Title</label>
            <input
                name="name"
                value="${escapeHTML(doc.name)}"
                required
                maxlength="150"
            >

            <label>Category</label>
            <select name="category">
                ${CATEGORIES.map(category => `
                    <option
                        value="${category}"
                        ${doc.category === category ? "selected" : ""}>
                        ${category}
                    </option>
                `).join("")}
            </select>

            <label>Project</label>
            <input
                name="project"
                value="${escapeHTML(doc.project || "")}"
                maxlength="150"
            >

            <div class="dv-modal-actions">
                <button type="button" data-close>Cancel</button>
                <button type="submit" class="dv-primary">Update</button>
            </div>

        </form>
    `);

    $("#dv-edit-form").onsubmit = event => {
        event.preventDefault();

        const form = event.currentTarget;

        const before = {
            name: doc.name,
            category: doc.category,
            project: doc.project
        };

        storage.update(COLLECTION, doc.id, {
            name: form.elements.name.value.trim(),
            category: form.elements.category.value,
            project: form.elements.project.value.trim()
        });

        audit(
            "DOCUMENT_EDIT",
            doc,
            "Document metadata updated.",
            { before }
        );

        $("#dv-modal").innerHTML = "";
        loadDocuments();
    };
}

function archiveDocument(doc) {

    if (!can("edit") || !canAccessDocument(doc)) return;

    if (!confirm(`Archive "${doc.name}"?`)) return;

    storage.remove(COLLECTION, doc.id);

    audit(
        "DOCUMENT_ARCHIVE",
        doc,
        "Document archived. Binary file retained."
    );

    loadDocuments();
}

async function handleAction(action, id) {

    const doc = documents.find(item => item.id === id);

    if (action === "upload" && can("create")) {
        uploadForm();
        return;
    }

    if (!doc || !canAccessDocument(doc)) return;

    try {

        if (action === "download" && can("view")) {
            await downloadFile(doc.fileId, doc.fileName, doc);
        }

        if (action === "download-release" && can("view")) {
            const released = releasedVersionEntry(doc);
            if (!released) throw new Error("No released version is available for site use.");
            await downloadFile(released.fileId, released.fileName, doc, released.version);
        }

        if (action === "versions" && can("view")) {
            showVersions(doc);
        }

        if (action === "version" && can("edit") && !doc.architectManaged) {
            uploadForm(doc);
        }

        if (action === "edit" && can("edit")) {
            editDocument(doc);
        }

        if (action === "archive" && can("edit")) {
            archiveDocument(doc);
        }

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

export async function initDocuments(container, roleId, currentUser) {

    root = container;
    role = roleId;
    user = currentUser || auth.getUser();

    if (!can("view")) {
        root.textContent = "Access denied.";
        return;
    }

    try {
        await openVaultFileStore();
        loadDocuments();
    } catch (error) {
        console.error(error);

        root.innerHTML = `
            <div class="dv-error">
                Document Vault could not initialize.
                Please check browser IndexedDB support.
            </div>
        `;
    }

    return () => {
        closeVaultFileStore().catch(error => console.error("Could not close the Document Vault file store.", error));
    };
}
