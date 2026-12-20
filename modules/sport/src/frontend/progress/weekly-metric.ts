import { Barbell, Fire, ListChecks, Path, Timer } from "@phosphor-icons/react";
import type { TotalsView } from "../../shared/contract.ts";

/** What the weeks can be compared by; `scale` turns the stored figure into the shown one */
export const WEEKLY = {
  load: { icon: Fire, scale: 1 },
  workouts: { icon: ListChecks, scale: 1 },
  minutes: { icon: Timer, scale: 1 },
  tonnage: { icon: Barbell, scale: 0.001 },
  distance: { icon: Path, scale: 0.001 },
} as const satisfies Record<keyof TotalsView, unknown>;

export const WEEKLY_METRICS = ["load", "workouts", "minutes", "tonnage", "distance"] as const;
export type WeeklyMetric = (typeof WEEKLY_METRICS)[number];
