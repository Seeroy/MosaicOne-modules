import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { RollingNumber } from "@mosaic/ui/components/rolling-number";
import type { CarView } from "../../shared/contract.ts";
import type { OverviewData } from "../../shared/screens-contract.ts";
import { Legend } from "../charts/Legend.tsx";
import { SplitBar } from "../charts/SplitBar.tsx";
import { useSpendParts } from "../charts/use-spend-parts.ts";
import { money, monthTitle, wholeMoney } from "../common/format.ts";
import { Section } from "../common/Section.tsx";
import { SectionLink } from "../common/SectionLink.tsx";
import { today } from "../record/draft.ts";

export function MonthCard({ car, month }: { car: CarView; month: OverviewData["month"] }) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const parts = useSpendParts()(month.spend);
  const name = monthTitle(today().slice(0, 7), locale);
  return (
    <Section
      title={name.charAt(0).toUpperCase() + name.slice(1)}
      action={<SectionLink label={t("stats.title")} onClick={() => navigate("/m/car/stats")} />}
    >
      <p className="flex flex-col">
        <span className="text-3xl font-semibold tracking-tight tabular-nums">
          <RollingNumber
            value={month.total}
            format={(value) => wholeMoney(value, car.currency, locale)}
          />
        </span>
        <span className="text-muted-foreground text-[13px]">{t("summary.month")}</span>
      </p>
      {parts.length > 0 && (
        <>
          <SplitBar
            label={t("summary.month")}
            parts={parts}
            said={(part) => `${part.label}: ${money(part.value, car.currency, locale)}`}
          />
          <Legend parts={parts} format={(value) => money(value, car.currency, locale)} />
        </>
      )}
      <p className="text-meta text-xs">{t("overview.works", { n: month.works })}</p>
    </Section>
  );
}
