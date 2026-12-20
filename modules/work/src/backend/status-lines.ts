import { utcToLocal } from "@mosaic/sdk";
import { formatDuration } from "../duration.ts";
import type { Current } from "./summary.ts";
import { titleOf, words } from "./words.ts";

export function weekLine({ weekMinutes, normMinutes }: Current, locale: string): string {
  const norm = normMinutes === null ? null : formatDuration(normMinutes, locale);
  return words(locale).week(formatDuration(weekMinutes, locale), norm);
}

export function timerLine({ running }: Current, locale: string, timeZone: string): string[] {
  if (!running) return [];
  const text = words(locale);
  const since = utcToLocal(running.startedAt, timeZone).slice(11);
  return [text.timerRuns(titleOf(running, text.noProject), since)];
}
