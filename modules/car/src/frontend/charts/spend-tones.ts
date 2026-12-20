import type { SpendGroup } from "../../domain/spend.ts";

// whole class names, so that Tailwind finds them; the order of the groups keeps neighbours apart
export const SPEND_TONES: Record<SpendGroup, { fill: string; stroke: string }> = {
  fuel: { fill: "bg-series-1", stroke: "stroke-series-1" },
  repair: { fill: "bg-series-2", stroke: "stroke-series-2" },
  tires: { fill: "bg-series-3", stroke: "stroke-series-3" },
  insurance: { fill: "bg-series-4", stroke: "stroke-series-4" },
  other: { fill: "bg-series-5", stroke: "stroke-series-5" },
};
