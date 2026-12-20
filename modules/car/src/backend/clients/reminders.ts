import type { EntityRef } from "@mosaic/sdk";
import { z } from "zod";
import type { Hub } from "../hub.ts";

const REMINDERS = "mosaic.reminders";

const About = z.object({
  reminders: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      /** wall clock of the owner, YYYY-MM-DDTHH:mm */
      at: z.string(),
      past: z.boolean(),
      done: z.boolean(),
    }),
  ),
});
export type HubReminder = z.output<typeof About>["reminders"][number];

/** the exports of the module of reminders, as far as the car uses them */
export function remindersOf(hub: Hub, userId: string) {
  const call = (fn: string, args: Record<string, unknown>) =>
    hub.modules.call(REMINDERS, fn, args, { userId });
  return {
    about: async (ref: EntityRef): Promise<HubReminder[]> =>
      About.parse(await call("listAbout", { ref })).reminders,
    create: async (ref: EntityRef, title: string, at: string): Promise<void> => {
      await call("createFor", { ref, title, at });
    },
    remove: async (ref: EntityRef, ids: readonly string[]): Promise<void> => {
      if (ids.length > 0) await call("removeAbout", { ref, ids });
    },
  };
}
export type RemindersClient = ReturnType<typeof remindersOf>;
