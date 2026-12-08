
/*
|--------------------------------------------------------------------------
| REAL ESTATE ERP - BRANCH MANAGEMENT MODULE
|--------------------------------------------------------------------------
| File: assets/js/modules/administration/branches.js
| LocalStorage:
|   - saas-branches
|   - saas-team
|--------------------------------------------------------------------------
| Prototype only. LocalStorage is NOT production security.
|--------------------------------------------------------------------------
*/

const BRANCH_STORAGE_KEY = 'saas-branches';
const TEAM_STORAGE_KEY = 'saas-team';

let rootElement = null;
let searchQuery = '';
let statusFilter = 'all';
let editingBranchId = null;

const escapeHTML = value => String(value ?? '').replace(
    /[&<>"']/g,
    char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]
);

const createId = () =>
    `branch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

const readJSON = (key, fallback = []) => {
    try {
        const value = JSON.parse(localStorage.getItem(key) || 'null');
        return Array.isArray(value) ? value : fallback;
    } catch (error) {
        console.error(`Could not read ${key}:`, error);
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

const saveBranches = branches => writeJSON(
    BRANCH_STORAGE_KEY,
    branches
);

const seedBranches = () => {
    const existing = localStorage.getItem(BRANCH_STORAGE_KEY);

    if (existing !== null) return;

    const demoBranches = [
        {
            id: 'branch_dhaka',
            name: 'Dhaka Head Office',
            location: 'Dhaka, Bangladesh',
            managerId: '',
            status: 'Active',
            createdAt: new Date().toISOString()
        },
        {
            id: 'branch_chattogram',
            name: 'Chattogram Branch',
            location: 'Chattogram, Bangladesh',
            managerId: '',
            status: 'Active',
            createdAt: new Date().toISOString()
        },
        {
            id: 'branch_sylhet',
            name: 'Sylhet Branch',
            location: 'Sylhet, Bangladesh',
            managerId: '',
            status: 'Active',
            createdAt: new Date().toISOString()
        }
    ];

    saveBranches(demoBranches);
};

const getMemberId = member =>
    String(member.id || member.userId || member.email || '');

const getMemberName = member =>
    String(member.name || member.fullName || member.full_name || 'Unnamed Member');

const getMemberBranchId = member =>
    String(member.branchId || member.branch_id || member.branch || '');

const getBranchMemberCount = branchId => {
    return getTeam().filter(member => {
        const memberBranch = getMemberBranchId(member);
        return memberBranch === String(branchId);
    }).length;
};

const getManager = branch => {
    const team = getTeam();

    if (branch.managerId) {
        const manager = team.find(member =>
            getMemberId(member) === String(branch.managerId)
        );

        if (manager) return getMemberName(manager);
    }

    // Compatibility with older team data that stores manager name.
    return String(branch.managerName || 'Not assigned');
};

const getManagerOptions = selectedId => {
    const members = getTeam();

    if (!members.length) {
        return '<option value="">No team members available</option>';
    }

    return `
        <option value="">Select manager</option>
        ${members.map(member => {
            const id = getMemberId(member);
            const selected = id === String(selectedId || '');

            return `
                <option value="${escapeHTML(id)}" ${selected ? 'selected' : ''}>
                    ${escapeHTML(getMemberName(member))}
                    — ${escapeHTML(member.roleName || member.role || 'Team Member')}
                </option>
            `;
        }).join('')}
    `;
};

const notify = (message, type = 'success') => {
    if (
        window.Notification &&
        typeof window.Notification.show === 'function'
    ) {
        window.Notification.show(message, type);
        return;
    }

    window.dispatchEvent(new CustomEvent('erp:notification', {
        detail: { message, type }
    }));
};


const getFilteredBranches = () => {
    const query = searchQuery.toLowerCase();

    return getBranches().filter(branch => {
        const matchesQuery = [
            branch.name,
            branch.location,
            getManager(branch)
        ].some(value => String(value || '').toLowerCase().includes(query));

        const matchesStatus = statusFilter === 'all' ||
            String(branch.status).toLowerCase() === statusFilter;

        return matchesQuery && matchesStatus;
    });
};

const renderRows = () => {
    const branches = getFilteredBranches();

    if (!branches.length) {
        return `
            <tr>
                <td colspan="5">
                    <div class="erp-branches__empty">
                        No branches found. Try another search or filter.
                    </div>
                </td>
            </tr>
        `;
    }

    return branches.map(branch => {
        const active = String(branch.status).toLowerCase() === 'active';
        const memberCount = getBranchMemberCount(branch.id);

        return `
            <tr>
                <td>
                    <span class="erp-branches__name">
                        ${escapeHTML(branch.name)}
                    </span>
                    <span class="erp-branches__sub">
                        Branch ID: ${escapeHTML(branch.id)}
                    </span>
                </td>

                <td>${escapeHTML(branch.location)}</td>

                <td>${escapeHTML(getManager(branch))}</td>

                <td>${memberCount}</td>

                <td>
                    <span class="erp-branches__status ${active ? '' : 'erp-branches__status--inactive'}">
                        ${active ? 'Active' : 'Inactive'}
                    </span>
                </td>

                <td>
                    <div class="erp-branches__actions">
                        <button
                            type="button"
                            class="erp-branches__action"
                            data-view-branch="${escapeHTML(branch.id)}"
                        >View</button>

                        <button
                            type="button"
                            class="erp-branches__action erp-branches__action--edit"
                            data-edit-branch="${escapeHTML(branch.id)}"
                        >Edit</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
};

