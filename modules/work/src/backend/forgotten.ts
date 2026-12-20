import {
  type AutomationDefinition,
  defineAutomation,
  describeWhen,
  type ModuleCtx,
  type NotifyAction,
  refType,
  todayIn,
  utcToLocal,
  zonedToUtc,
} from "@mosaic/sdk";
import { z } from "zod";
import type { EntriesStore } from "./entries-store.ts";
import { ENTRY, MODULE_ID } from "./module.ts";
import { titleOf, words } from "./words.ts";

const DayEnd = z
  .string()
  .regex(/^\d{2}:\d{2}$/)
  .catch("19:00");

// longer than any working day, so the owner has surely forgotten it
const TOO_LONG_MS = 10 * 60 * 60_000;

/** When to offer to stop: null leaves only "now", undefined asks nothing */
export function forgottenEnd(
  startedAt: Date,
  dayEnd: string,
  timeZone: string,
  now: Date,
): string | null | undefined {
  const at = `${todayIn(timeZone, startedAt)}T${dayEnd}`;
  const end = zonedToUtc(at, timeZone);
  if (end > startedAt && end <= now) return at;
  return now.getTime() - startedAt.getTime() > TOO_LONG_MS ? null : undefined;
}

export function forgottenTimer(ctx: ModuleCtx, entries: EntriesStore): AutomationDefinition {
  return defineAutomation({
    key: "forgotten",
    title: { ru: "Забытый таймер работы", en: "A forgotten work timer" },
    trigger: { cron: "0 21 * * *", timeZone: "user" },
    params: z.object({}),
    defaultMode: "on",
    run: async ({ ctx: run }) => {
      const running = await entries.running(run.userId);
      if (!running) return { asked: false };
      const dayEnd = DayEnd.parse(await ctx.config.get("dayEnd"));
      const at = forgottenEnd(running.startedAt, dayEnd, run.timeZone, new Date());
      if (at === undefined) return { asked: false };
      const text = words(run.locale);
      const since = describeWhen(
        utcToLocal(running.startedAt, run.timeZone),
        run.timeZone,
        run.locale,
      );
      const stop = (label: string, input: { at?: string }): NotifyAction => ({
        label,
        tool: "work.stop",
        input: { entryId: running.id, ...input },
      });
      await ctx.notify.send({
        userId: run.userId,
        key: "forgotten",
        title: text.stillRunning,
        body: text.runningSince(titleOf(running, text.work), since),
        ref: { type: refType(MODULE_ID, ENTRY), id: running.id },
        actions: [
          ...(at === null ? [] : [stop(text.stopAt(at.slice(11)), { at })]),
          stop(text.stopNow, {}),
        ],
      });
      return { asked: true };
    },
  });
}
