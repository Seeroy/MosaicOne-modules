import type { ModuleCtx, ModuleEventHandler } from "@mosaic/sdk";
import { z } from "zod";
import { formatDuration } from "../duration.ts";
import type { EntriesStore } from "./entries-store.ts";
import type { Memory } from "./memory.ts";
import { focusRef } from "./records.ts";
import { toMinute } from "./time.ts";
import { words } from "./words.ts";

export const FOCUS_COMPLETED = "mosaic.tasks/tasks.focus_completed";

const Session = z.object({ id: z.uuid(), minutes: z.number().int().min(1).max(480) });

/** Offers to count a finished focus session of `tasks`; only the owner's tap writes it down */
export function focusOffer(
  ctx: Pick<ModuleCtx, "config" | "notify">,
  entries: EntriesStore,
  memory: Memory,
): ModuleEventHandler {
  return async ({ userId, occurredAt, payload }) => {
    const session = Session.safeParse(payload);
    if (!session.success || (await ctx.config.get("focusOffer")) === false) return;
    const { id, minutes } = session.data;
    const endedAt = toMinute(new Date(occurredAt));
    const startedAt = new Date(endedAt.getTime() - minutes * 60_000);
    // time the work timer already counted would be counted twice
    if (await entries.bySource(userId, focusRef(id))) return;
    if ((await entries.overlapping(userId, startedAt, endedAt)).length > 0) return;
    const locale = await memory.locale(userId);
    const text = words(locale);
    await ctx.notify.send({
      userId,
      key: focusRef(id),
      title: text.focusDone(formatDuration(minutes, locale)),
      body: text.focusQuestion,
      actions: [
        {
          label: text.count,
          tool: "work.count_focus",
          input: { sessionId: id, endedAt: endedAt.toISOString(), minutes },
        },
      ],
    });
  };
}
