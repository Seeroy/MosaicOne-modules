import { asleepOf, faultOf, recordOf } from "../../domain/night.ts";
import type { NightView } from "../../shared/contract.ts";
import { formatMinutes, parseDuration } from "../../shared/duration.ts";
import { type NightFields, NightFieldsSchema } from "../../shared/input.ts";

export const LENGTHS = [
  "asleepMinutes",
  "awakeMinutes",
  "deepMinutes",
  "remMinutes",
  "lightMinutes",
] as const;
export const COUNTS = ["awakenings", "heartRateAvg", "heartRateMin"] as const;

type Typed = (typeof LENGTHS)[number] | (typeof COUNTS)[number];

/** a night as the fields hold it: everything is text until it is saved */
export type NightForm = Record<Typed, string> & {
  date: string;
  bedTime: string;
  wakeTime: string;
  /** empty for not said */
  feeling: string;
  note: string;
};

export function emptyForm(date: string): NightForm {
  return {
    date,
    bedTime: "",
    wakeTime: "",
    asleepMinutes: "",
    awakeMinutes: "",
    awakenings: "",
    deepMinutes: "",
    remMinutes: "",
    lightMinutes: "",
    heartRateAvg: "",
    heartRateMin: "",
    feeling: "",
    note: "",
  };
}

const count = (value: number | null): string => (value === null ? "" : String(value));

export function formOf(night: NightFields | NightView, locale: string): NightForm {
  const record = recordOf(night);
  const length = (minutes: number | null) =>
    minutes === null ? "" : formatMinutes(minutes, locale);
  return {
    date: record.date,
    bedTime: record.bedTime ?? "",
    wakeTime: record.wakeTime ?? "",
    asleepMinutes: length(record.asleepMinutes),
    awakeMinutes: length(record.awakeMinutes),
    awakenings: count(record.awakenings),
    deepMinutes: length(record.deepMinutes),
    remMinutes: length(record.remMinutes),
    lightMinutes: length(record.lightMinutes),
    heartRateAvg: count(record.heartRateAvg),
    heartRateMin: count(record.heartRateMin),
    feeling: count(record.feeling),
    note: record.note,
  };
}

export type Problem = "future" | "number" | "needed" | "figures";

export type Read = { fields: NightFields; asleep: number } | { problem: Problem };

/** what the form says, or why it cannot be saved yet */
export function readForm(form: NightForm, today: string): Read {
  const values: Record<string, unknown> = {
    date: form.date,
    bedTime: form.bedTime || null,
    wakeTime: form.wakeTime || null,
    feeling: form.feeling === "" ? null : Number(form.feeling),
    note: form.note,
  };
  for (const key of LENGTHS) {
    const text = form[key].trim();
    const minutes = text === "" ? null : parseDuration(text);
    if (text !== "" && minutes === null) return { problem: "number" };
    values[key] = minutes;
  }
  for (const key of COUNTS) {
    const text = form[key].trim();
    if (text !== "" && !/^\d+$/.test(text)) return { problem: "number" };
    values[key] = text === "" ? null : Number(text);
  }
  if (form.date > today) return { problem: "future" };
  const parsed = NightFieldsSchema.safeParse(values);
  if (!parsed.success) return { problem: "figures" };
  const record = recordOf(parsed.data);
  const asleep = asleepOf(record);
  if (asleep === null) return { problem: "needed" };
  if (faultOf(record) !== null) return { problem: "figures" };
  return { fields: parsed.data, asleep };
}

export const isChanged = (base: NightForm, form: NightForm): boolean =>
  JSON.stringify(base) !== JSON.stringify(form);
