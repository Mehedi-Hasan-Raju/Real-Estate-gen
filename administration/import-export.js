
/* =========================================================
   ESTATEPRO - IMPORT / EXPORT CENTER
   File: administration/import-export.js

   Uses the existing EstateStorage engine.
   Scope: current company + current branch.
   Native formats: CSV and JSON.
   Excel: requires SheetJS (window.XLSX).
========================================================= */

import { storage } from "../assets/js/core/storage.js";
import { permissions } from "../assets/js/core/permissions.js";
import { auth } from "../assets/js/core/auth.js";

/* =========================================================
   01. CONFIGURATION
========================================================= */

const MODULE_ID = "import-export";
const MAX_FILE_SIZE = 20 * 1024 * 1024;

const COLLECTIONS = [
    { id: "projects", label: "Projects", group: "Project Management" },
    { id: "milestones", label: "Project Milestones", group: "Project Management" },
    { id: "tasks", label: "Tasks", group: "Project Management" },
    { id: "designs", label: "Designs & Drawings", group: "Project Management" },

    { id: "leads", label: "CRM Leads", group: "CRM & Sales" },
    { id: "customers", label: "Customers", group: "CRM & Sales" },
    { id: "bookings", label: "Sales Bookings", group: "CRM & Sales" },
    { id: "properties", label: "Properties", group: "CRM & Sales" },

    { id: "employees", label: "Employees", group: "Human Resources" },
    { id: "attendance", label: "Attendance", group: "Human Resources" },
    { id: "leave_requests", label: "Leave Requests", group: "Human Resources" },
    { id: "payroll", label: "Payroll", group: "Human Resources" },

    { id: "vendors", label: "Vendors", group: "Procurement & Inventory" },
    { id: "purchase_orders", label: "Purchase Orders", group: "Procurement & Inventory" },
    { id: "inventory", label: "Inventory", group: "Procurement & Inventory" },
    { id: "stock_movements", label: "Stock Movements", group: "Procurement & Inventory" },

    { id: "accounts", label: "Accounts", group: "Finance" },
    { id: "journal_entries", label: "Journal Entries", group: "Finance" },
    { id: "transactions", label: "Transactions", group: "Finance" },
    { id: "payments", label: "Payments", group: "Finance" },
    { id: "receipts", label: "Receipts", group: "Finance" },
    { id: "invoices", label: "Invoices", group: "Finance" },

    { id: "documents", label: "Documents", group: "Administration" },
    { id: "audit_logs", label: "Audit Logs", group: "Administration" }
];

const FORMAT_LABELS = {
    csv: "CSV",
    json: "JSON",
    xlsx: "Excel"
};

let root = null;
let currentRole = null;
let currentUser = null;

let activeTab = "overview";
let selectedCollection = "projects";
let selectedFile = null;
let parsedRows = [];
let parsedHeaders = [];
let previewRows = [];
let importMode = "skip";
let importErrors = [];
let lastOperation = null;

/* =========================================================
   02. HELPERS
========================================================= */

const $ = selector => root?.querySelector(selector);

const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

const makeId = () =>
    globalThis.crypto?.randomUUID?.() ||
    `EP-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const formatNumber = value =>
    Number(value || 0).toLocaleString("en-US");

const formatDate = value => {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString();
};

const formatBytes = bytes => {
    if (!bytes) return "0 Bytes";

    const units = ["Bytes", "KB", "MB", "GB"];
    const index = Math.min(
        Math.floor(Math.log(bytes) / Math.log(1024)),
        units.length - 1
    );

    return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
};

function can(action = "view") {
    return Boolean(
        currentRole &&
        permissions.can(currentRole, MODULE_ID, action)
    );
}

function getContext() {
    return storage.getContext();
}

function getCollectionConfig(id) {
    return COLLECTIONS.find(item => item.id === id) || null;
}

function getCollectionRecords(id) {
    return storage.getCollection(id);
}

function showNotice(message, type = "success") {
    const existing = $("#ie-notice");

    existing?.remove();

    const notice = document.createElement("div");

    notice.id = "ie-notice";
    notice.className = `ie-alert ie-alert-${type}`;
    notice.setAttribute("role", "status");
    notice.textContent = message;

    const page = $(".import-export-module");

    page?.prepend(notice);

    notice.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });

    window.setTimeout(() => notice.remove(), 5000);
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadJSON(data, filename) {
    const blob = new Blob(
        [JSON.stringify(data, null, 2)],
        { type: "application/json;charset=utf-8" }
    );

    downloadBlob(blob, filename);
}

function getTimestamp() {
    return new Date().toISOString().replace(/[:.]/g, "-");
}

/* =========================================================
   03. CSV PARSER / GENERATOR
========================================================= */

function parseCSVLine(line, delimiter = ",") {
    const values = [];
    let value = "";
    let insideQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (char === '"') {
            if (insideQuotes && line[i + 1] === '"') {
                value += '"';
                i++;
            } else {
                insideQuotes = !insideQuotes;
            }
        } else if (char === delimiter && !insideQuotes) {
            values.push(value);
            value = "";
        } else {
            value += char;
        }
    }

    values.push(value);

    return values;
}

function parseCSV(text) {
    const cleanText = String(text || "")
        .replace(/^\uFEFF/, "")
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n");

    const lines = cleanText
        .split("\n")
        .filter(line => line.trim() !== "");

    if (lines.length < 2) {
        throw new Error(
            "The CSV file must contain a header row and at least one data row."
        );
    }

    const firstLine = lines[0];

    const commaCount = (firstLine.match(/,/g) || []).length;
    const semicolonCount = (firstLine.match(/;/g) || []).length;
    const delimiter = semicolonCount > commaCount ? ";" : ",";

    const headers = parseCSVLine(lines[0], delimiter)
        .map(header => header.trim());

    if (!headers.length || headers.some(header => !header)) {
        throw new Error("The CSV file contains an empty column name.");
    }

    if (new Set(headers.map(item => item.toLowerCase())).size !== headers.length) {
        throw new Error("The CSV file contains duplicate column names.");
    }

    const rows = lines.slice(1).map((line, index) => {
        const values = parseCSVLine(line, delimiter);

        if (values.length > headers.length) {
            throw new Error(
                `Row ${index + 2} has more values than the header row.`
            );
        }

        const record = {};

        headers.forEach((header, columnIndex) => {
            record[header] = values[columnIndex] ?? "";
        });

        return record;
    });

    return { headers, rows };
}

function escapeCSV(value) {
    if (value === null || value === undefined) return "";

    let text;

    if (typeof value === "object") {
        text = JSON.stringify(value);
    } else {
        text = String(value);
    }

    if (/^[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
    }

    if (/[",\n\r]/.test(text)) {
        return `"${text.replace(/"/g, '""')}"`;
    }

    return text;
}

