import { useLocale, useT } from "@mosaic/sdk/frontend";
import type { Currency } from "../../shared/currencies.ts";
import { money } from "./format.ts";

/** What a sum leaves out for want of a rate, or the day of the rates it was added up by */
export function ForeignNote({
  unconverted,
  ratesDay,
}: {
  unconverted: ReadonlyArray<{ currency: Currency; amount: number }>;
  ratesDay: string | null;
}) {
  const t = useT();
  const locale = useLocale();
  if (unconverted.length > 0) {
    const sums = unconverted.map((item) => money(item.amount, item.currency, locale)).join(", ");
    return <p className="text-warn text-[13px]">{t("rates.missing", { sums })}</p>;
  }
  if (!ratesDay) return null;
  return <p className="text-meta text-xs">{t("rates.day", { day: ratesDay })}</p>;
}
