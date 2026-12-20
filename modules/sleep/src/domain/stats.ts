export const mean = (values: readonly number[]): number | null =>
  values.length === 0 ? null : values.reduce((total, value) => total + value, 0) / values.length;

export const rounded = (value: number | null): number | null =>
  value === null ? null : Math.round(value);

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = values.toSorted((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const high = sorted[middle] ?? 0;
  return sorted.length % 2 === 1 ? high : ((sorted[middle - 1] ?? high) + high) / 2;
}

export const present = <Value>(values: ReadonlyArray<Value | null>): Value[] =>
  values.flatMap((value) => (value === null ? [] : [value]));
