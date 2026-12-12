/* =========================================================
   ESTATEPRO — E-SIGN MODULE
   File: administration/esign.js
========================================================= */

import { auth } from "../assets/js/core/auth.js";
import { storage } from "../assets/js/core/storage.js";
import { notifications } from "../assets/js/core/notifications.js";
import { routeUrl } from "../assets/js/core/routes.js";
import {
    openVaultFileStore,
    saveVaultFile,
    closeVaultFileStore
} from "../assets/js/core/document-vault-files.js";

const STORAGE = {
    signatures: "estatepro-esign-signatures",
    requests: "estatepro-esign-requests",
    workflows: "saas-approval-workflows"
};

const ESIGN_DB_NAME = "estatepro-esign-files";
const ESIGN_DB_VERSION = 1;
const ESIGN_FILE_STORE = "files";

let root = null;
let activeTab = "mine";
let activeObjectUrl = null;
let signatureCanvas = null;
let signatureContext = null;
let drawing = false;

const $ = (selector, parent = root) =>
    parent?.querySelector(selector) || null;

const $$ = (selector, parent = root) =>
    [...(parent?.querySelectorAll(selector) || [])];

/* =========================================================
   GENERAL HELPERS
========================================================= */

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
}

function createId() {
    if (
        typeof crypto !== "undefined" &&
        typeof crypto.randomUUID === "function"
    ) {
        return crypto.randomUUID();
    }

    return `esign_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function readStorage(key, fallback = []) {
    try {
        const parsed = JSON.parse(localStorage.getItem(key) || "null");
        if (Array.isArray(fallback)) {
            return Array.isArray(parsed) ? parsed : fallback;
        }
        return parsed ?? fallback;
    } catch (error) {
        console.error(`E-sign could not read ${key}:`, error);
        return fallback;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error(`E-sign could not write ${key}:`, error);
        showNotice("Could not save. Browser storage may be full.", "error");
        return false;
    }
}

function showNotice(message, type = "success") {
    if (!message) return;

    if (
        window.Notification &&
        typeof window.Notification.show === "function"
    ) {
        window.Notification.show(message, type);
        return;
    }

    window.dispatchEvent(
        new CustomEvent("erp:notification", {
            detail: { message, type }
        })
    );

    const host = root?.querySelector(".esign-module") || document.body;

    if (!host) return;

    document.querySelector(".esign-toast")?.remove();

    const toast = document.createElement("div");
    toast.className = "esign-toast";
    toast.setAttribute("role", "status");
    toast.textContent = message;

    Object.assign(toast.style, {
        position: "fixed",
        right: "20px",
        bottom: "20px",
        zIndex: "9999",
        maxWidth: "380px",
        padding: "12px 16px",
        borderRadius: "0",
        fontSize: "13px",
        fontWeight: "600",
        lineHeight: "1.45",
        boxShadow: "0 10px 28px rgba(15, 23, 42, 0.16)",
        background: type === "error" ? "#fef2f2" : "#ecfdf5",
        color: type === "error" ? "#b91c1c" : "#047857",
        border: `1px solid ${type === "error" ? "#fecaca" : "#a7f3d0"}`
    });

    host.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

function currentUser() {
    return auth.getUser();
}

function currentUserId() {
    return currentUser()?.id || null;
}

function pushNotification(payload) {
    try {
        notifications.create(payload);
    } catch (error) {
        console.warn("E-sign could not create notification:", error);
    }
}

/* =========================================================
   INDEXEDDB PDF FILE STORAGE
========================================================= */

function openPDFStore() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(ESIGN_DB_NAME, ESIGN_DB_VERSION);

        request.onupgradeneeded = () => {
            const db = request.result;

            if (!db.objectStoreNames.contains(ESIGN_FILE_STORE)) {
                db.createObjectStore(ESIGN_FILE_STORE, { keyPath: "id" });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
            reject(request.error || new Error("Could not open E-sign PDF store."));
        };
    });
}

async function savePDFFile(id, blob, fileName = "document.pdf") {
    const db = await openPDFStore();

    try {
        await new Promise((resolve, reject) => {
            const transaction = db.transaction(ESIGN_FILE_STORE, "readwrite");
            transaction.objectStore(ESIGN_FILE_STORE).put({
                id,
                blob,
                fileName,
                createdAt: new Date().toISOString()
            });
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => {
                reject(transaction.error || new Error("Could not store PDF file."));
            };
            transaction.onabort = () => {
                reject(transaction.error || new Error("PDF file write was aborted."));
            };
        });
    } finally {
        db.close();
    }
}

async function getPDFFile(id) {
    if (!id) return null;

    const db = await openPDFStore();

    try {
        return await new Promise((resolve, reject) => {
            const transaction = db.transaction(ESIGN_FILE_STORE, "readonly");
            const request = transaction.objectStore(ESIGN_FILE_STORE).get(id);
            request.onsuccess = () => resolve(request.result || null);
            request.onerror = () => {
                reject(request.error || new Error("Could not read PDF file."));
            };
            transaction.onabort = () => {
                reject(transaction.error || new Error("PDF file read was aborted."));
            };
        });
    } finally {
        db.close();
    }
}

/* =========================================================
   SIGNATURES
========================================================= */

function getAllSignatures() {
    return readStorage(STORAGE.signatures, []);
}

function getMySignatures() {
    const userId = currentUserId();

    if (!userId) return [];

    return getAllSignatures().filter(
        signature => signature.userId === userId
    );
}

function isCanvasBlank(canvas) {
    const context = canvas?.getContext("2d");

    if (!context) return true;

    const pixels = context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height
    ).data;

    for (let index = 3; index < pixels.length; index += 4) {
        if (pixels[index] !== 0) {
            return false;
        }
    }

    return true;
}

function renderTypedSignaturePNG(text, fontFamily) {
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 180;

    const context = canvas.getContext("2d");

    if (!context) {
        throw new Error("Could not initialize signature renderer.");
    }

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#17243a";
    context.textAlign = "center";
    context.textBaseline = "middle";

    let fontSize = 54;
    const stylePrefix = fontFamily === "cursive" ? "italic" : "normal";

    do {
        context.font = `${stylePrefix} ${fontSize}px ${fontFamily || "cursive"}`;
        fontSize -= 2;
    } while (
        fontSize > 22 &&
        context.measureText(text).width > canvas.width - 48
    );

    context.fillText(text, canvas.width / 2, canvas.height / 2);

    return canvas.toDataURL("image/png");
}

function saveTypedSignature() {
    const user = currentUser();

    if (!user?.id) {
        showNotice("Please login first.", "error");
        return;
    }

    const name = $("#esign-typed-name")?.value.trim() || "";
    const font = $("#esign-font")?.value || "cursive";

    if (!name) {
        showNotice("Please enter your signature text.", "error");
        $("#esign-typed-name")?.focus();
        return;
    }

    const signatures = getAllSignatures();

    signatures.unshift({
        id: createId(),
        userId: user.id,
        name,
        kind: "Typed",
        font,
        image: renderTypedSignaturePNG(name, font),
        createdAt: new Date().toISOString()
    });

    if (!writeStorage(STORAGE.signatures, signatures)) return;

    showNotice("Typed signature saved.");
    render();
}

function saveDrawnSignature() {
    const user = currentUser();

    if (!user?.id) {
        showNotice("Please login first.", "error");
        return;
    }

    if (!signatureCanvas || isCanvasBlank(signatureCanvas)) {
        showNotice("Please draw your signature first.", "error");
        return;
    }

    const signatures = getAllSignatures();

    signatures.unshift({
        id: createId(),
        userId: user.id,
        name: user.name || user.email || "Drawn Signature",
        kind: "Drawn",
        image: signatureCanvas.toDataURL("image/png"),
        createdAt: new Date().toISOString()
    });

    if (!writeStorage(STORAGE.signatures, signatures)) return;

    clearSignatureCanvas();
    showNotice("Drawn signature saved.");
    render();
}

function deleteSignature(signatureId) {
    const userId = currentUserId();

    if (!userId || !signatureId) return;

    const signatures = getAllSignatures();
    const updated = signatures.filter(
        signature => !(
            signature.id === signatureId &&
            signature.userId === userId
        )
    );

    if (updated.length === signatures.length) return;

    if (!writeStorage(STORAGE.signatures, updated)) return;

    showNotice("Signature deleted.");
    render();
}

/* =========================================================
   WORKFLOWS & REQUESTS
========================================================= */

function getActiveWorkflows() {
    return readStorage(STORAGE.workflows, []).filter(workflow =>
        workflow.status === "Active" &&
        Array.isArray(workflow.levels) &&
        workflow.levels.length > 0 &&
        workflow.levels.every(level => level.roleId)
    );
}

function getRequests() {
    return readStorage(STORAGE.requests, []);
}

function getCurrentStep(request) {
    if (!request || !Array.isArray(request.steps)) return null;

    return request.steps[request.stepIndex] || null;
}

function isIncomingRequest(request) {
    const roleId = currentUser()?.roleId;

    if (!roleId || request?.status !== "Pending") return false;

    return getCurrentStep(request)?.roleId === roleId;
}

function getIncomingRequests() {
    return getRequests().filter(isIncomingRequest);
}

function getSentRequests() {
    const userId = currentUserId();

    if (!userId) return [];

    return getRequests().filter(
        request => request.senderId === userId
    );
}

async function createRequestRecord(options = {}) {
    const user = currentUser();

    if (!user?.id) {
        throw new Error("Please login first.");
    }

    const title = String(options.title || "").trim();
    const blob = options.blob;
    const workflowId = options.workflowId;
    const message = String(options.message || "").trim();

    if (!title || !blob || !workflowId) {
        throw new Error("Document title, PDF and workflow are required.");
    }

    const workflow = getActiveWorkflows().find(
        item => item.id === workflowId
    );

    if (!workflow) {
        throw new Error("Selected approval workflow is not active.");
    }

    const steps = workflow.levels.map(level => ({
        id: level.id || createId(),
        name: level.name || level.roleId,
        roleId: level.roleId
    }));

    const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "document";

    const fileName =
        options.fileName ||
        (blob.name ? blob.name : `${slug}.pdf`);

    const fileId = createId();

    await savePDFFile(fileId, blob, fileName);

    const now = new Date().toISOString();
    const requests = getRequests();

    const request = {
        id: createId(),
        title,
        fileName,
        originalFileId: fileId,
        currentFileId: fileId,
        workflowId: workflow.id,
        workflowName: workflow.name,
        steps,
        stepIndex: 0,
        status: "Pending",
        message,
        senderId: user.id,
        senderName: user.name || user.email || "User",
        senderRoleId: user.roleId || "",
        sourceDocumentId: options.sourceDocumentId || null,
        sourceDocumentCategory: options.sourceDocumentCategory || "Other",
        sourceDocumentProject: options.sourceDocumentProject || "",
        createdAt: now,
        updatedAt: now,
        completedAt: null,
        history: []
    };


    requests.unshift(request);

    if (!writeStorage(STORAGE.requests, requests)) {
        throw new Error("E-sign request could not be saved.");
    }

    const firstStep = request.steps[0];

    if (firstStep?.roleId) {
        pushNotification({
            title: "E-sign request pending your signature",
            message: `"${request.title}" (${request.workflowName}) was submitted by ${request.senderName} and requires ${firstStep.name} signature.`,
            category: "approval",
            type: "info",
            recipientRole: firstStep.roleId,
            module: request.sourceDocumentId ? "templates" : "esign",
            actionUrl: routeUrl("esign")
        });
    }

    return request;
}

/**
 * Public API used by templates/templates.js.
 * Creates an E-sign request from a generated PDF Blob.
 */
export async function createESignRequestFromBlob(options = {}) {
    try {
        const request = await createRequestRecord(options);

        showNotice(
            `E-sign request sent to ${request.steps[0].name} (${request.steps[0].roleId}).`
        );

        return request;
    } catch (error) {
        console.error("Template E-sign request error:", error);
        showNotice(error.message || "Could not create E-sign request.", "error");
        throw error;
    }
}

/* =========================================================
   VAULT ARCHIVING — COMPLETED SIGNED PDF
========================================================= */

async function archiveCompletedPDF(request, signedBlob) {
    const user = currentUser();

    if (!user?.id) {
        throw new Error("Current user is not available for Vault archiving.");
    }

    const vaultFileId = createId();
    const fileName = `signed-${request.fileName || "document.pdf"}`;

    let vaultStoreOpened = false;

    try {
        await openVaultFileStore();
        vaultStoreOpened = true;

        await saveVaultFile(vaultFileId, signedBlob);

        const accessRoles = [
            ...new Set([
                "admin",
                "hr",
                "legal",
                "management",
                request.senderRoleId,
                ...(request.steps || []).map(step => step.roleId)
            ].filter(Boolean))
        ];

        const vaultDocument = await storage.create("vault_documents", {
            name: request.title,
            category: request.sourceDocumentCategory || "Other",
            project: request.sourceDocumentProject || "",
            fileId: vaultFileId,
            fileName,
            fileSize: signedBlob.size,
            mimeType: "application/pdf",
            version: 1,
            versions: [],
            accessRoles,
            uploadedBy: user.id,
            uploadedByName: user.name || user.email || "User",
            source: "esign",
            sourceDocumentId: request.sourceDocumentId || null,
            esignRequestId: request.id,
            is_deleted: false
        });

        updateGeneratedDocumentStatus(
            request.sourceDocumentId,
            vaultDocument?.id || null
        );

        return vaultDocument;
    } catch (error) {
        console.error("E-sign Vault archive error:", error);
        throw error;
    } finally {
        if (vaultStoreOpened) {
            try {
                closeVaultFileStore();
            } catch (closeError) {
                console.warn("Could not close Vault file store:", closeError);
            }
        }
    }
}

function updateGeneratedDocumentStatus(sourceDocumentId, vaultDocumentId) {
    if (!sourceDocumentId) return;

    const key = "estatepro-generated-documents-v1";
    const generatedDocuments = readStorage(key, []);

    if (!Array.isArray(generatedDocuments)) return;

    let changed = false;

    const updatedDocuments = generatedDocuments.map(document => {
        if (document.id !== sourceDocumentId) return document;

        changed = true;

        return {
            ...document,
            status: "Fully Signed",
            vaultDocumentId,
            completedAt: new Date().toISOString()
        };
    });

    if (changed) {
        writeStorage(key, updatedDocuments);
    }
}

/* =========================================================
   RENDER — MAIN PAGE
========================================================= */

function render() {
    if (!root) return;

    const user = currentUser();

    if (!user) {
        root.innerHTML = `
            <section class="esign-module">
                <div class="esign-empty">
                    Your session has expired. Please login again.
                </div>
            </section>
        `;
        return;
    }

    const incoming = getIncomingRequests();
    const sent = getSentRequests();

    root.innerHTML = `
        <section class="esign-module">

            <header class="esign-header">
                <div>
                    <div class="esign-eyebrow">
                        APPROVAL / DIGITAL SIGNING
                    </div>

                    <h1>E-sign</h1>

                    <p>
                        Create signatures and send PDF documents
                        through configured Approval Workflows.
                    </p>
                </div>
            </header>

            <nav class="esign-tabs">
                <button
                    type="button"
                    data-tab="mine"
                    class="${activeTab === "mine" ? "active" : ""}">
                    My E-signatures
                </button>

                <button
                    type="button"
                    data-tab="send"
                    class="${activeTab === "send" ? "active" : ""}">
                    Send Request
                </button>

                <button
                    type="button"
                    data-tab="incoming"
                    class="${activeTab === "incoming" ? "active" : ""}">
                    Incoming Requests (${incoming.length})
                </button>

                <button
                    type="button"
                    data-tab="sent"
                    class="${activeTab === "sent" ? "active" : ""}">
                    Sent Requests (${sent.length})
                </button>
            </nav>

            <div id="esign-content">
                ${renderActiveTab(incoming, sent)}
            </div>

        </section>
    `;

    bindMainEvents();
}

function renderActiveTab(incoming, sent) {
    switch (activeTab) {
        case "send":
            return renderSendRequest();

        case "incoming":
            return renderIncomingRequests(incoming);

        case "sent":
            return renderSentRequests(sent);

        case "mine":
        default:
            return renderMySignatures();
    }
}

/* =========================================================
   TAB 1 — MY SIGNATURES
========================================================= */

function renderMySignatures() {
    const signatures = getMySignatures();

    return `
        <div class="esign-grid">

            <div class="esign-panel">
                <h3>Create Type Sign</h3>

                <div class="esign-form-group">
                    <label for="esign-typed-name">
                        Signature Text
                    </label>

                    <input
                        id="esign-typed-name"
                        type="text"
                        maxlength="80"
                        placeholder="Enter your full name">
                </div>

                <div class="esign-form-group">
                    <label for="esign-font">
                        Font Style
                    </label>

                    <select id="esign-font">
                        <option value="cursive">Cursive</option>
                        <option value="Georgia">Georgia</option>
                        <option value="Arial">Arial</option>
                        <option value="Times New Roman">
                            Times New Roman
                        </option>
                    </select>
                </div>

                <button
                    type="button"
                    class="esign-btn esign-btn-primary"
                    data-action="save-type">
                    Save Type Sign
                </button>
            </div>

            <div class="esign-panel">
                <h3>Create Draw Sign</h3>

                <p class="esign-muted">
                    Draw your signature inside the area below.
                </p>

                <canvas
                    id="esign-signature-pad"
                    class="esign-signature-pad"
                    width="900"
                    height="220">
                </canvas>

                <div class="esign-actions">
                    <button
                        type="button"
                        class="esign-btn"
                        data-action="clear-pad">
                        Clear
                    </button>

                    <button
                        type="button"
                        class="esign-btn esign-btn-primary"
                        data-action="save-draw">
                        Save Draw Sign
                    </button>
                </div>
            </div>

        </div>

        <h3 class="esign-section-title">
            My Saved Signatures (${signatures.length})
        </h3>

        ${
            signatures.length
                ? signatures.map(signature => `
                    <article class="esign-signature-card">
                        <div class="esign-request-top">
                            <div>
                                <strong>${escapeHTML(signature.name)}</strong>
                                <p class="esign-muted">
                                    ${escapeHTML(signature.kind)}
                                    · Created ${formatDate(signature.createdAt)}
                                </p>
                            </div>

                            <button
                                type="button"
                                class="esign-btn esign-btn-danger"
                                data-delete-signature="${escapeHTML(signature.id)}">
                                Delete
                            </button>
                        </div>

                        <div class="esign-signature-preview">
                            <img
                                src="${signature.image}"
                                alt="Saved signature">
                        </div>
                    </article>
                `).join("")
                : `
                    <div class="esign-empty">
                        You have not saved any signature yet.
                    </div>
                `
        }
    `;
}

/* =========================================================
   TAB 2 — SEND REQUEST
========================================================= */

function renderSendRequest() {
    const workflows = getActiveWorkflows();

    return `
        <div class="esign-panel">
            <h3>New E-sign Request</h3>

            <div class="esign-notice">
                The selected Approval Workflow determines the signing
                sequence. The document is sent to the role configured
                in the first workflow level.
            </div>

            <div class="esign-form-group">
                <label for="esign-document-title">
                    Document Title
                </label>

                <input
                    id="esign-document-title"
                    type="text"
                    maxlength="120"
                    placeholder="Example: Apartment Sale Agreement">
            </div>

            <div class="esign-form-group">
                <label for="esign-pdf-file">
                    PDF Document
                </label>

                <input
                    id="esign-pdf-file"
                    type="file"
                    accept=".pdf,application/pdf">
            </div>

            <div class="esign-form-group">
                <label for="esign-workflow">
                    Approval Workflow
                </label>

                <select id="esign-workflow">
                    <option value="">Select an active workflow</option>

                    ${workflows.map(workflow => `
                        <option value="${escapeHTML(workflow.id)}">
                            ${escapeHTML(workflow.name)}
                            (${workflow.levels.length} levels)
                        </option>
                    `).join("")}
                </select>
            </div>

            <div class="esign-form-group">
                <label for="esign-message">
                    Message (Optional)
                </label>

                <textarea
                    id="esign-message"
                    rows="4"
                    maxlength="1000"
                    placeholder="Write a short instruction for reviewers">
                </textarea>
            </div>

            <button
                type="button"
                class="esign-btn esign-btn-primary"
                data-action="send-request"
                ${workflows.length ? "" : "disabled"}>
                Send for E-sign Approval
            </button>

            ${
                workflows.length
                    ? ""
                    : `
                        <p class="esign-muted">
                            No active workflow is available.
                            Please create an Active workflow with at
                            least one level in Approval Workflows.
                        </p>
                    `
            }
        </div>
    `;
}

async function sendRequest() {
    try {
        const title = $("#esign-document-title")?.value.trim();
        const file = $("#esign-pdf-file")?.files?.[0];
        const workflowId = $("#esign-workflow")?.value;
        const message = $("#esign-message")?.value.trim() || "";

        if (!title || !file || !workflowId) {
            showNotice(
                "Document title, PDF and workflow are required.",
                "error"
            );
            return;
        }

        const isPDF =
            file.type === "application/pdf" ||
            file.name.toLowerCase().endsWith(".pdf");

        if (!isPDF) {
            showNotice("Please select a PDF file.", "error");
            return;
        }

        await createRequestRecord({
            title,
            blob: file,
            workflowId,
            message
        });

        const workflow = getActiveWorkflows().find(
            item => item.id === workflowId
        );

        showNotice(
            `Request sent to ${workflow.levels[0].name || workflow.levels[0].roleId}.`
        );

        activeTab = "sent";
        render();

    } catch (error) {
        console.error("E-sign send request error:", error);

        showNotice(
            error.message || "Could not send the request.",
            "error"
        );
    }
}

/* =========================================================
   TAB 3 — INCOMING REQUESTS
========================================================= */

function renderIncomingRequests(requests) {
    if (!requests.length) {
        return `
            <div class="esign-empty">
                No incoming E-sign requests are assigned
                to your current role.
            </div>
        `;
    }

    return requests.map(request => {
        const step = getCurrentStep(request);

        return `
            <article class="esign-request-card">
                <div class="esign-request-top">
                    <div>
                        <h3>${escapeHTML(request.title)}</h3>

                        <p class="esign-muted">
                            From: ${escapeHTML(request.senderName)}
                        </p>

                        <p class="esign-muted">
                            Workflow: ${escapeHTML(request.workflowName)}
                        </p>

                        <p class="esign-muted">
                            Current step:
                            ${escapeHTML(step?.name || "—")}
                        </p>

                        <p class="esign-muted">
                            Submitted: ${formatDate(request.createdAt)}
                        </p>
                    </div>

                    <span class="esign-status">Pending</span>
                </div>

                ${
                    request.message
                        ? `
                            <div class="esign-divider"></div>
                            <p class="esign-muted">
                                Message: ${escapeHTML(request.message)}
                            </p>
                        `
                        : ""
                }

                <div class="esign-actions">
                    <button
                        type="button"
                        class="esign-btn esign-btn-primary"
                        data-review="${escapeHTML(request.id)}">
                        Review & Sign
                    </button>
                </div>
            </article>
        `;
    }).join("");
}

/* =========================================================
   REVIEW PDF
========================================================= */

async function reviewRequest(requestId) {
    try {
        const request = getRequests().find(
            item => item.id === requestId
        );

        if (!request || !isIncomingRequest(request)) {
            showNotice(
                "This request is not assigned to your current role.",
                "error"
            );
            return;
        }

        const file = await getPDFFile(request.currentFileId);

        if (!file?.blob) {
            showNotice("PDF document could not be found.", "error");
            return;
        }

        releaseObjectUrl();

        activeObjectUrl = URL.createObjectURL(file.blob);

        const signatures = getMySignatures();
        const step = getCurrentStep(request);

        $("#esign-content").innerHTML = `
            <div class="esign-panel">
                <h3>${escapeHTML(request.title)}</h3>

                <p class="esign-muted">
                    Workflow: ${escapeHTML(request.workflowName)}
                </p>

                <p class="esign-muted">
                    Step ${request.stepIndex + 1}
                    of ${request.steps.length}:
                    ${escapeHTML(step?.name || "")}
                </p>

                <iframe
                    class="esign-pdf-frame"
                    src="${activeObjectUrl}"
                    title="PDF document preview">
                </iframe>

                <div class="esign-form-group">
                    <label for="esign-selected-signature">
                        Select Your Saved Signature
                    </label>

                    <select id="esign-selected-signature">
                        <option value="">Choose a signature</option>

                        ${signatures.map(signature => `
                            <option value="${escapeHTML(signature.id)}">
                                ${escapeHTML(signature.name)}
                                (${escapeHTML(signature.kind)})
                            </option>
                        `).join("")}
                    </select>
                </div>

                ${
                    signatures.length
                        ? ""
                        : `
                            <div class="esign-notice">
                                You have no saved signature.
                                Go to My E-signatures and create one first.
                            </div>
                        `
                }

                <div class="esign-actions">
                    <button
                        type="button"
                        class="esign-btn esign-btn-primary"
                        data-action="sign-request"
                        ${signatures.length ? "" : "disabled"}>
                        Sign & Continue
                    </button>

                    <button
                        type="button"
                        class="esign-btn esign-btn-danger"
                        data-action="reject-request">
                        Reject Request
                    </button>

                    <button
                        type="button"
                        class="esign-btn"
                        data-action="back-incoming">
                        Back
                    </button>
                </div>

                <div class="esign-form-group">
                    <label for="esign-rejection-reason">
                        Rejection Reason
                    </label>

                    <textarea
                        id="esign-rejection-reason"
                        rows="3"
                        maxlength="1000"
                        placeholder="Explain why this document is being rejected">
                    </textarea>
                </div>
            </div>
        `;

        $("#esign-content [data-action='sign-request']")
            ?.addEventListener("click", () => signRequest(requestId));

        $("#esign-content [data-action='reject-request']")
            ?.addEventListener("click", () => rejectRequest(requestId));

        $("#esign-content [data-action='back-incoming']")
            ?.addEventListener("click", () => {
                releaseObjectUrl();
                activeTab = "incoming";
                render();
            });

    } catch (error) {
        console.error(error);
        showNotice("Could not open this PDF.", "error");
    }
}

/* =========================================================
   REJECT REQUEST
========================================================= */

function rejectRequest(requestId) {
    const user = currentUser();

    if (!user?.id) {
        showNotice("Please login first.", "error");
        return;
    }

    const reason = $("#esign-rejection-reason")?.value.trim() || "";

    if (!reason) {
        showNotice(
            "Please provide a reason before rejecting this request.",
            "error"
        );
        $("#esign-rejection-reason")?.focus();
        return;
    }

    const requests = getRequests();
    const requestIndex = requests.findIndex(
        item => item.id === requestId
    );

    if (requestIndex < 0) {
        showNotice("Request could not be found.", "error");
        return;
    }

    const request = requests[requestIndex];

    if (!isIncomingRequest(request)) {
        showNotice(
            "You are not authorized to reject this request.",
            "error"
        );
        return;
    }

    const step = getCurrentStep(request);
    const now = new Date().toISOString();

    const historyEntry = {
        id: createId(),
        stepId: step?.id || null,
        step: step?.name || "Review",
        roleId: user.roleId || "",
        actorId: user.id,
        name: user.name || user.email || "Reviewer",
        action: "Rejected",
        reason,
        date: now,
        fileId: request.currentFileId
    };

    requests[requestIndex] = {
        ...request,
        status: "Rejected",
        rejectedAt: now,
        rejectedBy: user.id,
        rejectedByName: user.name || user.email || "Reviewer",
        rejectionReason: reason,
        returnToRoleId: request.senderRoleId || "hr",
        updatedAt: now,
        history: [
            ...(Array.isArray(request.history) ? request.history : []),
            historyEntry
        ]
    };

    if (!writeStorage(STORAGE.requests, requests)) return;

    pushNotification({
        title: "E-sign request rejected",
        message: `"${request.title}" was rejected at ${step?.name || "review"} by ${historyEntry.name}. Reason: ${reason}`,
        category: "approval",
        type: "error",
        recipientUserId: request.senderId || null,
        recipientRole: request.senderRoleId || null,
        module: request.sourceDocumentId ? "templates" : "esign",
        actionUrl: routeUrl(request.sourceDocumentId ? "templates" : "esign")
    });

    releaseObjectUrl();

    showNotice(
        "Request rejected. The sender can revise the document and submit it again."
    );

    activeTab = "incoming";
    render();
}

/* =========================================================
   SIGN REQUEST
========================================================= */

async function signRequest(requestId) {
    try {
        const user = currentUser();

        if (!user?.id) {
            showNotice("Please login first.", "error");
            return;
        }

        const signatureId = $("#esign-selected-signature")?.value;

        if (!signatureId) {
            showNotice("Please select your saved signature.", "error");
            return;
        }

        const signature = getMySignatures().find(
            item => item.id === signatureId
        );

        if (!signature) {
            showNotice(
                "Selected signature is not available.",
                "error"
            );
            return;
        }

        const requests = getRequests();
        const requestIndex = requests.findIndex(
            item => item.id === requestId
        );

        if (requestIndex < 0) {
            showNotice("Request could not be found.", "error");
            return;
        }

        const request = requests[requestIndex];

        if (!isIncomingRequest(request)) {
            showNotice(
                "This request is not assigned to your current role.",
                "error"
            );
            return;
        }

        const currentFile = await getPDFFile(request.currentFileId);

        if (!currentFile?.blob) {
            showNotice("PDF document could not be found.", "error");
            return;
        }

        const pdfLib = await loadPdfLib();

        if (!pdfLib?.PDFDocument) {
            throw new Error("PDF processing library could not be loaded.");
        }

        const pdfBytes = await currentFile.blob.arrayBuffer();
        const pdfDocument = await pdfLib.PDFDocument.load(pdfBytes);

        const signatureBytes = await fetch(signature.image)
            .then(response => {
                if (!response.ok) {
                    throw new Error("Could not load signature image.");
                }
                return response.arrayBuffer();
            });

        const embeddedSignature = await pdfDocument.embedPng(signatureBytes);
        const pages = pdfDocument.getPages();
        const lastPage = pages[pages.length - 1];

        if (!lastPage) {
            throw new Error("PDF document has no pages.");
        }

        const pageSize = lastPage.getSize();
        const signatureWidth = Math.min(180, pageSize.width * 0.28);
        const signatureHeight =
            signatureWidth * (embeddedSignature.height / embeddedSignature.width);

        lastPage.drawImage(embeddedSignature, {
            x: Math.max(24, pageSize.width - signatureWidth - 48),
            y: 42,
            width: signatureWidth,
            height: signatureHeight
        });

        const signedBytes = await pdfDocument.save();
        const signedBlob = new Blob([signedBytes], {
            type: "application/pdf"
        });

        const newFileId = createId();
        const newFileName = `signed-${request.fileName || "document.pdf"}`;

        await savePDFFile(
            newFileId,
            signedBlob,
            newFileName
        );

        const step = getCurrentStep(request);
        const now = new Date().toISOString();

        const historyEntry = {
            id: createId(),
            stepId: step?.id || null,
            step: step?.name || "Signing",
            roleId: user.roleId || "",
            actorId: user.id,
            name: user.name || user.email || "Signer",
            signatureId: signature.id,
            signatureName: signature.name,
            action: "Signed",
            date: now,
            fileId: newFileId
        };

        const nextStepIndex = request.stepIndex + 1;
        const isCompleted = nextStepIndex >= request.steps.length;

        const updatedRequest = {
            ...request,
            currentFileId: newFileId,
            stepIndex: nextStepIndex,
            status: isCompleted ? "Completed" : "Pending",
            updatedAt: now,
            completedAt: isCompleted ? now : null,
            history: [
                ...(Array.isArray(request.history) ? request.history : []),
                historyEntry
            ]
        };

        requests[requestIndex] = updatedRequest;

        if (!writeStorage(STORAGE.requests, requests)) {
            throw new Error("Could not save the signing progress.");
        }

        releaseObjectUrl();

        if (isCompleted) {
            try {
                const vaultDocument = await archiveCompletedPDF(
                    updatedRequest,
                    signedBlob
                );

                const latestRequests = getRequests();
                const latestIndex = latestRequests.findIndex(
                    item => item.id === requestId
                );

                if (latestIndex >= 0) {
                    latestRequests[latestIndex] = {
                        ...latestRequests[latestIndex],
                        vaultDocumentId: vaultDocument?.id || null,
                        archivedAt: new Date().toISOString(),
                        archiveError: null
                    };

                    writeStorage(STORAGE.requests, latestRequests);
                }

                showNotice(
                    "All signatures completed. Final PDF archived in Document Vault."
                );

                pushNotification({
                    title: "E-sign completed",
                    message: `All signatures for "${updatedRequest.title}" are complete and the final PDF was archived in Document Vault.`,
                    category: "approval",
                    type: "success",
                    recipientUserId: updatedRequest.senderId || null,
                    recipientRole: updatedRequest.senderRoleId || null,
                    module: "documents",
                    actionUrl: routeUrl("documents")
                });

                if (updatedRequest.senderRoleId !== "admin") {
                    pushNotification({
                        title: "Signed PDF archived in Vault",
                        message: `"${updatedRequest.title}" completed E-sign and was archived in Document Vault.`,
                        category: "approval",
                        type: "success",
                        recipientRole: "admin",
                        module: "documents",
                        actionUrl: routeUrl("documents")
                    });
                }

            } catch (archiveError) {
                console.error("Final PDF archive failed:", archiveError);

                const latestRequests = getRequests();
                const latestIndex = latestRequests.findIndex(
                    item => item.id === requestId
                );

                if (latestIndex >= 0) {
                    latestRequests[latestIndex] = {
                        ...latestRequests[latestIndex],
                        archiveError: archiveError.message || "Vault archive failed.",
                        archiveFailedAt: new Date().toISOString()
                    };

                    writeStorage(STORAGE.requests, latestRequests);
                }

                showNotice(
                    "All signatures completed, but the PDF could not be archived in Document Vault.",
                    "error"
                );

                pushNotification({
                    title: "E-sign completed (Vault archive failed)",
                    message: `All signatures for "${updatedRequest.title}" are complete, but the PDF could not be archived in Document Vault.`,
                    category: "approval",
                    type: "warning",
                    recipientUserId: updatedRequest.senderId || null,
                    recipientRole: updatedRequest.senderRoleId || null,
                    module: "esign",
                    actionUrl: routeUrl("esign")
                });
            }
        } else {
            const nextStep = updatedRequest.steps[nextStepIndex];

            showNotice(
                `Document signed. Forwarded to ${nextStep.name} (${nextStep.roleId}).`
            );

            if (nextStep?.roleId) {
                pushNotification({
                    title: "E-sign request forwarded to you",
                    message: `"${updatedRequest.title}" was signed at ${step?.name || "previous step"} by ${historyEntry.name} and requires ${nextStep.name} signature.`,
                    category: "approval",
                    type: "info",
                    recipientRole: nextStep.roleId,
                    module: "esign",
                    actionUrl: routeUrl("esign")
                });
            }

            if (updatedRequest.senderId && updatedRequest.senderId !== user.id) {
                pushNotification({
                    title: "E-sign step signed",
                    message: `"${updatedRequest.title}" was signed by ${historyEntry.name} (${step?.name || "Step"}) and forwarded to ${nextStep.name}.`,
                    category: "approval",
                    type: "success",
                    recipientUserId: updatedRequest.senderId,
                    recipientRole: updatedRequest.senderRoleId || null,
                    module: updatedRequest.sourceDocumentId ? "templates" : "esign",
                    actionUrl: routeUrl("esign")
                });
            }
        }

        activeTab = "sent";
        render();

    } catch (error) {
        console.error("E-sign signing error:", error);

        showNotice(
            error.message || "Could not sign this document.",
            "error"
        );
    }
}

/* =========================================================
   PDF LIBRARY
========================================================= */

async function loadPdfLib() {
    if (window.PDFLib?.PDFDocument) {
        return window.PDFLib;
    }

    if (window.__estateproPdfLibPromise) {
        return window.__estateproPdfLibPromise;
    }

    window.__estateproPdfLibPromise = import(
        "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm"
    ).then(module => {
        window.PDFLib = module;
        return module;
    }).catch(error => {
        window.__estateproPdfLibPromise = null;
        throw error;
    });

    return window.__estateproPdfLibPromise;
}

/* =========================================================
   TAB 4 — SENT REQUESTS
========================================================= */

function renderSentRequests(requests) {
    if (!requests.length) {
        return `
            <div class="esign-empty">
                You have not sent any E-sign request yet.
            </div>
        `;
    }

    return requests.map(request => {
        const statusClass = String(request.status || "")
            .toLowerCase()
            .replace(/\s+/g, "-");

        return `
            <article class="esign-request-card">
                <div class="esign-request-top">
                    <div>
                        <h3>${escapeHTML(request.title)}</h3>

                        <p class="esign-muted">
                            Workflow: ${escapeHTML(request.workflowName)}
                        </p>

                        <p class="esign-muted">
                            Created: ${formatDate(request.createdAt)}
                        </p>

                        <p class="esign-muted">
                            Last updated: ${formatDate(request.updatedAt)}
                        </p>
                    </div>

                    <span class="esign-status ${escapeHTML(statusClass)}">
                        ${escapeHTML(request.status)}
                    </span>
                </div>

                ${
                    request.status === "Rejected"
                        ? `
                            <div class="esign-notice esign-notice-danger">
                                <strong>Rejected by:</strong>
                                ${escapeHTML(request.rejectedByName || "Reviewer")}
                                <br>
                                <strong>Reason:</strong>
                                ${escapeHTML(request.rejectionReason || "No reason provided")}
                                <br>
                                <small>
                                    Rejected: ${formatDate(request.rejectedAt)}
                                </small>
                            </div>
                        `
                        : ""
                }

                ${
                    request.status === "Completed"
                        ? `
                            <div class="esign-notice">
                                ${
                                    request.vaultDocumentId
                                        ? "Final signed PDF archived in Document Vault."
                                        : request.archiveError
                                            ? `Vault archive failed: ${escapeHTML(request.archiveError)}`
                                            : "All signing steps completed."
                                }
                            </div>
                        `
                        : ""
                }

                ${
                    request.message
                        ? `
                            <p class="esign-muted">
                                Message: ${escapeHTML(request.message)}
                            </p>
                        `
                        : ""
                }

                <div class="esign-actions">
                    <button
                        type="button"
                        class="esign-btn"
                        data-preview-sent="${escapeHTML(request.id)}">
                        Preview PDF
                    </button>

                    <button
                        type="button"
                        class="esign-btn"
                        data-download-sent="${escapeHTML(request.id)}">
                        Download PDF
                    </button>

                    ${
                        request.status === "Rejected"
                            ? `
                                <span class="esign-muted">
                                    Revise the source document in Templates,
                                    then submit a new E-sign request.
                                </span>
                            `
                            : ""
                    }
                </div>

                ${renderSigningHistory(request)}
            </article>
        `;
    }).join("");
}

function renderSigningHistory(request) {
    const history = Array.isArray(request.history)
        ? request.history
        : [];

    if (!history.length) {
        return `
            <div class="esign-divider"></div>
            <p class="esign-muted">No signing activity yet.</p>
        `;
    }

    return `
        <div class="esign-divider"></div>

        <h4>Signing History</h4>

        <div class="esign-history">
            ${history.map(item => `
                <div class="esign-history-item">
                    <div>
                        <strong>${escapeHTML(item.name || "User")}</strong>

                        <span class="esign-history-action">
                            ${escapeHTML(item.action || "Updated")}
                        </span>

                        <p class="esign-muted">
                            ${escapeHTML(item.step || "")}
                            · ${escapeHTML(item.roleId || "")}
                            · ${formatDate(item.date)}
                        </p>

                        ${
                            item.reason
                                ? `
                                    <p class="esign-muted">
                                        Reason: ${escapeHTML(item.reason)}
                                    </p>
                                `
                                : ""
                        }
                    </div>
                </div>
            `).join("")}
        </div>
    `;
}

/* =========================================================
   PREVIEW / DOWNLOAD SENT REQUEST
========================================================= */

async function previewRequest(requestId) {
    try {
        const request = getRequests().find(
            item => item.id === requestId
        );

        if (!request || request.senderId !== currentUserId()) {
            showNotice("You cannot access this request.", "error");
            return;
        }

        const file = await getPDFFile(request.currentFileId);

        if (!file?.blob) {
            showNotice("PDF document could not be found.", "error");
            return;
        }

        releaseObjectUrl();

        activeObjectUrl = URL.createObjectURL(file.blob);

        const content = $("#esign-content");

        content.innerHTML = `
            <div class="esign-panel">
                <div class="esign-request-top">
                    <div>
                        <h3>${escapeHTML(request.title)}</h3>
                        <p class="esign-muted">
                            Status: ${escapeHTML(request.status)}
                        </p>
                    </div>

                    <button
                        type="button"
                        class="esign-btn"
                        data-action="back-sent">
                        Back
                    </button>
                </div>

                <iframe
                    class="esign-pdf-frame"
                    src="${activeObjectUrl}"
                    title="Sent PDF preview">
                </iframe>

                <div class="esign-actions">
                    <button
                        type="button"
                        class="esign-btn esign-btn-primary"
                        data-action="download-current">
                        Download PDF
                    </button>
                </div>
            </div>
        `;

        content.querySelector("[data-action='back-sent']")
            ?.addEventListener("click", () => {
                releaseObjectUrl();
                activeTab = "sent";
                render();
            });

        content.querySelector("[data-action='download-current']")
            ?.addEventListener("click", () => downloadRequest(requestId));

    } catch (error) {
        console.error(error);
        showNotice("Could not preview this PDF.", "error");
    }
}

async function downloadRequest(requestId) {
    try {
        const request = getRequests().find(
            item => item.id === requestId
        );

        if (!request || request.senderId !== currentUserId()) {
            showNotice("You cannot download this request.", "error");
            return;
        }

        const file = await getPDFFile(request.currentFileId);

        if (!file?.blob) {
            showNotice("PDF document could not be found.", "error");
            return;
        }

        const url = URL.createObjectURL(file.blob);
        const anchor = document.createElement("a");

        anchor.href = url;
        anchor.download = `signed-${request.fileName || "document.pdf"}`;

        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch (error) {
        console.error(error);
        showNotice("Could not download this PDF.", "error");
    }
}

/* =========================================================
   SIGNATURE CANVAS
========================================================= */

function setupSignatureCanvas() {
    signatureCanvas = $("#esign-signature-pad");

    if (!signatureCanvas) {
        signatureContext = null;
        return;
    }

    signatureContext = signatureCanvas.getContext("2d");

    if (!signatureContext) return;

    signatureContext.lineWidth = 3;
    signatureContext.lineCap = "round";
    signatureContext.lineJoin = "round";
    signatureContext.strokeStyle = "#17243a";

    const getPosition = event => {
        const rect = signatureCanvas.getBoundingClientRect();

        const scaleX = signatureCanvas.width / rect.width;
        const scaleY = signatureCanvas.height / rect.height;

        const point = event.touches?.[0] || event;

        return {
            x: (point.clientX - rect.left) * scaleX,
            y: (point.clientY - rect.top) * scaleY
        };
    };

    const startDrawing = event => {
        event.preventDefault();

        drawing = true;

        const point = getPosition(event);

        signatureContext.beginPath();
        signatureContext.moveTo(point.x, point.y);
    };

    const draw = event => {
        if (!drawing) return;

        event.preventDefault();

        const point = getPosition(event);

        signatureContext.lineTo(point.x, point.y);
        signatureContext.stroke();
    };

    const stopDrawing = () => {
        drawing = false;
        signatureContext?.closePath();
    };

    signatureCanvas.addEventListener("mousedown", startDrawing);
    signatureCanvas.addEventListener("mousemove", draw);
    window.addEventListener("mouseup", stopDrawing);

    signatureCanvas.addEventListener("touchstart", startDrawing, {
        passive: false
    });

    signatureCanvas.addEventListener("touchmove", draw, {
        passive: false
    });

    window.addEventListener("touchend", stopDrawing);
}

function clearSignatureCanvas() {
    if (!signatureCanvas || !signatureContext) return;

    signatureContext.clearRect(
        0,
        0,
        signatureCanvas.width,
        signatureCanvas.height
    );
}

/* =========================================================
   OBJECT URL MANAGEMENT
========================================================= */

function releaseObjectUrl() {
    if (!activeObjectUrl) return;

    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
}

/* =========================================================
   MAIN EVENT BINDING
========================================================= */

function bindMainEvents() {
    $$("[data-tab]").forEach(button => {
        button.addEventListener("click", () => {
            releaseObjectUrl();

            activeTab = button.dataset.tab;
            render();
        });
    });

    $$("[data-action='save-type']").forEach(button => {
        button.addEventListener("click", saveTypedSignature);
    });

    $$("[data-action='save-draw']").forEach(button => {
        button.addEventListener("click", saveDrawnSignature);
    });

    $$("[data-action='clear-pad']").forEach(button => {
        button.addEventListener("click", clearSignatureCanvas);
    });

    $$("[data-action='send-request']").forEach(button => {
        button.addEventListener("click", sendRequest);
    });

    $$("[data-delete-signature]").forEach(button => {
        button.addEventListener("click", () => {
            deleteSignature(button.dataset.deleteSignature);
        });
    });

    $$("[data-review]").forEach(button => {
        button.addEventListener("click", () => {
            reviewRequest(button.dataset.review);
        });
    });

    $$("[data-preview-sent]").forEach(button => {
        button.addEventListener("click", () => {
            previewRequest(button.dataset.previewSent);
        });
    });

    $$("[data-download-sent]").forEach(button => {
        button.addEventListener("click", () => {
            downloadRequest(button.dataset.downloadSent);
        });
    });

    setupSignatureCanvas();
}

/* =========================================================
   MODULE LIFECYCLE
========================================================= */

export function initESignModule(container) {
    root = container;
    activeTab = "mine";

    render();

    return () => {
        destroyESignModule();
    };
}

export function refreshESignModule() {
    render();
}

export function destroyESignModule() {
    releaseObjectUrl();

    root = null;
    signatureCanvas = null;
    signatureContext = null;
    drawing = false;
}

/* =========================================================
   PUBLIC MODULE API
========================================================= */

export const ESignModule = {
    init: initESignModule,
    refresh: refreshESignModule,
    destroy: destroyESignModule,
    createESignRequestFromBlob
};