function createCSV(records) {
    if (!records.length) {
        return "";
    }

    const headers = [
        ...new Set(records.flatMap(record => Object.keys(record)))
    ];

    const rows = [
        headers.map(escapeCSV).join(","),
        ...records.map(record =>
            headers.map(header => escapeCSV(record[header])).join(",")
        )
    ];

    return "\uFEFF" + rows.join("\r\n");
}

/* =========================================================
   04. FILE PARSING
========================================================= */

async function readSelectedFile(file) {
    if (!file) {
        throw new Error("Please select a file.");
    }

    if (file.size > MAX_FILE_SIZE) {
        throw new Error("File size exceeds the 20 MB limit.");
    }

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["csv", "json", "xlsx"].includes(extension)) {
        throw new Error("Unsupported file type. Use CSV, JSON, or XLSX.");
    }

    if (extension === "csv") {
        const text = await file.text();
        return parseCSV(text);
    }

    if (extension === "json") {
        const text = await file.text();

        let parsed;

        try {
            parsed = JSON.parse(text);
        } catch {
            throw new Error("The JSON file is not valid.");
        }

        const rows = Array.isArray(parsed)
            ? parsed
            : Array.isArray(parsed.records)
                ? parsed.records
                : Array.isArray(parsed.data)
                    ? parsed.data
                    : null;

        if (!rows) {
            throw new Error(
                "JSON must contain an array of records, or a records/data array."
            );
        }

        if (!rows.length) {
            throw new Error("The selected JSON file contains no records.");
        }

        if (rows.some(row =>
            !row ||
            typeof row !== "object" ||
            Array.isArray(row)
        )) {
            throw new Error("Every JSON row must be an object.");
        }

        return {
            headers: [...new Set(rows.flatMap(row => Object.keys(row)))],
            rows
        };
    }

    if (extension === "xlsx") {
        if (!window.XLSX) {
            throw new Error(
                "Excel support is not loaded. Add the SheetJS XLSX library to import-export.html first."
            );
        }

        const buffer = await file.arrayBuffer();

        const workbook = window.XLSX.read(buffer, {
            type: "array",
            cellDates: false
        });

        const firstSheet = workbook.SheetNames[0];

        if (!firstSheet) {
            throw new Error("The Excel workbook has no worksheets.");
        }

        const worksheet = workbook.Sheets[firstSheet];

        const rows = window.XLSX.utils.sheet_to_json(worksheet, {
            defval: "",
            raw: false
        });

        if (!rows.length) {
            throw new Error("The selected worksheet contains no records.");
        }

        return {
            headers: [...new Set(rows.flatMap(row => Object.keys(row)))],
            rows
        };
    }

    throw new Error("Unsupported file format.");
}

/* =========================================================
   05. IMPORT VALIDATION
========================================================= */

function normalizeValue(value) {
    if (typeof value !== "string") return value;

    const trimmed = value.trim();

    if (trimmed === "") return "";

    if (/^(true|false)$/i.test(trimmed)) {
        return trimmed.toLowerCase() === "true";
    }

    if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
        return Number(trimmed);
    }

    return trimmed;
}

function validateImportedRecords(rows) {
    const context = getContext();
    const existing = getCollectionRecords(selectedCollection);

    const existingIds = new Set(
        existing.map(record => String(record.id || ""))
            .filter(Boolean)
    );

    const seenIds = new Set();
    const valid = [];
    const invalid = [];
    const duplicates = [];

    rows.forEach((rawRecord, index) => {
        const record = {};

        Object.entries(rawRecord).forEach(([key, value]) => {
            const cleanKey = String(key).trim();

            if (!cleanKey) return;

            record[cleanKey] = normalizeValue(value);
        });

        if (!Object.keys(record).length) {
            invalid.push({
                row: index + 2,
                reason: "Empty record",
                record
            });
            return;
        }

        if (
            record.company_id &&
            record.company_id !== context.company_id
        ) {
            invalid.push({
                row: index + 2,
                reason: "Record belongs to another company",
                record
            });
            return;
        }

        if (
            record.branch_id &&
            record.branch_id !== context.branch_id
        ) {
            invalid.push({
                row: index + 2,
                reason: "Record belongs to another branch",
                record
            });
            return;
        }

        if (!record.id) {
            record.id = makeId();
        }

        const id = String(record.id);

        if (seenIds.has(id)) {
            duplicates.push({
                row: index + 2,
                reason: "Duplicate ID inside uploaded file",
                record
            });
            return;
        }

        seenIds.add(id);

        if (existingIds.has(id)) {
            duplicates.push({
                row: index + 2,
                reason: "ID already exists in this collection",
                record
            });
            return;
        }

        record.company_id = context.company_id;
        record.branch_id = context.branch_id;

        valid.push({
            row: index + 2,
            record
        });
    });

    return {
        valid,
        invalid,
        duplicates
    };
}

