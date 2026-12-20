import { spanOf } from "../shared/clock.ts";
import type { NightFields } from "../shared/input.ts";
import type { Source } from "../shared/kinds.ts";
import { MAX_SPAN, MIN_ASLEEP, ROUNDING_PHASES, ROUNDING_SPAN } from "../shared/limits.ts";

/** what is kept of a night; null is a figure nobody told */
export interface NightRecord {
  date: string;
  bedTime: string | null;
  wakeTime: string | null;
  asleepMinutes: number | null;
  awakeMinutes: number | null;
  awakenings: number | null;
  deepMinutes: number | null;
  remMinutes: number | null;
  lightMinutes: number | null;
  heartRateAvg: number | null;
  heartRateMin: number | null;
  feeling: number | null;
  note: string;
}

export interface Night extends NightRecord {
  id: string;
  source: Source;
  /** minutes asleep: as told, else counted from the times less the time awake */
  asleep: number;
}

export const inBed = (night: Pick<NightRecord, "bedTime" | "wakeTime">): number | null =>
  night.bedTime !== null && night.wakeTime !== null ? spanOf(night.bedTime, night.wakeTime) : null;

export function asleepOf(record: NightRecord): number | null {
  if (record.asleepMinutes !== null) return record.asleepMinutes;
  const span = inBed(record);
  return span === null ? null : span - (record.awakeMinutes ?? 0);
}

const EMPTY: Omit<NightRecord, "date"> = {
  bedTime: null,
  wakeTime: null,
  asleepMinutes: null,
  awakeMinutes: null,
  awakenings: null,
  deepMinutes: null,
  remMinutes: null,
  lightMinutes: null,
  heartRateAvg: null,
  heartRateMin: null,
  feeling: null,
  note: "",
};

/** the whole night as a form shows it: what is left out is not known */
export function recordOf(fields: NightFields): NightRecord {
  return {
    date: fields.date,
    bedTime: fields.bedTime ?? null,
    wakeTime: fields.wakeTime ?? null,
    asleepMinutes: fields.asleepMinutes ?? null,
    awakeMinutes: fields.awakeMinutes ?? null,
    awakenings: fields.awakenings ?? null,
    deepMinutes: fields.deepMinutes ?? null,
    remMinutes: fields.remMinutes ?? null,
    lightMinutes: fields.lightMinutes ?? null,
    heartRateAvg: fields.heartRateAvg ?? null,
    heartRateMin: fields.heartRateMin ?? null,
    feeling: fields.feeling ?? null,
    note: fields.note ?? "",
  };
}

const phasesOf = (record: NightRecord): number =>
  (record.deepMinutes ?? 0) + (record.remMinutes ?? 0) + (record.lightMinutes ?? 0);

function hoursMoved(old: NightRecord, merged: NightRecord): boolean {
  const span = inBed(merged);
  // with one of the two times the length is all there is
  if (span === null) return false;
  return (
    (old.bedTime !== null && old.bedTime !== merged.bedTime) ||
    (old.wakeTime !== null && old.wakeTime !== merged.wakeTime) ||
    (merged.asleepMinutes ?? 0) > span + ROUNDING_SPAN
  );
}

/** adds what is told to what is known: a figure left out keeps the old one */
export function mergeRecord(before: NightRecord | null, fields: NightFields): NightRecord {
  const old = before ?? { date: fields.date, ...EMPTY };
  const merged: NightRecord = {
    date: fields.date,
    bedTime: fields.bedTime ?? old.bedTime,
    wakeTime: fields.wakeTime ?? old.wakeTime,
    asleepMinutes: fields.asleepMinutes ?? old.asleepMinutes,
    awakeMinutes: fields.awakeMinutes ?? old.awakeMinutes,
    awakenings: fields.awakenings ?? old.awakenings,
    deepMinutes: fields.deepMinutes ?? old.deepMinutes,
    remMinutes: fields.remMinutes ?? old.remMinutes,
    lightMinutes: fields.lightMinutes ?? old.lightMinutes,
    heartRateAvg: fields.heartRateAvg ?? old.heartRateAvg,
    heartRateMin: fields.heartRateMin ?? old.heartRateMin,
    feeling: fields.feeling ?? old.feeling,
    note: fields.note || old.note,
  };
  // a length told for other hours no longer describes the night
  if (fields.asleepMinutes == null && hoursMoved(old, merged)) merged.asleepMinutes = null;
  const retold = fields.bedTime ?? fields.wakeTime ?? fields.asleepMinutes ?? null;
  // nor do the phases of a longer sleep
  if (retold !== null && phasesOf(merged) > (asleepOf(merged) ?? 0) + ROUNDING_PHASES) {
    merged.deepMinutes = fields.deepMinutes ?? null;
    merged.remMinutes = fields.remMinutes ?? null;
    merged.lightMinutes = fields.lightMinutes ?? null;
  }
  return merged;
}

/** what is wrong with a night: it has to say how long it was and its parts have to fit into it */
export function faultOf(record: NightRecord): string | null {
  const asleep = asleepOf(record);
  if (asleep === null) return "tell both bedTime and wakeTime, or asleepMinutes";
  const span = inBed(record);
  if (span !== null) {
    if (span < MIN_ASLEEP || span > MAX_SPAN) {
      return "bed and wake times are 10 minutes to 20 hours apart";
    }
    if (asleep > span + ROUNDING_SPAN) return "asleep longer than the time in bed";
  }
  if (asleep < MIN_ASLEEP || asleep > MAX_SPAN) return "asleep from 10 minutes to 20 hours";
  if (phasesOf(record) > asleep + ROUNDING_PHASES) {
    return "the sleep phases are longer than the sleep";
  }
  const { heartRateAvg: average, heartRateMin: lowest } = record;
  if (average !== null && lowest !== null && lowest > average) {
    return "the lowest heart rate is above the average";
  }
  return null;
}
