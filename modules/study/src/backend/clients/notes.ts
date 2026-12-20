import type { EntityRef } from "@mosaic/sdk";
import { z } from "zod";
import type { Hub } from "../hub.ts";

const NOTES = "mosaic.notes";

const Listed = z.object({
  notes: z.array(z.object({ id: z.uuid(), title: z.string(), archived: z.boolean() })),
});
const Made = z.object({ id: z.uuid(), created: z.boolean() });
const Removed = z.object({ removed: z.boolean() });

export interface NewNote {
  title: string;
  label: string;
}

/** `notes` is optional: reading answers null without it */
export function createNotes(hub: Hub) {
  const call = (userId: string, fn: string, args: unknown) =>
    hub.modules.call(NOTES, fn, args, { userId });
  const link = (id: string): Promise<string | null> =>
    hub.modules.link({ module: NOTES, entity: "note", id });

  return {
    link,
    /** true while there is a module that shows notes */
    available: async (): Promise<boolean> =>
      (await link("00000000-0000-0000-0000-000000000000")) !== null,

    async list(userId: string, ref: EntityRef) {
      try {
        return Listed.parse(await call(userId, "listFor", { ref })).notes;
      } catch (error: unknown) {
        const reason = error instanceof Error ? error.message : String(error);
        hub.logger.info("notes are not available", { reason });
        return null;
      }
    },

    async create(userId: string, ref: EntityRef, note: NewNote) {
      return Made.parse(await call(userId, "createFor", { ref, ...note }));
    },

    async remove(userId: string, ref: EntityRef, id: string): Promise<boolean> {
      return Removed.parse(await call(userId, "removeFor", { ref, id })).removed;
    },
  };
}
