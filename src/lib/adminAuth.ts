/**
 * Client-side admin unlock helpers.
 * PIN verification happens on the server (`/api/admin/session`).
 * The httpOnly cookie is the real session; sessionStorage is a UX cache only.
 */

const UX_KEY = "candle-crush.admin.ux";

export function isAdminUnlocked(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(UX_KEY) === "1";
}

export function markAdminUnlocked() {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(UX_KEY, "1");
}

export function markAdminLocked() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(UX_KEY);
}

export async function fetchAdminSession(): Promise<boolean> {
  try {
    const res = await fetch("/api/admin/session", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) {
      markAdminLocked();
      return false;
    }
    const data = (await res.json()) as { unlocked?: boolean };
    if (data.unlocked) {
      markAdminUnlocked();
      return true;
    }
    markAdminLocked();
    return false;
  } catch {
    markAdminLocked();
    return false;
  }
}

export async function unlockAdmin(pin: string): Promise<boolean> {
  try {
    const res = await fetch("/api/admin/session", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    if (!res.ok) {
      markAdminLocked();
      return false;
    }
    markAdminUnlocked();
    return true;
  } catch {
    markAdminLocked();
    return false;
  }
}

export async function lockAdmin(): Promise<void> {
  markAdminLocked();
  try {
    await fetch("/api/admin/session", {
      method: "DELETE",
      credentials: "same-origin",
    });
  } catch {
    // UX lock still applied
  }
}
