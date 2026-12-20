import type { Level } from "../../shared/kinds.ts";

// whole class names, Tailwind does not see ones put together from pieces
export const LEVEL_TEXT = {
  good: "text-success",
  fair: "text-warn",
  poor: "text-danger",
} as const satisfies Record<Level, string>;

export const LEVEL_SOFT = {
  good: "bg-[color-mix(in_oklab,var(--success)_15%,transparent)] text-success",
  fair: "bg-[color-mix(in_oklab,var(--warn)_15%,transparent)] text-warn",
  poor: "bg-[color-mix(in_oklab,var(--danger)_15%,transparent)] text-danger",
} as const satisfies Record<Level, string>;

/** one hue from deep to light: the phases are steps of one thing, not different things */
export const PHASE_FILL = {
  deep: "bg-chart",
  rem: "bg-[color-mix(in_oklab,var(--chart)_80%,var(--surface-solid))]",
  light: "bg-[color-mix(in_oklab,var(--chart)_60%,var(--surface-solid))]",
  awake: "bg-border-strong",
} as const;

export type Phase = keyof typeof PHASE_FILL;
