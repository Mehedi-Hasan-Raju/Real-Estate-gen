
import { ROLES } from "./permissions.js";

const SESSION_KEY = "realestate-erp-session";

export class AuthService {
  getSession() {
    try {
      const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");

      if (!session?.user?.id || !session?.user?.roleId) {
        return null;
      }

      const roleExists = ROLES.some(role => role.id === session.user.roleId);

      if (!roleExists) {
        this.logout();
        return null;
      }

      return session;
    } catch {
      this.logout();
      return null;
    }
  }

  getUser() {
    return this.getSession()?.user || null;
  }

<<<<<<< HEAD
  login({ name, roleId, contractorId = "" }) {
=======
  login({ name, roleId }) {
>>>>>>> 7249f9c (create real-estate inventory)
    const cleanName = String(name || "").trim();
    const role = ROLES.find(item => item.id === roleId);

    if (cleanName.length < 2) {
      throw new Error("Please enter a valid name.");
    }

    if (!role) {
      throw new Error("Please select a valid role.");
    }

    const user = {
      id: `demo_${role.id}`,
      name: cleanName,
      roleId: role.id,
      role: role.id,
      email: "",
<<<<<<< HEAD
      ...(role.id === "contractor" && contractorId ? { contractorId } : {}),
=======
>>>>>>> 7249f9c (create real-estate inventory)
      loginAt: new Date().toISOString()
    };

    const session = {
      user,
      createdAt: new Date().toISOString(),
      environment: "frontend-prototype"
    };

    localStorage.setItem(SESSION_KEY, JSON.stringify(session));

    window.dispatchEvent(new CustomEvent("erp:login", {
      detail: { user }
    }));

    return user;
  }

  logout() {
    const previousUser = this.getUser();

    localStorage.removeItem(SESSION_KEY);

    window.dispatchEvent(new CustomEvent("erp:logout-complete", {
      detail: { user: previousUser }
    }));
  }

  isAuthenticated() {
    return Boolean(this.getSession());
  }
}

export const auth = new AuthService();

export default auth;