const render = () => {
    if (!rootElement) return;

    const branches = getBranches();

    rootElement.innerHTML = `
        <section class="erp-branches">
            <div class="erp-branches__header">
                <div class="erp-branches__heading">
                    <h2>Branch Management</h2>
                    <p>
                        Manage company branches, locations and branch managers.
                    </p>
                </div>

                <button
                    type="button"
                    class="erp-branches__button erp-branches__button--gold"
                    data-action="add-branch"
                >
                    <span aria-hidden="true">+</span>
                    Add Branch
                </button>
            </div>

            <div class="erp-branches__toolbar">
                <input
                    type="search"
                    class="erp-branches__search"
                    placeholder="Search branch, location or manager..."
                    aria-label="Search branches"
                    data-branch-search
                    value="${escapeHTML(searchQuery)}"
                >

                <select
                    class="erp-branches__filter"
                    aria-label="Filter by status"
                    data-branch-filter
                >
                    <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>
                        All Status
                    </option>
                    <option value="active" ${statusFilter === 'active' ? 'selected' : ''}>
                        Active
                    </option>
                    <option value="inactive" ${statusFilter === 'inactive' ? 'selected' : ''}>
                        Inactive
                    </option>
                </select>
            </div>

            <section class="erp-branches__panel">
                <div class="erp-branches__panel-head">
                    <h3>Company Branches</h3>
                    <span class="erp-branches__count">
                        ${branches.length} branch${branches.length === 1 ? '' : 'es'}
                    </span>
                </div>

                <div class="erp-branches__table-wrap">
                    <table class="erp-branches__table">
                        <thead>
                            <tr>
                                <th>Branch Name</th>
                                <th>Location</th>
                                <th>Manager</th>
                                <th>Members</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${renderRows()}
                        </tbody>
                    </table>
                </div>

            </section>

            <div id="erp-branches-modal-root"></div>
        </section>
    `;
};