/* =========================================================
   06. IMPORT EXECUTION
========================================================= */

function executeImport() {
    if (!can("create")) {
        throw new Error("You do not have permission to import records.");
    }

    if (!previewRows.length) {
        throw new Error("There are no valid records to import.");
    }

    const existing = getCollectionRecords(selectedCollection);
    const existingById = new Map(
        existing.map((record, index) => [
            String(record.id || ""),
            index
        ])
    );

    let added = 0;
    let replaced = 0;
    let skipped = 0;

    const nextRecords = [...existing];

    previewRows.forEach(item => {
        const record = item.record;
        const id = String(record.id);

        const existingIndex = existingById.get(id);

        if (existingIndex !== undefined) {
            if (importMode === "replace") {
                nextRecords[existingIndex] = {
                    ...nextRecords[existingIndex],
                    ...record
                };
                replaced++;
            } else {
                skipped++;
            }

            return;
        }

        nextRecords.push(record);
        added++;
        existingById.set(id, nextRecords.length - 1);
    });

    if (added === 0 && replaced === 0) {
        throw new Error("No records were imported. All records were skipped.");
    }

    storage.saveCollection(selectedCollection, nextRecords);

    storage.logActivity(
        "DATA_IMPORT",
        selectedCollection,
        null,
        {
            imported: added,
            replaced,
            skipped,
            user_id: currentUser?.id || null,
            file_name: selectedFile?.name || "Unknown file"
        }
    );

    lastOperation = {
        type: "Import",
        collection: selectedCollection,
        added,
        replaced,
        skipped,
        date: new Date().toISOString()
    };

    resetImportState();
    render();

    showNotice(
        `Import completed: ${added} added, ${replaced} replaced, ${skipped} skipped.`
    );
}

function resetImportState() {
    selectedFile = null;
    parsedRows = [];
    parsedHeaders = [];
    previewRows = [];
    importErrors = [];

    if ($("#ie-file-input")) {
        $("#ie-file-input").value = "";
    }
}

/* =========================================================
   07. EXPORT
========================================================= */

function exportCollection(format) {
    if (!can("export")) {
        throw new Error("You do not have permission to export records.");
    }

    const config = getCollectionConfig(selectedCollection);

    if (!config) {
        throw new Error("Please select a valid dataset.");
    }

    const records = getCollectionRecords(selectedCollection);

    if (!records.length) {
        throw new Error("This collection has no records to export.");
    }

    const filename =
        `estatepro-${selectedCollection}-${getTimestamp()}`;

    if (format === "json") {
        downloadJSON({
            application: "EstatePro",
            type: "collection-export",
            collection: selectedCollection,
            company_id: getContext().company_id,
            branch_id: getContext().branch_id,
            exported_at: new Date().toISOString(),
            records
        }, `${filename}.json`);
    } else if (format === "csv") {
        const csv = createCSV(records);

        downloadBlob(
            new Blob([csv], {
                type: "text/csv;charset=utf-8"
            }),
            `${filename}.csv`
        );
    } else if (format === "xlsx") {
        if (!window.XLSX) {
            throw new Error(
                "Excel export is not available because SheetJS is not loaded."
            );
        }

        const worksheet = window.XLSX.utils.json_to_sheet(records);
        const workbook = window.XLSX.utils.book_new();

        window.XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            config.label.substring(0, 31)
        );

        window.XLSX.writeFile(workbook, `${filename}.xlsx`);
    }

    storage.logActivity(
        "DATA_EXPORT",
        selectedCollection,
        null,
        {
            format,
            record_count: records.length,
            user_id: currentUser?.id || null
        }
    );

    lastOperation = {
        type: "Export",
        collection: selectedCollection,
        count: records.length,
        format,
        date: new Date().toISOString()
    };

    render();

    showNotice(
        `${config.label} exported successfully as ${FORMAT_LABELS[format]}.`
    );
}

/* =========================================================
   08. FULL BACKUP / RESTORE
========================================================= */

function exportFullBackup() {
    if (!can("export")) {
        throw new Error("You do not have permission to export backups.");
    }

    const backup = storage.exportBackup();

    backup.backup_type = "central-storage";
    backup.created_by = currentUser?.id || null;
    backup.created_by_name = currentUser?.name || null;

    downloadJSON(
        backup,
        `estatepro-backup-${getTimestamp()}.json`
    );

    storage.logActivity(
        "FULL_BACKUP_EXPORT",
        "system",
        null,
        {
            collection_count: Object.keys(backup.collections || {}).length,
            user_id: currentUser?.id || null
        }
    );

    lastOperation = {
        type: "Full Backup",
        collection: "All central storage collections",
        date: new Date().toISOString()
    };

    render();

    showNotice("Central storage backup downloaded successfully.");
}

