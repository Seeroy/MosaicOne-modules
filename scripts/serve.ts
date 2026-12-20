// bun run serve    the built catalog on this machine, for a hub that runs on it too
import { join } from "node:path";
import { DIST } from "./lib.ts";

const FILE = /^\/(index\.json|packages\/[a-z0-9][a-z0-9.-]*\.mosaicmod)$/;

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: Number(process.env["PORT"] ?? 4100),
  fetch: async (request) => {
    const [, name] = FILE.exec(new URL(request.url).pathname) ?? [];
    const file = name === undefined ? null : Bun.file(join(DIST, name));
    if (!file || !(await file.exists())) return new Response("not found", { status: 404 });
    return new Response(file);
  },
});
console.log(`MODULE_CATALOG_URL=${server.url}index.json`);
