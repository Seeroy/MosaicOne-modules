import { addDays, type BriefProvider } from "@mosaic/sdk";
import { formatDuration } from "../duration.ts";
import { timerLine, weekLine } from "./status-lines.ts";
import type { Summary } from "./summary.ts";
import { words } from "./words.ts";

/** The morning looks back at yesterday, the evening closes today; silent while nothing is counted */
export function workBrief(summary: Summary): BriefProvider {
  return async ({ edition, date, userId, locale, timeZone }) => {
    const owner = { userId, locale, timeZone };
    const text = words(locale);
    const current = await summary.current(owner);
    const { running } = current;
    const lines: string[] = [];
    if (edition === "morning") {
      const yesterday = await summary.period(owner, "day", addDays(date, -1));
      if (yesterday.report.totalMinutes > 0)
        lines.push(text.yesterday(formatDuration(yesterday.report.totalMinutes, locale)));
    } else if (current.todayMinutes > 0)
      lines.push(text.today(formatDuration(current.todayMinutes, locale)));
    if (current.weekMinutes > 0) lines.push(weekLine(current, locale));
    lines.push(...timerLine(current, locale, timeZone));
    if (lines.length === 0) return [];
    return [
      {
        title: text.work,
        lines,
        ...(running && {
          actions: [{ label: text.stop, tool: "work.stop", input: { entryId: running.id } }],
        }),
      },
    ];
  };
}
