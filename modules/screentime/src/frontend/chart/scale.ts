const STEPS = [30, 60, 120, 180, 240, 360, 480, 600, 720, 960, 1200, 1440, 2880];

/** the first round ceiling at or above the tallest column, in minutes */
export const ceilingOf = (largest: number): number =>
  STEPS.find((step) => step >= largest) ?? Math.ceil(largest / 1440) * 1440;
