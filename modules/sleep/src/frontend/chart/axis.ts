import { sinceNoon } from "../../shared/clock.ts";
import type { NightView } from "../../shared/contract.ts";

/** the hours the strip spans, as minutes since noon */
export interface Axis {
  from: number;
  to: number;
  marks: number[];
}

const HOUR = 60;
const STEP = 120;
// 22:00 to 08:00, the strip never shrinks below an ordinary night
const USUAL_FROM = 600;
const USUAL_TO = 1200;

export interface Placed {
  top: number;
  bottom: number;
}

export const placeOf = (night: NightView): Placed | null => {
  if (night.bedTime === null || night.wakeTime === null) return null;
  const top = sinceNoon(night.bedTime);
  const bottom = sinceNoon(night.wakeTime);
  return { top, bottom: bottom > top ? bottom : bottom + 24 * HOUR };
};

export function axisOf(nights: readonly NightView[]): Axis {
  const placed = nights.flatMap((night) => placeOf(night) ?? []);
  const low = Math.min(USUAL_FROM, ...placed.map((item) => item.top));
  const high = Math.max(USUAL_TO, ...placed.map((item) => item.bottom));
  const from = Math.floor(low / STEP) * STEP;
  const to = Math.ceil(high / STEP) * STEP;
  const step = to - from > 14 * HOUR ? STEP * 2 : STEP;
  return {
    from,
    to,
    marks: Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step),
  };
}

export const percent = (axis: Axis, minutes: number): number =>
  ((minutes - axis.from) / (axis.to - axis.from)) * 100;
