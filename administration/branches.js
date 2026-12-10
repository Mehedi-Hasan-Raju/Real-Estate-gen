/*
|--------------------------------------------------------------------------
| REAL ESTATE ERP - BRANCH MANAGEMENT
|--------------------------------------------------------------------------
| Storage:
|   saas-branches
|   saas-team
|
| Frontend demo only. LocalStorage is not production security.
|--------------------------------------------------------------------------
*/

const BRANCH_STORAGE_KEY = "saas-branches";
const TEAM_STORAGE_KEY = "saas-team";

let rootElement = null;
let searchQuery = "";
let statusFilter = "all";

const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);

const createId = () =>
    `branch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

const readJSON = (key, fallback = []) => {
    try {
        const value = JSON.parse(localStorage.getItem(key) || "null");
        return Array.isArray(value) ? value : fallback;
    } catch {
        return fallback;
    }
};

const writeJSON = (key, value) => {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error(`Could not save ${key}:`, error);
        return false;
    }
};

const getBranches = () => readJSON(BRANCH_STORAGE_KEY);
const getTeam = () => readJSON(TEAM_STORAGE_KEY);

const getMemberId = member =>
    String(member.id || member.userId || member.email || "");

const getMemberName = member =>
    String(member.name || member.fullName || member.full_name || "Unnamed Member");

const getMemberBranchId = member =>
    String(member.branchId || member.branch_id || member.branch || "");

const getManager = branch => {
    const team = getTeam();

    if (branch.managerId) {
        const manager = team.find(member =>
            getMemberId(member) === String(branch.managerId)
        );

        if (manager) return getMemberName(manager);
    }

    return String(branch.managerName || "Not assigned");
};

const getMemberCount = branchId =>
    getTeam().filter(member =>
        getMemberBranchId(member) === String(branchId)
    ).length;

const notify = (message, type = "success") => {
    if (
        window.Notification &&
        typeof window.Notification.show === "function"
    ) {
        window.Notification.show(message, type);
        return;
    }

    window.dispatchEvent(new CustomEvent("erp:notification", {
        detail: { message, type }
    }));
};

/* -----------------------------------------------------------------------
   INITIAL DEMO DATA
------------------------------------------------------------------------ */

const seedBranches = () => {
    if (localStorage.getItem(BRANCH_STORAGE_KEY) !== null) return;

    const now = new Date().toISOString();

    saveBranches([
        {
            id: "branch_dhaka",
            code: "BR-001",
            name: "Dhaka Head Office",
            location: "Dhaka, Bangladesh",
            phone: "",
            email: "",
            managerId: "",
            status: "Active",
            createdAt: now
        },
        {
            id: "branch_chattogram",
            code: "BR-002",
            name: "Chattogram Branch",
            location: "Chattogram, Bangladesh",
            phone: "",
            email: "",
            managerId: "",
            status: "Active",
            createdAt: now
        },
        {
            id: "branch_sylhet",
            code: "BR-003",
            name: "Sylhet Branch",
            location: "Sylhet, Bangladesh",
            phone: "",
            email: "",
            managerId: "",
            status: "Active",
            createdAt: now
        }
    ]);
};

const saveBranches = branches =>
    writeJSON(BRANCH_STORAGE_KEY, branches);

/* -----------------------------------------------------------------------
   MANAGER OPTIONS
------------------------------------------------------------------------ */

const getManagerOptions = selectedId => {
    const members = getTeam();

    return `
        <option value="">Not assigned</option>
        ${members.map(member => {
            const id = getMemberId(member);
            const selected = id === String(selectedId || "");

            return `
                <option value="${escapeHTML(id)}"
                    ${selected ? "selected" : ""}>
                    ${escapeHTML(getMemberName(member))}
                    — ${escapeHTML(member.roleName || member.role || "Team Member")}
                </option>
            `;
        }).join("")}
    `;
};

/* -----------------------------------------------------------------------
   SUMMARY
------------------------------------------------------------------------ */

const renderSummary = () => {
    const branches = getBranches();

    const active = branches.filter(branch =>
        String(branch.status).toLowerCase() === "active"
    ).length;

    const inactive = branches.length - active;

    const members = branches.reduce(
        (total, branch) => total + getMemberCount(branch.id),
        0
    );

    return `
        <div class="erp-branches__summary">
            <article class="erp-branches__stat">
                <div class="erp-branches__stat-icon">⌂</div>
                <div>
                    <span>Total Branches</span>
                    <strong>${branches.length}</strong>
                </div>
            </article>

            <article class="erp-branches__stat">
                <div class="erp-branches__stat-icon erp-branches__stat-icon--green">✓</div>
                <div>
                    <span>Active Branches</span>
                    <strong>${active}</strong>
                </div>
            </article>

            <article class="erp-branches__stat">
                <div class="erp-branches__stat-icon erp-branches__stat-icon--muted">−</div>
                <div>
                    <span>Inactive Branches</span>
                    <strong>${inactive}</strong>
                </div>
            </article>

            <article class="erp-branches__stat">
                <div class="erp-branches__stat-icon erp-branches__stat-icon--blue">♙</div>
                <div>
                    <span>Assigned Members</span>
                    <strong>${members}</strong>
                </div>
            </article>
        </div>
    `;
};

/* -----------------------------------------------------------------------
   FILTERING AND BRANCH LIST
------------------------------------------------------------------------ */

const getFilteredBranches = () => {
    const query = searchQuery.toLowerCase();

    return getBranches().filter(branch => {
        const searchable = [
            branch.name,
            branch.code,
            branch.location,
            branch.phone,
            branch.email,
            getManager(branch)
        ];

        const matchesQuery = searchable.some(value =>
            String(value || "").toLowerCase().includes(query)
        );

        const matchesStatus = statusFilter === "all" ||
            String(branch.status).toLowerCase() === statusFilter;

        return matchesQuery && matchesStatus;
    });
};

const renderRows = () => {
    const branches = getFilteredBranches();

    if (!branches.length) {
        return `
            <tr>
                <td colspan="6">
                    <div class="erp-branches__empty">
                        <div class="erp-branches__empty-icon">⌂</div>
                        <strong>No branches found</strong>
                        <span>Try another search or create a new branch.</span>
                    </div>
                </td>
            </tr>
        `;
    }

    return branches.map(branch => {
        const active = String(branch.status).toLowerCase() === "active";
        const members = getMemberCount(branch.id);

        return `
            <tr class="erp-branches__row"
                data-view-branch="${escapeHTML(branch.id)}"
                tabindex="0"
                role="button"
                aria-label="View ${escapeHTML(branch.name)} details">

                <td>
                    <div class="erp-branches__branch-cell">
                        <div class="erp-branches__branch-avatar">
                            ${escapeHTML((branch.name || "B").charAt(0).toUpperCase())}
                        </div>
                        <div>
                            <strong class="erp-branches__name">
                                ${escapeHTML(branch.name)}
                            </strong>
                            <span class="erp-branches__sub">
                                ${escapeHTML(branch.code || "No branch code")}
                            </span>
                        </div>
                    </div>
                </td>

                <td>${escapeHTML(branch.location || "—")}</td>

                <td>${escapeHTML(getManager(branch))}</td>

                <td>
                    <span class="erp-branches__member-count">
                        ${members} ${members === 1 ? "Member" : "Members"}
                    </span>
                </td>

                <td>
                    <span class="erp-branches__status ${active
                        ? ""
                        : "erp-branches__status--inactive"}">
                        ${active ? "Active" : "Inactive"}
                    </span>
                </td>

                <td>
                    <button type="button"
                        class="erp-branches__action"
                        data-edit-branch="${escapeHTML(branch.id)}"
                        aria-label="Edit ${escapeHTML(branch.name)}">
                        Edit
                    </button>
                </td>
            </tr>
        `;
    }).join("");
};

/* -----------------------------------------------------------------------
   MAIN PAGE
------------------------------------------------------------------------ */

const render = () => {
    if (!rootElement) return;

    rootElement.innerHTML = `
        <section class="erp-branches">

            <header class="erp-branches__header">
                <div class="erp-branches__heading">
                    <div class="erp-branches__eyebrow">
                        ADMINISTRATION / ORGANIZATION
                    </div>
                    <h2>Branch Management</h2>
                    <p>
                        Create, manage and monitor all branches under your company.
                    </p>
                </div>

                <button type="button"
                    class="erp-branches__button erp-branches__button--gold"
                    data-action="add-branch">
                    <span>+</span>
                    Add New Branch
                </button>
            </header>

            ${renderSummary()}

            <section class="erp-branches__panel">
                <div class="erp-branches__panel-head">
                    <div>
                        <h3>All Branches</h3>
                        <p>Click a branch to view its complete details.</p>
                    </div>

                    <span class="erp-branches__count">
                        ${getBranches().length} Total
                    </span>
                </div>

                <div class="erp-branches__toolbar">
                    <div class="erp-branches__search-wrap">
                        <span>⌕</span>
                        <input type="search"
                            class="erp-branches__search"
                            placeholder="Search by branch, code, location..."
                            aria-label="Search branches"
                            data-branch-search
                            value="${escapeHTML(searchQuery)}">
                    </div>

                    <select class="erp-branches__filter"
                        aria-label="Filter by status"
                        data-branch-filter>
                        <option value="all" ${statusFilter === "all" ? "selected" : ""}>
                            All Status
                        </option>
                        <option value="active" ${statusFilter === "active" ? "selected" : ""}>
                            Active
                        </option>
                        <option value="inactive" ${statusFilter === "inactive" ? "selected" : ""}>
                            Inactive
                        </option>
                    </select>
                </div>

                <div class="erp-branches__table-wrap">
                    <table class="erp-branches__table">
                        <thead>
                            <tr>
                                <th>Branch</th>
                                <th>Location</th>
                                <th>Branch Manager</th>
                                <th>Members</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>${renderRows()}</tbody>
                    </table>
                </div>

                <div class="erp-branches__table-footer">
                    Showing ${getFilteredBranches().length} of ${getBranches().length} branches
                </div>
            </section>

            <div id="erp-branches-modal-root"></div>
        </section>
    `;
};

/* -----------------------------------------------------------------------
   FLOATING DETAILS CARD
------------------------------------------------------------------------ */

const renderDetailsCard = branch => {
    const modalRoot = rootElement.querySelector("#erp-branches-modal-root");
    if (!modalRoot) return;

    const created = branch.createdAt
        ? new Date(branch.createdAt).toLocaleDateString()
        : "—";

    const active = String(branch.status).toLowerCase() === "active";

    modalRoot.innerHTML = `
        <div class="erp-branches__modal-backdrop"
            data-modal-backdrop>

            <section class="erp-branches__details-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby="branch-details-title">

                <div class="erp-branches__details-top">
                    <button type="button"
                        class="erp-branches__close"
                        data-action="close-modal"
                        aria-label="Close details">
                        &times;
                    </button>

                    <div class="erp-branches__details-avatar">
                        ${escapeHTML((branch.name || "B").charAt(0).toUpperCase())}
                    </div>

                    <div class="erp-branches__details-title">
                        <span class="erp-branches__eyebrow">BRANCH INFORMATION</span>
                        <h3 id="branch-details-title">${escapeHTML(branch.name)}</h3>
                        <span>${escapeHTML(branch.code || "No branch code")}</span>
                    </div>

                    <span class="erp-branches__status ${active
                        ? ""
                        : "erp-branches__status--inactive"}">
                        ${active ? "Active" : "Inactive"}
                    </span>
                </div>

                <div class="erp-branches__details-body">
                    <div class="erp-branches__details-section">
                        <h4>General Information</h4>

                        <div class="erp-branches__details-grid">
                            <div class="erp-branches__detail">
                                <small>Branch Name</small>
                                <strong>${escapeHTML(branch.name)}</strong>
                            </div>

                            <div class="erp-branches__detail">
                                <small>Branch Code</small>
                                <strong>${escapeHTML(branch.code || "—")}</strong>
                            </div>

                            <div class="erp-branches__detail erp-branches__detail--full">
                                <small>Branch Address / Location</small>
                                <strong>${escapeHTML(branch.location || "—")}</strong>
                            </div>

                            <div class="erp-branches__detail">
                                <small>Branch Manager</small>
                                <strong>${escapeHTML(getManager(branch))}</strong>
                            </div>

                            <div class="erp-branches__detail">
                                <small>Assigned Members</small>
                                <strong>${getMemberCount(branch.id)}</strong>
                            </div>
                        </div>
                    </div>

                    <div class="erp-branches__details-section">
                        <h4>Contact Information</h4>

                        <div class="erp-branches__details-grid">
                            <div class="erp-branches__detail">
                                <small>Contact Number</small>
                                <strong>${escapeHTML(branch.phone || "Not provided")}</strong>
                            </div>

                            <div class="erp-branches__detail">
                                <small>Email Address</small>
                                <strong>${escapeHTML(branch.email || "Not provided")}</strong>
                            </div>
                        </div>
                    </div>

                    <div class="erp-branches__details-section">
                        <h4>Record Information</h4>

                        <div class="erp-branches__details-grid">
                            <div class="erp-branches__detail">
                                <small>Branch ID</small>
                                <strong class="erp-branches__id">${escapeHTML(branch.id)}</strong>
                            </div>

                            <div class="erp-branches__detail">
                                <small>Created On</small>
                                <strong>${escapeHTML(created)}</strong>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="erp-branches__details-actions">
                    <button type="button"
                        class="erp-branches__button"
                        data-action="close-modal">
                        Close
                    </button>

                    <button type="button"
                        class="erp-branches__button erp-branches__button--gold"
                        data-edit-branch="${escapeHTML(branch.id)}">
                        Edit Branch
                    </button>
                </div>
            </section>
        </div>
    `;
};

/* -----------------------------------------------------------------------
   CREATE / EDIT FORM
------------------------------------------------------------------------ */

const renderFormModal = (branch = null) => {
    const modalRoot = rootElement.querySelector("#erp-branches-modal-root");
    if (!modalRoot) return;

    const isEdit = Boolean(branch);

    modalRoot.innerHTML = `
        <div class="erp-branches__modal-backdrop" data-modal-backdrop>
            <section class="erp-branches__form-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby="branch-form-title">

                <div class="erp-branches__modal-head">
                    <div>
                        <span class="erp-branches__eyebrow">BRANCH CONFIGURATION</span>
                        <h3 id="branch-form-title">
                            ${isEdit ? "Edit Branch" : "Create New Branch"}
                        </h3>
                        <p>
                            ${isEdit
                                ? "Update the branch information below."
                                : "Enter the details to register a new branch."}
                        </p>
                    </div>

                    <button type="button"
                        class="erp-branches__close"
                        data-action="close-modal"
                        aria-label="Close">
                        &times;
                    </button>
                </div>

                <form class="erp-branches__form" data-branch-form>
                    <input type="hidden"
                        name="branchId"
                        value="${escapeHTML(branch?.id || "")}">

                    <div class="erp-branches__form-grid">

                        <div class="erp-branches__field">
                            <label for="branch-name">Branch Name <span>*</span></label>
                            <input id="branch-name"
                                name="name"
                                type="text"
                                maxlength="100"
                                placeholder="e.g. Dhaka Head Office"
                                value="${escapeHTML(branch?.name || "")}"
                                required>
                        </div>

                        <div class="erp-branches__field">
                            <label for="branch-code">Branch Code <span>*</span></label>
                            <input id="branch-code"
                                name="code"
                                type="text"
                                maxlength="20"
                                placeholder="e.g. BR-001"
                                value="${escapeHTML(branch?.code || "")}"
                                required>
                        </div>

                        <div class="erp-branches__field erp-branches__field--full">
                            <label for="branch-location">Branch Location / Full Address <span>*</span></label>
                            <input id="branch-location"
                                name="location"
                                type="text"
                                maxlength="250"
                                placeholder="Enter complete branch address"
                                value="${escapeHTML(branch?.location || "")}"
                                required>
                        </div>

                        <div class="erp-branches__field">
                            <label for="branch-phone">Contact Number</label>
                            <input id="branch-phone"
                                name="phone"
                                type="tel"
                                maxlength="30"
                                placeholder="+880..."
                                value="${escapeHTML(branch?.phone || "")}">
                        </div>

                        <div class="erp-branches__field">
                            <label for="branch-email">Email Address</label>
                            <input id="branch-email"
                                name="email"
                                type="email"
                                maxlength="120"
                                placeholder="branch@company.com"
                                value="${escapeHTML(branch?.email || "")}">
                        </div>

                        <div class="erp-branches__field">
                            <label for="branch-manager">Branch Manager</label>
                            <select id="branch-manager" name="managerId">
                                ${getManagerOptions(branch?.managerId)}
                            </select>
                        </div>

                        <div class="erp-branches__field">
                            <label for="branch-status">Branch Status</label>
                            <select id="branch-status" name="status">
                                <option value="Active"
                                    ${branch?.status !== "Inactive" ? "selected" : ""}>
                                    Active
                                </option>
                                <option value="Inactive"
                                    ${branch?.status === "Inactive" ? "selected" : ""}>
                                    Inactive
                                </option>
                            </select>
                        </div>
                    </div>

                    <div class="erp-branches__form-note">
                        <span>ⓘ</span>
                        Branch information will be saved to this browser's local demo storage.
                    </div>

                    <div class="erp-branches__modal-actions">
                        <button type="button"
                            class="erp-branches__button"
                            data-action="close-modal">
                            Cancel
                        </button>

                        <button type="submit"
                            class="erp-branches__button erp-branches__button--gold">
                            ${isEdit ? "Save Changes" : "Create Branch"}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    `;

    modalRoot.querySelector("input[name='name']")?.focus();
};

/* -----------------------------------------------------------------------
   MODAL CONTROL
------------------------------------------------------------------------ */

const closeModal = () => {
    const modalRoot = rootElement?.querySelector("#erp-branches-modal-root");
    if (modalRoot) modalRoot.innerHTML = "";
};

const openBranchDetails = id => {
    const branch = getBranches().find(item => item.id === id);
    if (branch) renderDetailsCard(branch);
};

const openEditForm = id => {
    const branch = getBranches().find(item => item.id === id);
    if (branch) renderFormModal(branch);
};

/* -----------------------------------------------------------------------
   EVENTS
------------------------------------------------------------------------ */

const handleClick = event => {
    const target = event.target.closest(
        "[data-action], [data-edit-branch], [data-view-branch]"
    );

    if (!target || !rootElement.contains(target)) return;

    if (target.dataset.action === "add-branch") {
        renderFormModal();
        return;
    }

    if (target.dataset.action === "close-modal") {
        closeModal();
        return;
    }

    if (target.dataset.editBranch) {
        openEditForm(target.dataset.editBranch);
        return;
    }

    if (target.dataset.viewBranch) {
        openBranchDetails(target.dataset.viewBranch);
    }
};

const handleSubmit = event => {
    const form = event.target.closest("[data-branch-form]");
    if (!form) return;

    event.preventDefault();

    const data = new FormData(form);

    const id = String(data.get("branchId") || "");
    const name = String(data.get("name") || "").trim();
    const code = String(data.get("code") || "").trim().toUpperCase();
    const location = String(data.get("location") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const email = String(data.get("email") || "").trim();
    const managerId = String(data.get("managerId") || "");
    const status = String(data.get("status") || "Active");

    if (!name || !code || !location) {
        notify("Please complete all required fields.", "error");
        return;
    }

    const branches = getBranches();

    const duplicateName = branches.some(branch =>
        branch.id !== id &&
        String(branch.name).trim().toLowerCase() === name.toLowerCase()
    );

    if (duplicateName) {
        notify("A branch with this name already exists.", "error");
        return;
    }

    const duplicateCode = branches.some(branch =>
        branch.id !== id &&
        String(branch.code || "").trim().toLowerCase() === code.toLowerCase()
    );

    if (duplicateCode) {
        notify("This branch code is already in use.", "error");
        return;
    }

    if (managerId && !getTeam().some(member =>
        getMemberId(member) === managerId
    )) {
        notify("Selected branch manager could not be found.", "error");
        return;
    }

    const now = new Date().toISOString();

    if (id) {
        const index = branches.findIndex(branch => branch.id === id);

        if (index === -1) {
            notify("Branch not found.", "error");
            return;
        }

        branches[index] = {
            ...branches[index],
            name,
            code,
            location,
            phone,
            email,
            managerId,
            status,
            updatedAt: now
        };
    } else {
        branches.push({
            id: createId(),
            name,
            code,
            location,
            phone,
            email,
            managerId,
            status,
            createdAt: now
        });
    }

    if (!saveBranches(branches)) {
        notify("Could not save branch information.", "error");
        return;
    }

    closeModal();
    render();

    notify(id
        ? "Branch updated successfully."
        : "New branch created successfully."
    );
};

const handleInput = event => {
    if (!event.target.matches("[data-branch-search]")) return;

    const cursor = event.target.selectionStart;
    searchQuery = event.target.value;

    render();

    const input = rootElement.querySelector("[data-branch-search]");
    if (input) {
        input.focus();
        input.setSelectionRange(cursor, cursor);
    }
};

const handleChange = event => {
    if (!event.target.matches("[data-branch-filter]")) return;

    statusFilter = event.target.value;
    render();
};

const handleKeydown = event => {
    if (event.key === "Escape") {
        closeModal();
        return;
    }

    if (
        (event.key === "Enter" || event.key === " ") &&
        event.target.matches("[data-view-branch]")
    ) {
        event.preventDefault();
        openBranchDetails(event.target.dataset.viewBranch);
    }
};

const handleBackdropClick = event => {
    if (event.target.matches("[data-modal-backdrop]")) {
        closeModal();
    }
};

const handleTeamUpdated = () => {
    if (rootElement) render();
};

/* -----------------------------------------------------------------------
   INITIALIZE
------------------------------------------------------------------------ */

export const initBranchesModule = container => {
    rootElement = typeof container === "string"
        ? document.querySelector(container)
        : container;

    if (!rootElement) {
        console.error("Branches module: container not found.");
        return false;
    }

    seedBranches();

    rootElement.addEventListener("click", handleClick);
    rootElement.addEventListener("click", handleBackdropClick);
    rootElement.addEventListener("submit", handleSubmit);
    rootElement.addEventListener("input", handleInput);
    rootElement.addEventListener("change", handleChange);
    rootElement.addEventListener("keydown", handleKeydown);

    window.addEventListener("erp:team-updated", handleTeamUpdated);

    render();
    return true;
};

export const refreshBranchesModule = () => {
    if (rootElement) render();
};

export const destroyBranchesModule = () => {
    if (!rootElement) return;

    rootElement.removeEventListener("click", handleClick);
    rootElement.removeEventListener("click", handleBackdropClick);
    rootElement.removeEventListener("submit", handleSubmit);
    rootElement.removeEventListener("input", handleInput);
    rootElement.removeEventListener("change", handleChange);
    rootElement.removeEventListener("keydown", handleKeydown);

    window.removeEventListener("erp:team-updated", handleTeamUpdated);

    rootElement = null;
};

export default {
    init: initBranchesModule,
    render,
    refresh: refreshBranchesModule,
    destroy: destroyBranchesModule
};