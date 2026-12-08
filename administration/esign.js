
/* =========================================================
   ESTATEPRO — E-SIGN MODULE
   File: administration/esign.js

   Uses existing project services:
   - auth.js
   - saas-team
   - saas-approval-workflows

   LocalStorage:
   - estatepro-esign-signatures
   - estatepro-esign-requests

   IndexedDB:
   - estatepro-esign-files

   Prototype only. This is not a legally certified
   digital-signature or server-secured workflow system.
========================================================= */

import { auth } from "../assets/js/core/auth.js";

const STORAGE = {
    signatures: "estatepro-esign-signatures",
    requests: "estatepro-esign-requests",
    workflows: "saas-approval-workflows",
    team: "saas-team"
};

const DB_NAME = "estatepro-esign-files";
const DB_VERSION = 1;
const DB_STORE = "files";

let root = null;
let activeTab = "mine";
let signatureCanvas = null;
let signatureContext = null;
let drawing = false;
let activeObjectUrl = null;

const $ = (selector, parent = root) =>
    parent?.querySelector(selector);

const $$ = (selector, parent = root) =>
    [...(parent?.querySelectorAll(selector) || [])];

const escapeHTML = (value = "") =>
    String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);

function readStorage(key, fallback = []) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (error) {
        console.error(`E-sign: Could not read ${key}`, error);
        return fallback;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error(`E-sign: Could not save ${key}`, error);
        showNotice(
            "Browser storage is full. Could not save the data.",
            "error"
        );
        return false;
    }
}

function createId() {
    return `esign_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 9)}`;
}

function currentUser() {
    return auth.getUser();
}

function currentUserId() {
    return currentUser()?.id || null;
}

function currentRoleId() {
    return currentUser()?.roleId || null;
}

