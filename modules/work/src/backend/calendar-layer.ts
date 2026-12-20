import { type CalendarLayer, refType, utcToLocal } from "@mosaic/sdk";
import type { EntriesStore } from "./entries-store.ts";
import { ENTRY, MODULE_ID } from "./module.ts";
import { toMinute } from "./time.ts";
import { titleOf, words } from "./words.ts";

/** Time worked as hatched blocks; read-only, an entry is changed on its own screen */
export function workLayer(entries: EntriesStore): CalendarLayer {
  return {
    id: "work",
    title: { ru: "Работа", en: "Work" },
    hatched: true,
    load: async ({ userId, from, to, timeZone, locale }) => {
      const found = await entries.overlapping(userId, new Date(from), new Date(to));
      const text = words(locale);
      const now = toMinute(new Date());
      return found.map((entry) => {
        const running = entry.endedAt === null;
        const title = titleOf(entry, text.work);
        // an entry under a minute still has to be seen
        const end = Math.max((entry.endedAt ?? now).getTime(), entry.startedAt.getTime() + 60_000);
        return {
          id: entry.id,
          title: running ? text.calendarRunning(title) : title,
          start: utcToLocal(entry.startedAt, timeZone),
          end: utcToLocal(new Date(end), timeZone),
          allDay: false,
          ref: { type: refType(MODULE_ID, ENTRY), id: entry.id },
          ...(running && {
            actions: [{ label: text.stop, tool: "work.stop", input: { entryId: entry.id } }],
          }),
        };
      });
    },
  };
}
