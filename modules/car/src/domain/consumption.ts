import { DAY_MS } from "../shared/days.ts";
import type { ConsumptionMode } from "../shared/kinds.ts";

// full tank to full tank: the fuel of every fill after the full one A up to the full one B over the way from A to B

export interface Fill {
  id: string;
  at: Date;
  odometer: number | null;
  volumeMl: number;
  fullTank: boolean;
  missedPrevious: boolean;
  onboardConsumption: number | null;
}

export interface Segment {
  fromId: string;
  toId: string;
  /** fills after `fromId` up to `toId`, their fuel is `volumeMl` */
  fillIds: string[];
  endedAt: Date;
  distanceKm: number;
  volumeMl: number;
  litersPer100: number;
}

export interface Consumption {
  segments: Segment[];
  /** over every sound segment, weighed by distance */
  average: number | null;
  last: number | null;
  onboardAverage: number | null;
}

const byTime = (a: Fill, b: Fill): number =>
  a.at.getTime() - b.at.getTime() || (a.odometer ?? 0) - (b.odometer ?? 0);

export function weighted(segments: readonly Segment[]): number | null {
  const km = segments.reduce((sum, segment) => sum + segment.distanceKm, 0);
  const ml = segments.reduce((sum, segment) => sum + segment.volumeMl, 0);
  return km > 0 ? (ml / 1000 / km) * 100 : null;
}

export function calculateConsumption(fills: readonly Fill[]): Consumption {
  const sorted = fills.toSorted(byTime);
  const segments: Segment[] = [];
  let anchor: Fill | null = null;
  let volumeMl = 0;
  let fillIds: string[] = [];
  let broken = false;

  for (const fill of sorted) {
    if (fill.odometer === null) {
      // its fuel cannot be placed on the way, so the running segment is not to be trusted
      if (anchor) broken = true;
      continue;
    }
    if (!anchor) {
      if (fill.fullTank) anchor = fill;
      continue;
    }
    if (fill.missedPrevious) broken = true;
    volumeMl += fill.volumeMl;
    fillIds.push(fill.id);
    if (!fill.fullTank) continue;

    const distanceKm = fill.odometer - (anchor.odometer ?? 0);
    if (!broken && distanceKm > 0) {
      segments.push({
        fromId: anchor.id,
        toId: fill.id,
        fillIds,
        endedAt: fill.at,
        distanceKm,
        volumeMl,
        litersPer100: (volumeMl / 1000 / distanceKm) * 100,
      });
    }
    anchor = fill;
    volumeMl = 0;
    fillIds = [];
    broken = false;
  }

  const onboard = sorted.flatMap((fill) =>
    fill.onboardConsumption === null ? [] : [fill.onboardConsumption],
  );
  return {
    segments,
    average: weighted(segments),
    last: segments.at(-1)?.litersPer100 ?? null,
    onboardAverage:
      onboard.length > 0 ? onboard.reduce((sum, value) => sum + value, 0) / onboard.length : null,
  };
}

export function averageConsumption(
  summary: Consumption,
  mode: ConsumptionMode,
  now: Date = new Date(),
): number | null {
  switch (mode) {
    case "all":
      return summary.average;
    case "last_fill":
      return summary.last;
    case "last_month":
      return weighted(
        summary.segments.filter(
          (segment) => now.getTime() - segment.endedAt.getTime() <= 30 * DAY_MS,
        ),
      );
    default:
      return mode satisfies never;
  }
}
