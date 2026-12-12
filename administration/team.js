
<<<<<<< HEAD
import { permissions, ROLES, ROLE_LABELS } from '../assets/js/core/permissions.js';
=======
import { ROLES, ROLE_LABELS } from '../assets/js/core/permissions.js';
>>>>>>> 7249f9c (create real-estate inventory)

/* =========================================================
   TEAM MANAGEMENT MODULE
   File: assets/js/modules/administration/team.js

   LocalStorage keys:
   - saas-team
   - saas-branches

   Prototype only. Frontend role checks are not security.
========================================================= */

const TEAM_STORAGE_KEY = 'saas-team';
const BRANCH_STORAGE_KEY = 'saas-branches';

const FALLBACK_ROLES = [
    { id: 'admin', label: 'Admin' },
    { id: 'hr', label: 'HR' },
    { id: 'sales', label: 'Sales' },
    { id: 'procurement', label: 'Procurement' },
    { id: 'accounts', label: 'Accounts' },
    { id: 'legal', label: 'Legal' },
    { id: 'architect', label: 'Architect' },
<<<<<<< HEAD
    { id: 'engineer', label: 'Engineer' },
    { id: 'civil_engineer', label: 'Civil Engineer' },
    { id: 'site_engineer', label: 'Site Engineer' },
    { id: 'project_manager', label: 'Project Manager' },
    { id: 'storekeeper', label: 'Storekeeper' },
=======
    { id: 'project_manager', label: 'Project Manager' },
>>>>>>> 7249f9c (create real-estate inventory)
    { id: 'management', label: 'Management' }
];

const DEMO_MEMBERS = [
    {
        id: 'member_001',
        name: 'Mehedi Hasan',
        email: 'mehedi@realestate.com',
        roleId: 'admin',
        role: 'Admin',
        branchId: 'branch_dhaka',
        status: 'Active',
        createdAt: new Date().toISOString()
    },
    {
        id: 'member_002',
        name: 'Rafiq Ahmed',
        email: 'rafiq@realestate.com',
        roleId: 'hr',
        role: 'HR',
        branchId: 'branch_dhaka',
        status: 'Active',
        createdAt: new Date().toISOString()
    },
    {
        id: 'member_003',
        name: 'Nusrat Jahan',
        email: 'nusrat@realestate.com',
        roleId: 'sales',
        role: 'Sales',
        branchId: 'branch_chattogram',
        status: 'Active',
        createdAt: new Date().toISOString()
    },
    {
        id: 'member_004',
        name: 'Tanvir Rahman',
        email: 'tanvir@realestate.com',
        roleId: 'procurement',
        role: 'Procurement',
        branchId: 'branch_dhaka',
        status: 'Active',
        createdAt: new Date().toISOString()
    },
    {
        id: 'member_005',
        name: 'Farhana Islam',
        email: 'farhana@realestate.com',
        roleId: 'accounts',
        role: 'Accounts',
        branchId: 'branch_sylhet',
        status: 'Invited',
        createdAt: new Date().toISOString()
    },
    {
        id: 'member_006',
        name: 'Imran Hossain',
        email: 'imran@realestate.com',
        roleId: 'project_manager',
        role: 'Project Manager',
        branchId: 'branch_dhaka',
        status: 'Active',
        createdAt: new Date().toISOString()
    },
    {
        id: 'member_007',
        name: 'Sadia Akter',
        email: 'sadia@realestate.com',
        roleId: 'legal',
        role: 'Legal',
        branchId: 'branch_chattogram',
        status: 'Active',
        createdAt: new Date().toISOString()
    },
    {
        id: 'member_008',
        name: 'Arif Chowdhury',
        email: 'arif@realestate.com',
        roleId: 'architect',
        role: 'Architect',
        branchId: 'branch_sylhet',
        status: 'Invited',
        createdAt: new Date().toISOString()
    },
    {
        id: 'member_009',
        name: 'Mahmud Karim',
        email: 'mahmud@realestate.com',
        roleId: 'management',
        role: 'Management',
        branchId: 'branch_dhaka',
        status: 'Active',
        createdAt: new Date().toISOString()
<<<<<<< HEAD
    },
    {
        id: 'member_010',
        name: 'Tariqul Islam',
        email: 'tariqul@realestate.com',
        roleId: 'civil_engineer',
        role: 'Civil Engineer',
        branchId: 'branch_dhaka',
        status: 'Active',
        createdAt: new Date().toISOString()
    },
    {
        id: 'member_011',
        name: 'Kamrul Hasan',
        email: 'kamrul@realestate.com',
        roleId: 'site_engineer',
        role: 'Site Engineer',
        branchId: 'branch_dhaka',
        status: 'Active',
        createdAt: new Date().toISOString()
    },
    {
        id: 'member_012',
        name: 'Nabil Chowdhury',
        email: 'nabil@realestate.com',
        roleId: 'engineer',
        role: 'Engineer',
        branchId: 'branch_chattogram',
        status: 'Active',
        createdAt: new Date().toISOString()
    },
    {
        id: 'member_013',
        name: 'Mina Akter',
        email: 'mina@realestate.com',
        roleId: 'storekeeper',
        role: 'Storekeeper',
        branchId: 'branch_dhaka',
        status: 'Active',
        createdAt: new Date().toISOString()
=======
>>>>>>> 7249f9c (create real-estate inventory)
    }
];

