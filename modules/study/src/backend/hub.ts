import type { ModuleCtx } from "@mosaic/sdk";

/** What the module uses of the context of the hub, which is also what a test has to stand in for */
export type Hub = Pick<ModuleCtx, "db" | "kv" | "events" | "notify" | "logger"> & {
  calendar: Pick<ModuleCtx["calendar"], "calendars" | "events">;
  artifacts: Pick<ModuleCtx["artifacts"], "create">;
  config: Pick<ModuleCtx["config"], "get">;
  modules: Pick<ModuleCtx["modules"], "call" | "link">;
};
