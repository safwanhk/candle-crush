/**
 * Published content, kept as JSON files in /content so it ships with the code.
 * Every publish also leaves a copy in /content/history that can be restored.
 */
import "server-only";
import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import { DEFAULT_HOME, readHomeContent, type HomeContent } from "@/lib/homeContent";
import { parseWorldState } from "@/lib/worldSchema";
import type { WorldState } from "@/lib/worldState";

export type ContentKind = "home" | "world";
export interface Published<T> {
  /** Sortable stamp, also the history file name. "" = never published. */
  version: string;
  data: T;
}

const KEEP = 20;
const VERSION = /^\d{8}T\d{9}Z$/;
const ROOT = path.join(process.cwd(), "content");
const liveFile = (kind: ContentKind) => path.join(ROOT, `${kind}.json`);
const historyDir = (kind: ContentKind) => path.join(ROOT, "history", kind);

async function readJson(file: string): Promise<{ version: string; data: unknown } | null> {
  let raw: string;
  try {
    raw = await readFile(file, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
  try {
    const parsed = JSON.parse(raw) as { version?: unknown; data?: unknown };
    return typeof parsed.version === "string"
      ? { version: parsed.version, data: parsed.data }
      : null;
  } catch {
    console.error(`[content] ${file} is not valid JSON, using the originals`);
    return null;
  }
}

/** Uncached: what is on disk right now. */
export async function readLiveHome(): Promise<Published<HomeContent>> {
  const file = await readJson(liveFile("home"));
  const data = file && readHomeContent(file.data);
  return file && data ? { version: file.version, data } : { version: "", data: DEFAULT_HOME };
}

export async function readLiveWorld(): Promise<Published<WorldState> | null> {
  const file = await readJson(liveFile("world"));
  const data = file && parseWorldState(file.data);
  return file && data ? { version: file.version, data: data as WorldState } : null;
}

export async function getHomeContent() {
  "use cache";
  cacheTag("content-home");
  cacheLife("max");
  return (await readLiveHome()).data;
}

export async function getPublishedWorld() {
  "use cache";
  cacheTag("content-world");
  cacheLife("max");
  return readLiveWorld();
}

export async function liveVersion(kind: ContentKind) {
  return (await readJson(liveFile(kind)))?.version ?? "";
}

export async function listVersions(kind: ContentKind): Promise<string[]> {
  try {
    return (await readdir(historyDir(kind)))
      .map((f) => f.replace(/\.json$/, ""))
      .filter((v) => VERSION.test(v))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

export async function readVersion(kind: ContentKind, version: string) {
  if (!VERSION.test(version)) return null;
  return (await readJson(path.join(historyDir(kind), `${version}.json`)))?.data ?? null;
}

export async function writeContent(kind: ContentKind, data: unknown): Promise<string> {
  const version = new Date().toISOString().replace(/[-:.]/g, "");
  const body = JSON.stringify({ version, data }, null, 2);
  const dir = historyDir(kind);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${version}.json`), body, "utf8");
  // Swap the finished file in, so a reader never sees half of it
  const tmp = `${liveFile(kind)}.tmp`;
  await writeFile(tmp, body, "utf8");
  await rename(tmp, liveFile(kind));
  for (const old of (await listVersions(kind)).slice(KEEP)) {
    await rm(path.join(dir, `${old}.json`), { force: true });
  }
  return version;
}
