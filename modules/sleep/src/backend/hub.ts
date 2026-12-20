import type { ModuleCtx } from "@mosaic/sdk";

/** What the module uses of the context of the hub, which is also what a test has to stand in for */
export type Hub = Pick<ModuleCtx, "db" | "kv" | "events" | "logger"> & {
  drafts: Pick<ModuleCtx["drafts"], "create" | "discard">;
} & {
  config: Pick<ModuleCtx["config"], "get">;
  ai: Pick<ModuleCtx["ai"], "complete">;
  notify: Pick<ModuleCtx["notify"], "send">;
  artifacts: Pick<ModuleCtx["artifacts"], "create">;
  calendar: Pick<ModuleCtx["calendar"], "events">;
  modules: Pick<ModuleCtx["modules"], "call">;
};
