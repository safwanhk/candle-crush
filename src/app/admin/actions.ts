"use server";

import { updateTag } from "next/cache";
import { isAdminSession } from "@/lib/adminSession";
import {
  listVersions,
  liveVersion,
  readLiveHome,
  readVersion,
  writeContent,
  type ContentKind,
} from "@/lib/contentStore";
import { homeContentSchema, readHomeContent, type HomeContent } from "@/lib/homeContent";
import { parseWorldState } from "@/lib/worldSchema";

export type PublishResult =
  | { ok: true; version: string }
  | { ok: false; reason: "signed-out" | "invalid" | "conflict" | "read-only"; message: string };

const SIGNED_OUT = {
  ok: false,
  reason: "signed-out",
  message: "Your admin session ended. Unlock again to publish.",
} as const;

async function publish(
  kind: ContentKind,
  data: unknown,
  baseVersion: string,
): Promise<PublishResult> {
  if ((await liveVersion(kind)) !== baseVersion) {
    return {
      ok: false,
      reason: "conflict",
      message: "Someone published a newer version while you were editing. Reload to see it.",
    };
  }
  try {
    const version = await writeContent(kind, data);
    updateTag(`content-${kind}`);
    return { ok: true, version };
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code === "EROFS" || code === "EACCES" || code === "EPERM" || code === "ENOENT") {
      return {
        ok: false,
        reason: "read-only",
        message:
          "This server can't save files. Publish from your own computer, then deploy the content folder.",
      };
    }
    throw e;
  }
}

export async function loadHome() {
  if (!(await isAdminSession())) return null;
  const [live, history] = await Promise.all([readLiveHome(), listVersions("home")]);
  return { ...live, history };
}

export async function loadHomeVersion(version: string): Promise<HomeContent | null> {
  if (!(await isAdminSession())) return null;
  return readHomeContent(await readVersion("home", String(version)));
}

export async function publishHome(data: unknown, baseVersion: string): Promise<PublishResult> {
  if (!(await isAdminSession())) return SIGNED_OUT;
  const parsed = homeContentSchema.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      reason: "invalid",
      message: `${issue.path.join(" › ")}: ${issue.message}`,
    };
  }
  return publish("home", parsed.data, baseVersion);
}

export async function worldVersion() {
  return (await isAdminSession()) ? liveVersion("world") : "";
}

export async function publishWorld(data: unknown, baseVersion: string): Promise<PublishResult> {
  if (!(await isAdminSession())) return SIGNED_OUT;
  const parsed = parseWorldState(data);
  if (!parsed) {
    return { ok: false, reason: "invalid", message: "Something is missing. Check for empty fields." };
  }
  return publish("world", parsed, baseVersion);
}
