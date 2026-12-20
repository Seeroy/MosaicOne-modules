import { minutesOf } from "../shared/clock.ts";
import type { MealKind } from "../shared/kinds.ts";

/** which meal a thing eaten at this time is, when the owner does not say */
export function kindAt(time: string): MealKind {
  const minutes = minutesOf(time);
  if (minutes >= 240 && minutes < 660) return "breakfast";
  if (minutes >= 660 && minutes < 960) return "lunch";
  if (minutes >= 1020 && minutes < 1320) return "dinner";
  return "snack";
}
