import { useLocale, useT } from "@mosaic/sdk/frontend";
import { dueWords } from "../../shared/due.ts";
import type { ReminderView } from "../../shared/contract.ts";
import { number } from "./format.ts";

/** what is left of a reminder in the words of the owner */
export function useDueWords() {
  const t = useT();
  const locale = useLocale();
  return (reminder: Pick<ReminderView, "kmLeft" | "daysLeft">): string =>
    dueWords(reminder, t, (value) => number(value, locale));
}
