import { sinceNoon } from "../shared/clock.ts";
import { shiftDay, weekdayOf } from "../shared/days.ts";
import { type Factor, FACTORS, type Outside, type Verdict } from "../shared/kinds.ts";
import { MIN_GROUP } from "../shared/limits.ts";
import { type BusyEvent, endedLate, startedEarly, wasBusy } from "./day-facts.ts";
import type { ScoredNight } from "./score.ts";
import { mean, present, rounded } from "./stats.ts";

const ASLEEP_MATTERS = 20;
const SCORE_MATTERS = 5;
const BED_MATTERS = 20;
const LATE_WORKOUT = "19:30";
const LATE_BED = "00:30";
const EXAMPLES = 4;

export interface TrainingDay {
  trained: boolean;
  hard: boolean;
  /** the latest start of a workout that has a time */
  latest: string | null;
}

export interface Facts {
  /** null when the package of sport did not answer */
  training: ReadonlyMap<string, TrainingDay> | null;
  /** null when the calendar could not be read */
  events: readonly BusyEvent[] | null;
}

/** the averages of one side of a comparison */
export interface Side {
  nights: number;
  asleep: number;
  score: number;
  /** minutes since noon */
  bed: number | null;
  feeling: number | null;
}

export interface Finding {
  factor: Factor;
  with: Side;
  without: Side;
  verdict: Verdict;
  /** the latest nights with the factor, to look at */
  examples: Array<{ id: string; date: string }>;
}

export interface Waiting {
  factor: Factor;
  with: number;
  without: number;
}

export interface Patterns {
  findings: Finding[];
  waiting: Waiting[];
  unavailable: Outside[];
}

const SOURCE = {
  workout: "sport",
  hardWorkout: "sport",
  lateWorkout: "sport",
  lateEvent: "calendar",
  busyDay: "calendar",
  earlyStart: "calendar",
  weekend: null,
  lateBed: null,
} as const satisfies Record<Factor, Outside | null>;

/** whether a night had the factor, null when it cannot be told */
function holds(factor: Factor, night: ScoredNight, facts: Facts): boolean | null {
  // what happened on the day before the morning is what came before this night
  const eve = shiftDay(night.date, -1);
  const { training, events } = facts;
  switch (factor) {
    case "workout":
      return training && (training.get(eve)?.trained ?? false);
    case "hardWorkout":
      return training && (training.get(eve)?.hard ?? false);
    case "lateWorkout":
      return training && (training.get(eve)?.latest ?? "") >= LATE_WORKOUT;
    case "lateEvent":
      return events && endedLate(events, eve);
    case "busyDay":
      return events && wasBusy(events, eve);
    case "earlyStart":
      return events && startedEarly(events, night.date);
    case "weekend":
      return weekdayOf(night.date) >= 5;
    case "lateBed":
      return night.bedTime === null ? null : sinceNoon(night.bedTime) >= sinceNoon(LATE_BED);
    default:
      return factor satisfies never;
  }
}

function sideOf(nights: readonly ScoredNight[]): Side {
  const feeling = mean(present(nights.map((night) => night.feeling)));
  return {
    nights: nights.length,
    asleep: Math.round(mean(nights.map((night) => night.asleep)) ?? 0),
    score: Math.round(mean(nights.map((night) => night.quality.score)) ?? 0),
    bed: rounded(mean(present(nights.map((night) => night.bedTime)).map(sinceNoon))),
    feeling: feeling === null ? null : Math.round(feeling * 10) / 10,
  };
}

function verdictOf(factor: Factor, yes: Side, no: Side): Verdict {
  const asleep = yes.asleep - no.asleep;
  if (Math.abs(asleep) >= ASLEEP_MATTERS) return asleep < 0 ? "shorter" : "longer";
  const score = yes.score - no.score;
  if (Math.abs(score) >= SCORE_MATTERS) return score < 0 ? "worse" : "better";
  // late nights go to bed later by definition, that is not a finding
  if (factor !== "lateBed" && yes.bed !== null && no.bed !== null) {
    const bed = yes.bed - no.bed;
    if (Math.abs(bed) >= BED_MATTERS) return bed > 0 ? "laterBed" : "earlierBed";
  }
  return "same";
}

const weight = ({ with: yes, without: no, verdict }: Finding): number =>
  verdict === "same" ? 0 : Math.abs(yes.asleep - no.asleep) + 2 * Math.abs(yes.score - no.score);

/** compares the nights with each factor against the ones without it; a coincidence, never a cause */
export function findPatterns(nights: readonly ScoredNight[], facts: Facts): Patterns {
  const findings: Finding[] = [];
  const waiting: Waiting[] = [];
  const unavailable = new Set<Outside>();
  for (const factor of FACTORS) {
    const source = SOURCE[factor];
    if ((source === "sport" && !facts.training) || (source === "calendar" && !facts.events)) {
      unavailable.add(source);
      continue;
    }
    const yes: ScoredNight[] = [];
    const no: ScoredNight[] = [];
    for (const night of nights) {
      const found = holds(factor, night, facts);
      if (found !== null) (found ? yes : no).push(night);
    }
    if (yes.length < MIN_GROUP || no.length < MIN_GROUP) {
      waiting.push({ factor, with: yes.length, without: no.length });
      continue;
    }
    const sides = { with: sideOf(yes), without: sideOf(no) };
    findings.push({
      factor,
      ...sides,
      verdict: verdictOf(factor, sides.with, sides.without),
      examples: yes
        .toSorted((left, right) => right.date.localeCompare(left.date))
        .slice(0, EXAMPLES)
        .map(({ id, date }) => ({ id, date })),
    });
  }
  return {
    findings: findings.toSorted((left, right) => weight(right) - weight(left)),
    waiting,
    unavailable: [...unavailable],
  };
}
