import type { Advice, Pick } from "../shared/advice.ts";
import type { ProductView, Target, Totals, Training } from "../shared/contract.ts";
import { minutesOf, timeOfMinutes } from "../shared/clock.ts";
import type { MealKind } from "../shared/kinds.ts";
import { portionOf } from "./nutrition.ts";

/** a busy stretch of the day on the owner's wall clock, as minutes since midnight */
export interface Busy {
  start: number;
  end: number;
}

export interface Today {
  time: string;
  totals: Totals;
  target: Target;
  water: number;
  /** the kinds of meals already written */
  eaten: ReadonlySet<MealKind>;
  training: Training | null;
  busy: readonly Busy[];
  /** products of the owner worth offering, favourites first */
  shelf: readonly ProductView[];
}

const WINDOWS = [
  { meal: "lunch", from: 720, to: 900 },
  { meal: "dinner", from: 1080, to: 1260 },
] as const;

const MEAL_MINUTES = 30;
const LATE = 1320;
const EVENING = 1200;
const AFTERNOON = 840;
const BEFORE_WORKOUT = 90;
const OVER = 1.05;
const WORTH_SPLITTING = 150;
const PROTEIN_GAP = 25;
const MOST = 4;

/** the first stretch of the window long enough to eat in, null when meetings cover it */
export function freeIn(busy: readonly Busy[], from: number, to: number): number | null {
  let at = from;
  for (const block of busy.toSorted((one, other) => one.start - other.start)) {
    if (block.end <= at) continue;
    if (block.start - at >= MEAL_MINUTES) break;
    at = block.end;
  }
  return to - at >= MEAL_MINUTES ? at : null;
}

function busyMeal({ time, eaten, busy }: Today): Advice[] {
  const now = minutesOf(time);
  for (const { meal, from, to } of WINDOWS) {
    if (eaten.has(meal) || now >= to) continue;
    const start = Math.max(from, now);
    if (to - start < MEAL_MINUTES || freeIn(busy, start, to) !== null) continue;
    const covering = busy.filter((block) => block.end > start && block.start < to);
    return [
      {
        code: "busyMeal",
        meal,
        from: timeOfMinutes(Math.min(...covering.map((block) => block.start))),
        to: timeOfMinutes(Math.min(1439, Math.max(...covering.map((block) => block.end)))),
      },
    ];
  }
  return [];
}

function workout({ time, training, target }: Today): Advice[] {
  if (!training) return [];
  if (training.level !== "rest") {
    return target.bonus > 0 ? [{ code: "afterWorkout", kcal: target.bonus }] : [];
  }
  const start = training.plannedStart;
  if (!training.planned) return [];
  if (start === null) return [{ code: "workoutAdds" }];
  if (minutesOf(time) >= minutesOf(start)) return [];
  const eatBy = Math.max(0, minutesOf(start) - BEFORE_WORKOUT);
  return [{ code: "beforeWorkout", start, eatBy: timeOfMinutes(eatBy) }];
}

/** up to three own products rich in protein whose usual portion fits what is left */
function proteinPicks(shelf: readonly ProductView[], room: number | null): Pick[] {
  return shelf
    .flatMap((product) => {
      const grams = product.portionGrams ?? 100;
      const portion = portionOf(product, grams);
      // at least a quarter of the energy from protein, otherwise it is not a way to add protein
      if (portion.protein === null || portion.protein < 8) return [];
      if (portion.protein * 4 < portion.kcal * 0.25) return [];
      if (room !== null && portion.kcal > room) return [];
      return [{ name: product.name, grams, kcal: portion.kcal, protein: portion.protein }];
    })
    .slice(0, 3);
}

function energy({ time, totals, target, eaten }: Today): Advice[] {
  const now = minutesOf(time);
  if (target.kcal === null) return [{ code: "noGoal" }];
  const left = target.kcal - totals.kcal;
  if (totals.kcal > target.kcal * OVER) return [{ code: "over", kcal: -left }];
  if (eaten.size === 0) return now >= AFTERNOON - 120 ? [{ code: "nothingYet" }] : [];
  if (now >= EVENING && totals.kcal < target.kcal * 0.6) {
    return [{ code: "lowSoFar", percent: Math.round((totals.kcal / target.kcal) * 100) }];
  }
  if (left < WORTH_SPLITTING || now >= LATE) return [];
  const meals = WINDOWS.filter(({ meal, to }) => now < to && !eaten.has(meal)).map(
    ({ meal }) => meal,
  );
  return [
    {
      code: "left",
      kcal: Math.round(left),
      meals,
      each: Math.round(left / Math.max(1, meals.length) / 10) * 10,
    },
  ];
}

function protein({ time, totals, target, eaten, shelf }: Today): Advice[] {
  const now = minutesOf(time);
  if (target.protein === null || eaten.size === 0 || now < AFTERNOON || now >= LATE) return [];
  const grams = Math.round(target.protein - totals.protein);
  if (grams < PROTEIN_GAP) return [];
  const room = target.kcal === null ? null : target.kcal - totals.kcal;
  if (room !== null && room <= 0) return [];
  return [{ code: "protein", grams, picks: proteinPicks(shelf, room) }];
}

function water({ time, target, water: drunk }: Today): Advice[] {
  const now = minutesOf(time);
  if (target.water === null || now < AFTERNOON + 60 || drunk >= target.water / 2) return [];
  return [{ code: "water", ml: target.water - drunk }];
}

/** what is worth saying about today, counted by code alone, the most pressing first */
export function adviceFor(today: Today): Advice[] {
  return [
    ...busyMeal(today),
    ...energy(today),
    ...workout(today),
    ...protein(today),
    ...water(today),
  ].slice(0, MOST);
}
