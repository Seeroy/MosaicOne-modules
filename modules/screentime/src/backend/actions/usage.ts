import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { rangeOf } from "../../shared/days.ts";
import { ScreenTimeError } from "../../domain/errors.ts";
import type { Report } from "../../shared/input.ts";
import type { Device, Source } from "../../shared/kinds.ts";
import { nameKey } from "../../shared/names.ts";
import type { Services } from "../services.ts";
import type { Stores } from "../stores/index.ts";
import type { DayRecord, WriteMode } from "../stores/usage-store.ts";
import { warnOfLimits } from "./limits.ts";

/** how a day of a device was before a write, null when it had nothing */
export interface Before {
  date: string;
  device: Device;
  record: DayRecord | null;
}

export function checkReport(report: Report, today: string): void {
  if (report.date > today) throw new ScreenTimeError("SCREENTIME_FUTURE_DAY", report.date);
  if (report.items.length === 0 && (report.totalMinutes ?? null) === null) {
    throw new ScreenTimeError("SCREENTIME_INVALID", "neither apps nor a total");
  }
}

export async function writeReport(
  stores: Stores,
  userId: string,
  report: Report,
  source: Source,
  mode: WriteMode,
): Promise<Before> {
  const record = await stores.usage.record(userId, report.date, report.device);
  await stores.usage.write(userId, report, source, mode);
  return { date: report.date, device: report.device, record };
}

/** what follows a write once it is committed */
export async function settle(
  services: Services,
  who: OwnerContext,
  dates: readonly string[],
): Promise<void> {
  await services.changed(who.userId);
  for (const date of new Set(dates)) await warnOfLimits(services, who, date);
}

export async function saveReports(
  services: Services,
  who: OwnerContext,
  reports: readonly Report[],
  source: Source,
  mode: WriteMode,
): Promise<Before[]> {
  const today = todayIn(who.timeZone, services.now());
  for (const report of reports) checkReport(report, today);
  const before = await services.atomically(async (stores) => {
    const done: Before[] = [];
    for (const report of reports) {
      done.push(await writeReport(stores, who.userId, report, source, mode));
    }
    return done;
  });
  await settle(
    services,
    who,
    reports.map((report) => report.date),
  );
  return before;
}

export async function restoreDay(
  services: Services,
  who: OwnerContext,
  before: Before,
): Promise<void> {
  await services.atomically(async ({ usage }) => {
    await usage.remove(who.userId, before.date, before.device);
    if (before.record) {
      await usage.write(who.userId, before.record, before.record.source, "replace");
    }
  });
  await services.changed(who.userId);
}

export interface Removal {
  date: string;
  device?: Device | undefined;
  name?: string | undefined;
}

/** the days of the devices a removal touches */
export async function recordsHit(
  services: Services,
  userId: string,
  { date, device, name }: Removal,
): Promise<DayRecord[]> {
  const range = rangeOf("day", date);
  const days = (await services.usage.days(userId, range)).filter(
    (day) => device === undefined || day.device === device,
  );
  const records = await Promise.all(
    days.map((day) => services.usage.record(userId, date, day.device)),
  );
  return records.filter(
    (record): record is DayRecord =>
      record !== null &&
      (name === undefined || record.items.some((item) => nameKey(item.name) === nameKey(name))),
  );
}

export async function removeUsage(
  services: Services,
  userId: string,
  removal: Removal,
): Promise<number> {
  const hit = await recordsHit(services, userId, removal);
  if (hit.length === 0) throw new ScreenTimeError("SCREENTIME_NOT_FOUND", "nothing on this day");
  const { name } = removal;
  await services.atomically(async ({ usage }) => {
    for (const record of hit) {
      const alone =
        name === undefined ||
        (record.totalMinutes === null &&
          record.items.every((item) => nameKey(item.name) === nameKey(name)));
      if (alone) await usage.remove(userId, record.date, record.device);
      else await usage.removeItem(userId, record.date, record.device, nameKey(name));
    }
  });
  await services.changed(userId);
  return hit.length;
}