const renderModal = (mode = 'add', branch = null) => {
    const modalRoot = rootElement.querySelector(
        '#erp-branches-modal-root'
    );

    if (!modalRoot) return;

    if (mode === 'view') {
        modalRoot.innerHTML = `
            <div class="erp-branches__modal-backdrop" data-modal-backdrop>
                <section class="erp-branches__modal" role="dialog" aria-modal="true">
                    <div class="erp-branches__modal-head">
                        <h3>Branch Details</h3>
                        <button
                            type="button"
                            class="erp-branches__close"
                            data-action="close-modal"
                            aria-label="Close"
                        >&times;</button>
                    </div>

                    <div class="erp-branches__details">
                        <div class="erp-branches__detail">
                            <small>Branch Name</small>
                            <strong>${escapeHTML(branch.name)}</strong>
                        </div>

                        <div class="erp-branches__detail">
                            <small>Location</small>
                            <strong>${escapeHTML(branch.location)}</strong>
                        </div>

                        <div class="erp-branches__detail">
                            <small>Manager</small>
                            <strong>${escapeHTML(getManager(branch))}</strong>
                        </div>

                        <div class="erp-branches__detail">
                            <small>Members</small>
                            <strong>${getBranchMemberCount(branch.id)}</strong>
                        </div>

                        <div class="erp-branches__detail">
                            <small>Status</small>
                            <strong>${escapeHTML(branch.status)}</strong>
                        </div>

                        <div class="erp-branches__modal-actions">
                            <button
                                type="button"
                                class="erp-branches__button"
                                data-action="close-modal"
                            >Close</button>

                            <button
                                type="button"
                                class="erp-branches__button erp-branches__button--gold"
                                data-edit-branch="${escapeHTML(branch.id)}"
                            >Edit Branch</button>
                        </div>
                    </div>
                </section>
            </div>
        `;

        return;
    }

    const isEdit = mode === 'edit';

    modalRoot.innerHTML = `
        <div class="erp-branches__modal-backdrop" data-modal-backdrop>
            <section
                class="erp-branches__modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="erp-branch-modal-title"
            >
                <div class="erp-branches__modal-head">
                    <h3 id="erp-branch-modal-title">
                        ${isEdit ? 'Edit Branch' : 'Add New Branch'}
                    </h3>

                    <button
                        type="button"
                        class="erp-branches__close"
                        data-action="close-modal"
                        aria-label="Close"
                    >&times;</button>
                </div>

                <form class="erp-branches__form" data-branch-form>
                    <input
                        type="hidden"
                        name="branchId"
                        value="${escapeHTML(branch?.id || '')}"
                    >

                    <div class="erp-branches__field">
                        <label for="branch-name">Branch Name</label>
                        <input
                            id="branch-name"
                            name="name"
                            type="text"
                            maxlength="100"
                            placeholder="e.g. Dhaka Head Office"
                            value="${escapeHTML(branch?.name || '')}"
                            required
                        >
                    </div>

                    <div class="erp-branches__field">
                        <label for="branch-location">Location / Address</label>
                        <input
                            id="branch-location"
                            name="location"
                            type="text"
                            maxlength="200"
                            placeholder="Enter branch location"
                            value="${escapeHTML(branch?.location || '')}"
                            required
                        >
                    </div>

                    <div class="erp-branches__field">
                        <label for="branch-manager">Branch Manager</label>
                        <select id="branch-manager" name="managerId">
                            ${getManagerOptions(branch?.managerId)}
                        </select>
                    </div>

                    <div class="erp-branches__field">
                        <label for="branch-status">Status</label>
                        <select id="branch-status" name="status">
                            <option value="Active" ${branch?.status !== 'Inactive' ? 'selected' : ''}>
                                Active
                            </option>
                            <option value="Inactive" ${branch?.status === 'Inactive' ? 'selected' : ''}>
                                Inactive
                            </option>
                        </select>
                    </div>

                    <div class="erp-branches__modal-actions">
                        <button
                            type="button"
                            class="erp-branches__button"
                            data-action="close-modal"
                        >Cancel</button>

                        <button
                            type="submit"
                            class="erp-branches__button erp-branches__button--gold"
                        >
                            ${isEdit ? 'Save Changes' : 'Create Branch'}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    `;
};

const closeModal = () => {
    const modalRoot = rootElement?.querySelector(
        '#erp-branches-modal-root'
    );

    if (modalRoot) modalRoot.innerHTML = '';
    editingBranchId = null;
};

const handleClick = event => {
    const target = event.target.closest(
        '[data-action], [data-edit-branch], [data-view-branch]'
    );

    if (!target || !rootElement.contains(target)) return;

    if (target.dataset.action === 'add-branch') {
        editingBranchId = null;
        renderModal('add');
        return;
    }

    if (target.dataset.action === 'close-modal') {
        closeModal();
        return;
    }

    if (target.dataset.editBranch) {
        const branch = getBranches().find(item =>
            item.id === target.dataset.editBranch
        );

        if (!branch) return;

        editingBranchId = branch.id;
        renderModal('edit', branch);
        return;
    }

    if (target.dataset.viewBranch) {
        const branch = getBranches().find(item =>
            item.id === target.dataset.viewBranch
        );

        if (!branch) return;

        renderModal('view', branch);
    }
};

