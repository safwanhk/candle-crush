import { Client } from "@gradio/client";

const spaces = [
  "tencent/Hunyuan3D-2mini-Turbo",
  "stabilityai/stable-fast-3d",
  "stabilityai/TripoSR",
];

for (const id of spaces) {
  try {
    console.log("\n===", id, "===");
    const client = await Client.connect(id);
    const api = await client.view_api();
    const named = Object.keys(api?.named_endpoints ?? {});
    console.log("endpoints:", named.join(", ") || "(none)");
    for (const [name, ep] of Object.entries(api?.named_endpoints ?? {})) {
      const ins = (ep.parameters ?? []).map((p) => p.label || p.parameter_name || p.component).join(" | ");
      console.log(" ", name, "->", ins);
    }
  } catch (err) {
    console.log("FAIL", id, err?.message ?? err);
  }
}
