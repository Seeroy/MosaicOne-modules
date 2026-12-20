import type { Translate } from "@mosaic/sdk";
import type { ReminderView } from "./contract.ts";

type Due = Pick<ReminderView, "kmLeft" | "daysLeft">;

/** what is left of a reminder, or by how much it is past, in the words of the owner */
export function dueWords(
  { kmLeft, daysLeft }: Due,
  t: Translate,
  number: (value: number) => string,
): string {
  const part = (value: number, unit: "km" | "days") => {
    const amount = t(`units.${unit}`, { n: number(Math.abs(value)) });
    return value > 0 ? t("due.left", { amount }) : t("due.past", { amount });
  };
  return [
    kmLeft === null ? "" : part(kmLeft, "km"),
    daysLeft === null ? "" : part(daysLeft, "days"),
  ]
    .filter(Boolean)
    .join(", ");
}
