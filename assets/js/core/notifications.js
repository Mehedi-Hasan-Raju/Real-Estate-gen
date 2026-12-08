
/* =========================================================
   ESTATEPRO - CENTRAL NOTIFICATION SERVICE
   In-app notifications
   Role and user based recipients
========================================================= */

import { auth } from "./auth.js";

const STORAGE_KEY = "saas-notifications";
const MAX_ITEMS = 1000;

function readStore() {
    try {
        const data = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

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
            detail: {
                unreadCount: items.filter(item => !item.read).length
            }
        })
    );
}

function getCurrentUser() {
    return auth.getUser();
}

function canSee(item, user) {
    if (!user) return false;

    const roleId = user.roleId || user.role;
    const userId = user.id || user.userId;

    if (
        item.recipientRole &&
        item.recipientRole !== roleId
    ) {
        return false;
    }

    if (
        item.recipientUserId &&
        item.recipientUserId !== userId
    ) {
        return false;
    }

    if (item.excludeCreator && item.createdBy === userId) {
        return false;
    }

    return true;
}

export class NotificationService {

    getAll({
        unreadOnly = false,
        limit = 100
    } = {}) {

        const user = getCurrentUser();

        let items = readStore().filter(item =>
            canSee(item, user)
        );

        if (unreadOnly) {
            items = items.filter(item => !item.read);
        }

        return items
            .sort((a, b) =>
                new Date(b.createdAt) - new Date(a.createdAt)
            )
            .slice(0, limit);
    }

    getUnreadCount() {
        return this.getAll().filter(item => !item.read).length;
    }

    create({
        title,
        message,
        type = "info",
        recipientRole = null,
        recipientUserId = null,
        excludeCreator = false,
        module = "system",
        actionUrl = null
    }) {

        if (!title || !message) {
            throw new Error(
                "Notification title and message are required."
            );
        }

        const user = getCurrentUser();

        if (!user) {
            throw new Error("Login required.");
        }

        const notification = {
            id: crypto.randomUUID(),

            title: String(title).trim().slice(0, 150),
            message: String(message).trim().slice(0, 1000),

            type: [
                "info",
                "success",
                "warning",
                "error"
            ].includes(type) ? type : "info",

            recipientRole,
            recipientUserId,
            excludeCreator: Boolean(excludeCreator),

            module: String(module || "system"),
            actionUrl: actionUrl || null,

            createdBy: user.id,
            createdByName: user.name || "System",

            read: false,
            readAt: null,

            createdAt: new Date().toISOString()
        };

        const items = readStore();

        items.unshift(notification);

        writeStore(items);

        return notification;
    }

    markAsRead(id) {

        const user = getCurrentUser();

        const items = readStore();

        const item = items.find(notification =>
            notification.id === id &&
            canSee(notification, user)
        );

        if (!item) return false;

        item.read = true;
        item.readAt = new Date().toISOString();

        writeStore(items);

        return true;
    }

    markAllAsRead({
        recipientRole = null,
        recipientUserId = null
    } = {}) {

        const user = getCurrentUser();

        const items = readStore();

        items.forEach(item => {

            if (!canSee(item, user)) return;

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

            item.read = true;
            item.readAt = new Date().toISOString();
        });

        writeStore(items);
    }

    remove(id) {

        const user = getCurrentUser();

        const items = readStore();

        const index = items.findIndex(item =>
            item.id === id && canSee(item, user)
        );

        if (index === -1) return false;

        items.splice(index, 1);

        writeStore(items);

        return true;
    }

    clear() {

        const user = getCurrentUser();

        const items = readStore().filter(item =>
            !canSee(item, user)
        );

        writeStore(items);
    }
}

export const notifications = new NotificationService();

export default notifications;