function showNotice(message, type = "success") {
    if (window.Notification?.show) {
        window.Notification.show(message, type);
        return;
    }

    window.dispatchEvent(new CustomEvent("erp:notification", {
        detail: { message, type }
    }));

    if (type === "error") {
        console.error(message);
    }
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

/* =========================================================
   USER SIGNATURES
========================================================= */

function getAllSignatures() {
    return readStorage(STORAGE.signatures, []);
}

function getMySignatures() {
    const userId = currentUserId();

    if (!userId) return [];

    return getAllSignatures().filter(
        signature => signature.ownerId === userId
    );
}

function saveSignature(name, kind, image) {
    const user = currentUser();

    if (!user?.id) {
        showNotice("Please login first.", "error");
        return;
    }

    const signatures = getAllSignatures();

    signatures.push({
        id: createId(),
        ownerId: user.id,
        ownerName: user.name,
        name,
        kind,
        image,
        createdAt: new Date().toISOString()
    });

    if (!writeStorage(STORAGE.signatures, signatures)) return;

    showNotice("Signature saved successfully.");
    render();
}

function saveTypedSignature() {
    const name = $("#esign-typed-name")?.value.trim();
    const font = $("#esign-font")?.value || "cursive";

    if (!name) {
        showNotice("Please enter your signature text.", "error");
        return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = 1000;
    canvas.height = 240;

    const context = canvas.getContext("2d");

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#17243a";
    context.font = `italic 76px "${font}"`;
    context.textBaseline = "middle";
    context.fillText(name, 30, 120);

    saveSignature(
        name,
        "Type Sign",
        canvas.toDataURL("image/png")
    );
}

function saveDrawnSignature() {
    if (!signatureCanvas || !signatureContext) return;

    const pixels = signatureContext.getImageData(
        0,
        0,
        signatureCanvas.width,
        signatureCanvas.height
    ).data;

    let hasDrawing = false;

    for (let index = 3; index < pixels.length; index += 4) {
        if (pixels[index] > 0) {
            hasDrawing = true;
            break;
        }
    }

    if (!hasDrawing) {
        showNotice("Please draw your signature first.", "error");
        return;
    }

    saveSignature(
        `Draw Sign ${getMySignatures().length + 1}`,
        "Draw Sign",
        signatureCanvas.toDataURL("image/png")
    );
}

function deleteSignature(signatureId) {
    const userId = currentUserId();

    const signatures = getAllSignatures().filter(signature => {
        if (signature.id !== signatureId) return true;

        // A user can delete only their own signature.
        return signature.ownerId !== userId;
    });

    if (!writeStorage(STORAGE.signatures, signatures)) return;

    showNotice("Signature deleted.");
    render();
}

/* =========================================================
   APPROVAL WORKFLOW INTEGRATION
========================================================= */

function getActiveWorkflows() {
    const workflows = readStorage(STORAGE.workflows, []);

    if (!Array.isArray(workflows)) return [];

    return workflows.filter(workflow =>
        workflow.status === "Active" &&
        Array.isArray(workflow.levels) &&
        workflow.levels.length > 0 &&
        workflow.levels.every(level => level.roleId)
    );
}

function getRequests() {
    const requests = readStorage(STORAGE.requests, []);
    return Array.isArray(requests) ? requests : [];
}

function getCurrentStep(request) {
    if (!Array.isArray(request.steps)) return null;

    return request.steps[request.stepIndex] || null;
}

function isIncomingRequest(request) {
    const user = currentUser();
    const step = getCurrentStep(request);

    if (!user || !step) return false;

    return (
        request.status === "Pending" &&
        step.roleId === user.roleId
    );
}

function getIncomingRequests() {
    return getRequests().filter(isIncomingRequest);
}

function getSentRequests() {
    const userId = currentUserId();

    return getRequests().filter(
        request => request.senderId === userId
    );
}

/* =========================================================
   INDEXED DB — PDF STORAGE
========================================================= */

function openFileDatabase() {
    return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
            reject(new Error("IndexedDB is not supported."));
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = event => {
            const database = event.target.result;

            if (!database.objectStoreNames.contains(DB_STORE)) {
                database.createObjectStore(DB_STORE, {
                    keyPath: "id"
                });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function savePDFFile(id, blob, name) {
    const database = await openFileDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(
            DB_STORE,
            "readwrite"
        );

        transaction.objectStore(DB_STORE).put({
            id,
            blob,
            name,
            savedAt: new Date().toISOString()
        });

        transaction.oncomplete = () => {
            database.close();
            resolve(true);
        };

        transaction.onerror = () => {
            database.close();
            reject(transaction.error);
        };
    });
}

async function getPDFFile(id) {
    const database = await openFileDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(
            DB_STORE,
            "readonly"
        );

        const request = transaction
            .objectStore(DB_STORE)
            .get(id);

        request.onsuccess = () => {
            const result = request.result || null;
            database.close();
            resolve(result);
        };

        request.onerror = () => {
            database.close();
            reject(request.error);
        };
    });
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
        const user = currentUser();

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

        if (file.size > 25 * 1024 * 1024) {
            showNotice(
                "PDF size must be 25 MB or less.",
                "error"
            );
            return;
        }

        const workflow = getActiveWorkflows().find(
            item => item.id === workflowId
        );

        if (!workflow || !workflow.levels.length) {
            showNotice(
                "Selected workflow is unavailable or inactive.",
                "error"
            );
            return;
        }

        // Copy workflow steps into this request.
        // Later workflow edits will not change an existing request.
        const steps = workflow.levels.map((level, index) => ({
            id: level.id || `step_${index + 1}`,
            name: level.name || `Level ${index + 1}`,
            roleId: level.roleId
        }));

        if (steps.some(step => !step.roleId)) {
            showNotice(
                "The selected workflow contains a level without a role.",
                "error"
            );
            return;
        }

        const fileId = createId();

        await savePDFFile(fileId, file, file.name);

        const request = {
            id: createId(),

            title,
            fileName: file.name,

            fileId,
            currentFileId: fileId,

            senderId: user.id,
            senderName: user.name,
            senderRoleId: user.roleId,

            workflowId: workflow.id,
            workflowName: workflow.name,

            steps,
            stepIndex: 0,

            status: "Pending",
            message,

            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),

            history: []
        };

        const requests = getRequests();
        requests.unshift(request);

        if (!writeStorage(STORAGE.requests, requests)) {
            showNotice(
                "Request could not be saved.",
                "error"
            );
            return;
        }

        showNotice(
            `Request sent to ${steps[0].name} (${steps[0].roleId}).`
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
                        class="esign-btn"
                        data-action="back-incoming">
                        Back
                    </button>
                </div>
            </div>
        `;

        $("#esign-content [data-action='sign-request']")
            ?.addEventListener("click", () => signRequest(requestId));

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
   SIGN PDF AND MOVE TO NEXT ROLE
========================================================= */

async function signRequest(requestId) {
    try {
        const user = currentUser();

        const requests = getRequests();

        const request = requests.find(
            item => item.id === requestId
        );

        // Re-check assignment before signing.
        if (!request || !isIncomingRequest(request)) {
            throw new Error(
                "This request is no longer assigned to your role."
            );
        }

        const signatureId = $("#esign-selected-signature")?.value;

        const signature = getMySignatures().find(
            item => item.id === signatureId
        );

        if (!signature) {
            throw new Error("Please select your saved signature.");
        }

        const file = await getPDFFile(request.currentFileId);

        if (!file?.blob) {
            throw new Error("Original PDF document was not found.");
        }

        // Load pdf-lib only when signing is required.
        const { PDFDocument, StandardFonts, rgb } =
            await import(
                "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm"
            );

        const pdfDocument = await PDFDocument.load(
            await file.blob.arrayBuffer()
        );

        const signatureBytes = await fetch(signature.image)
            .then(response => {
                if (!response.ok) {
                    throw new Error("Could not read signature image.");
                }

                return response.arrayBuffer();
            });

        const embeddedSignature =
            await pdfDocument.embedPng(signatureBytes);

        const pages = pdfDocument.getPages();
        const page = pages[pages.length - 1];

        if (!page) {
            throw new Error("PDF has no pages.");
        }

        const pageSize = page.getSize();

        const maxWidth = Math.min(170, pageSize.width * 0.30);
        const scale = maxWidth / embeddedSignature.width;

        const signatureWidth = embeddedSignature.width * scale;
        const signatureHeight = embeddedSignature.height * scale;

        const margin = 35;

        // Add signature near the bottom of the last page.
        page.drawImage(embeddedSignature, {
            x: margin,
            y: margin + 18,
            width: signatureWidth,
            height: signatureHeight
        });

        const font = await pdfDocument.embedFont(
            StandardFonts.Helvetica
        );

        const signedText =
            `Signed by ${user.name} | ${formatDate(new Date())}`;

        page.drawText(signedText, {
            x: margin,
            y: margin,
            size: 8,
            font,
            color: rgb(0.15, 0.20, 0.30)
        });

        const signedBytes = await pdfDocument.save();

        const signedBlob = new Blob(
            [signedBytes],
            { type: "application/pdf" }
        );

        const newFileId = createId();

        await savePDFFile(
            newFileId,
            signedBlob,
            `signed-${request.fileName}`
        );

        const currentStep = getCurrentStep(request);

        request.history = Array.isArray(request.history)
            ? request.history
            : [];

        request.history.push({
            id: createId(),
            stepId: currentStep.id,
            step: currentStep.name,
            roleId: user.roleId,
            actorId: user.id,
            name: user.name,
            signatureId: signature.id,
            action: "Signed",
            date: new Date().toISOString(),
            fileId: newFileId
        });

        // New signed PDF becomes the current document.
        request.currentFileId = newFileId;

        // Move to the next workflow level.
        request.stepIndex += 1;

        if (request.stepIndex >= request.steps.length) {
            request.status = "Completed";
            request.completedAt = new Date().toISOString();
        } else {
            request.status = "Pending";
        }

        request.updatedAt = new Date().toISOString();

        if (!writeStorage(STORAGE.requests, requests)) {
            throw new Error("Could not update the signing request.");
        }

        releaseObjectUrl();

        if (request.status === "Completed") {
            showNotice("All workflow levels have signed the document.");
        } else {
            const nextStep = getCurrentStep(request);

            showNotice(
                `Signed successfully. Forwarded to ${nextStep.name} (${nextStep.roleId}).`
            );
        }

        activeTab = "incoming";
        render();

    } catch (error) {
        console.error("E-sign signing error:", error);

        showNotice(
            error.message || "Signing failed.",
            "error"
        );
    }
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
        const statusClass =
            request.status === "Completed"
                ? "completed"
                : request.status === "Rejected"
                    ? "rejected"
                    : "";

        const currentStep = getCurrentStep(request);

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

                        ${
                            currentStep
                                ? `
                                    <p class="esign-muted">
                                        Waiting for:
                                        ${escapeHTML(currentStep.name)}
                                        (${escapeHTML(currentStep.roleId)})
                                    </p>
                                `
                                : `
                                    <p class="esign-muted">
                                        All workflow levels completed.
                                    </p>
                                `
                        }
                    </div>

                    <span class="esign-status ${statusClass}">
                        ${escapeHTML(request.status)}
                    </span>
                </div>

                <div class="esign-actions">
                    <button
                        type="button"
                        class="esign-btn"
                        data-preview="${escapeHTML(request.id)}">
                        Preview PDF
                    </button>

                    <button
                        type="button"
                        class="esign-btn esign-btn-primary"
                        data-download="${escapeHTML(request.id)}">
                        Download PDF
                    </button>
                </div>

                <div class="esign-history">
                    <strong>Signing History</strong>

                    ${
                        request.history?.length
                            ? request.history.map(item => `
                                <div class="esign-history-row">
                                    <strong>
                                        ${escapeHTML(item.step)}
                                    </strong>

                                    — ${escapeHTML(item.name)}
                                    (${escapeHTML(item.roleId)})

                                    <br>

                                    <span class="esign-muted">
                                        ${escapeHTML(item.action)}
                                        · ${formatDate(item.date)}
                                    </span>
                                </div>
                            `).join("")
                            : `
                                <p class="esign-muted">
                                    No one has signed this document yet.
                                </p>
                            `
                    }
                </div>

            </article>
        `;
    }).join("");
}

