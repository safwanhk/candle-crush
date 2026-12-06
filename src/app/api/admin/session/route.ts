import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  createSessionToken,
  isAdminSession,
  sessionCookieOptions,
  verifyPin,
} from "@/lib/adminSession";

export async function GET() {
  const unlocked = await isAdminSession();
  return Response.json({ unlocked });
}

export async function POST(request: Request) {
  let body: { pin?: string } = {};
  try {
    body = (await request.json()) as { pin?: string };
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const pin = typeof body.pin === "string" ? body.pin : "";
  if (!verifyPin(pin)) {
    return Response.json({ error: "Wrong PIN" }, { status: 401 });
  }

  const token = createSessionToken();
  const jar = await cookies();
  jar.set(sessionCookieOptions(token));
  return Response.json({ unlocked: true });
}

export async function DELETE() {
  const jar = await cookies();
  jar.set({
    name: ADMIN_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return Response.json({ unlocked: false });
}
