import { useLocale, useT } from "@mosaic/sdk/frontend";
import { number } from "../common/format.ts";
import { numberOf, type RecordDraft } from "./draft.ts";

/** how far the car has gone since the last reading and how long that takes at its pace */
export function MileageAdvice({
  draft,
  last,
  kmPerDay,
}: {
  draft: RecordDraft;
  last: number | null;
  kmPerDay: number | null;
}) {
  const t = useT();
  const locale = useLocale();
  if (last === null) return t("advice.first");
  const odometer = numberOf(draft.odometer);
  if (odometer === null || !(odometer > last))
    return t("advice.last", { km: number(last, locale) });
  const passed = number(odometer - last, locale);
  if (!kmPerDay) return t("advice.passed", { km: passed });
  const days = Math.max(1, Math.round((odometer - last) / kmPerDay));
  return t("advice.passedDays", { km: passed, days: number(days, locale) });
}
