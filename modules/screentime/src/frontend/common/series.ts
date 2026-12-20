import { useT } from "@mosaic/sdk/frontend";
import type { CategoryView } from "../../shared/contract.ts";
import { type Color, UNLISTED, UNSORTED } from "../../shared/kinds.ts";

// whole class names, Tailwind does not see ones put together from pieces
export const FILL: Record<Color, string> = {
  tasks: "bg-(--tile-tasks)",
  subscriptions: "bg-(--tile-subscriptions)",
  "tg-inbox": "bg-(--tile-tg-inbox)",
  notes: "bg-(--tile-notes)",
  work: "bg-(--tile-work)",
  reminders: "bg-(--tile-reminders)",
  calendar: "bg-(--tile-calendar)",
  car: "bg-(--tile-car)",
};

export interface Series {
  key: string;
  name: string;
  fill: string;
}

/** how every part of a total is named and painted: the colour follows the category, never its rank */
export function useSeries(categories: readonly CategoryView[]): (key: string) => Series {
  const t = useT();
  return (key) => {
    if (key === UNLISTED) return { key, name: t("parts.unlisted"), fill: "bg-border-strong" };
    const category = categories.find((item) => item.id === key);
    return category
      ? { key, name: category.name, fill: FILL[category.color] }
      : { key: UNSORTED, name: t("parts.unsorted"), fill: "bg-meta" };
  };
}
