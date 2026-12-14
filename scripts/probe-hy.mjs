import { Client } from "@gradio/client";

const client = await Client.connect("tencent/Hunyuan3D-2");
const api = await client.view_api();
for (const name of ["/shape_generation", "/generation_all", "/on_export_click"]) {
  const ep = api.named_endpoints[name];
  console.log("\n##", name);
  console.log(
    "IN",
    (ep.parameters ?? []).map((p) => ({
      name: p.parameter_name,
      label: p.label,
      type: p.python_type?.type || p.type,
      def: p.parameter_default,
    })),
  );
  console.log(
    "OUT",
    (ep.returns ?? []).map((p) => p.label || p.python_type?.type),
  );
}
