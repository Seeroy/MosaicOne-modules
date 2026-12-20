import { Coffee, Cookie, ForkKnife, type Icon, Moon } from "@phosphor-icons/react";
import type { MealKind } from "../../shared/kinds.ts";

export const MEAL_ICONS = {
  breakfast: Coffee,
  lunch: ForkKnife,
  dinner: Moon,
  snack: Cookie,
} as const satisfies Record<MealKind, Icon>;

// one hue in steps, the names beside the steps tell which is which
export const MEAL_FILL = {
  breakfast: "bg-chart",
  lunch: "bg-[color-mix(in_oklab,var(--chart)_78%,var(--surface-solid))]",
  snack: "bg-[color-mix(in_oklab,var(--chart)_58%,var(--surface-solid))]",
  dinner: "bg-[color-mix(in_oklab,var(--chart)_40%,var(--surface-solid))]",
} as const satisfies Record<MealKind, string>;

/** the order of the day, in which meals are listed and the bar is filled */
export const DAY_ORDER = ["breakfast", "lunch", "snack", "dinner"] as const satisfies MealKind[];
