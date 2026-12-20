import { useLocale, useT } from "@mosaic/sdk/frontend";
import type { SpendView } from "../../shared/screens-contract.ts";
import { Donut } from "../charts/Donut.tsx";
import { Legend } from "../charts/Legend.tsx";
import { useSpendParts } from "../charts/use-spend-parts.ts";
import { number, wholeMoney } from "../common/format.ts";
import { Section } from "../common/Section.tsx";

export function StructureCard({
  spend,
  total,
  currency,
}: {
  spend: SpendView;
  total: number;
  currency: string;
}) {
  const t = useT();
  const locale = useLocale();
  const parts = useSpendParts()(spend);
  const whole = parts.reduce((sum, part) => sum + part.value, 0);
  const share = (value: number) => `${number((value / whole) * 100, locale)}%`;
  return (
    <Section title={t("stats.structure")} className="lg:col-span-2">
      {parts.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("stats.nothing")}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-5">
          <Donut
            label={t("stats.structure")}
            parts={parts}
            center={wholeMoney(total, currency, locale)}
            said={(part) =>
              `${part.label}: ${wholeMoney(part.value, currency, locale)}, ${share(part.value)}`
            }
          />
          <div className="min-w-40 flex-1">
            <Legend parts={parts} format={share} />
          </div>
        </div>
      )}
    </Section>
  );
}
