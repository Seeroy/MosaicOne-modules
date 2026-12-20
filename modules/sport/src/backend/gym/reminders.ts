import { type EntityRef, refType } from "@mosaic/sdk";
import { z } from "zod";
import type { Hub } from "../hub.ts";
import { MODULE_ID } from "../module.ts";

const REMINDERS = "mosaic.reminders";

const Made = z.object({ id: z.uuid() });

const refOf = (membershipId: string): EntityRef => ({
  module: MODULE_ID,
  entity: "membership",
  id: membershipId,
});

export const membershipRef = (id: string) => ({ type: refType(MODULE_ID, "membership"), id });

/** `reminders` is optional: without it both calls answer that nothing happened */
export function createReminders(hub: Hub) {
  const call = async (userId: string, fn: string, args: Record<string, unknown>) => {
    try {
      return await hub.modules.call(REMINDERS, fn, args, { userId });
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      hub.logger.warn(`reminders.${fn} failed`, { reason });
      return null;
    }
  };

  return {
    /** the id of the reminder, null when there is nobody to keep it */
    async add(
      userId: string,
      membershipId: string,
      title: string,
      at: string,
    ): Promise<string | null> {
      const made = await call(userId, "createFor", { ref: refOf(membershipId), title, at });
      return made === null ? null : Made.parse(made).id;
    },

    async remove(userId: string, membershipId: string, id: string): Promise<void> {
      await call(userId, "removeAbout", { ref: refOf(membershipId), ids: [id] });
    },
  };
}
