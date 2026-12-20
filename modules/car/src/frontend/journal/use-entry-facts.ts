import { useLocale, useT } from "@mosaic/sdk/frontend";
import type { EntryView } from "../../shared/contract.ts";
import { money, number } from "../common/format.ts";
import type { Fact } from "./FactRow.tsx";

/** the lines about a saved record, only those that are known */
export function useEntryFacts(entry: EntryView, currency: string): Fact[] {
  const t = useT();
  const locale = useLocale();
  const yes = (value: boolean | null): string => (value ? t("common.yes") : "");
  const rows: ReadonlyArray<readonly [string, string]> = [
    [t("form.where"), entry.place ?? ""],
    [
      t("form.liters"),
      entry.liters === null ? "" : t("units.liters", { n: number(entry.liters, locale, 2) }),
    ],
    [
      t("form.price"),
      entry.pricePerLiter === null ? "" : money(entry.pricePerLiter, currency, locale),
    ],
    [t("fields.grade"), entry.grade ?? ""],
    [t("form.fullTank"), entry.fullTank === false ? t("common.no") : yes(entry.fullTank)],
    [t("form.missed"), yes(entry.missedPrevious)],
    [
      t("form.extra.onboard"),
      entry.onboardConsumption === null
        ? ""
        : t("units.per100", { n: number(entry.onboardConsumption, locale, 1) }),
    ],
    [t("fields.category"), entry.category ? t(`categories.${entry.category}`) : ""],
    [t("fields.action"), entry.action ? t(`tireActions.${entry.action}`) : ""],
    [t("fields.season"), entry.season ? t(`seasons.${entry.season}`) : ""],
    [t("fields.source"), t(`sources.${entry.source}`)],
  ];
  return rows.flatMap(([label, value]) => (value === "" ? [] : [{ label, value }]));
}
