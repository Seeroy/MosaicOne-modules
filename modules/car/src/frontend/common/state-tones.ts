import type { TileTone } from "@mosaic/ui/components/icon-tile";
import type { ReminderView } from "../../shared/contract.ts";

export interface Tone {
  tile: TileTone;
  text: string;
  fill: string;
  stroke: string;
}

const TONES = {
  danger: { tile: "danger", text: "text-danger", fill: "bg-danger", stroke: "stroke-danger" },
  warn: { tile: "warn", text: "text-warn", fill: "bg-warn", stroke: "stroke-warn" },
  accent: {
    tile: "accent",
    text: "text-accent-text",
    fill: "bg-primary",
    stroke: "stroke-primary",
  },
  ok: { tile: "success", text: "text-success", fill: "bg-success", stroke: "stroke-success" },
} as const satisfies Record<string, Tone>;

const HALF = 0.5;

/** overdue and soon say so, past the middle of the interval the accent, else all is well */
export const reminderTone = ({
  state,
  progress,
}: Pick<ReminderView, "state" | "progress">): Tone => {
  if (state === "overdue") return TONES.danger;
  if (state === "soon") return TONES.warn;
  return progress >= HALF ? TONES.accent : TONES.ok;
};
