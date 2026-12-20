import { utcToLocal } from "@mosaic/sdk";
import type { Entry } from "./entries-store.ts";
import { type Slice, sliceByDay } from "./report.ts";
import type { Days } from "./time.ts";

const HEADERS = {
  ru: ["Дата", "Начало", "Конец", "Минуты", "Проект", "Метки", "Комментарий"],
  en: ["Date", "Start", "End", "Minutes", "Project", "Tags", "Note"],
} as const;

/** a spreadsheet reads a leading `=`, `+`, `-` or `@` as a formula */
function cell(value: string, separator: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return safe.includes(separator) || /["\r\n]/.test(safe)
    ? `"${safe.replaceAll('"', '""')}"`
    : safe;
}

function line(slice: Slice, timeZone: string): string[] {
  const end = utcToLocal(slice.to, timeZone);
  return [
    slice.day,
    utcToLocal(slice.from, timeZone).slice(11),
    // a slice cut at midnight ends on the next day
    end.slice(0, 10) === slice.day ? end.slice(11) : "24:00",
    String(slice.minutes),
    slice.entry.project ?? "",
    slice.entry.tags.join(", "),
    slice.entry.note,
  ];
}

/** One row for each day an entry touches, so the minutes add up to the report of the same days */
export function toCsv(
  entries: readonly Entry[],
  days: Days,
  { timeZone, locale, now }: { timeZone: string; locale: string; now: Date },
): string {
  // the Russian locale of spreadsheets splits columns by a semicolon
  const separator = locale === "en" ? "," : ";";
  const rows = sliceByDay(entries, days, timeZone, now)
    .toSorted((left, right) => left.from.getTime() - right.from.getTime())
    .map((slice) => line(slice, timeZone));
  return [HEADERS[locale === "en" ? "en" : "ru"], ...rows]
    .map((row) => row.map((value) => cell(value, separator)).join(separator))
    .join("\r\n");
}
