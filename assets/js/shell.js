/* =========================================================
   APP SHELL — shared by every module page
   Sidebar, navbar, footer, notification panel, session guard.

   Each module page (e.g. administration/roles.html) does:
       import { bootPage } from "../assets/js/shell.js";
       bootPage("roles", initRolesModule);
========================================================= */

import { auth } from "./core/auth.js";
import { permissions, PAGE_MODULES } from "./core/permissions.js";
import { notifications } from "./core/notifications.js";
import { routeUrl, INDEX_URL } from "./core/routes.js";
import { ensureDemoData } from "./core/demo-data.js";

import { mountNavbar } from "./components/navbar.js";
import { mountFooter } from "./components/footer.js";
import { mountNotificationPanel } from "./components/notification-panel.js";

const MODULE_TITLES = Object.fromEntries(
  PAGE_MODULES.map(module => [module.id, module.label])
);
MODULE_TITLES.settings = "Settings";

const SIDEBAR_OPEN_KEY = "erp-sidebar-open";
const GROUP_ICONS = {
  Administration:'<svg viewBox="0 0 24 24"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg>',
  HR:'<svg viewBox="0 0 24 24"><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M19 8v6m-3-3h6"/></svg>',
  Inventory:'<svg viewBox="0 0 24 24"><path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7M12 11v10"/></svg>',
  Sales:'<svg viewBox="0 0 24 24"><path d="M3 12h18M5 12l2-8h10l2 8M7 12v8h10v-8"/></svg>',
  Procurement:'<svg viewBox="0 0 24 24"><path d="M3 4h2l2 12h11l3-9H6M9 20h.01M17 20h.01"/></svg>',
  Finance:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/></svg>',
  Accounting:'<svg viewBox="0 0 24 24"><path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h4"/></svg>',
  Projects:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4V2h8v2M8 10h8M8 14h5"/></svg>',
  CRM:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M17 8h5m-2.5-2.5v5"/></svg>',
  Legal:'<svg viewBox="0 0 24 24"><path d="M12 3 4 7v5c0 5 3.5 8 8 9 4.5-1 8-4 8-9V7l-8-4Z"/><path d="m8 12 2.5 2.5L16 9"/></svg>',
  Analytics:'<svg viewBox="0 0 24 24"><path d="M4 20V10m6 10V4m6 16v-7m6 7H2"/></svg>',
  Settings:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4L7.3 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z"/></svg>'
};
const CHEVRON = '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>';
let currentUser = null;
let currentModule = null;
let navbarController = null;
let notificationController = null;
let sidebarOpenGroups = readSidebarState();

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[char]));
}
function readSidebarState() {
  try { const saved=JSON.parse(localStorage.getItem(SIDEBAR_OPEN_KEY)||"{}"); return saved && typeof saved==="object" ? saved : {}; }
  catch { return {}; }
}
function saveSidebarState() {
  try { localStorage.setItem(SIDEBAR_OPEN_KEY,JSON.stringify(sidebarOpenGroups)); } catch {}
}
function setOpenSidebarGroup(group) {
  Object.keys(sidebarOpenGroups).forEach(key=>{
    sidebarOpenGroups[key]=key===group;
  });
  if(group) sidebarOpenGroups[group]=true;
}
function normalizeGroup(group) {
  const map={"HRMS":"HRMS","Overview":"Overview","Workspace":"Workspace"};
  return map[group] || group;
}
function getNavigationGroups(roleId) {
<<<<<<< HEAD
  const accessible = PAGE_MODULES.filter(m=>!m.externalOnly && permissions.canPage(roleId,m.id));
=======
  const accessible = PAGE_MODULES.filter(m=>permissions.canPage(roleId,m.id));
>>>>>>> 7249f9c (create real-estate inventory)
  const groups={};
  accessible.forEach(m=>{
    if(m.id==="dashboard") return;
    const group=normalizeGroup(m.group||"Workspace");
    (groups[group] ||= []).push(m);
  });
  return groups;
}
function iconForModule(id) {
  const paths = {
    team:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-2a6 6 0 0 1 12 0v2m2-13a3 3 0 0 1 0 6m2 2a5 5 0 0 1 2 4v1"/>',
    branches:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 21V9h6v12M9 13h6"/>',
    roles:'<circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
    approvals:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    esign:'<path d="m4 20 4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/><path d="M13 6l5 5"/>',
    notifications:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/>',
    audit:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    documents:'<path d="M6 3h8l4 4v14H6zM14 3v5h5M9 13h6m-6 4h6"/>',
    employees:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2m2-11h4m-2-2v4"/>',
    attendance:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4m8-4v4M3 9h18m2 6-4 4-2-2"/>',
    leave:'<path d="M12 3v18m-7-9h14"/><circle cx="12" cy="12" r="9"/>',
    payroll:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-13 5h4"/>',
    recruitment:'<circle cx="10" cy="8" r="4"/><path d="M3 21v-2a7 7 0 0 1 14 0v2m3-13v6m-3-3h6"/>',
    onboarding:'<path d="M12 3v12m-5-5 5 5 5-5"/><path d="M4 17v4h16v-4"/>',
    performance:'<path d="M3 20h18M6 16V9m6 7V4m6 12v-5"/>',
    "employee-self-service":'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    "petty-cash":'<circle cx="12" cy="12" r="9"/><path d="M15 8h-5a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8m4-10v12"/>',
    "meeting-rooms":'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 8h8v8H8z"/>',
    "internal-chat":'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8m-8 4h5"/>',
    leads:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2m3-12h4m-2-2v4"/>',
    "lead-pipeline":'<path d="M3 6h5l3 5h5l5 7"/><circle cx="3" cy="6" r="1"/><circle cx="11" cy="11" r="1"/><circle cx="21" cy="18" r="1"/>',
    customers:'<circle cx="9" cy="8" r="4"/><circle cx="18" cy="9" r="3"/><path d="M2 21a7 7 0 0 1 14 0m1-5a5 5 0 0 1 5 5"/>',
    "seller-intake":'<path d="M4 21V5l8-3 8 3v16M8 21v-7h8v7M8 8h.01M16 8h.01"/>',
    visits:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2"/>',
    "legal-verification":'<path d="M12 3 4 7v5c0 5 3.5 8 8 9 4.5-1 8-4 8-9V7l-8-4Z"/><path d="m8 12 2.5 2.5L16 9"/>',
    "documents-review":'<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7m-7 4h5"/>',
    "document-checklist":'<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>',
    "legal-approvals":'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    "risk-management":'<path d="M12 3 4 7v5c0 5 3.5 8 8 9 4.5-1 8-4 8-9V7l-8-4Z"/><path d="M12 8v5m0 4h.01"/>',
    procurement:'<path d="M3 4h2l2 12h11l3-9H6M9 20h.01M17 20h.01"/>',
<<<<<<< HEAD
    vendors:'<path d="M3 21V8l9-5 9 5v13M7 21v-7h10v7M8 9h.01M16 9h.01"/>',
    "purchase-orders":'<path d="M6 3h12v18H6zM9 8h6m-6 4h6m-6 4h4"/>',
    "journal-entries":'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 8h10M7 12h10M7 16h5"/>',
    "accounts-payable":'<path d="M4 5h16v14H4zM4 10h16M8 15h4"/>',
    "accounts-receivable":'<circle cx="12" cy="12" r="9"/><path d="M8 12h8m-4-4v8"/>',
    "financial-log":'<path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h4"/>',
    "project-costing":'<path d="M3 20h18M5 20V8l7-5 7 5v12M9 20v-6h6v6"/>',
    budgets:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 15l3-3 3 2 4-5"/>',
    "revenue-recognition":'<path d="M3 17 9 11l4 4 8-9"/><path d="M15 6h6v6"/>',
    "financial-statements":'<path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h5"/>',
    reports:'<path d="M4 20V10m6 10V4m6 16v-7m6 7H2"/>',
    "analytics-overview":'<path d="M4 20V10m6 10V4m6 16v-7m6 7H2"/>',
    "finance-analytics":'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3"/>',
    "sales-analytics":'<path d="M3 12h18M5 12l2-8h10l2 8M7 12v8h10v-8"/>',
    "project-analytics":'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4V2h8v2M8 10h8M8 14h5"/>',
    "custom-reports":'<path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h5"/>',
    projects:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4V2h8v2M8 10h8M8 14h5"/>',
    "project-setup":'<path d="M12 3l8 4v10l-8 4-8-4V7l8-4Z"/><path d="M12 12l8-5M12 12v9M12 12L4 7"/>',
    milestones:'<path d="M5 21V4m0 0 14 3-14 4"/><circle cx="5" cy="4" r="1"/>',
    tasks:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    contractors:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M17 11l2 2 4-4"/>',
    "daily-updates":'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4m8-4v4M3 9h18M7 14h6"/>',
    "project-issues":'<path d="M12 3 3 20h18L12 3Z"/><path d="M12 9v5m0 3h.01"/>',
    boq:'<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>',
    "project-land-sales":'<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    "project-financials":'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
    "project-reports":'<path d="M4 20V10m6 10V4m6 16v-7m6 7H2"/>',
    "approval-gate":'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    architect:'<path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M8 9h.01M16 9h.01"/>',
    inventory:'<path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7M12 11v10"/>',
    "sales-bookings":'<path d="M3 12h18M5 12l2-8h10l2 8M7 12v8h10v-8"/>'
=======

    // Procurement
    vendors: '<path d="M3 21V8l9-5 9 5v13M7 21v-7h10v7M8 9h.01M16 9h.01"/>',

    catalog: '<path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5"/>',

    requisitions: '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>',

    rfq: '<path d="M4 5h16v14H4zM8 9h8M8 13h5M17 16l2 2 3-4"/>',

    comparison: '<path d="M4 5h16M4 12h16M4 19h16M8 5v14M16 5v14"/>',

    "purchase-orders": '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>',

    grn: '<path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7M12 11v10m-4-6 3 3 5-5"/>',

    bills: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h4"/>',

    "payment-requests": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h3m5 0h2"/>',

    "vendor-ledger": '<path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h3m5-2 2 2-2 2"/>',

>>>>>>> 7249f9c (create real-estate inventory)
  };
  const path=paths[id]||'<circle cx="12" cy="12" r="8"/>';
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
}
function getRoleId(user = currentUser) { return user?.roleId || user?.role || "admin"; }
function groupOf(moduleId) {
  const m = PAGE_MODULES.find(item => item.id === moduleId);
  return m ? normalizeGroup(m.group || "Workspace") : null;
}
function goTo(moduleId) {
  if (moduleId === currentModule) {
    document.body.classList.remove("erp-mobile-sidebar-open");
    return;
  }
  window.location.href = routeUrl(moduleId);
}
function renderSidebar() {
  const sidebar=document.getElementById("sidebar-container");
  if(!sidebar||!currentUser)return;
  const roleId=getRoleId(), groups=getNavigationGroups(roleId);
  const dashboard=PAGE_MODULES.find(m=>m.id==="dashboard"&&permissions.canPage(roleId,"dashboard"));
  const groupMarkup=Object.entries(groups).map(([group,modules])=>{
    const isOpen=!!sidebarOpenGroups[group],active=modules.some(m=>m.id===currentModule);
    const gid=`erp-submenu-${group.toLowerCase().replace(/[^a-z0-9]+/g,"-")}`;
    return `<section class="erp-sidebar__group">
      <button type="button" class="erp-sidebar__parent ${active?"has-active-child":""}" data-parent="${escapeHTML(group)}" aria-expanded="${isOpen}" aria-controls="${gid}">
        <span class="erp-sidebar__parent-icon">${GROUP_ICONS[group]||GROUP_ICONS.Settings}</span>
        <span class="erp-sidebar__parent-label">${escapeHTML(group)}</span>
        ${active?'<span class="erp-sidebar__parent-dot"></span>':""}
        <span class="erp-sidebar__parent-chevron ${isOpen?"is-rotated":""}">${CHEVRON}</span>
      </button>
      <div id="${gid}" class="erp-sidebar__submenu ${isOpen?"is-open":""}" aria-hidden="${!isOpen}">
        <div class="erp-sidebar__submenu-inner">
        ${modules.map(m=>`<button type="button" class="erp-sidebar__child ${m.id===currentModule?"is-active":""}" data-module="${escapeHTML(m.id)}">
          <span class="erp-sidebar__child-icon">${iconForModule(m.id)}</span><span>${escapeHTML(m.navLabel||m.label)}</span>
        </button>`).join("")}
        </div>
      </div>
    </section>`;
  }).join("");
  sidebar.innerHTML=`<aside class="erp-sidebar">
    <div class="erp-sidebar__brand"><span class="erp-sidebar__brand-mark">RE</span><div><strong>GENESYS <span class="erp-sidebar__brand-real">REAL</span> <span class="erp-sidebar__brand-estate">ESTATE</span></strong><span>ERP WORKSPACE</span></div></div>
    <nav class="erp-sidebar__nav" aria-label="Main navigation">
      ${dashboard?`<button type="button" class="erp-sidebar__direct ${currentModule==="dashboard"?"is-active":""}" data-module="dashboard"><span class="erp-sidebar__direct-icon">${GROUP_ICONS.Analytics}</span><span>Dashboard</span></button>`:""}
      ${groupMarkup}
      <button type="button" class="erp-sidebar__direct" data-settings><span class="erp-sidebar__direct-icon">${GROUP_ICONS.Settings}</span><span>Settings</span></button>
    </nav>
    <div class="erp-sidebar__bottom"><span class="erp-sidebar__avatar">${escapeHTML((currentUser.name||"U").split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase())}</span><div><strong>${escapeHTML(currentUser.name||"ERP User")}</strong><span>${escapeHTML(permissions.getRoleLabel(roleId))}</span></div></div>
  </aside><div class="erp-sidebar-scrim" data-sidebar-scrim></div>`;
  sidebar.querySelectorAll("[data-module]").forEach(b=>b.addEventListener("click",()=>{goTo(b.dataset.module);}));
  sidebar.querySelectorAll("[data-parent]").forEach(b=>b.addEventListener("click",()=>{
    const key=b.dataset.parent;
    const isOpen=!sidebarOpenGroups[key];
    setOpenSidebarGroup(isOpen?key:null);
    sidebar.querySelectorAll("[data-parent]").forEach(parent=>{
      const parentIsOpen=!!sidebarOpenGroups[parent.dataset.parent];
      const submenu=document.getElementById(parent.getAttribute("aria-controls"));
      parent.setAttribute("aria-expanded",String(parentIsOpen));
      parent.querySelector(".erp-sidebar__parent-chevron")?.classList.toggle("is-rotated",parentIsOpen);
      submenu?.classList.toggle("is-open",parentIsOpen);
      submenu?.setAttribute("aria-hidden",String(!parentIsOpen));
    });
    saveSidebarState();
    b.scrollIntoView({block:"nearest",inline:"nearest"});
  }));
  sidebar.querySelector("[data-settings]")?.addEventListener("click",()=>goTo("settings"));
  sidebar.querySelector("[data-sidebar-scrim]")?.addEventListener("click",()=>document.body.classList.remove("erp-mobile-sidebar-open"));
  const activeChild=sidebar.querySelector(".erp-sidebar__child.is-active");
  if(activeChild){
    requestAnimationFrame(()=>activeChild.scrollIntoView({block:"nearest",inline:"nearest"}));
  }
  saveSidebarState();
}
function showAccessDenied(moduleId) {
  const content = document.getElementById("page-container");
  if (!content) return;

  const title = MODULE_TITLES[moduleId] || moduleId;

  content.innerHTML = `
    <section class="erp-access-denied">
      <div class="erp-access-denied__icon">!</div>
      <h2>Access restricted</h2>
      <p>
        Your current role does not have permission to view
        ${escapeHTML(title)}.
      </p>
      <span>Contact your administrator if you believe this is incorrect.</span>
<<<<<<< HEAD
      ${getRoleId() === "contractor" ? `<button type="button" class="erp-btn erp-btn-primary" style="margin-top:14px" onclick="window.location.href='${escapeHTML(routeUrl("contractor-portal"))}'">Open Contractor Portal</button>` : ""}
=======
>>>>>>> 7249f9c (create real-estate inventory)
    </section>
  `;
}

