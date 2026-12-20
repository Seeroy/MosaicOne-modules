import { useLocale, useT } from "@mosaic/sdk/frontend";
import { number } from "../common/format.ts";
import { numberOf, type RecordDraft } from "./draft.ts";

/** what the typed odometer and litres already say about this fill */
export function FuelAdvice({ draft, last }: { draft: RecordDraft; last: number | null }) {
  const t = useT();
  const locale = useLocale();
  if (last === null) return t("advice.noOdometer");
  const odometer = numberOf(draft.odometer);
  const liters = numberOf(draft.liters);
  if (odometer !== null && odometer > last && liters) {
    return t("advice.fuel", {
      km: number(odometer - last, locale),
      value: number((liters / (odometer - last)) * 100, locale, 1),
    });
  }
  return t("advice.lastForFuel", { km: number(last, locale) });
}