const handleSubmit = event => {
    const form = event.target.closest('[data-branch-form]');

    if (!form) return;

    event.preventDefault();

    const formData = new FormData(form);

    const id = String(formData.get('branchId') || '');
    const name = String(formData.get('name') || '').trim();
    const location = String(formData.get('location') || '').trim();
    const managerId = String(formData.get('managerId') || '');
    const status = String(formData.get('status') || 'Active');

    if (!name || !location) {
        notify('Branch name and location are required.', 'error');
        return;
    }

    const branches = getBranches();

    const duplicate = branches.some(branch =>
        branch.id !== id &&
        branch.name.trim().toLowerCase() === name.toLowerCase()
    );

    if (duplicate) {
        notify('A branch with this name already exists.', 'error');
        return;
    }

    const team = getTeam();

    if (
        managerId &&
        !team.some(member => getMemberId(member) === managerId)
    ) {
        notify('Selected manager was not found in the team.', 'error');
        return;
    }

    if (id) {
        const index = branches.findIndex(branch => branch.id === id);

        if (index === -1) {
            notify('Branch not found.', 'error');
            return;
        }

        const previous = branches[index];

        branches[index] = {
            ...previous,
            name,
            location,
            managerId,
            status,
            updatedAt: new Date().toISOString()
        };
    } else {
        branches.push({
            id: createId(),
            name,
            location,
            managerId,
            status,
            createdAt: new Date().toISOString()
        });
    }

    if (!saveBranches(branches)) {
        notify('Could not save branch data.', 'error');
        return;
    }

    closeModal();
    render();

    notify(id ? 'Branch updated successfully.' : 'Branch created successfully.');
};

const handleInput = event => {
    if (!event.target.matches('[data-branch-search]')) return;

    const cursorPosition = event.target.selectionStart;

    searchQuery = event.target.value;
    render();

    const searchInput = rootElement.querySelector('[data-branch-search]');

    if (searchInput) {
        searchInput.focus();
        searchInput.setSelectionRange(cursorPosition, cursorPosition);
    }
};

const handleChange = event => {
    if (!event.target.matches('[data-branch-filter]')) return;

    statusFilter = event.target.value;
    render();
};

const handleKeydown = event => {
    if (event.key === 'Escape') closeModal();
};

const handleTeamUpdated = () => {
    if (rootElement) render();
};

/*
|--------------------------------------------------------------------------
| INITIALIZE
|--------------------------------------------------------------------------
*/

export const initBranchesModule = container => {
    rootElement = typeof container === 'string'
        ? document.querySelector(container)
        : container;

    if (!rootElement) {
        console.error('Branches module: container not found.');
        return false;
    }
    seedBranches();

    rootElement.addEventListener('click', handleClick);
    rootElement.addEventListener('submit', handleSubmit);
    rootElement.addEventListener('input', handleInput);
    rootElement.addEventListener('change', handleChange);
    rootElement.addEventListener('keydown', handleKeydown);

    window.addEventListener('erp:team-updated', handleTeamUpdated);

    render();

    return true;
};

/*
|--------------------------------------------------------------------------
| REFRESH / CLEANUP
|--------------------------------------------------------------------------
*/

export const refreshBranchesModule = () => {
    if (rootElement) render();
};

export const destroyBranchesModule = () => {
    if (!rootElement) return;

    rootElement.removeEventListener('click', handleClick);
    rootElement.removeEventListener('submit', handleSubmit);
    rootElement.removeEventListener('input', handleInput);
    rootElement.removeEventListener('change', handleChange);
    rootElement.removeEventListener('keydown', handleKeydown);

    window.removeEventListener('erp:team-updated', handleTeamUpdated);

    rootElement = null;
};

export default {
    init: initBranchesModule,
    render,
    refresh: refreshBranchesModule,
    destroy: destroyBranchesModule
};
