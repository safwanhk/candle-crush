import { Client } from "@gradio/client";

const client = await Client.connect("stabilityai/stable-fast-3d");
const api = await client.view_api();
for (const name of Object.keys(api.named_endpoints)) {
  console.log("\n##", name);
  console.log(
    JSON.stringify(
      api.named_endpoints[name].parameters.map((p) => ({
        name: p.parameter_name,
        label: p.label,
        type: p.type,
      })),
      null,
      2,
    ),
  );
}
