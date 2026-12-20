import type { ModuleCtx } from "@mosaic/sdk";

/** What the module uses of the context of the hub, which is also what a test has to stand in for */
export type Hub = Pick<
  ModuleCtx,
  "db" | "kv" | "events" | "drafts" | "logger" | "memory" | "attachments" | "artifacts"
> & {
  config: Pick<ModuleCtx["config"], "get">;
  modules: Pick<ModuleCtx["modules"], "call">;
};
