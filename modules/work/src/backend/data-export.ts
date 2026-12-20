import { type DataExportProvider, todayIn } from "@mosaic/sdk";
import { toCsv } from "./csv.ts";
import type { EntriesStore } from "./entries-store.ts";

/** The tables go out with the core's export; this adds all the time worked as a spreadsheet */
export function workExport(entries: EntriesStore): DataExportProvider {
  return async ({ userId, locale, timeZone }) => {
    const all = await entries.all(userId);
    const first = all[0];
    if (!first) return {};
    const now = new Date();
    const days = { first: todayIn(timeZone, first.startedAt), last: todayIn(timeZone, now) };
    return { files: [{ path: "work.csv", content: toCsv(all, days, { timeZone, locale, now }) }] };
  };
}