async function restoreBackup(file) {
    if (!can("approve")) {
        throw new Error("You do not have permission to restore a backup.");
    }

    if (!file) {
        throw new Error("Please select a backup file.");
    }

    if (file.size > MAX_FILE_SIZE) {
        throw new Error("Backup file exceeds the 20 MB limit.");
    }

    const text = await file.text();

    let backup;

    try {
        backup = JSON.parse(text);
    } catch {
        throw new Error("The backup file contains invalid JSON.");
    }

    if (
        backup?.application !== "EstatePro" ||
        !backup?.collections ||
        typeof backup.collections !== "object" ||
        Array.isArray(backup.collections)
    ) {
        throw new Error("This is not a valid EstatePro backup.");
    }

    const context = getContext();

    if (
        backup.company_id !== context.company_id ||
        backup.branch_id !== context.branch_id
    ) {
        throw new Error(
            "The backup belongs to a different company or branch. Restore cancelled."
        );
    }

    const collectionEntries = Object.entries(backup.collections);

    if (!collectionEntries.length) {
        throw new Error("The backup does not contain any collections.");
    }

    collectionEntries.forEach(([collection, records]) => {
        if (!/^[a-zA-Z0-9_-]+$/.test(collection)) {
            throw new Error(`Invalid collection name: ${collection}`);
        }

        if (!Array.isArray(records)) {
            throw new Error(`Invalid records in collection: ${collection}`);
        }

        records.forEach((record, index) => {
            if (
                !record ||
                typeof record !== "object" ||
                Array.isArray(record)
            ) {
                throw new Error(
                    `Invalid record in ${collection}, row ${index + 1}.`
                );
            }

            if (
                record.company_id !== context.company_id ||
                record.branch_id !== context.branch_id
            ) {
                throw new Error(
                    `Company or branch mismatch in ${collection}, row ${index + 1}.`
                );
            }
        });
    });

    const confirmed = window.confirm(
        `Restore ${collectionEntries.length} collections from this backup?\n\n` +
        "Existing records in those collections will be replaced. " +
        "Download a fresh backup before continuing."
    );

    if (!confirmed) return;

    // Validate everything before writing any collection.
    // Keep a rollback snapshot in case a storage write fails.
    const previous = {};

    collectionEntries.forEach(([collection]) => {
        previous[collection] = storage.getCollection(collection);
    });

    try {
        storage.importBackup(backup);
    } catch (error) {
        collectionEntries.forEach(([collection]) => {
            try {
                storage.saveCollection(collection, previous[collection]);
            } catch (rollbackError) {
                console.error(
                    `Rollback failed for ${collection}:`,
                    rollbackError
                );
            }
        });

        throw error;
    }

    lastOperation = {
        type: "Backup Restore",
        collection: `${collectionEntries.length} collections`,
        date: new Date().toISOString()
    };

    render();

    showNotice(
        `Backup restored successfully. ${collectionEntries.length} collections processed.`
    );
}

/* =========================================================
   09. RENDER HELPERS
========================================================= */

function renderCollectionOptions() {
    const groups = {};

    COLLECTIONS.forEach(item => {
        if (!groups[item.group]) groups[item.group] = [];
        groups[item.group].push(item);
    });

    return Object.entries(groups).map(([group, items]) => `
        <optgroup label="${escapeHTML(group)}">
            ${items.map(item => `
                <option
                    value="${escapeHTML(item.id)}"
                    ${selectedCollection === item.id ? "selected" : ""}>
                    ${escapeHTML(item.label)}
                </option>
            `).join("")}
        </optgroup>
    `).join("");
}

function renderStats() {
    const context = getContext();

    const totalRecords = COLLECTIONS.reduce(
        (sum, item) => sum + getCollectionRecords(item.id).length,
        0
    );

    const activeCollections = COLLECTIONS.filter(
        item => getCollectionRecords(item.id).length > 0
    ).length;

    return `
        <div class="ie-stats">
            <div class="ie-stat-card">
                <div class="ie-stat-top">
                    <span class="ie-stat-label">Available Datasets</span>
                    <span class="ie-stat-icon">▤</span>
                </div>
                <strong>${COLLECTIONS.length}</strong>
                <span class="ie-stat-note">Registered central collections</span>
            </div>

            <div class="ie-stat-card">
                <div class="ie-stat-top">
                    <span class="ie-stat-label">Stored Records</span>
                    <span class="ie-stat-icon">▦</span>
                </div>
                <strong>${formatNumber(totalRecords)}</strong>
                <span class="ie-stat-note">Across registered collections</span>
            </div>

            <div class="ie-stat-card">
                <div class="ie-stat-top">
                    <span class="ie-stat-label">Collections In Use</span>
                    <span class="ie-stat-icon">◫</span>
                </div>
                <strong>${activeCollections}</strong>
                <span class="ie-stat-note">Collections containing records</span>
            </div>

            <div class="ie-stat-card">
                <div class="ie-stat-top">
                    <span class="ie-stat-label">Current Branch</span>
                    <span class="ie-stat-icon">⌖</span>
                </div>
                <strong style="font-size:15px;overflow-wrap:anywhere;">
                    ${escapeHTML(context.branch_id)}
                </strong>
                <span class="ie-stat-note">
                    Company: ${escapeHTML(context.company_id)}
                </span>
            </div>
        </div>
    `;
}

