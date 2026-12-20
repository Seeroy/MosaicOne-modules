import {
  Barbell,
  Gauge,
  ListNumbers,
  Path,
  Repeat,
  Stack,
  Timer,
  Trophy,
} from "@phosphor-icons/react";
import type { Metric } from "../../shared/kinds.ts";

export const METRIC_ICON = {
  e1rm: Trophy,
  weight: Barbell,
  volume: Stack,
  reps: Repeat,
  totalReps: ListNumbers,
  speed: Gauge,
  distance: Path,
  minutes: Timer,
} as const satisfies Record<Metric, unknown>;
