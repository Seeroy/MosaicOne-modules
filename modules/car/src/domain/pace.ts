import { DAY_MS } from "../shared/days.ts";
import type { PaceWindow } from "../shared/kinds.ts";

// how many kilometres a day the car goes and what a day costs, over a sliding window

// on a stretch of a day or two one trip out of town turns into hundreds of kilometres a day
const MIN_SPAN_DAYS = 3;

export const PACE_WINDOW_DAYS: Record<PaceWindow, number | null> = {
  month: 30,
  quarter: 90,
  year: 365,
  all: null,
};

export interface Reading {
  at: Date;
  odometer: number;
}

export interface Spending {
  at: Date;
  cost: number;
  fuel: boolean;
}

export interface TankFill {
  at: Date;
  volumeMl: number;
  odometer: number | null;
  fullTank: boolean;
}

export interface FuelLevel {
  /** the last full tank, the count starts there */
  since: Date;
  liters: number;
  tankLiters: number;
  remainingKm: number;
  fullKm: number;
  days: number | null;
  /** what is left of a full tank, 0..1 */
  share: number;
}

export type FuelIssue = "no_full_fill" | "no_tank" | "no_consumption";

export const windowStart = (window: PaceWindow, now: Date): Date | null => {
  const days = PACE_WINDOW_DAYS[window];
  return days === null ? null : new Date(now.getTime() - days * DAY_MS);
};

// a typo that turns the odometer back must not make the pace negative
function forwardOnly(readings: readonly Reading[]): Reading[] {
  const result: Reading[] = [];
  for (const reading of readings.toSorted(
    (a, b) => a.at.getTime() - b.at.getTime() || a.odometer - b.odometer,
  )) {
    const last = result.at(-1);
    if (!last || reading.odometer >= last.odometer) result.push(reading);
  }
  return result;
}

/** a reading before the window gives a point on its edge, the distance split by time */
export function kmPerDay(readings: readonly Reading[], from: Date | null): number | null {
  const clean = forwardOnly(readings);
  const inside = from ? clean.filter((reading) => reading.at >= from) : clean;
  const end = inside.at(-1);
  let start = inside[0];
  if (!end || !start) return null;
  const before = from ? clean.findLast((reading) => reading.at < from) : undefined;
  if (from && before) {
    const share =
      (from.getTime() - before.at.getTime()) / (start.at.getTime() - before.at.getTime());
    start = { at: from, odometer: before.odometer + (start.odometer - before.odometer) * share };
  }
  const days = (end.at.getTime() - start.at.getTime()) / DAY_MS;
  if (days < MIN_SPAN_DAYS) return null;
  return Math.max(0, end.odometer - start.odometer) / days;
}

export const daysForKm = (km: number, pace: number | null): number | null =>
  pace === null || pace <= 0 ? null : Math.max(0, Math.round(km / pace));

export interface Pace {
  since: Date | null;
  kmPerDay: number | null;
  /** minor units */
  costPerDay: number | null;
  fuelCostPerDay: number | null;
}

export interface PaceInput {
  readings: readonly Reading[];
  costs: readonly Spending[];
  /** the first record: a history shorter than the window starts there */
  firstAt: Date | null;
}

const spent = (items: readonly Spending[]): number =>
  items.reduce((all, item) => all + item.cost, 0);

export function periodPace(input: PaceInput, from: Date | null, to: Date): Pace {
  const distance = kmPerDay(
    input.readings.filter((reading) => reading.at <= to),
    from,
  );
  // spending is spread over calendar days: a car also stands on days with nothing recorded
  const since = input.firstAt && (!from || input.firstAt > from) ? input.firstAt : from;
  const days = since ? (to.getTime() - since.getTime()) / DAY_MS : 0;
  if (days < MIN_SPAN_DAYS) {
    return { since, kmPerDay: distance, costPerDay: null, fuelCostPerDay: null };
  }
  const inside = input.costs.filter((item) => (!from || item.at >= from) && item.at <= to);
  return {
    since,
    kmPerDay: distance,
    costPerDay: Math.round(spent(inside) / days),
    fuelCostPerDay: Math.round(spent(inside.filter((item) => item.fuel)) / days),
  };
}

export interface LevelInput {
  /** every fill, oldest first */
  fills: readonly TankFill[];
  tankLiters: number | null;
  litersPer100: number | null;
  currentOdometer: number | null;
}

const clamp = (value: number, max: number): number => Math.max(0, Math.min(max, value));

// after the last full tank it is full, top-ups add up to the tank, every kilometre burns by the consumption
export function fuelLevel(
  input: LevelInput,
  pace: number | null,
): FuelLevel | { issue: FuelIssue } {
  const index = input.fills.findLastIndex((fill) => fill.fullTank);
  const full = input.fills[index];
  if (!full) return { issue: "no_full_fill" };
  const tank = input.tankLiters;
  if (!tank) return { issue: "no_tank" };
  const per100 = input.litersPer100;
  if (!per100) return { issue: "no_consumption" };
  const burn = (from: number | null, to: number | null): number =>
    from !== null && to !== null ? (Math.max(0, to - from) * per100) / 100 : 0;

  let liters = tank;
  let odometer = full.odometer;
  for (const fill of input.fills.slice(index + 1)) {
    liters = clamp(
      clamp(liters - burn(odometer, fill.odometer), tank) + fill.volumeMl / 1000,
      tank,
    );
    if (fill.odometer !== null) odometer = fill.odometer;
  }
  liters = clamp(liters - burn(odometer, input.currentOdometer), tank);
  const remainingKm = Math.round((liters / per100) * 100);
  return {
    since: full.at,
    liters: Math.round(liters * 10) / 10,
    tankLiters: tank,
    remainingKm,
    fullKm: Math.round((tank / per100) * 100),
    days: daysForKm(remainingKm, pace),
    share: liters / tank,
  };
}
