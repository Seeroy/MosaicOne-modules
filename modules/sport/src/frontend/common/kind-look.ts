import {
  Barbell,
  Heartbeat,
  type Icon,
  PersonSimpleBike,
  PersonSimpleRun,
  PersonSimpleSwim,
  PersonSimpleTaiChi,
  PersonSimpleWalk,
  Pulse,
  SoccerBall,
  Stack,
} from "@phosphor-icons/react";
import type { WorkoutKind } from "../../shared/kinds.ts";

export const KIND_ICON = {
  strength: Barbell,
  run: PersonSimpleRun,
  bike: PersonSimpleBike,
  swim: PersonSimpleSwim,
  walk: PersonSimpleWalk,
  yoga: PersonSimpleTaiChi,
  cardio: Heartbeat,
  game: SoccerBall,
  mixed: Stack,
  other: Pulse,
} as const satisfies Record<WorkoutKind, Icon>;