let moduleRoot = null;
let members = [];
let branches = [];
let filters = {
    search: '',
    role: 'all',
    branch: 'all',
    status: 'all'
};

let editingMemberId = null;

/* =========================
   HELPERS
========================= */

function readStorage(key, fallback = []) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (error) {
        console.error(`Could not read ${key}:`, error);
        return fallback;
    }
}

function saveMembers() {
    try {
        localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(members));
        return true;
    } catch (error) {
        console.error('Could not save team members:', error);
        showMessage('Could not save data. Browser storage may be full.', 'error');
        return false;
    }
}

function createId() {
    return `member_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function escapeHTML(value = '') {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

function getRoleOptions() {
<<<<<<< HEAD
    const dynamicRoles = permissions?.getRoles?.();
    const source = Array.isArray(dynamicRoles) && dynamicRoles.length ? dynamicRoles : (Array.isArray(ROLES) ? ROLES : FALLBACK_ROLES);
=======
    const source = Array.isArray(ROLES) ? ROLES : FALLBACK_ROLES;
>>>>>>> 7249f9c (create real-estate inventory)

    const normalized = source.map(role => {
        if (typeof role === 'string') {
            const id = role.toLowerCase();
            return {
                id,
                label: ROLE_LABELS?.[role] || ROLE_LABELS?.[id] || role
            };
        }

        const id = role.id || role.key || role.value;
        return {
            id,
            label: role.label || role.name || ROLE_LABELS?.[id] || id
        };
    }).filter(role => role.id);

    return normalized.length ? normalized : FALLBACK_ROLES;
}

function getRoleLabel(roleId) {
    const role = getRoleOptions().find(item => item.id === roleId);
    return role?.label || roleId || 'Unassigned';
}

function getBranchName(branchId) {
    const branch = branches.find(item => item.id === branchId);
    return branch?.name || 'No branch assigned';
}

function getInitials(name = '') {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join('');
}

function showMessage(message, type = 'success') {
    if (window.Notification?.show) {
        window.Notification.show(message, type);
        return;
    }

    window.dispatchEvent(new CustomEvent('erp:notification', {
        detail: { message, type }
    }));
}

function dispatchTeamUpdated() {
    window.dispatchEvent(new CustomEvent('erp:team-updated'));
}

/* =========================
   INITIAL DATA
========================= */

function loadInitialData() {
    branches = readStorage(BRANCH_STORAGE_KEY, []);

    const savedMembers = localStorage.getItem(TEAM_STORAGE_KEY);

    if (savedMembers === null) {
        members = [...DEMO_MEMBERS];
        saveMembers();
    } else {
        members = readStorage(TEAM_STORAGE_KEY, []);
    }

    if (!Array.isArray(members)) members = [];
    if (!Array.isArray(branches)) branches = [];
<<<<<<< HEAD

    const existingIds = new Set(members.map(item => item?.id).filter(Boolean));
    const existingRoles = new Set(members.map(item => item?.roleId).filter(Boolean));
    let seededMissing = false;
    DEMO_MEMBERS.forEach(demo => {
        if (!existingIds.has(demo.id) && !existingRoles.has(demo.roleId)) {
            members.push({ ...demo });
            existingIds.add(demo.id);
            existingRoles.add(demo.roleId);
            seededMissing = true;
        }
    });
    if (seededMissing) saveMembers();
=======
>>>>>>> 7249f9c (create real-estate inventory)
}

/* =========================
   FILTERING
========================= */

function getFilteredMembers() {
    return members.filter(member => {
        const searchText = filters.search.toLowerCase();

        const matchesSearch =
            !searchText ||
            member.name?.toLowerCase().includes(searchText) ||
            member.email?.toLowerCase().includes(searchText);

        const matchesRole =
            filters.role === 'all' ||
            member.roleId === filters.role;

        const matchesBranch =
            filters.branch === 'all' ||
            member.branchId === filters.branch;

        const matchesStatus =
            filters.status === 'all' ||
            member.status === filters.status;

        return matchesSearch && matchesRole && matchesBranch && matchesStatus;
    });
}

/* =========================
   MODULE STYLES
========================= */


/* =========================
   RENDER
========================= */

function render() {
    if (!moduleRoot) return;

    const filteredMembers = getFilteredMembers();

    const activeCount = members.filter(member => member.status === 'Active').length;
    const invitedCount = members.filter(member => member.status === 'Invited').length;

    moduleRoot.innerHTML = `
        <section class="team-module">

            <div class="team-heading">
                <div>
                    <h2>Team Members</h2>
                    <p>Manage your company's users, roles and branch assignments.</p>
                </div>
                <button class="team-primary-btn" type="button" data-action="add-member">
                    + Add Member
                </button>
            </div>

            <div class="team-stats">
                <div class="team-stat">
                    <span>Total Members</span>
                    <strong>${members.length}</strong>
                </div>
                <div class="team-stat">
                    <span>Active Members</span>
                    <strong>${activeCount}</strong>
                </div>
                <div class="team-stat">
                    <span>Invitations Pending</span>
                    <strong>${invitedCount}</strong>
                </div>
            </div>

            <div class="team-toolbar">
                <div class="team-search">
                    <input
                        type="search"
                        id="team-search"
                        placeholder="Search by name or email..."
                        value="${escapeHTML(filters.search)}"
                    >
                </div>

                <div class="team-filter">
                    <select id="team-role-filter">
                        <option value="all">All Roles</option>
                        ${getRoleOptions().map(role => `
                            <option value="${escapeHTML(role.id)}" ${filters.role === role.id ? 'selected' : ''}>
                                ${escapeHTML(role.label)}
                            </option>
                        `).join('')}
                    </select>
                </div>

                <div class="team-filter">
                    <select id="team-branch-filter">
                        <option value="all">All Branches</option>
                        ${branches.map(branch => `
                            <option value="${escapeHTML(branch.id)}" ${filters.branch === branch.id ? 'selected' : ''}>
                                ${escapeHTML(branch.name)}
                            </option>
                        `).join('')}
                    </select>
                </div>

                <div class="team-filter">
                    <select id="team-status-filter">
                        <option value="all">All Status</option>
                        <option value="Active" ${filters.status === 'Active' ? 'selected' : ''}>Active</option>
                        <option value="Invited" ${filters.status === 'Invited' ? 'selected' : ''}>Invited</option>
                        <option value="Inactive" ${filters.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
                    </select>
                </div>
            </div>

            <div class="team-table-wrap">
                <table class="team-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Role</th>
                            <th>Branch</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filteredMembers.length ? filteredMembers.map(member => `
                            <tr>
                                <td>
                                    <div class="team-member-cell">
                                        <div class="team-avatar">${escapeHTML(getInitials(member.name))}</div>
                                        <div>
                                            <div class="team-member-name">${escapeHTML(member.name)}</div>
                                            <span class="team-member-email">${escapeHTML(member.email)}</span>
                                        </div>
                                    </div>
                                </td>
                                <td>${escapeHTML(getRoleLabel(member.roleId))}</td>
                                <td>${escapeHTML(getBranchName(member.branchId))}</td>
                                <td>
                                    <span class="team-status ${String(member.status).toLowerCase()}">
                                        ${escapeHTML(member.status)}
                                    </span>
                                </td>
                                <td>
                                    <div class="team-actions">
                                        <button class="team-action" data-action="edit" data-id="${escapeHTML(member.id)}">
                                            Edit
                                        </button>
                                        <button class="team-action" data-action="toggle-status" data-id="${escapeHTML(member.id)}">
                                            ${member.status === 'Inactive' ? 'Activate' : 'Deactivate'}
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `).join('') : `
                            <tr>
                                <td colspan="5" class="team-empty">
                                    No team members found. Try changing your filters.
                                </td>
                            </tr>
                        `}
                    </tbody>
                </table>
            </div>

        </section>
    `;

    bindEvents();
}

/* =========================
   FORM MODAL
========================= */

function openMemberModal(memberId = null) {
    editingMemberId = memberId;

    const member = memberId
        ? members.find(item => item.id === memberId)
        : null;

    if (memberId && !member) return;

    const modal = document.createElement('div');
    modal.className = 'team-modal-backdrop';
    modal.id = 'team-member-modal';

    modal.innerHTML = `
        <div class="team-modal" role="dialog" aria-modal="true" aria-labelledby="team-modal-title">
            <div class="team-modal-header">
                <h3 id="team-modal-title">${member ? 'Edit Team Member' : 'Add Team Member'}</h3>
                <button type="button" class="team-modal-close" data-modal-close aria-label="Close">&times;</button>
            </div>

            <form class="team-form" id="team-member-form">

                <label>
                    Full Name
                    <input
                        type="text"
                        name="name"
                        placeholder="Enter full name"
                        value="${escapeHTML(member?.name || '')}"
                        required
                        maxlength="100"
                    >
                </label>

                <label>
                    Email Address
                    <input
                        type="email"
                        name="email"
                        placeholder="name@company.com"
                        value="${escapeHTML(member?.email || '')}"
                        required
                        maxlength="150"
                    >
                </label>

                <label>
                    ERP Role
                    <select name="roleId" required>
                        <option value="">Select role</option>
                        ${getRoleOptions().map(role => `
                            <option value="${escapeHTML(role.id)}" ${member?.roleId === role.id ? 'selected' : ''}>
                                ${escapeHTML(role.label)}
                            </option>
                        `).join('')}
                    </select>
                </label>

                <label>
                    Branch
                    <select name="branchId" required>
                        <option value="">Select branch</option>
                        ${branches.map(branch => `
                            <option value="${escapeHTML(branch.id)}" ${member?.branchId === branch.id ? 'selected' : ''}>
                                ${escapeHTML(branch.name)}
                            </option>
                        `).join('')}
                    </select>
                </label>

                <label>
                    Status
                    <select name="status" required>
                        <option value="Active" ${member?.status === 'Active' ? 'selected' : ''}>Active</option>
                        <option value="Invited" ${member?.status === 'Invited' ? 'selected' : ''}>Invited</option>
                        <option value="Inactive" ${member?.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
                    </select>
                </label>

                <div class="team-form-actions">
                    <button type="button" class="team-cancel-btn" data-modal-close>Cancel</button>
                    <button type="submit" class="team-primary-btn">
                        ${member ? 'Save Changes' : 'Add Member'}
                    </button>
                </div>

            </form>
        </div>
    `;

    document.body.appendChild(modal);

    modal.addEventListener('click', event => {
        if (event.target === modal || event.target.closest('[data-modal-close]')) {
            closeMemberModal();
        }
    });

    modal.querySelector('#team-member-form').addEventListener('submit', handleMemberSubmit);
}

function closeMemberModal() {
    document.getElementById('team-member-modal')?.remove();
    editingMemberId = null;
}

/* =========================
   CREATE / UPDATE
========================= */

function handleMemberSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim().toLowerCase();
    const roleId = String(formData.get('roleId') || '');
    const branchId = String(formData.get('branchId') || '');
    const status = String(formData.get('status') || '');

    if (!name || !email || !roleId || !branchId) {
        showMessage('Please complete all required fields.', 'error');
        return;
    }

    const duplicateEmail = members.some(member =>
        member.email?.toLowerCase() === email &&
        member.id !== editingMemberId
    );

    if (duplicateEmail) {
        showMessage('A team member with this email already exists.', 'error');
        return;
    }

    const selectedRole = getRoleOptions().find(role => role.id === roleId);

    if (!selectedRole) {
        showMessage('Please select a valid ERP role.', 'error');
        return;
    }

    const selectedBranch = branches.find(branch => branch.id === branchId);

    if (!selectedBranch) {
        showMessage('Please select a valid branch.', 'error');
        return;
    }

    if (editingMemberId) {
        const index = members.findIndex(member => member.id === editingMemberId);

        if (index === -1) return;

        members[index] = {
            ...members[index],
            name,
            email,
            roleId,
            role: selectedRole.label,
            branchId,
            status,
            updatedAt: new Date().toISOString()
        };
    } else {
        members.unshift({
            id: createId(),
            name,
            email,
            roleId,
            role: selectedRole.label,
            branchId,
            status,
            createdAt: new Date().toISOString()
        });
    }

    if (!saveMembers()) return;

    closeMemberModal();
    dispatchTeamUpdated();
    render();

    showMessage(
        editingMemberId ? 'Team member updated successfully.' : 'Team member added successfully.',
        'success'
    );
}

/* =========================
   MEMBER STATUS
========================= */

function toggleMemberStatus(memberId) {
    const member = members.find(item => item.id === memberId);
    if (!member) return;

    const nextStatus = member.status === 'Inactive' ? 'Active' : 'Inactive';

    const confirmed = window.confirm(
        `${nextStatus === 'Inactive' ? 'Deactivate' : 'Activate'} ${member.name}?`
    );

    if (!confirmed) return;

    member.status = nextStatus;
    member.updatedAt = new Date().toISOString();

    if (!saveMembers()) return;

    dispatchTeamUpdated();
    render();

    showMessage(
        `${member.name} is now ${nextStatus.toLowerCase()}.`,
        'success'
    );
}

/* =========================
   EVENTS
========================= */

function bindEvents() {
    const searchInput = moduleRoot.querySelector('#team-search');

    searchInput?.addEventListener('input', event => {
        const cursorPosition = event.target.selectionStart;
        filters.search = event.target.value;
        render();

        const newInput = moduleRoot.querySelector('#team-search');
        newInput?.focus();
        newInput?.setSelectionRange(cursorPosition, cursorPosition);
    });

    moduleRoot.querySelector('#team-role-filter')?.addEventListener('change', event => {
        filters.role = event.target.value;
        render();
    });

    moduleRoot.querySelector('#team-branch-filter')?.addEventListener('change', event => {
        filters.branch = event.target.value;
        render();
    });

    moduleRoot.querySelector('#team-status-filter')?.addEventListener('change', event => {
        filters.status = event.target.value;
        render();
    });

    moduleRoot.querySelector('[data-action="add-member"]')?.addEventListener('click', () => {
        openMemberModal();
    });

    moduleRoot.querySelectorAll('[data-action="edit"]').forEach(button => {
        button.addEventListener('click', () => {
            openMemberModal(button.dataset.id);
        });
    });

    moduleRoot.querySelectorAll('[data-action="toggle-status"]').forEach(button => {
        button.addEventListener('click', () => {
            toggleMemberStatus(button.dataset.id);
        });
    });
}

/* =========================
   PUBLIC MODULE API
========================= */

export function initTeamModule(root = document.getElementById('page-container')) {
    if (!root) {
        console.error('Team module root element not found.');
        return;
    }

    moduleRoot = root;
    loadInitialData();
    render();
}

export function refreshTeamModule() {
    if (!moduleRoot) return;

    branches = readStorage(BRANCH_STORAGE_KEY, []);
    members = readStorage(TEAM_STORAGE_KEY, []);
    render();
}

export function destroyTeamModule() {
    closeMemberModal();

    if (moduleRoot) {
        moduleRoot.innerHTML = '';
    }

    moduleRoot = null;
}

export const TeamModule = {
    init: initTeamModule,
    refresh: refreshTeamModule,
    destroy: destroyTeamModule
};

export default TeamModule;
