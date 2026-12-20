import { isDay } from "../../shared/days.ts";
import { formatMinutes, parseDuration } from "../../shared/duration.ts";
import type { Item, Report } from "../../shared/input.ts";
import type { Device, ItemKind } from "../../shared/kinds.ts";
import { MINUTES_IN_DAY } from "../../shared/limits.ts";

export interface RowForm {
  id: string;
  name: string;
  time: string;
  /** kept from what was read, told from the name for a new row */
  kind?: ItemKind | undefined;
}

export interface ReportForm {
  date: string;
  device: Device;
  total: string;
  rows: RowForm[];
}

export type Problem = "date" | "future" | "time" | "name" | "nothing";

export const emptyRow = (): RowForm => ({ id: crypto.randomUUID(), name: "", time: "" });

export const emptyForm = (date: string, device: Device = "android"): ReportForm => ({
  date,
  device,
  total: "",
  rows: [emptyRow()],
});

export const formOf = (report: Report, locale: string): ReportForm => ({
  date: report.date,
  device: report.device,
  total: report.totalMinutes ? formatMinutes(report.totalMinutes, locale) : "",
  rows: report.items.map((item) => ({
    id: crypto.randomUUID(),
    name: item.name,
    time: formatMinutes(item.minutes, locale),
    kind: item.kind,
  })),
});

export const minutesOf = (text: string): number | null => {
  const minutes = parseDuration(text);
  return minutes !== null && minutes >= 1 && minutes <= MINUTES_IN_DAY ? minutes : null;
};

const filled = (form: ReportForm): RowForm[] =>
  form.rows.filter((row) => row.name.trim() !== "" || row.time.trim() !== "");

export function problemOf(form: ReportForm, today: string): Problem | null {
  if (!isDay(form.date)) return "date";
  if (form.date > today) return "future";
  const rows = filled(form);
  if (rows.some((row) => row.name.trim() === "")) return "name";
  const total = form.total.trim();
  if (rows.some((row) => minutesOf(row.time) === null)) return "time";
  if (total !== "" && minutesOf(total) === null) return "time";
  return rows.length === 0 && total === "" ? "nothing" : null;
}

/** what the form says, only meaningful once `problemOf` finds nothing */
export const reportOf = (form: ReportForm): Report => ({
  date: form.date,
  device: form.device,
  totalMinutes: minutesOf(form.total),
  items: filled(form).flatMap((row): Item[] => {
    const minutes = minutesOf(row.time);
    if (minutes === null) return [];
    return [{ name: row.name.trim(), minutes, ...(row.kind && { kind: row.kind }) }];
  }),
});

const typed = ({ rows, ...rest }: ReportForm): string =>
  JSON.stringify([rest, rows.map((row) => [row.name, row.time])]);

export const isChanged = (base: ReportForm, form: ReportForm): boolean =>
  typed(base) !== typed(form);
