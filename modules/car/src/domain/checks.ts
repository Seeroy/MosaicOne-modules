import type { EntryType } from "../shared/kinds.ts";

// what is worth a second look before a record is saved

export const SIMILAR_WINDOW_MS = 36 * 3_600_000;
const BIG_JUMP_KM = 20_000;
// a tank holds a little more than the brochure says
const TANK_SLACK = 1.15;

export interface Candidate {
  id: string;
  type: EntryType;
  at: Date;
  odometer: number | null;
  cost: number | null;
}

export interface Draft {
  /** the record being changed, never its own twin */
  id?: string | undefined;
  type: EntryType;
  at: Date;
  odometer: number | null;
  cost: number | null;
}

/** the same type close in time with the same odometer or the same sum */
export function findSimilar<Item extends Candidate>(
  draft: Draft,
  saved: readonly Item[],
): Item | undefined {
  if (draft.odometer === null && draft.cost === null) return undefined;
  return saved.find(
    (item) =>
      item.id !== draft.id &&
      item.type === draft.type &&
      Math.abs(item.at.getTime() - draft.at.getTime()) <= SIMILAR_WINDOW_MS &&
      ((draft.odometer !== null && item.odometer === draft.odometer) ||
        (draft.cost !== null && item.cost === draft.cost)),
  );
}

export type Warning =
  | { code: "tank_overflow"; tank: number }
  | { code: "odometer_below"; km: number }
  | { code: "odometer_jump" }
  | { code: "odometer_above"; km: number };

export interface Around {
  /** the last odometer before the moment of the record */
  previous: number | null;
  /** the first one after it, which matters for a record of the past */
  next: number | null;
  tankLiters: number | null;
}

export function warningsFor(
  record: { odometer: number | null; liters?: number | undefined },
  around: Around,
): Warning[] {
  const warnings: Warning[] = [];
  const { previous, next, tankLiters } = around;
  if (record.liters && tankLiters && record.liters > tankLiters * TANK_SLACK) {
    warnings.push({ code: "tank_overflow", tank: tankLiters });
  }
  if (record.odometer === null) return warnings;
  if (previous !== null && record.odometer < previous) {
    warnings.push({ code: "odometer_below", km: previous });
  } else if (previous !== null && record.odometer - previous > BIG_JUMP_KM) {
    warnings.push({ code: "odometer_jump" });
  }
  if (next !== null && record.odometer > next) warnings.push({ code: "odometer_above", km: next });
  return warnings;
}
