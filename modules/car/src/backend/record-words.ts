import { describeWhen, type OwnerContext } from "@mosaic/sdk";
import { dayOf } from "../shared/days.ts";
import type { Entry } from "./model.ts";
import { kmText, litersText, moneyText, wordsOf } from "./words.ts";

/** one line for a record outside the screens of the module */
export function recordTitle(entry: Entry, currency: string, locale: string): string {
  const t = wordsOf(locale);
  return [
    entry.title ?? t(`types.${entry.type}`),
    entry.volumeMl === null ? "" : litersText(entry.volumeMl, locale),
    entry.cost === null ? "" : moneyText(entry.cost, currency, locale),
  ]
    .filter(Boolean)
    .join(", ");
}

export const recordSubtitle = (
  entry: Entry,
  { timeZone, locale }: Pick<OwnerContext, "timeZone" | "locale">,
): string =>
  [
    describeWhen(dayOf(entry.at, timeZone), timeZone, locale),
    entry.odometer === null ? "" : kmText(entry.odometer, locale),
    entry.place ?? "",
  ]
    .filter(Boolean)
    .join(", ");
