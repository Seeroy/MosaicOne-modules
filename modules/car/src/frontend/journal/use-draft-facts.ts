import { useLocale, useT } from "@mosaic/sdk/frontend";
import type { CarView } from "../../shared/contract.ts";
import type { RepairItem } from "../../shared/input.ts";
import type { EntryType } from "../../shared/kinds.ts";
import { dayText, money, number } from "../common/format.ts";
import { numberOf, type RecordDraft, today } from "../record/draft.ts";
import type { Fact } from "./FactRow.tsx";

/** the name of a record being confirmed and the lines it will be written with */
export function useDraftFacts(
  type: EntryType,
  draft: RecordDraft,
  lines: readonly RepairItem[],
  car: CarView | undefined,
) {
  const t = useT();
  const locale = useLocale();
  const currency = car?.currency ?? "RUB";
  const amount = (text: string, word: (value: string) => string): string => {
    const value = numberOf(text);
    return value === null ? "" : word(number(value, locale, 2));
  };
  const paid = (text: string): string => {
    const value = numberOf(text);
    return value === null ? "" : money(value, currency, locale);
  };
  const km = amount(draft.odometer, (n) => t("units.km", { n }));
  const liters = amount(draft.liters, (n) => t("units.liters", { n }));
  const titles: Record<EntryType, string> = {
    fuel: [t("types.fuel"), [liters, draft.grade].filter(Boolean).join(" ")]
      .filter(Boolean)
      .join(", "),
    repair: draft.title,
    expense: draft.title || t(`categories.${draft.category}`),
    mileage: t("types.mileage"),
    tires: draft.title || t(`tireActions.${draft.action}`),
  };
  const rows: ReadonlyArray<readonly [string, string]> = [
    [t("form.date"), dayText(draft.date || today(), locale)],
    [t("form.liters"), type === "fuel" ? liters : ""],
    [t("form.price"), type === "fuel" ? paid(draft.price) : ""],
    [t("form.cost"), type === "mileage" ? "" : paid(draft.cost)],
    [t("form.odometer"), km],
    [t("fields.grade"), type === "fuel" ? draft.grade : ""],
    [t("fields.category"), type === "expense" ? t(`categories.${draft.category}`) : ""],
    [t("form.where"), type === "mileage" ? "" : draft.place],
    [t("form.lines"), type === "repair" ? lines.map((item) => item.name).join(", ") : ""],
    [t("fields.note"), draft.note],
    [t("fields.car"), car?.name ?? ""],
  ];
  const facts: Fact[] = rows.flatMap(([label, value]) =>
    value.trim() === "" ? [] : [{ label, value }],
  );
  return { title: titles[type], facts, locale };
}
