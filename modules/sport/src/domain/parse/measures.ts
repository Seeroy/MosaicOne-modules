import type { SetData } from "../../shared/input.ts";
import { MAX_HEART_RATE, MIN_HEART_RATE } from "../../shared/limits.ts";
import type { Scanner } from "./scanner.ts";

// the patterns run over normalized text: lowercase, ё as е, a dot for a decimal comma, `x` for a cross
const END = "(?![а-яa-z])";
const NUMBER = "(\\d+(?:\\.\\d+)?)";
const KM = "(?:км|km|километр[а-я]*)";
const METERS = "(?:метр[а-я]*|м|meters|m)";
const KG = "(?:кг|kg|килограмм[а-я]*)";
const MIN = "(?:минут[а-я]*|мин|minutes|mins|min)";
const SEC = "(?:секунд[а-я]*|сек|seconds|sec|s)";
const HOUR = "(?:часа|часов|час|ч|hours|hour|hrs|hr|h)";
const REPS = "(?:раза|раз|повтор[а-я]*|reps|rep)";
const TIMES = "(?:x|по)";

const re = (source: string): RegExp => new RegExp(source);

// `1 hr 20 min` is a time, not a heart rate
const HEART = re(`(?:пульс|чсс|heart rate|(?<!\\d\\s*)hr)\\s*(?:средний\\s*|avg\\s*)?(\\d{2,3})`);
const EFFORT = re(`(?:rpe|тяжесть|усилие|effort)\\s*(10|[1-9])(?:\\s*(?:из|/)\\s*10)?`);
const SETS_DISTANCE = re(`(\\d+)\\s*${TIMES}\\s*${NUMBER}\\s*(${KM}|${METERS})${END}`);
const SETS_TIME = re(
  `(\\d+)\\s*(?:подход[а-я]*\\s*)?${TIMES}\\s*${NUMBER}\\s*(${MIN}|${SEC})${END}`,
);
const WEIGHT_REPS = re(
  `${NUMBER}\\s*${KG}\\s*(?:x|на|по|for)\\s*(\\d+)(?!\\d)(?:\\s*${REPS})?${END}`,
);
const SETS_REPS = re(
  `(\\d+(?:\\.\\d+)?)\\s*(?:подход[а-я]*\\s*|sets?\\s*(?:of\\s*)?|(?:раза?|times)\\s*(?=(?:по|of)\\s*\\d+(?![\\d.]|\\s*${KG})))?(?:x|по|на|of)\\s*(\\d+)(?![\\d.])(?:\\s*${REPS}${END})?` +
    `(?:\\s*(?:на|с|со|x|@|по|with|at)\\s*${NUMBER}(?![\\d.:])(?!\\s*(?:${KM}|${MIN}|${SEC}|${REPS})${END})(?:\\s*${KG}${END})?` +
    `|\\s+${NUMBER}\\s*${KG}${END})?`,
);
const START = re(`(?<![а-яa-z])(?:в|at)\\s+([01]?\\d|2[0-3]):([0-5]\\d)(?!\\d)`);
const CLOCK = re(`(?<![\\d:])(\\d{1,3}):([0-5]\\d)(?::([0-5]\\d))?(?!\\d)`);
const HOURS = re(`${NUMBER}\\s*${HOUR}${END}`);
const HALF_HOUR = re(`полчаса|half an hour`);
const ONE_HOUR = re(`(?<![а-я])час(?![а-я])`);
const MINUTES = re(`${NUMBER}\\s*${MIN}${END}`);
const SECONDS = re(`(\\d+)\\s*${SEC}${END}`);
const DISTANCE_KM = re(`${NUMBER}\\s*${KM}${END}`);
const DISTANCE_M = re(`(\\d+)\\s*${METERS}${END}`);
const REPS_ONLY = re(`(\\d+)\\s*${REPS}${END}`);
const WEIGHT = re(`(?:(?:на|с|со|@|with|at)\\s*)?${NUMBER}\\s*${KG}${END}`);
const BARE_WEIGHT = re(`(?<![а-яa-z])(?:на|@)\\s*${NUMBER}(?![\\d.:])`);

const isKm = (unit: string): boolean => /^(км|km|кил)/.test(unit);
const isMinutes = (unit: string): boolean => /^(мин|min)/.test(unit);
const number = (text: string | undefined): number => Number(text);
const meters = (value: number, unit: string): number =>
  Math.round(isKm(unit) ? value * 1000 : value);

/** heavier than any count of sets: `80x5` is a weight and its repetitions */
const LOOKS_LIKE_WEIGHT = 20;

export interface Measured {
  sets: SetData[];
  /** a weight said on its own, with no set to carry it */
  weight: number | null;
  /** a time said beside sets that are not measured in it: how long the whole took */
  spare: number;
}

