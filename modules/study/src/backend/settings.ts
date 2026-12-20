import type { Hub } from "./hub.ts";

export function createSettings(hub: Hub) {
  return {
    /** labs and homework are shown in the module "tasks" unless the owner turned it off */
    tasks: async (): Promise<boolean> => (await hub.config.get("tasks")) !== false,
  };
}
