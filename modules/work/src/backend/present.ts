import { utcToLocal } from "@mosaic/sdk";
import type { Entry } from "./entries-store.ts";
import { minutesBetween, toMinute } from "./time.ts";

/** An entry as tools and screens read it: times on the owner's wall clock */
export function presentEntry(entry: Entry, timeZone: string, now: Date = new Date()) {
  return {
    id: entry.id,
    project: entry.project,
    note: entry.note,
    tags: entry.tags,
    start: utcToLocal(entry.startedAt, timeZone),
    end: entry.endedAt && utcToLocal(entry.endedAt, timeZone),
    /** the exact start, for a timer that counts in the browser */
    startedAt: entry.startedAt.toISOString(),
    minutes: minutesBetween(entry.startedAt, entry.endedAt ?? toMinute(now)),
    source: entry.source,
  };
}
