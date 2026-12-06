import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "candle-crush.admin";
const MAX_AGE_SEC = 60 * 60 * 12; // 12 hours

function getPin(): string {
  return process.env.ADMIN_PIN || "crush";
}

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || getPin();
}

function sign(value: string): string {
  return createHmac("sha256", getSecret()).update(value).digest("hex");
}

export function verifyPin(pin: string): boolean {
  const expected = getPin();
  try {
    const a = Buffer.from(pin);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function createSessionToken(): string {
  const issued = Date.now().toString(36);
  return `${issued}.${sign(issued)}`;
}

export function isValidSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const [issued, sig] = token.split(".");
  if (!issued || !sig) return false;
  const expected = sign(issued);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    if (!timingSafeEqual(a, b)) return false;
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