function renderComingSoon(container, title) {
  container.innerHTML = `
    <section class="erp-coming-soon">
      <span class="erp-section-eyebrow">MODULE PLACEHOLDER</span>
      <h2>${escapeHTML(title)}</h2>
      <p>
        This module is listed in the permission system, but its functional
        workflow has not been implemented yet.
      </p>
      <span class="erp-coming-soon__status">Implementation pending</span>
    </section>
  `;
}

function renderModuleError(container, title, message) {
  container.innerHTML = `
    <section class="erp-module-error">
      <span class="erp-section-eyebrow">MODULE ERROR</span>
      <h2>${escapeHTML(title)} could not be opened</h2>
      <p>${escapeHTML(message)}</p>
      <p>Open the browser Console to inspect the technical error.</p>
    </section>
  `;
}


function showSettingsPlaceholder(content) {
  content.innerHTML=`<section class="erp-module"><div class="erp-module-heading"><div><span class="erp-section-eyebrow">WORKSPACE CONFIGURATION</span><h1>Settings</h1><p>Manage workspace preferences.</p></div></div></section>`;
}

function handleLogout() {
  auth.logout();
  window.location.replace(INDEX_URL);
}

function handlePermissionUpdate() {
  if (!currentUser) return;
  const roleId = getRoleId();
  if (currentModule !== "settings" && currentModule !== "dashboard" && !permissions.canPage(roleId, currentModule)) {
    window.location.href = routeUrl("dashboard");
  } else {
    renderSidebar();
  }
}

