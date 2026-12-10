
/* =========================================================
   ESTATEPRO - CENTRAL NOTIFICATION SERVICE
   Categories: approval, task, deadline
   Read/delete state is stored per user.
========================================================= */

import { auth } from "./auth.js";

const STORAGE_KEY = "saas-notifications";
const MAX_ITEMS = 1000;

const VALID_CATEGORIES = ["approval", "task", "deadline"];
const VALID_TYPES = ["info", "success", "warning", "error"];

function readStore() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function writeStore(items) {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(items.slice(0, MAX_ITEMS))
    );

    window.dispatchEvent(
        new CustomEvent("erp:notifications-updated", {
            detail: { unreadCount: notifications.getUnreadCount() }
        })
    );
}

function getCurrentUser() {
    return auth.getUser();
}

function getUserId(user = getCurrentUser()) {
    return user?.id || user?.userId || null;
}

function canSee(item, user) {
    if (!user) return false;

    const roleId = user.roleId || user.role;
    const userId = getUserId(user);

    if (item.recipientRole && item.recipientRole !== roleId) {
        return false;
    }

    if (item.recipientUserId && item.recipientUserId !== userId) {
        return false;
    }

    if (item.excludeCreator && item.createdBy === userId) {
        return false;
    }

    return true;
}

function isReadBy(item, userId) {
    // Support older notifications that used a single shared read property.
    if (!Array.isArray(item.readBy)) {
        return Boolean(item.read);
    }

    return item.readBy.includes(userId);
}

function isDeletedFor(item, userId) {
    return Array.isArray(item.deletedFor) &&
        item.deletedFor.includes(userId);
}

function decorateForUser(item, user) {
    const userId = getUserId(user);

    return {
        ...item,
        read: isReadBy(item, userId),
        deleted: isDeletedFor(item, userId)
    };
}

export class NotificationService {

    getAll({ unreadOnly = false, category = null, limit = 100 } = {}) {
        const user = getCurrentUser();
        if (!user) return [];

        const userId = getUserId(user);

        let items = readStore()
            .filter(item => canSee(item, user))
            .filter(item => !isDeletedFor(item, userId))
            .map(item => decorateForUser(item, user));

        if (unreadOnly) {
            items = items.filter(item => !item.read);
        }

        if (category) {
            items = items.filter(item => item.category === category);
        }

        return items
            .sort((a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            )
            .slice(0, Math.max(0, Number(limit) || 100));
    }

    getUnreadCount() {
        return this.getAll({ limit: MAX_ITEMS })
            .filter(item => !item.read).length;
    }

    create({
        title,
        message,
        category,
        type = "info",
        recipientRole = null,
        recipientUserId = null,
        excludeCreator = false,
        module = "system",
        actionUrl = null
    }) {
        if (!title || !message) {
            throw new Error("Notification title and message are required.");
        }

        if (!VALID_CATEGORIES.includes(category)) {
            throw new Error(
                "Notification category must be approval, task or deadline."
            );
        }

        const user = getCurrentUser();
        if (!user) throw new Error("Login required.");

        const userId = getUserId(user);

        const notification = {
            id: (
                typeof crypto !== "undefined" &&
                typeof crypto.randomUUID === "function"
            )
                ? crypto.randomUUID()
                : `notification_${Date.now()}_${Math.random().toString(36).slice(2)}`,

            title: String(title).trim().slice(0, 150),
            message: String(message).trim().slice(0, 1000),

            category,
            type: VALID_TYPES.includes(type) ? type : "info",

            recipientRole,
            recipientUserId,
            excludeCreator: Boolean(excludeCreator),

            module: String(module || "system"),
            actionUrl: actionUrl || null,

            createdBy: userId,
            createdByName: user.name || "System",

            // Per-user state
            read: false,
            readAt: null,
            readBy: [],
            deletedFor: [],

            createdAt: new Date().toISOString()
        };

        const items = readStore();
        items.unshift(notification);
        writeStore(items);

        return notification;
    }

    markAsRead(id) {
        const user = getCurrentUser();
        const userId = getUserId(user);

        if (!userId) return false;

        const items = readStore();

        const item = items.find(notification =>
            notification.id === id &&
            canSee(notification, user) &&
            !isDeletedFor(notification, userId)
        );

        if (!item) return false;

        item.readBy = Array.isArray(item.readBy) ? item.readBy : [];

        if (!item.readBy.includes(userId)) {
            item.readBy.push(userId);
        }

        item.read = true;
        item.readAt = new Date().toISOString();

        writeStore(items);
        return true;
    }

    markAllAsRead({ recipientRole = null, recipientUserId = null } = {}) {
        const user = getCurrentUser();
        const userId = getUserId(user);

        if (!userId) return false;

        const items = readStore();
        const now = new Date().toISOString();

        items.forEach(item => {
            if (!canSee(item, user)) return;
            if (isDeletedFor(item, userId)) return;

            if (
                recipientRole &&
                item.recipientRole &&
                item.recipientRole !== recipientRole
            ) return;

            if (
                recipientUserId &&
                item.recipientUserId &&
                item.recipientUserId !== recipientUserId
            ) return;

            item.readBy = Array.isArray(item.readBy) ? item.readBy : [];

            if (!item.readBy.includes(userId)) {
                item.readBy.push(userId);
            }

            item.read = true;
            item.readAt = now;
        });

        writeStore(items);
        return true;
    }

    remove(id) {
        const user = getCurrentUser();
        const userId = getUserId(user);

        if (!userId) return false;

        const items = readStore();

        const item = items.find(notification =>
            notification.id === id &&
            canSee(notification, user) &&
            !isDeletedFor(notification, userId)
        );

        if (!item) return false;

        item.deletedFor = Array.isArray(item.deletedFor)
            ? item.deletedFor
            : [];

        if (!item.deletedFor.includes(userId)) {
            item.deletedFor.push(userId);
        }

        writeStore(items);
        return true;
    }

    clear() {
        const user = getCurrentUser();
        const userId = getUserId(user);

        if (!userId) return false;

        const items = readStore();

        items.forEach(item => {
            if (!canSee(item, user)) return;

            item.deletedFor = Array.isArray(item.deletedFor)
                ? item.deletedFor
                : [];

            if (!item.deletedFor.includes(userId)) {
                item.deletedFor.push(userId);
            }
        });

        writeStore(items);
        return true;
    }
}

export const notifications = new NotificationService();
export default notifications;
