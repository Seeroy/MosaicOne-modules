import { useLocale, useT } from "@mosaic/sdk/frontend";
import { ListCard } from "@mosaic/ui/components/list-card";
import type { PolicyView } from "../../shared/insurance-contract.ts";
import { money, number } from "../common/format.ts";
import { FactRow } from "../journal/FactRow.tsx";

export function PolicyFacts({ policy, currency }: { policy: PolicyView; currency: string }) {
  const t = useT();
  const locale = useLocale();
  const sum = (value: number | null) => (value === null ? "" : money(value, currency, locale));
  const rows: ReadonlyArray<readonly [string, string]> = [
    [t("fields.premium"), sum(policy.premium)],
    [t("fields.sumInsured"), sum(policy.sumInsured)],
    [t("fields.franchise"), sum(policy.franchise)],
    [t("fields.territory"), policy.territory ?? ""],
    [t("fields.kt"), policy.kt === null ? "" : number(policy.kt, locale, 2)],
    [
      t("fields.usageMonths").replace(/,.*$/, ""),
      policy.usageMonths === null ? "" : t("units.months", { n: policy.usageMonths }),
    ],
    [
      t("fields.drivers"),
      policy.unlimitedDrivers ? t("insurance.unlimited") : policy.drivers.join(", "),
    ],
    [t("fields.note"), policy.note ?? ""],
  ];
  return (
    <ListCard>
      {rows.map(([label, value]) => value && <FactRow key={label} label={label} value={value} />)}
    </ListCard>
  );
}
