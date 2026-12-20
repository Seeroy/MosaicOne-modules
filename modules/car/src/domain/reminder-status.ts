import { addMonths, DAY_MS, dayOf, daysBetween } from "../shared/days.ts";
import { daysForKm } from "./pace.ts";

export const SOON_KM = 1000;
export const SOON_DAYS = 14;
// never before the last quarter, or a reminder of every 500 km is "soon" the moment it is made
const SOON_SHARE = 0.25;
// what a day is worth when the pace is unknown, only to order reminders
const ASSUMED_KM_PER_DAY = 50;

export interface Interval {
  intervalKm: number | null;
  intervalMonths: number | null;
  lastDoneAt: Date | null;
  lastDoneOdometer: number | null;
  createdAt: Date;
}

/** the day a snoozed reminder speaks again, null once that day is past */
export const activeSnooze = (snoozedUntil: string | null, today: string): string | null =>
  snoozedUntil !== null && snoozedUntil >= today ? snoozedUntil : null;

export type DueState = "ok" | "soon" | "overdue";

export interface DueStatus {
  kmLeft: number | null;
  daysLeft: number | null;
  dueOdometer: number | null;
  dueAt: Date | null;
  /** in how many days the odometer gets there at the present pace */
  kmDays: number | null;
  kmAt: Date | null;
  state: DueState;
}

export function dueStatus(
  item: Interval,
  odometer: number | null,
  timeZone: string,
  pace: number | null,
  now: Date,
): DueStatus {
  const dueOdometer =
    item.intervalKm && item.lastDoneOdometer !== null
      ? item.lastDoneOdometer + item.intervalKm
      : null;
  const kmLeft = dueOdometer !== null && odometer !== null ? dueOdometer - odometer : null;
  const kmDays = kmLeft !== null && kmLeft > 0 ? daysForKm(kmLeft, pace) : null;
  const kmAt = kmDays === null ? null : new Date(now.getTime() + kmDays * DAY_MS);
  const dueAt = item.intervalMonths
    ? addMonths(item.lastDoneAt ?? item.createdAt, item.intervalMonths, timeZone)
    : null;
  const daysLeft = dueAt ? daysBetween(dayOf(now, timeZone), dayOf(dueAt, timeZone)) : null;

  const overdue = (kmLeft !== null && kmLeft <= 0) || (daysLeft !== null && daysLeft <= 0);
  // whoever drives a lot covers more than a thousand kilometres in two weeks, so they hear earlier
  const soonKm = item.intervalKm
    ? Math.min(Math.max(SOON_KM, (pace ?? 0) * SOON_DAYS), item.intervalKm * SOON_SHARE)
    : 0;
  const soonDays = item.intervalMonths
    ? Math.min(SOON_DAYS, item.intervalMonths * 30 * SOON_SHARE)
    : 0;
  const soon = (kmLeft !== null && kmLeft <= soonKm) || (daysLeft !== null && daysLeft <= soonDays);
  const state = overdue ? "overdue" : soon ? "soon" : "ok";
  return { kmLeft, daysLeft, dueOdometer, dueAt, kmDays, kmAt, state };
}

/** how much of the interval has passed, 0..1, by the worse of distance and time */
export function dueProgress(
  item: Interval,
  odometer: number | null,
  dueAt: Date | null,
  now: Date,
): number {
  const shares: number[] = [];
  if (item.intervalKm && item.lastDoneOdometer !== null && odometer !== null) {
    shares.push((odometer - item.lastDoneOdometer) / item.intervalKm);
  }
  if (dueAt) {
    const start = (item.lastDoneAt ?? item.createdAt).getTime();
    if (dueAt.getTime() > start) shares.push((now.getTime() - start) / (dueAt.getTime() - start));
  }
  return shares.length > 0 ? Math.max(0, Math.min(1, Math.max(...shares))) : 0;
}

const soonness = (status: DueStatus): number =>
  Math.min(
    status.kmDays ?? (status.kmLeft === null ? Infinity : status.kmLeft / ASSUMED_KM_PER_DAY),
    status.daysLeft ?? Infinity,
  );

const RANK = { overdue: 0, soon: 1, ok: 2 } as const;

/** the overdue first, then whatever comes sooner */
export const byUrgency = (a: DueStatus, b: DueStatus): number =>
  RANK[a.state] - RANK[b.state] || soonness(a) - soonness(b);