/* =========================================================
   PREVIEW AND DOWNLOAD
========================================================= */

async function previewRequest(requestId) {
    try {
        const request = getRequests().find(
            item => item.id === requestId
        );

        if (!request) {
            showNotice("Request not found.", "error");
            return;
        }

        // Only the sender can preview from Sent Requests.
        if (request.senderId !== currentUserId()) {
            showNotice("You cannot access this request.", "error");
            return;
        }

        const file = await getPDFFile(request.currentFileId);

        if (!file?.blob) {
            showNotice("PDF document not found.", "error");
            return;
        }

        releaseObjectUrl();

        activeObjectUrl = URL.createObjectURL(file.blob);

        $("#esign-content").innerHTML = `
            <div class="esign-panel">
                <h3>${escapeHTML(request.title)}</h3>

                <p class="esign-muted">
                    Status: ${escapeHTML(request.status)}
                </p>

                <iframe
                    class="esign-pdf-frame"
                    src="${activeObjectUrl}"
                    title="PDF preview">
                </iframe>

                <button
                    type="button"
                    class="esign-btn"
                    data-action="back-sent">
                    Back to Sent Requests
                </button>
            </div>
        `;

        $("#esign-content [data-action='back-sent']")
            ?.addEventListener("click", () => {
                releaseObjectUrl();
                activeTab = "sent";
                render();
            });

    } catch (error) {
        console.error(error);
        showNotice("Could not preview the PDF.", "error");
    }
}

