import { type OwnerContext, todayIn } from "@mosaic/sdk";
import {
  faultOf,
  mergeRecord,
  type Night,
  type NightRecord,
  recordOf,
} from "../../domain/night.ts";
import { type ScoredNight, scored } from "../../domain/score.ts";
import { type Range, shiftDay } from "../../shared/days.ts";
import { SleepError } from "../../domain/errors.ts";
import type { NightFields } from "../../shared/input.ts";
import type { Source } from "../../shared/kinds.ts";
import { USUAL_DAYS } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import { readSettings } from "../settings.ts";
import type { Stores } from "../stores/index.ts";

/** the nights of a range, each scored against the two weeks before it */
export async function scoredNights(
  services: Services,
  userId: string,
  range: Range,
): Promise<ScoredNight[]> {
  const [nights, settings] = await Promise.all([
    services.nights.range(userId, { from: shiftDay(range.from, -USUAL_DAYS), to: range.to }),
    readSettings(services.ctx),
  ]);
  return scored(nights, settings.targetMinutes).filter((night) => night.date >= range.from);
}

export async function scoredNight(
  services: Services,
  userId: string,
  night: Night,
): Promise<ScoredNight> {
  const found = await scoredNights(services, userId, {
    from: night.date,
    to: shiftDay(night.date, 1),
  });
  const same = found.find((item) => item.id === night.id);
  if (!same) throw new SleepError("SLEEP_NOT_FOUND", "the night is gone");
  return same;
}

export async function latestNight(
  services: Services,
  userId: string,
  upTo: string,
): Promise<ScoredNight | null> {
  const night = await services.nights.latest(userId, upTo);
  return night ? scoredNight(services, userId, night) : null;
}

export function checkNight(record: NightRecord, today: string): void {
  if (record.date > today) throw new SleepError("SLEEP_FUTURE_NIGHT", record.date);
  const fault = faultOf(record);
  if (fault !== null) throw new SleepError("SLEEP_INVALID", fault);
}

export interface Written {
  before: Night | null;
  night: Night;
}

/** adds to what the day already has, so a second source fills the gaps of the first */
export async function writeNight(
  services: Services,
  stores: Stores,
  who: OwnerContext,
  fields: NightFields,
  source: Source,
): Promise<Written> {
  const before = await stores.nights.byDate(who.userId, fields.date);
  const record = mergeRecord(before, fields);
  checkNight(record, todayIn(who.timeZone, services.now()));
  return { before, night: await stores.nights.put(who.userId, record, source, services.now()) };
}

export async function saveNight(
  services: Services,
  who: OwnerContext,
  fields: NightFields,
  source: Source,
): Promise<Written> {
  const written = await services.atomically((stores) =>
    writeNight(services, stores, who, fields, source),
  );
  await services.changed(who.userId);
  return written;
}

/** the night as the form of the owner shows it: a cleared field is forgotten */
export async function replaceNight(
  services: Services,
  who: OwnerContext,
  id: string,
  fields: NightFields,
): Promise<void> {
  const record = recordOf(fields);
  checkNight(record, todayIn(who.timeZone, services.now()));
  await services.atomically(async ({ nights }) => {
    const there = await nights.byDate(who.userId, record.date);
    if (there && there.id !== id) throw new SleepError("SLEEP_DATE_TAKEN", record.date);
    if (!(await nights.replace(who.userId, id, record, services.now()))) {
      throw new SleepError("SLEEP_NOT_FOUND", "no night with this id");
    }
  });
  await services.changed(who.userId);
}

export async function removeNight(services: Services, userId: string, id: string): Promise<void> {
  if (!(await services.nights.remove(userId, id))) {
    throw new SleepError("SLEEP_NOT_FOUND", "no night with this id");
  }
  await services.changed(userId);
}

/** takes a write back: the night returns to what it was, or goes if there was none */
export async function restoreNight(
  services: Services,
  userId: string,
  date: string,
  before: Night | null,
): Promise<void> {
  if (before) {
    await services.nights.put(userId, before, before.source, services.now(), before.id);
  } else {
    const there = await services.nights.byDate(userId, date);
    if (there) await services.nights.remove(userId, there.id);
  }
  await services.changed(userId);
}
