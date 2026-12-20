/** the first round ceiling at or above the tallest column, in minutes */
export const minutesCeiling = (largest: number): number =>
  Math.max(2, Math.ceil(largest / 120)) * 120;
