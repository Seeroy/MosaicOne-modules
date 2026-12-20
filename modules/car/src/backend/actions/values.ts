import { toMinor } from "../../shared/units.ts";

/** a field of a change: left out it stays as it was */
export const given = <Value>(value: Value | undefined, otherwise: Value): Value =>
  value === undefined ? otherwise : value;

/** the same for money */
export const minorOr = (
  value: number | null | undefined,
  otherwise: number | null,
): number | null => (value === undefined ? otherwise : value === null ? null : toMinor(value));

/** names the owner says are told apart without regard to case */
export const same = (a: string, b: string): boolean =>
  a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
