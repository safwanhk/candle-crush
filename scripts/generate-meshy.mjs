/**
 * Image → Wojak-quality textured GLB via Meshy Image-to-3D API.
 * Same pipeline that produced pepe / doge / wojak.
 *
 * Requires MESHY_API_KEY in .env.local
 *   https://www.meshy.ai/api → create key
 *
 * Usage:
 *   node scripts/generate-meshy.mjs          # missing ids
 *   node scripts/generate-meshy.mjs shib     # one id
 *   node scripts/generate-meshy.mjs --force
 */
import fs from "node:fs";
import path from "node:path";

function loadEnvLocal() {
  const p = path.resolve(import.meta.dirname, "../.env.local");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(MESHY_API_KEY|HF_TOKEN)\s*=\s*(.*)$/);
    if (!m) continue;
    const v = m[2].trim().replace(/^["']|["']$/g, "");
    if (v) process.env[m[1]] = v;
  }
}
loadEnvLocal();

const ROOT = path.resolve(import.meta.dirname, "..");
const IDS = [
  "shib",
  "bonk",
  "floki",
  "mog",
  "popcat",
  "neiro",
  "brett",
  "andy",
  "spx",
];
const only = process.argv[2];
const force = process.argv.includes("--force");
const queue = only && only !== "--force" ? [only] : IDS;

const KEY = process.env.MESHY_API_KEY;
if (!KEY) {
  console.error(
    "Missing MESHY_API_KEY in .env.local — create one at https://www.meshy.ai/settings/api",
  );
  process.exit(1);
}

const outDir = path.join(ROOT, "public/models/characters");
fs.mkdirSync(outDir, { recursive: true });

const API = "https://api.meshy.ai/openapi";

async function meshy(pathname, init) {
  const res = await fetch(`${API}${pathname}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${KEY}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`${pathname} ${res.status}: ${text.slice(0, 400)}`);
  }
  return json;
}

async function waitTask(id) {
  for (;;) {
    const t = await meshy(`/v2/tasks/${id}`);
    const status = t.status || t.result?.status;
    console.log(" ", id, status, t.progress ?? "");
    if (status === "SUCCEEDED") return t;
    if (status === "FAILED" || status === "CANCELED") {
      throw new Error(t.task_error?.message || status);
    }
    const wait = Number(t.retry_after || 8) * 1000;
    await new Promise((r) => setTimeout(r, Math.max(wait, 5000)));
  }
}

async function generate(id) {
  const dest = path.join(outDir, `${id}.glb`);
  if (fs.existsSync(dest) && !force) {
    console.log("skip", dest);
    return;
  }
  const src = path.join(ROOT, "public/cast", `${id}.png`);
  if (!fs.existsSync(src)) throw new Error("missing " + src);
  const b64 = fs.readFileSync(src).toString("base64");
  const image_url = `data:image/png;base64,${b64}`;

  console.log("\nimage-to-3d", id);
  // Match Wojak-class vinyl: Meshy 7.1 geometry + Meshy 7 PBR texture
  const created = await meshy("/v2/image-to-3d", {
    method: "POST",
    body: JSON.stringify({
      image_url,
      ai_model: "meshy-7.1",
      should_texture: true,
      texture_model: "meshy-7",
      enable_pbr: true,
      target_formats: ["glb"],
      topology: "triangle",
      target_polycount: 30000,
    }),
  });
  const taskId = created.result || created.id || created.task_id;
  if (!taskId || typeof taskId !== "string") {
    throw new Error("no task id: " + JSON.stringify(created).slice(0, 300));
  }
  console.log(" task", taskId);
  const done = await waitTask(taskId);
  const glbUrl =
    done.output?.model_urls?.glb ||
    done.model_urls?.glb ||
    done.result?.output?.model_urls?.glb;
  if (!glbUrl) throw new Error("no glb url: " + JSON.stringify(done).slice(0, 500));
  console.log(" download");
  const res = await fetch(glbUrl);
  if (!res.ok) throw new Error("download " + res.status);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  console.log(" wrote", dest, buf.length);
}

for (const id of queue) {
  try {
    await generate(id);
  } catch (err) {
    console.error("FAIL", id, err?.message ?? err);
  }
}
