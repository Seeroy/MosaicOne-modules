const STEPS = [1, 2, 2.5, 4, 5, 10] as const;

/** the first round ceiling at or above the tallest column, so that the middle mark is round too */
export function roundCeiling(largest: number): number {
  if (largest <= 0) return 100;
  const unit = 10 ** Math.floor(Math.log10(largest));
  return (STEPS.find((step) => step * unit >= largest) ?? 10) * unit;
}