function renderOverview() {
    return `
        <div class="ie-section-heading">
            <div>
                <h2>Data Management</h2>
                <p>Move, preserve, and manage your EstatePro business data.</p>
            </div>
        </div>

        <div class="ie-operation-grid">
            <div class="ie-operation-card">
                <div class="ie-operation-icon">⇧</div>
                <h3>Import Data</h3>
                <p>
                    Upload CSV, JSON, or Excel files. Review records,
                    identify duplicates, and import them into a selected dataset.
                </p>
                <div class="ie-operation-footer">
                    <div class="ie-format-list">
                        <span class="ie-format">CSV</span>
                        <span class="ie-format">JSON</span>
                        <span class="ie-format">XLSX*</span>
                    </div>
                    <button class="ie-btn ie-btn-primary" data-tab="import"
                        ${can("create") ? "" : "disabled"}>
                        Start Import
                    </button>
                </div>
            </div>

            <div class="ie-operation-card">
                <div class="ie-operation-icon">⇩</div>
                <h3>Export Data</h3>
                <p>
                    Export records from a selected central collection
                    into a portable file for reporting or external use.
                </p>
                <div class="ie-operation-footer">
                    <div class="ie-format-list">
                        <span class="ie-format">CSV</span>
                        <span class="ie-format">JSON</span>
                        <span class="ie-format">XLSX*</span>
                    </div>
                    <button class="ie-btn ie-btn-primary" data-tab="export"
                        ${can("export") ? "" : "disabled"}>
                        Start Export
                    </button>
                </div>
            </div>

            <div class="ie-operation-card">
                <div class="ie-operation-icon">▣</div>
                <h3>Full Backup</h3>
                <p>
                    Download a JSON backup of all collections managed by
                    the central EstatePro storage engine for this branch.
                </p>
                <div class="ie-operation-footer">
                    <div class="ie-format-list">
                        <span class="ie-format">JSON BACKUP</span>
                    </div>
                    <button class="ie-btn ie-btn-primary" data-action="backup"
                        ${can("export") ? "" : "disabled"}>
                        Download Backup
                    </button>
                </div>
            </div>

            <div class="ie-operation-card">
                <div class="ie-operation-icon">⟳</div>
                <h3>Restore Backup</h3>
                <p>
                    Restore a compatible EstatePro central-storage backup.
                    Existing records in included collections will be replaced.
                </p>
                <div class="ie-operation-footer">
                    <div class="ie-format-list">
                        <span class="ie-format">JSON BACKUP</span>
                    </div>
                    <button class="ie-btn ie-btn-danger" data-tab="restore"
                        ${can("approve") ? "" : "disabled"}>
                        Restore Backup
                    </button>
                </div>
            </div>
        </div>

        <div class="ie-alert ie-alert-warning">
            <strong>Note:</strong>
            This module currently manages collections registered with the
            central storage engine. Some legacy modules use separate
            LocalStorage keys and are not included in this backup.
            XLSX requires the SheetJS library.
        </div>

        ${renderLastOperation()}
    `;
}

function renderLastOperation() {
    if (!lastOperation) {
        return `
            <div class="ie-panel">
                <div class="ie-panel-header">
                    <div>
                        <h3>Recent Activity</h3>
                        <p>Your latest Import / Export operation will appear here.</p>
                    </div>
                </div>
                <div class="ie-empty-state">
                    <div class="ie-empty-icon">◷</div>
                    <h3>No recent operation</h3>
                    <p>Import, export, or back up data to see activity here.</p>
                </div>
            </div>
        `;
    }

    return `
        <div class="ie-panel">
            <div class="ie-panel-header">
                <div>
                    <h3>Last Operation</h3>
                    <p>Most recent operation in this session.</p>
                </div>
                <span class="ie-status ie-status-success">Completed</span>
            </div>
            <div class="ie-panel-body">
                <div class="ie-activity-item">
                    <div class="ie-activity-icon">✓</div>
                    <div class="ie-activity-content">
                        <strong>${escapeHTML(lastOperation.type)}</strong>
                        <p>${escapeHTML(lastOperation.collection || "")}</p>
                    </div>
                    <span class="ie-activity-time">
                        ${formatDate(lastOperation.date)}
                    </span>
                </div>
            </div>
        </div>
    `;
}

function renderImportTab() {
    return `
        <div class="ie-section-heading">
            <div>
                <h2>Import Records</h2>
                <p>Upload a file and review its data before saving.</p>
            </div>
        </div>

        <div class="ie-panel">
            <div class="ie-panel-header">
                <div>
                    <h3>1. Select Dataset</h3>
                    <p>Choose the central storage collection to receive the records.</p>
                </div>
            </div>
            <div class="ie-panel-body">
                <div class="ie-form-grid">
                    <div class="ie-field">
                        <label for="ie-import-collection">Dataset</label>
                        <select id="ie-import-collection">
                            ${renderCollectionOptions()}
                        </select>
                    </div>
                    <div class="ie-field">
                        <label>Import Permission</label>
                        <input value="${can("create") ? "Allowed" : "Not allowed"}" readonly>
                    </div>
                </div>
            </div>
        </div>

        <div class="ie-panel">
            <div class="ie-panel-header">
                <div>
                    <h3>2. Upload File</h3>
                    <p>Supported formats: CSV, JSON, and XLSX (SheetJS required).</p>
                </div>
            </div>
            <div class="ie-panel-body">
                <label class="ie-upload-zone" for="ie-file-input">
                    <span class="ie-upload-icon">⇧</span>
                    <strong>Choose a file or drag it here</strong>
                    <p>CSV, JSON, XLSX · Maximum file size 20 MB</p>
                    <span class="ie-upload-hint">Your file will be previewed before import.</span>
                    <input
                        type="file"
                        id="ie-file-input"
                        accept=".csv,.json,.xlsx,application/json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    >
                </label>

                <div id="ie-selected-file"></div>

                <div class="ie-flex ie-mt-15">
                    <button class="ie-btn ie-btn-primary" data-action="preview"
                        ${can("create") ? "" : "disabled"}>
                        Preview & Validate
                    </button>
                    <button class="ie-btn" data-action="reset-import">
                        Reset
                    </button>
                </div>
            </div>
        </div>

        <div id="ie-preview-area"></div>
    `;
}