async function downloadRequest(requestId) {
    try {
        const request = getRequests().find(
            item => item.id === requestId
        );

        if (!request || request.senderId !== currentUserId()) {
            showNotice("Request not found or access denied.", "error");
            return;
        }

        const file = await getPDFFile(request.currentFileId);

        if (!file?.blob) {
            showNotice("PDF document not found.", "error");
            return;
        }

        const url = URL.createObjectURL(file.blob);
        const anchor = document.createElement("a");

        anchor.href = url;
        anchor.download =
            request.status === "Completed"
                ? `completed-${request.fileName}`
                : request.fileName;

        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1500);

    } catch (error) {
        console.error(error);
        showNotice("Could not download the PDF.", "error");
    }
}

/* =========================================================
   DRAW SIGNATURE CANVAS
========================================================= */

function setupSignatureCanvas() {
    signatureCanvas = $("#esign-signature-pad");

    if (!signatureCanvas) {
        signatureContext = null;
        return;
    }

    signatureContext = signatureCanvas.getContext("2d");

    signatureContext.lineWidth = 4;
    signatureContext.lineCap = "round";
    signatureContext.lineJoin = "round";
    signatureContext.strokeStyle = "#17243a";

    const getPosition = event => {
        const rect = signatureCanvas.getBoundingClientRect();

        return {
            x:
                (event.clientX - rect.left) *
                (signatureCanvas.width / rect.width),

            y:
                (event.clientY - rect.top) *
                (signatureCanvas.height / rect.height)
        };
    };

    signatureCanvas.onpointerdown = event => {
        drawing = true;

        const position = getPosition(event);

        signatureContext.beginPath();
        signatureContext.moveTo(position.x, position.y);

        signatureCanvas.setPointerCapture(event.pointerId);
    };

    signatureCanvas.onpointermove = event => {
        if (!drawing) return;

        const position = getPosition(event);

        signatureContext.lineTo(position.x, position.y);
        signatureContext.stroke();
    };

    const stopDrawing = () => {
        drawing = false;
    };

    signatureCanvas.onpointerup = stopDrawing;
    signatureCanvas.onpointercancel = stopDrawing;
    signatureCanvas.onpointerleave = stopDrawing;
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
   EVENT BINDING
========================================================= */

function bindMainEvents() {
    $$(".esign-tabs [data-tab]").forEach(button => {
        button.addEventListener("click", () => {
            releaseObjectUrl();
            activeTab = button.dataset.tab;
            render();
        });
    });

    $("[data-action='save-type']")
        ?.addEventListener("click", saveTypedSignature);

    $("[data-action='save-draw']")
        ?.addEventListener("click", saveDrawnSignature);

    $("[data-action='clear-pad']")
        ?.addEventListener("click", clearSignatureCanvas);

    $("[data-action='send-request']")
        ?.addEventListener("click", sendRequest);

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

    $$("[data-preview]").forEach(button => {
        button.addEventListener("click", () => {
            previewRequest(button.dataset.preview);
        });
    });

    $$("[data-download]").forEach(button => {
        button.addEventListener("click", () => {
            downloadRequest(button.dataset.download);
        });
    });

    setupSignatureCanvas();
}

function releaseObjectUrl() {
    if (activeObjectUrl) {
        URL.revokeObjectURL(activeObjectUrl);
        activeObjectUrl = null;
    }
}

/* =========================================================
   MODULE INITIALIZATION
========================================================= */

export function initESignModule(container) {
    root = typeof container === "string"
        ? document.querySelector(container)
        : container || document.querySelector("#page-container");

    if (!root) {
        console.error("E-sign: mount container not found.");
        return;
    }

    if (!currentUser()) {
        root.innerHTML = `
            <div class="esign-empty">
                Please login to use E-sign.
            </div>
        `;
        return;
    }

    activeTab = "mine";
    render();

    return () => {
        releaseObjectUrl();

        if (signatureCanvas) {
            signatureCanvas.onpointerdown = null;
            signatureCanvas.onpointermove = null;
            signatureCanvas.onpointerup = null;
            signatureCanvas.onpointercancel = null;
        }

        root = null;
        signatureCanvas = null;
        signatureContext = null;
    };
}

export function refreshESignModule() {
    render();
}

export function destroyESignModule() {
    releaseObjectUrl();

    if (root) {
        root.innerHTML = "";
    }

    root = null;
    signatureCanvas = null;
    signatureContext = null;
}

export const ESignModule = {
    init: initESignModule,
    refresh: refreshESignModule,
    destroy: destroyESignModule
};

export default ESignModule;
