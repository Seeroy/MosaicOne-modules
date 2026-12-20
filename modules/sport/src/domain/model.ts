import type { ExerciseKind, WorkoutKind, WorkoutStatus } from "../shared/kinds.ts";
import type { ProgramDay, SetData } from "../shared/input.ts";

export interface Exercise {
  id: string;
  name: string;
  kind: ExerciseKind;
  aliases: string[];
}

export interface Entry {
  exerciseId: string;
  name: string;
  kind: ExerciseKind;
  sets: SetData[];
  note: string;
}

export interface Workout {
  id: string;
  /** `YYYY-MM-DD` on the owner's calendar */
  date: string;
  time: string | null;
  title: string;
  kind: WorkoutKind;
  status: WorkoutStatus;
  minutes: number | null;
  effort: number | null;
  avgHr: number | null;
  maxHr: number | null;
  note: string;
  programId: string | null;
  programDay: string | null;
  /** `owner` or the id of the package that added it */
  source: string;
  sourceKey: string | null;
  entries: Entry[];
}

export interface Program {
  id: string;
  name: string;
  note: string;
  active: boolean;
  days: ProgramDay[];
}