function renderSelectedFile() {
    const target = $("#ie-selected-file");

    if (!target) return;

    if (!selectedFile) {
        target.innerHTML = "";
        return;
    }

    target.innerHTML = `
        <div class="ie-selected-file">
            <div class="ie-file-icon">▤</div>
            <div class="ie-file-info">
                <strong>${escapeHTML(selectedFile.name)}</strong>
                <span>${formatBytes(selectedFile.size)}</span>
            </div>
            <span class="ie-status ie-status-success">Selected</span>
        </div>
    `;
}

function renderPreview() {
    const target = $("#ie-preview-area");

    if (!target || !parsedRows.length) return;

    const validation = validateImportedRecords(parsedRows);

    previewRows = validation.valid;
    importErrors = [
        ...validation.invalid,
        ...validation.duplicates
    ];

    const sampleRows = [
        ...validation.valid.slice(0, 5),
        ...validation.invalid.slice(0, Math.max(0, 5 - validation.valid.length))
    ];

    target.innerHTML = `
        <div class="ie-panel">
            <div class="ie-panel-header">
                <div>
                    <h3>3. Import Preview</h3>
                    <p>
                        ${escapeHTML(selectedFile?.name || "")}
                        · ${parsedRows.length} records detected
                    </p>
                </div>
                <span class="ie-status ie-status-success">Validated</span>
            </div>

            <div class="ie-panel-body">
                <div class="ie-preview-stats">
                    <div class="ie-preview-stat is-valid">
                        <span>Valid records</span>
                        <strong>${validation.valid.length}</strong>
                    </div>
                    <div class="ie-preview-stat is-invalid">
                        <span>Invalid records</span>
                        <strong>${validation.invalid.length}</strong>
                    </div>
                    <div class="ie-preview-stat is-duplicate">
                        <span>Duplicate records</span>
                        <strong>${validation.duplicates.length}</strong>
                    </div>
                </div>

                <div class="ie-field ie-mb-15">
                    <label for="ie-duplicate-mode">Duplicate handling</label>
                    <select id="ie-duplicate-mode">
                        <option value="skip" ${importMode === "skip" ? "selected" : ""}>
                            Skip existing IDs
                        </option>
                        <option value="replace" ${importMode === "replace" ? "selected" : ""}>
                            Replace matching IDs
                        </option>
                    </select>
                    <small>
                        Records with an existing ID are skipped by default.
                        Replacement updates the existing record with imported fields.
                    </small>
                </div>

                <div class="ie-table-wrap">
                    <table class="ie-table">
                        <thead>
                            <tr>
                                <th>Row</th>
                                <th>Record ID</th>
                                <th>Preview</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${sampleRows.length ? sampleRows.map(item => {
                                const isValid = Boolean(item.record?.company_id);

                                return `
                                    <tr>
                                        <td>${item.row}</td>
                                        <td>${escapeHTML(item.record?.id || "—")}</td>
                                        <td>${escapeHTML(
                                            Object.entries(item.record || {})
                                                .slice(0, 3)
                                                .map(([key, value]) => `${key}: ${value}`)
                                                .join(" · ")
                                        )}</td>
                                        <td>
                                            <span class="ie-status ${
                                                isValid ? "ie-status-success" : "ie-status-danger"
                                            }">
                                                ${isValid ? "Valid" : "Invalid"}
                                            </span>
                                        </td>
                                    </tr>
                                `;
                            }).join("") : `
                                <tr>
                                    <td colspan="4" class="ie-table-empty">
                                        No valid records found.
                                    </td>
                                </tr>
                            `}
                        </tbody>
                    </table>
                </div>

                ${importErrors.length ? `
                    <div class="ie-alert ie-alert-warning ie-mt-15">
                        ${importErrors.length} record(s) need attention.
                        Invalid rows will not be imported.
                        Duplicate IDs are handled using the selected duplicate policy.
                    </div>
                ` : ""}

                <div class="ie-flex-between ie-mt-20">
                    <span class="ie-muted">
                        Ready to import ${previewRows.length} valid records.
                    </span>
                    <button class="ie-btn ie-btn-primary" data-action="execute-import"
                        ${previewRows.length && can("create") ? "" : "disabled"}>
                        Confirm Import
                    </button>
                </div>
            </div>
        </div>
    `;
}

