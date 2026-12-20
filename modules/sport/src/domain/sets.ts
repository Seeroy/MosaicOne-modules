import type { SetData, SetInput } from "../shared/input.ts";
import { MAX_SETS } from "../shared/limits.ts";

/** `count` is a shorthand of the input, the journal keeps every set */
export const expandSets = (sets: readonly SetInput[]): SetData[] =>
  sets
    .flatMap(({ count = 1, ...set }) => Array.from({ length: count }, (): SetData => ({ ...set })))
    .slice(0, MAX_SETS);

const sameSet = (a: SetData, b: SetData): boolean =>
  a.reps === b.reps &&
  a.weight === b.weight &&
  a.distance === b.distance &&
  a.seconds === b.seconds &&
  a.hr === b.hr;

/** neighbouring identical sets folded back, `5x5` instead of five lines */
export function groupSets(sets: readonly SetData[]): Array<{ count: number; set: SetData }> {
  const groups: Array<{ count: number; set: SetData }> = [];
  for (const set of sets) {
    const last = groups.at(-1);
    if (last && sameSet(last.set, set)) last.count += 1;
    else groups.push({ count: 1, set });
  }
  return groups;
}