const repeat = (count: number, set: SetData): SetData[] =>
  Array.from({ length: Math.min(count, 50) }, () => ({ ...set }));

function groupedSets(scan: Scanner): SetData[] {
  const sets: SetData[] = [];
  for (const [, count, value, unit = ""] of scan.takeAll(SETS_DISTANCE)) {
    sets.push(...repeat(number(count), { distance: meters(number(value), unit) }));
  }
  for (const [, count, value, unit = ""] of scan.takeAll(SETS_TIME)) {
    const seconds = Math.round(number(value) * (isMinutes(unit) ? 60 : 1));
    sets.push(...repeat(number(count), { seconds }));
  }
  for (const [, weight, reps] of scan.takeAll(WEIGHT_REPS)) {
    sets.push({ reps: number(reps), weight: number(weight) });
  }
  for (const [, first, reps, said, trailing] of scan.takeAll(SETS_REPS)) {
    const weight = said ?? trailing;
    const count = number(first);
    if (weight === undefined && (count > LOOKS_LIKE_WEIGHT || !Number.isInteger(count))) {
      sets.push({ reps: number(reps), weight: count });
    } else {
      sets.push(
        ...repeat(count, {
          reps: number(reps),
          ...(weight !== undefined && { weight: number(weight) }),
        }),
      );
    }
  }
  return sets;
}

/** `18:30`, `1 час 10 минут`, `40 сек` added up */
function secondsOf(scan: Scanner): number {
  let seconds = 0;
  const clock = scan.take(CLOCK);
  if (clock) {
    const [, a, b, c] = clock;
    seconds +=
      c === undefined ? number(a) * 60 + number(b) : number(a) * 3600 + number(b) * 60 + number(c);
  }
  for (const [, value] of scan.takeAll(HOURS)) seconds += number(value) * 3600;
  if (scan.take(HALF_HOUR)) seconds += 1800;
  if (scan.take(ONE_HOUR)) seconds += 3600;
  for (const [, value] of scan.takeAll(MINUTES)) seconds += number(value) * 60;
  for (const [, value] of scan.takeAll(SECONDS)) seconds += number(value);
  return Math.round(seconds);
}

function distanceOf(scan: Scanner): number {
  const km = scan.takeAll(DISTANCE_KM).map(([, value]) => number(value) * 1000);
  const m = scan.takeAll(DISTANCE_M).map(([, value]) => number(value));
  return Math.round([...km, ...m].reduce((sum, value) => sum + value, 0));
}

export const heartRateOf = (scan: Scanner): number | null => {
  const found = scan.take(HEART);
  const rate = found ? number(found[1]) : 0;
  return rate >= MIN_HEART_RATE && rate <= MAX_HEART_RATE ? rate : null;
};

export const effortOf = (scan: Scanner): number | null => {
  const found = scan.take(EFFORT);
  return found ? number(found[1]) : null;
};

export const startOf = (scan: Scanner): string | null => {
  const found = scan.take(START);
  return found ? `${(found[1] ?? "").padStart(2, "0")}:${found[2] ?? ""}` : null;
};

export function measuresOf(scan: Scanner): Measured {
  const sets = groupedSets(scan);
  const seconds = secondsOf(scan);
  const distance = distanceOf(scan);
  const reps = scan.takeAll(REPS_ONLY).map(([, value]) => number(value));
  const kilos = scan.take(WEIGHT) ?? (sets.length > 0 ? scan.take(BARE_WEIGHT) : null);
  const weight = kilos ? number(kilos[1]) : null;
  const single: SetData = {
    ...(distance > 0 && { distance }),
    ...(seconds > 0 && { seconds }),
  };
  // `4x400 м за 1:30` times every piece
  const pieces = sets.length > 0 && sets.every((set) => set.distance && !set.seconds);
  const spare = sets.length > 0 && !pieces ? seconds : 0;
  if (sets.length === 0) {
    if (reps.length > 0) sets.push(...reps.map((value) => ({ reps: value, ...single })));
    else if (distance > 0 || seconds > 0) sets.push(single);
  }
  const finished = sets.map((set) => ({
    ...(weight !== null && { weight }),
    ...set,
    ...(pieces && seconds > 0 && { seconds }),
  }));
  return { sets: finished, weight: sets.length === 0 ? weight : null, spare };
}

const COUNT_BEFORE = /(?<![\d.:])(\d{1,4})(?![\d.:])/;

/** `20 отжиманий`: a lone number beside an exercise counts its repetitions */
export const loneCountOf = (scan: Scanner): number | null => {
  const found = scan.take(COUNT_BEFORE);
  const value = found ? number(found[1]) : 0;
  return value >= 1 && value <= 1000 ? value : null;
};