function handleNavigationEvent(event) {
  const moduleId = event.detail?.moduleId || event.detail?.module;
  if (moduleId) goTo(moduleId);
}

/**
 * Boot a module page.
 * @param {string} moduleId  id from PAGE_MODULES (or "settings")
 * @param {Function} [init]  module entry function: (container, roleId, user) => cleanup?
 */
export async function bootPage(moduleId, init) {
  const session = auth.getSession();

  // Session guard: not signed in -> back to the login page (index.html)
  if (!session?.user) {
    window.location.replace(INDEX_URL);
    return;
  }

  currentUser = session.user;
  currentModule = moduleId;

  const roleId = getRoleId();
  const title = MODULE_TITLES[moduleId] || "Workspace";

  // Keep the active module's group open in the sidebar
  const activeGroup = groupOf(moduleId);
  if (activeGroup) {
    setOpenSidebarGroup(activeGroup);
  } else {
    const savedOpenGroup=Object.keys(sidebarOpenGroups).find(group=>sidebarOpenGroups[group]);
    setOpenSidebarGroup(savedOpenGroup||null);
  }

  document.querySelector("[data-sidebar-scrim]")?.addEventListener("click", () => {
    document.body.classList.remove("erp-mobile-sidebar-open");
  });

  navbarController = mountNavbar(document.getElementById("navbar-container"), currentUser);
  mountFooter(document.getElementById("footer-container"));
  notificationController = mountNotificationPanel(document.getElementById("notification-root"), currentUser);

  renderSidebar();
  navbarController.setPageTitle(title);
  navbarController.setNotificationCount(notifications.getUnreadCount());

  window.addEventListener("erp:logout", handleLogout);
  window.addEventListener("erp:notifications-open", () => notificationController?.open());
  window.addEventListener("erp:notifications-updated", () => {
    navbarController?.setNotificationCount(notifications.getUnreadCount());
  });
  window.addEventListener("erp:permissions-updated", handlePermissionUpdate);
  window.addEventListener("erp:navigate", handleNavigationEvent);

  const content = document.getElementById("page-container");
  if (!content) return;

  if (moduleId === "settings") {
    showSettingsPlaceholder(content);
    return;
  }

  // Page-level permission check (view)
  if (!permissions.canPage(roleId, moduleId)) {
    showAccessDenied(moduleId);
    return;
  }

  if (typeof init !== "function") {
    renderComingSoon(content, title);
    return;
  }

  content.innerHTML = `
    <div class="erp-module-loading">
      <span class="erp-loading-spinner"></span>
      <p>Loading ${escapeHTML(title)}...</p>
    </div>
  `;

  try {
    ensureDemoData();
    const result = await init(content, roleId, currentUser);

    if (typeof result === "function") {
      window.addEventListener("pagehide", result, { once: true });
    } else if (result && typeof result.destroy === "function") {
      window.addEventListener("pagehide", () => result.destroy(), { once: true });
    }
  } catch (error) {
    console.error(`Module "${moduleId}" failed to load:`, error);
    renderModuleError(content, title, error.message || "An unexpected module error occurred.");
  }
}
