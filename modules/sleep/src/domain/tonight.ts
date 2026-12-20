import { fromNoon, sinceNoon } from "../shared/clock.ts";
import { shiftDay } from "../shared/days.ts";
import type { WakeFrom } from "../shared/kinds.ts";
import { USUAL_DAYS } from "../shared/limits.ts";
import type { Night } from "./night.ts";
import { mean, median, present } from "./stats.ts";

const DEFAULT_WAKE = "07:30";
const MIN_USUAL = 3;
const DEBT_NIGHTS = 3;
const DEBT = 45;
const EXTRA = 30;
const MAX_EXTRA = 60;
const WIND_DOWN = 30;
const SHORT_NIGHT = 360;
const STREAK_WINDOW = 7;
const STREAK = 5;

export interface TonightInput {
  /** the evening being planned */
  today: string;
  targetMinutes: number;
  /** minutes it takes to fall asleep */
  latency: number;
  /** minutes from getting up to the first thing of the morning */
  prep: number;
  wakeSetting: string | null;
  nights: readonly Night[];
  /** the first busy thing of tomorrow morning */
  morning: { title: string; time: string } | null;
  /** the busy thing of this evening that ends last */
  evening: { title: string; until: string } | null;
  tasks: { count: number; minutes: number } | null;
  hardToday: boolean;
  workoutTomorrow: { start: string | null } | null;
}

export type Reason =
  | { kind: "event"; title: string; time: string }
  | { kind: "debt"; average: number; nights: number }
  | { kind: "load" }
  | { kind: "busyEvening"; title: string; until: string; sleep: number }
  | { kind: "workoutTomorrow"; start: string | null }
  | { kind: "easier" }
  | { kind: "tasks"; count: number; minutes: number };

export interface Tonight {
  date: string;
  /** the morning the advice is about */
  wakeDate: string;
  wakeTime: string;
  wakeFrom: WakeFrom;
  bedTime: string;
  /** sleep that going to bed on time leaves room for */
  sleepMinutes: number;
  reasons: Reason[];
  /** something tomorrow morning makes the owner get up earlier than usual */
  early: boolean;
  /** most nights of the last week were very short */
  shortStreak: boolean;
}

const recent = (nights: readonly Night[], today: string, days: number): Night[] =>
  nights.filter((night) => night.date > shiftDay(today, -days) && night.date <= today);

function usualWake(input: TonightInput): { time: string; from: WakeFrom } {
  if (input.wakeSetting !== null) return { time: input.wakeSetting, from: "setting" };
  const times = present(recent(input.nights, input.today, USUAL_DAYS).map((item) => item.wakeTime));
  const found = times.length >= MIN_USUAL ? median(times.map(sinceNoon)) : null;
  return found === null
    ? { time: DEFAULT_WAKE, from: "default" }
    : { time: fromNoon(found), from: "usual" };
}

/** when to go to bed tonight, counted by code from the morning backwards */
export function planTonight(input: TonightInput): Tonight {
  const reasons: Reason[] = [];
  const usual = usualWake(input);
  let wake = sinceNoon(usual.time);
  let wakeFrom = usual.from;
  let early = false;
  if (input.morning) {
    const needed = sinceNoon(input.morning.time) - input.prep;
    if (needed < wake) {
      wake = needed;
      wakeFrom = "event";
      early = true;
      reasons.push({ kind: "event", title: input.morning.title, time: input.morning.time });
    }
  }

  let extra = 0;
  const lately = recent(input.nights, input.today, DEBT_NIGHTS);
  const average = mean(lately.map((night) => night.asleep));
  if (lately.length >= 2 && average !== null && average < input.targetMinutes - DEBT) {
    extra += EXTRA;
    reasons.push({ kind: "debt", average: Math.round(average), nights: lately.length });
  }
  if (input.hardToday) {
    extra += EXTRA;
    reasons.push({ kind: "load" });
  }
  extra = Math.min(extra, MAX_EXTRA);

  const bed = wake - input.targetMinutes - extra - input.latency;
  if (input.evening) {
    const free = sinceNoon(input.evening.until) + WIND_DOWN;
    if (free > bed) {
      const sleep = Math.max(0, wake - free - input.latency);
      const { title, until } = input.evening;
      reasons.push({ kind: "busyEvening", title, until, sleep });
    }
  }
  if (input.workoutTomorrow) {
    reasons.push({ kind: "workoutTomorrow", start: input.workoutTomorrow.start });
    const last = input.nights.find((night) => night.date === input.today);
    if (last && last.asleep < SHORT_NIGHT) reasons.push({ kind: "easier" });
  }
  if (input.tasks && input.tasks.count > 0) reasons.push({ kind: "tasks", ...input.tasks });

  const week = recent(input.nights, input.today, STREAK_WINDOW);
  return {
    date: input.today,
    wakeDate: shiftDay(input.today, 1),
    wakeTime: fromNoon(wake),
    wakeFrom,
    bedTime: fromNoon(bed),
    sleepMinutes: input.targetMinutes + extra,
    reasons,
    early,
    shortStreak: week.filter((night) => night.asleep < SHORT_NIGHT).length >= STREAK,
  };
}
