import type { EntryView } from "../../shared/contract.ts";
import { number } from "../common/format.ts";

type Words = (key: string, values?: Record<string, string>) => string;

/** the name of a record: its own, else what was spent on, else its kind with what was poured in */
export function entryTitle(entry: EntryView, t: Words, locale: string): string {
  if (entry.title) return entry.title;
  if (entry.category) return t(`categories.${entry.category}`);
  const kind = t(`types.${entry.type}`);
  if (entry.liters === null) return kind;
  const liters = t("units.liters", { n: number(entry.liters, locale, 2) });
  return `${kind}, ${[liters, entry.grade].filter(Boolean).join(" ")}`;
}