function renderExportTab() {
    const config = getCollectionConfig(selectedCollection);
    const records = getCollectionRecords(selectedCollection);

    return `
        <div class="ie-section-heading">
            <div>
                <h2>Export Records</h2>
                <p>Choose a dataset and download its records.</p>
            </div>
        </div>

        <div class="ie-panel">
            <div class="ie-panel-header">
                <div>
                    <h3>Export Configuration</h3>
                    <p>Exports are restricted to the current company and branch context.</p>
                </div>
            </div>
            <div class="ie-panel-body">
                <div class="ie-form-grid">
                    <div class="ie-field">
                        <label for="ie-export-collection">Dataset</label>
                        <select id="ie-export-collection">
                            ${renderCollectionOptions()}
                        </select>
                    </div>
                    <div class="ie-field">
                        <label>Records available</label>
                        <input value="${formatNumber(records.length)} records" readonly>
                    </div>
                </div>

                <div class="ie-alert ie-alert-warning ie-mt-15">
                    Exported data may contain confidential customer, employee,
                    financial, or company information. Store exported files securely.
                </div>

                <div class="ie-section-heading ie-mt-20">
                    <div>
                        <h2>Choose Export Format</h2>
                        <p>Select the file format you need.</p>
                    </div>
                </div>

                <div class="ie-operation-grid">
                    <div class="ie-operation-card">
                        <div class="ie-operation-icon">▤</div>
                        <h3>CSV File</h3>
                        <p>Compatible with spreadsheet applications and data tools.</p>
                        <button class="ie-btn ie-btn-primary"
                            data-export-format="csv"
                            ${records.length && can("export") ? "" : "disabled"}>
                            Export CSV
                        </button>
                    </div>

                    <div class="ie-operation-card">
                        <div class="ie-operation-icon">{ }</div>
                        <h3>JSON File</h3>
                        <p>Preserves nested values and record data structures.</p>
                        <button class="ie-btn ie-btn-primary"
                            data-export-format="json"
                            ${records.length && can("export") ? "" : "disabled"}>
                            Export JSON
                        </button>
                    </div>

                    <div class="ie-operation-card">
                        <div class="ie-operation-icon">▦</div>
                        <h3>Excel File</h3>
                        <p>Download an XLSX workbook for spreadsheet workflows.</p>
                        <button class="ie-btn ie-btn-primary"
                            data-export-format="xlsx"
                            ${records.length && can("export") && window.XLSX ? "" : "disabled"}>
                            Export Excel
                        </button>
                        ${!window.XLSX ? `
                            <small class="ie-muted ie-mt-10">
                                SheetJS library not loaded.
                            </small>
                        ` : ""}
                    </div>
                </div>

                <div class="ie-panel ie-mt-20">
                    <div class="ie-panel-header">
                        <div>
                            <h3>Dataset Preview</h3>
                            <p>${escapeHTML(config?.label || "")}</p>
                        </div>
                        <span class="ie-status ie-status-neutral">
                            ${records.length} records
                        </span>
                    </div>
                    <div class="ie-table-wrap">
                        <table class="ie-table">
                            <thead>
                                <tr>
                                    <th>Record ID</th>
                                    <th>Fields</th>
                                    <th>Created / Updated</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${records.slice(0, 5).map(record => `
                                    <tr>
                                        <td>${escapeHTML(record.id || "—")}</td>
                                        <td>${Object.keys(record).length}</td>
                                        <td>${formatDate(
                                            record.updated_at ||
                                            record.created_at ||
                                            record.updatedAt ||
                                            record.createdAt
                                        )}</td>
                                    </tr>
                                `).join("") || `
                                    <tr>
                                        <td colspan="3" class="ie-table-empty">
                                            No records in this dataset.
                                        </td>
                                    </tr>
                                `}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderRestoreTab() {
    return `
        <div class="ie-section-heading">
            <div>
                <h2>Restore Backup</h2>
                <p>Restore a compatible EstatePro central-storage JSON backup.</p>
            </div>
        </div>

        <div class="ie-panel">
            <div class="ie-panel-header">
                <div>
                    <h3>Upload Backup File</h3>
                    <p>Only EstatePro backups from the same company and branch are accepted.</p>
                </div>
            </div>

            <div class="ie-panel-body">
                <label class="ie-upload-zone" for="ie-restore-input">
                    <span class="ie-upload-icon">⟳</span>
                    <strong>Select an EstatePro backup</strong>
                    <p>JSON backup file · Maximum 20 MB</p>
                    <input
                        type="file"
                        id="ie-restore-input"
                        accept=".json,application/json"
                    >
                </label>

                <div id="ie-restore-file"></div>

                <div class="ie-backup-warning">
                    <strong>!</strong>
                    <span>
                        Restoring replaces existing records in the collections
                        included in the backup. Download a fresh backup first.
                        The restore is restricted to the current company and branch.
                    </span>
                </div>

                <div class="ie-flex ie-mt-20">
                    <button class="ie-btn ie-btn-danger" data-action="restore"
                        ${can("approve") ? "" : "disabled"}>
                        Validate & Restore Backup
                    </button>
                </div>
            </div>
        </div>
    `;
}

function renderTabs() {
    const tabs = [
        ["overview", "Overview"],
        ["import", "Import"],
        ["export", "Export"],
        ["restore", "Restore"]
    ];

    return `
        <div class="ie-tabs" role="tablist">
            ${tabs.map(([id, label]) => `
                <button
                    class="ie-tab ${activeTab === id ? "is-active" : ""}"
                    data-tab="${id}"
                    role="tab"
                    aria-selected="${activeTab === id}">
                    ${label}
                </button>
            `).join("")}
        </div>

        <section class="ie-tab-panel ${activeTab === "overview" ? "is-active" : ""}">
            ${activeTab === "overview" ? renderOverview() : ""}
        </section>

        <section class="ie-tab-panel ${activeTab === "import" ? "is-active" : ""}">
            ${activeTab === "import" ? renderImportTab() : ""}
        </section>

        <section class="ie-tab-panel ${activeTab === "export" ? "is-active" : ""}">
            ${activeTab === "export" ? renderExportTab() : ""}
        </section>

        <section class="ie-tab-panel ${activeTab === "restore" ? "is-active" : ""}">
            ${activeTab === "restore" ? renderRestoreTab() : ""}
        </section>
    `;
}

/* =========================================================
   10. MAIN RENDER
========================================================= */

function render() {
    if (!root) return;

    if (!can("view")) {
        root.innerHTML = `
            <div class="import-export-module">
                <div class="ie-empty-state">
                    <div class="ie-empty-icon">🔒</div>
                    <h3>Access Restricted</h3>
                    <p>You do not have permission to access Import / Export.</p>
                </div>
            </div>
        `;
        return;
    }

    root.innerHTML = `
        <div class="import-export-module">
            <header class="ie-page-header">
                <div>
                    <div class="ie-eyebrow">Administration / Data Management</div>
                    <h1>Import & Export Center</h1>
                    <p>
                        Manage data imports, exports, backups, and restores
                        from one central workspace.
                    </p>
                </div>

                <div class="ie-header-actions">
                    <button class="ie-btn" data-action="refresh">
                        ↻ Refresh
                    </button>
                    <button class="ie-btn ie-btn-primary" data-action="backup"
                        ${can("export") ? "" : "disabled"}>
                        ⇩ Backup
                    </button>
                </div>
            </header>

            ${renderStats()}
            ${renderTabs()}
        </div>
    `;

    if (activeTab === "import") {
        renderSelectedFile();

        if (parsedRows.length) {
            renderPreview();
        }
    }

    bindEvents();
}

/* =========================================================
   11. EVENT HANDLERS
========================================================= */

function bindEvents() {
    root.querySelectorAll("[data-tab]").forEach(button => {
        button.addEventListener("click", () => {
            activeTab = button.dataset.tab;
            render();
        });
    });

    root.querySelectorAll("[data-action]").forEach(button => {
        button.addEventListener("click", async () => {
            const action = button.dataset.action;

            try {
                if (action === "refresh") {
                    render();
                    showNotice("Data refreshed.");
                }

                if (action === "backup") {
                    exportFullBackup();
                }

                if (action === "preview") {
                    await handlePreview();
                }

                if (action === "reset-import") {
                    resetImportState();
                    render();
                    showNotice("Import form reset.");
                }

                if (action === "execute-import") {
                    importMode = $("#ie-duplicate-mode")?.value || "skip";
                    executeImport();
                }

                if (action === "restore") {
                    await handleRestore();
                }
            } catch (error) {
                console.error("[Import/Export]", error);
                showNotice(error.message || "Operation failed.", "danger");
            }
        });
    });

    root.querySelectorAll("[data-export-format]").forEach(button => {
        button.addEventListener("click", () => {
            try {
                exportCollection(button.dataset.exportFormat);
            } catch (error) {
                showNotice(error.message, "danger");
            }
        });
    });

    $("#ie-import-collection")?.addEventListener("change", event => {
        selectedCollection = event.target.value;
        resetImportState();
        render();
    });

    $("#ie-export-collection")?.addEventListener("change", event => {
        selectedCollection = event.target.value;
        render();
    });

    $("#ie-file-input")?.addEventListener("change", event => {
        selectedFile = event.target.files?.[0] || null;
        parsedRows = [];
        previewRows = [];
        renderSelectedFile();
        $("#ie-preview-area").innerHTML = "";
    });

    $("#ie-restore-input")?.addEventListener("change", event => {
        const file = event.target.files?.[0] || null;
        const target = $("#ie-restore-file");

        if (!target) return;

        target.innerHTML = file ? `
            <div class="ie-selected-file">
                <div class="ie-file-icon">▤</div>
                <div class="ie-file-info">
                    <strong>${escapeHTML(file.name)}</strong>
                    <span>${formatBytes(file.size)}</span>
                </div>
                <span class="ie-status ie-status-warning">Selected</span>
            </div>
        ` : "";
    });

    const uploadZone = $(".ie-upload-zone");

    if (uploadZone) {
        ["dragenter", "dragover"].forEach(eventName => {
            uploadZone.addEventListener(eventName, event => {
                event.preventDefault();
                uploadZone.classList.add("is-dragover");
            });
        });

        ["dragleave", "drop"].forEach(eventName => {
            uploadZone.addEventListener(eventName, event => {
                event.preventDefault();
                uploadZone.classList.remove("is-dragover");
            });
        });

        uploadZone.addEventListener("drop", event => {
            const file = event.dataTransfer?.files?.[0];

            if (!file) return;

            if (activeTab === "import") {
                selectedFile = file;

                const input = $("#ie-file-input");

                if (input) {
                    try {
                        const transfer = new DataTransfer();
                        transfer.items.add(file);
                        input.files = transfer.files;
                    } catch {
                        // The selected file is still retained in module state.
                    }
                }

                renderSelectedFile();
                $("#ie-preview-area").innerHTML = "";
            } else if (activeTab === "restore") {
                const input = $("#ie-restore-input");

                if (input) {
                    try {
                        const transfer = new DataTransfer();
                        transfer.items.add(file);
                        input.files = transfer.files;
                        input.dispatchEvent(new Event("change", { bubbles: true }));
                    } catch {
                        showNotice("Could not attach the dropped file. Please use Choose File.", "warning");
                    }
                }
            }
        });
    }
}

async function handlePreview() {
    if (!can("create")) {
        throw new Error("You do not have permission to import records.");
    }

    if (!selectedFile) {
        throw new Error("Please select a file first.");
    }

    const parsed = await readSelectedFile(selectedFile);

    parsedHeaders = parsed.headers;
    parsedRows = parsed.rows;

    if (!parsedRows.length) {
        throw new Error("No records found in the selected file.");
    }

    renderPreview();

    showNotice(
        `${parsedRows.length} records loaded. Review the validation results before importing.`
    );
}

async function handleRestore() {
    if (!can("approve")) {
        throw new Error("You do not have permission to restore backups.");
    }

    const file = $("#ie-restore-input")?.files?.[0];

    await restoreBackup(file);
}

/* =========================================================
   12. MODULE INITIALIZATION
========================================================= */

export function initImportExportModule(container, role, user) {
    root = container;
    currentRole = role || auth.getUser()?.roleId || null;
    currentUser = user || auth.getUser() || null;

    activeTab = "overview";
    selectedCollection = "projects";

    selectedFile = null;
    parsedRows = [];
    parsedHeaders = [];
    previewRows = [];
    importErrors = [];

    render();

    return {
        destroy() {
            root = null;
            currentRole = null;
            currentUser = null;
            selectedFile = null;
            parsedRows = [];
            previewRows = [];
        },

        refresh() {
            render();
        }
    };
}

export default {
    init: initImportExportModule
};
