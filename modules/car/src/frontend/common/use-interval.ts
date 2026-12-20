import { useLocale, useT } from "@mosaic/sdk/frontend";
import type { ReminderView } from "../../shared/contract.ts";
import { number } from "./format.ts";

/** the interval of a job, such as every 10 000 km or 12 months */
export function useInterval() {
  const t = useT();
  const locale = useLocale();
  return ({ intervalKm, intervalMonths }: Pick<ReminderView, "intervalKm" | "intervalMonths">) =>
    [
      intervalKm === null ? "" : t("units.km", { n: number(intervalKm, locale) }),
      intervalMonths === null ? "" : t("units.months", { n: intervalMonths }),
    ]
      .filter(Boolean)
      .join(` ${t("or")} `);
}
