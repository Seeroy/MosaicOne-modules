import type { ModuleCtx } from "@mosaic/sdk";

/** What the module uses of the context of the hub, which is also what a test has to stand in for */
export type Hub = Pick<ModuleCtx, "db" | "kv" | "events" | "notify" | "drafts" | "logger"> & {
  config: Pick<ModuleCtx["config"], "get">;
  http: Pick<ModuleCtx["http"], "fetch">;
  ai: Pick<ModuleCtx["ai"], "complete">;
};
