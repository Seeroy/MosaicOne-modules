import { sinceNoon } from "../shared/clock.ts";
import { shiftDay } from "../shared/days.ts";
import type { Level, ScorePart } from "../shared/kinds.ts";
import { USUAL_DAYS } from "../shared/limits.ts";
import { inBed, type Night } from "./night.ts";
import { median, present } from "./stats.ts";

// the score of a night is the package's own formula, a way to compare nights and not a medical measure

const WEIGHTS = {
  duration: 45,
  regularity: 25,
  deep: 15,
  continuity: 15,
} as const satisfies Record<ScorePart, number>;

const SHORT_GRACE = 30;
const SHORT_ZERO = 240;
const LONG_GRACE = 60;
const LONG_FLOOR = 60;
const STEADY = 20;
const UNSTEADY = 150;
const MIN_EARLIER = 3;
const FULL_DEEP = 0.15;
const NO_DEEP = 0.03;
const FULL_EFFICIENCY = 0.92;
const NO_EFFICIENCY = 0.7;
const FREE_AWAKENINGS = 1;
const PER_AWAKENING = 15;
const AWAKENINGS_FLOOR = 20;
const GOOD = 80;
const FAIR = 60;

export type Part =
  | { key: "duration"; points: number; asleep: number; target: number }
  | { key: "regularity"; points: number; bedOff: number; wakeOff: number; nights: number }
  | { key: "deep"; points: number; share: number }
  | { key: "continuity"; points: number; awake: number | null; awakenings: number | null };

export interface Score {
  score: number;
  level: Level;
  parts: Part[];
  /** parts the night has no figures for, left out of the score */
  missing: ScorePart[];
}

const clamp = (value: number): number => Math.max(0, Math.min(100, value));

/** 100 at `best`, 0 at `worst`, a straight line between, whichever of the two is larger */
const between = (value: number, best: number, worst: number): number =>
  clamp(((value - worst) / (best - worst)) * 100);

const levelOf = (score: number): Level =>
  score >= GOOD ? "good" : score >= FAIR ? "fair" : "poor";

function durationPart(asleep: number, target: number): Part {
  const long = asleep - target - LONG_GRACE;
  const points =
    long > 0
      ? Math.max(LONG_FLOOR, 100 - (long / 180) * 40)
      : between(asleep, target - SHORT_GRACE, target - SHORT_ZERO);
  return { key: "duration", points, asleep, target };
}

/** how far the hours of this night are from the usual ones of the two weeks before it */
function regularityPart(night: Night, earlier: readonly Night[]): Part | null {
  if (night.bedTime === null || night.wakeTime === null) return null;
  const from = shiftDay(night.date, -USUAL_DAYS);
  const timed = earlier.filter(
    (item) =>
      item.date >= from &&
      item.date < night.date &&
      item.bedTime !== null &&
      item.wakeTime !== null,
  );
  if (timed.length < MIN_EARLIER) return null;
  const usual = (pick: (item: Night) => string | null): number =>
    median(present(timed.map(pick)).map(sinceNoon)) ?? 0;
  const bedOff = Math.round(Math.abs(sinceNoon(night.bedTime) - usual((item) => item.bedTime)));
  const wakeOff = Math.round(Math.abs(sinceNoon(night.wakeTime) - usual((item) => item.wakeTime)));
  const points = between((bedOff + wakeOff) / 2, STEADY, UNSTEADY);
  return { key: "regularity", points, bedOff, wakeOff, nights: timed.length };
}

function deepPart(night: Night): Part | null {
  if (night.deepMinutes === null) return null;
  const share = night.deepMinutes / night.asleep;
  return { key: "deep", points: between(share, FULL_DEEP, NO_DEEP), share };
}

function continuityPart(night: Night): Part | null {
  const span = inBed(night);
  const awake =
    night.awakeMinutes ??
    (span !== null && night.asleepMinutes !== null ? Math.max(0, span - night.asleep) : null);
  const { awakenings } = night;
  const found = present([
    awake === null
      ? null
      : between(night.asleep / (night.asleep + awake), FULL_EFFICIENCY, NO_EFFICIENCY),
    awakenings === null
      ? null
      : Math.max(AWAKENINGS_FLOOR, 100 - Math.max(0, awakenings - FREE_AWAKENINGS) * PER_AWAKENING),
  ]);
  if (found.length === 0) return null;
  const points = found.reduce((total, value) => total + value, 0) / found.length;
  return { key: "continuity", points, awake, awakenings };
}

/** `earlier` may hold any nights, only those of the two weeks before count */
export function scoreOf(night: Night, earlier: readonly Night[], target: number): Score {
  const parts = present([
    durationPart(night.asleep, target),
    regularityPart(night, earlier),
    deepPart(night),
    continuityPart(night),
  ]).map((part) => ({ ...part, points: Math.round(part.points) }));
  const weight = parts.reduce((total, part) => total + WEIGHTS[part.key], 0);
  const score = Math.round(
    parts.reduce((total, part) => total + part.points * WEIGHTS[part.key], 0) / weight,
  );
  const missing = (["regularity", "deep", "continuity"] as const).filter(
    (key) => !parts.some((part) => part.key === key),
  );
  return { score, level: levelOf(score), parts, missing };
}

export interface ScoredNight extends Night {
  quality: Score;
}

/** every night scored against the ones before it */
export const scored = (nights: readonly Night[], target: number): ScoredNight[] =>
  nights.map((night) => ({ ...night, quality: scoreOf(night, nights, target) }));
