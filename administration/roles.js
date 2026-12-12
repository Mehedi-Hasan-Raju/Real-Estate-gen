
/*
|--------------------------------------------------------------------------
| REAL ESTATE ERP - ROLES & PERMISSIONS MODULE
|--------------------------------------------------------------------------
| File: assets/js/modules/administration/roles.js
| Depends on: assets/js/core/permissions.js
| LocalStorage: saas-roles
|--------------------------------------------------------------------------
*/

import {
    permissions,
    MODULE_LABELS,
    ACTION_LABELS,
    PAGE_MODULES,
    ACTIONS
} from '../assets/js/core/permissions.js';

const MODULE_KEY = 'saas-roles';
const TEAM_KEY = 'saas-team';

let activeRoleId = null;
let rootElement = null;

const MODULES = PAGE_MODULES.map(module => module.id);
const ACTION_LIST = Object.entries(ACTIONS);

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

const readTeam = () => {
    try {
        const data = JSON.parse(localStorage.getItem(TEAM_KEY) || '[]');
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
};

const getMemberCount = role => {
    return readTeam().filter(member => {
        const memberRole = String(
            member.roleId || member.role || ''
        ).toLowerCase();

        return (
            memberRole === String(role.id).toLowerCase() ||
            memberRole === String(role.key).toLowerCase() ||
            memberRole === String(getRoleName(role)).toLowerCase()
        );
    }).length;
};

const getActiveRole = () => {
    const roles = permissions.getRoles();

    return roles.find(role => role.id === activeRoleId) ||
        roles[0] ||
        null;
};

const getRoleName = role => role?.name || role?.label || 'Unnamed role';

const notify = (message, type = 'success') => {
    if (window.Notification &&
        typeof window.Notification.show === 'function') {
        window.Notification.show(message, type);
        return;
    }

    const event = new CustomEvent('erp:notification', {
        detail: { message, type }
    });

    window.dispatchEvent(event);
};


const renderRoleList = () => {
    const roles = permissions.getRoles();

    if (!roles.length) {
        return '<div class="erp-roles__empty">No roles found.</div>';
    }

    return roles.map(role => {
        const active = role.id === activeRoleId;
        const memberCount = getMemberCount(role);

        return `
            <div class="erp-roles__role ${active ? 'is-active' : ''}">
                <div
                    class="erp-roles__role-main"
                    data-role-select="${escapeHTML(role.id)}"
                    tabindex="0"
                    role="button"
                    aria-label="Select ${escapeHTML(getRoleName(role))}"
                >
                    <span class="erp-roles__role-name">
                        ${escapeHTML(getRoleName(role))}
                    </span>

                    <span class="erp-roles__role-description">
                        ${escapeHTML(role.description || 'System role')}
                    </span>

                    <span class="erp-roles__role-members">
                        ${memberCount} member${memberCount === 1 ? '' : 's'}
                    </span>
                </div>

                <button
                    class="erp-roles__edit"
                    type="button"
                    data-role-edit="${escapeHTML(role.id)}"
                >
                    Edit
                </button>
            </div>
        `;
    }).join('');
};

const renderPermissionMatrix = () => {
    const role = getActiveRole();

    if (!role) {
        return '<div class="erp-roles__empty">Select a role to view permissions.</div>';
    }

    const header = ACTION_LIST.map(([key, action]) => `
        <th scope="col">${escapeHTML(ACTION_LABELS[action])}</th>
    `).join('');

    const rows = MODULES.map(module => {
        const cells = ACTION_LIST.map(([actionKey, action]) => {
            const checked = permissions.can(role.id, module, action);

            return `
                <td class="erp-roles__check-cell">
                    <input
                        class="erp-roles__checkbox"
                        type="checkbox"
                        aria-label="${escapeHTML(MODULE_LABELS[module])} ${escapeHTML(ACTION_LABELS[action])}"
                        data-permission-module="${escapeHTML(module)}"
                        data-permission-action="${escapeHTML(action)}"
                        ${checked ? 'checked' : ''}
                    >
                </td>
            `;
        }).join('');

        return `
            <tr>
                <td class="erp-roles__module-name">
                    ${escapeHTML(MODULE_LABELS[module])}
                </td>
                ${cells}
            </tr>
        `;
    }).join('');

    return `
        <div class="erp-roles__matrix-wrap">
            <table class="erp-roles__matrix">
                <thead>
                    <tr>
                        <th scope="col">Module</th>
                        ${header}
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
};

const render = () => {
    if (!rootElement) return;

    const role = getActiveRole();

    rootElement.innerHTML = `
        <section class="erp-roles">
            <div class="erp-roles__header">
                <div class="erp-roles__heading">
                    <h2>Roles &amp; Permissions</h2>
                    <p>
                        Manage ERP roles and control module-level access.
                    </p>
                </div>

                <button
                    class="erp-roles__button erp-roles__button--gold"
                    type="button"
                    data-action="add-role"
                >
                    <span aria-hidden="true">+</span>
                    Add Role
                </button>
            </div>

            <div class="erp-roles__layout">
                <section class="erp-roles__panel">
                    <div class="erp-roles__panel-head">
                        <h3>ERP Roles</h3>
                        <span>${permissions.getRoleCount()} Roles</span>
                    </div>

                    <div class="erp-roles__role-list">
                        ${renderRoleList()}
                    </div>
                </section>

                <section class="erp-roles__panel">
                    <div class="erp-roles__panel-head">
                        <div>
                            <h3>Permission Matrix</h3>
                            <p style="margin:5px 0 0;color:var(--muted);font-size:11px;">
                                Selected role:
                                <strong>${escapeHTML(role ? getRoleName(role) : 'None')}</strong>
                            </p>
                        </div>
                    </div>

                    ${renderPermissionMatrix()}

                </section>
            </div>
        </section>

        <div id="erp-roles-modal-root"></div>
    `;
};

const renderModal = (mode = 'add', role = null) => {
    const modalRoot = rootElement.querySelector(
        '#erp-roles-modal-root'
    );

    if (!modalRoot) return;

    const isEdit = mode === 'edit';

    const permissionValues = role?.permissions ||
        Object.fromEntries(
            MODULES.map(module => [
                module,
                Object.fromEntries(
<<<<<<< HEAD
                    ACTION_LIST.map(([, action]) => [action, permissions.can(role?.id, module, action)])
=======
                    ACTION_LIST.map(([, action]) => [action, false])
>>>>>>> 7249f9c (create real-estate inventory)
                )
            ])
        );

    const matrixRows = MODULES.map(module => {
        const checkboxes = ACTION_LIST.map(([, action]) => {
            const checked =
                permissionValues[module]?.[action] === true;

            return `
                <td class="erp-roles__check-cell">
                    <input
                        class="erp-roles__checkbox"
                        type="checkbox"
                        name="permission-${escapeHTML(module)}-${escapeHTML(action)}"
                        data-modal-module="${escapeHTML(module)}"
                        data-modal-action="${escapeHTML(action)}"
                        ${checked ? 'checked' : ''}
                    >
                </td>
            `;
        }).join('');

        return `
            <tr>
                <td class="erp-roles__module-name">
                    ${escapeHTML(MODULE_LABELS[module])}
                </td>
                ${checkboxes}
            </tr>
        `;
    }).join('');

    modalRoot.innerHTML = `
        <div class="erp-roles__modal-backdrop" data-modal-backdrop>
            <section
                class="erp-roles__modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="erp-role-modal-title"
            >
                <div class="erp-roles__modal-head">
                    <h3 id="erp-role-modal-title">
                        ${isEdit ? 'Edit Role' : 'Add New Role'}
                    </h3>

                    <button
                        class="erp-roles__close"
                        type="button"
                        data-action="close-modal"
                        aria-label="Close"
                    >&times;</button>
                </div>

                <form class="erp-roles__form" data-role-form>
                    <input
                        type="hidden"
                        name="roleId"
                        value="${escapeHTML(role?.id || '')}"
                    >

                    <div class="erp-roles__field">
                        <label for="erp-role-name">Role Name</label>
                        <input
                            id="erp-role-name"
                            name="name"
                            type="text"
                            maxlength="60"
                            placeholder="Enter role name"
<<<<<<< HEAD
                            value="${escapeHTML(role?.label || role?.name || '')}"
=======
                            value="${escapeHTML(role?.name || '')}"
>>>>>>> 7249f9c (create real-estate inventory)
                            required
                        >
                    </div>

                    <div class="erp-roles__field">
                        <label for="erp-role-description">Description</label>
                        <textarea
                            id="erp-role-description"
                            name="description"
                            maxlength="240"
                            placeholder="Describe this role"
                        >${escapeHTML(role?.description || '')}</textarea>
                    </div>

                    <div class="erp-roles__field">
                        <label>Module Permissions</label>

                        <div class="erp-roles__matrix-wrap">
                            <table class="erp-roles__matrix">
                                <thead>
                                    <tr>
                                        <th>Module</th>
                                        ${ACTION_LIST.map(([, action]) => `
                                            <th>${escapeHTML(ACTION_LABELS[action])}</th>
                                        `).join('')}
                                    </tr>
                                </thead>
                                <tbody>${matrixRows}</tbody>
                            </table>
                        </div>
                    </div>

                    <div class="erp-roles__modal-actions">
                        <button
                            class="erp-roles__button"
                            type="button"
                            data-action="close-modal"
                        >
                            Cancel
                        </button>

                        <button
                            class="erp-roles__button erp-roles__button--gold"
                            type="submit"
                        >
                            ${isEdit ? 'Save Changes' : 'Create Role'}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    `;
};

const readModalPermissions = form => {
    const result = {};

<<<<<<< HEAD
    MODULES.forEach(module => {
=======
    MODULES.forEach(([, module]) => {
>>>>>>> 7249f9c (create real-estate inventory)
        result[module] = {};

        ACTION_LIST.forEach(([, action]) => {
            const checkbox = form.querySelector(
                `[data-modal-module="${module}"][data-modal-action="${action}"]`
            );

            result[module][action] = checkbox?.checked === true;
        });
    });

    return result;
};

const handleClick = event => {
    const target = event.target.closest('[data-action], [data-role-select], [data-role-edit]');

    if (!target || !rootElement.contains(target)) return;

    if (target.dataset.roleSelect) {
        activeRoleId = target.dataset.roleSelect;
        permissions.setRole(activeRoleId);
        render();
        return;
    }

    if (target.dataset.roleEdit) {
        const role = permissions.getRole(target.dataset.roleEdit);

        if (!role) return;

        renderModal('edit', role);
        return;
    }

    const action = target.dataset.action;

    if (action === 'add-role') {
        renderModal('add');
    }

    if (action === 'close-modal') {
        rootElement.querySelector(
            '#erp-roles-modal-root'
        ).innerHTML = '';
    }
};

const handleChange = event => {
    const checkbox = event.target.closest(
        '[data-permission-module][data-permission-action]'
    );

    if (!checkbox) return;

    const role = getActiveRole();

    if (!role) return;

    const success = permissions.setPermission(
        role.id,
        checkbox.dataset.permissionModule,
        checkbox.dataset.permissionAction,
        checkbox.checked
    );

    if (!success) {
        checkbox.checked = !checkbox.checked;
        notify('Could not save permission change.', 'error');
        return;
    }

    permissions.save();
    notify('Permission updated.');
};

const handleSubmit = event => {
    const form = event.target.closest('[data-role-form]');

    if (!form) return;

    event.preventDefault();

    const formData = new FormData(form);

    const name = String(formData.get('name') || '').trim();
    const description = String(
        formData.get('description') || ''
    ).trim();

    const roleId = String(formData.get('roleId') || '');

    const rolePermissions = readModalPermissions(form);

<<<<<<< HEAD
    if (roleId) {
        const updated = roleId === 'admin'
            ? true
            : permissions.updateRole(roleId, { label: name, description });
        if (!updated) {
            notify('Unable to update role.', 'error');
            return;
        }
        MODULES.forEach(module => {
            ACTION_LIST.forEach(([, action]) => {
                permissions.setPermission(roleId, module, action, Boolean(rolePermissions[module]?.[action]));
            });
        });
        permissions.save();
    } else {
        const newId = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        const created = permissions.addRole({ id: newId, label: name });
        if (!created) {
            notify('A role with that name already exists or is invalid.', 'error');
            return;
        }
        MODULES.forEach(module => {
            ACTION_LIST.forEach(([, action]) => {
                permissions.setPermission(created.id, module, action, Boolean(rolePermissions[module]?.[action]));
            });
        });
        permissions.save();
        activeRoleId = created.id;
=======
    let result;

    if (roleId) {
        result = permissions.updateRole(roleId, {
            name,
            description,
            permissions: rolePermissions
        });
    } else {
        result = permissions.addRole({
            name,
            description,
            permissions: rolePermissions
        });
    }

    if (!result.success) {
        notify(result.message || 'Unable to save role.', 'error');
        return;
    }

    if (!roleId) {
        activeRoleId = result.role.id;
>>>>>>> 7249f9c (create real-estate inventory)
    }

    permissions.setRole(activeRoleId);

    notify(roleId ? 'Role updated successfully.' : 'New role created.');

    render();
};

const handleKeydown = event => {
    if (
        event.key === 'Enter' &&
        event.target.matches('[data-role-select]')
    ) {
        event.target.click();
    }

    if (event.key === 'Escape') {
        const modal = rootElement?.querySelector(
            '#erp-roles-modal-root'
        );

        if (modal) modal.innerHTML = '';
    }
};

/*
|--------------------------------------------------------------------------
| INITIALIZE MODULE
|--------------------------------------------------------------------------
*/

export const initRolesModule = container => {
    if (!container) {
        console.error('Roles module: container element not found.');
        return false;
    }

    rootElement = typeof container === 'string'
        ? document.querySelector(container)
        : container;

    if (!rootElement) return false;

    const roles = permissions.getRoles();

    if (!activeRoleId && roles.length) {
        activeRoleId = roles[0].id;
    }

    permissions.setRole(activeRoleId);

    rootElement.addEventListener('click', handleClick);
    rootElement.addEventListener('change', handleChange);
    rootElement.addEventListener('submit', handleSubmit);
    rootElement.addEventListener('keydown', handleKeydown);

    render();

    return true;
};

/*
|--------------------------------------------------------------------------
| REFRESH / CLEANUP
|--------------------------------------------------------------------------
*/

export const refreshRolesModule = () => {
    if (!rootElement) return;

    render();
};

export const destroyRolesModule = () => {
    if (!rootElement) return;

    rootElement.removeEventListener('click', handleClick);
    rootElement.removeEventListener('change', handleChange);
    rootElement.removeEventListener('submit', handleSubmit);
    rootElement.removeEventListener('keydown', handleKeydown);

    rootElement = null;
};

export default {
    init: initRolesModule,
    render,
    refresh: refreshRolesModule,
    destroy: destroyRolesModule
};
