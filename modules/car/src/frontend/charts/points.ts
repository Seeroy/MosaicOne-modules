export interface Point {
  x: number;
  y: number;
}

/** places values in a box of 100 by 100, with a little air above and below */
export function pointsOf(values: readonly number[], also: readonly number[] = []): Point[] {
  const all = [...values, ...also];
  const low = Math.min(...all);
  const span = Math.max(...all) - low || 1;
  return values.map((value, index) => ({
    x: values.length === 1 ? 50 : (index / (values.length - 1)) * 100,
    y: 90 - ((value - low) / span) * 80,
  }));
}

export const pathOf = (points: readonly Point[]): string =>
  points.map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x} ${y}`).join(" ");
