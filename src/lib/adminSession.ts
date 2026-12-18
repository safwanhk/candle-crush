import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "candle-crush.admin";
const MAX_AGE_SEC = 60 * 60 * 12; // 12 hours

function getPin(): string | null {
  if (process.env.ADMIN_PIN) return process.env.ADMIN_PIN;
  if (process.env.NODE_ENV === "production") return null;
  return "crush";
}

function getSecret(): string | null {
  if (process.env.ADMIN_SESSION_SECRET) return process.env.ADMIN_SESSION_SECRET;
  if (process.env.NODE_ENV === "production") return null;
  return getPin();
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function sign(value: string): string | null {
  const secret = getSecret();
  if (!secret) return null;
  return createHmac("sha256", secret).update(value).digest("hex");
}

export function verifyPin(pin: string): boolean {
  const expected = getPin();
  if (!expected) return false;
  try {
    return timingSafeEqual(sha256(pin), sha256(expected));
  } catch {
    return false;
  }
}

export function createSessionToken(): string {
  const issued = Date.now().toString(36);
  const sig = sign(issued);
  if (!sig) {
    throw new Error("ADMIN_SESSION_SECRET is required in production");
  }
  return `${issued}.${sig}`;
}

export function isValidSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const [issued, sig] = token.split(".");
  if (!issued || !sig) return false;
  const expected = sign(issued);
  if (!expected) return false;
  try {
    if (!timingSafeEqual(sha256(sig), sha256(expected))) return false;
  } catch {
    return false;
  }
  const ts = parseInt(issued, 36);
  if (!Number.isFinite(ts)) return false;
  return Date.now() - ts < MAX_AGE_SEC * 1000;
}

export async function isAdminSession(): Promise<boolean> {
  const jar = await cookies();
  return isValidSessionToken(jar.get(ADMIN_COOKIE)?.value);
}

export function sessionCookieOptions(token: string) {
  return {
    name: ADMIN_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SEC,
  };
}
