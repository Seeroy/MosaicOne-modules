import type { Measure, Metric } from "../shared/kinds.ts";
import { oneRepMax, volumeOf } from "./measure.ts";
import type { Session } from "./records.ts";

export const METRICS_OF = {
  load: ["e1rm", "weight", "volume"],
  distance: ["speed", "distance", "minutes"],
  reps: ["reps", "totalReps"],
  time: ["minutes"],
} as const satisfies Record<Measure, readonly Metric[]>;

const largest = (values: ReadonlyArray<number | null | undefined>): number | null => {
  const found = values.filter((value): value is number => typeof value === "number" && value > 0);
  return found.length === 0 ? null : Math.max(...found);
};

const sum = (values: ReadonlyArray<number | undefined>): number =>
  values.reduce<number>((total, value) => total + (value ?? 0), 0);

const rounded = (value: number): number | null =>
  value > 0 ? Math.round(value * 100) / 100 : null;

const VALUE = {
  e1rm: ({ sets }) => largest(sets.map(oneRepMax)),
  weight: ({ sets }) => largest(sets.map((set) => set.weight)),
  volume: ({ sets }) => rounded(volumeOf(sets)),
  reps: ({ sets }) => largest(sets.map((set) => set.reps)),
  totalReps: ({ sets }) => rounded(sum(sets.map((set) => set.reps))),
  // kilometres an hour of the timed distance, which rises as the pace gets better
  speed: ({ sets }) => {
    const timed = sets.filter((set) => set.distance && set.seconds);
    const seconds = sum(timed.map((set) => set.seconds));
    return seconds === 0 ? null : rounded((sum(timed.map((set) => set.distance)) / seconds) * 3.6);
  },
  distance: ({ sets }) => rounded(sum(sets.map((set) => set.distance)) / 1000),
  minutes: ({ sets }) => rounded(sum(sets.map((set) => set.seconds)) / 60),
} satisfies Record<Metric, (session: Session) => number | null>;

export interface Point {
  date: string;
  workoutId: string;
  value: number;
}

/** one point a session, sessions that do not tell the metric are left out */
export const seriesOf = (sessions: readonly Session[], metric: Metric): Point[] =>
  sessions.flatMap((session) => {
    const value = VALUE[metric](session);
    return value === null ? [] : [{ date: session.date, workoutId: session.workoutId, value }];
  });
