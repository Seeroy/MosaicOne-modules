import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { CalendarBlank, GasPump, Infinity as Forever } from "@phosphor-icons/react";
import { useState } from "react";
import type { ConsumptionMode } from "../../shared/kinds.ts";
import type { StatsData } from "../../shared/screens-contract.ts";
import { AreaLine } from "../charts/AreaLine.tsx";
import { dayText, number } from "../common/format.ts";
import { Section } from "../common/Section.tsx";

const FIGURE = { all: "allTime", last_fill: "last", last_month: "lastMonth" } as const;
const ICONS = { all: Forever, last_fill: GasPump, last_month: CalendarBlank } as const;
const MODES: readonly ConsumptionMode[] = ["all", "last_fill", "last_month"];

export function ConsumptionCard({ data }: { data: StatsData }) {
  const t = useT();
  const locale = useLocale();
  const [mode, setMode] = useState<ConsumptionMode>("all");
  const figure = data.consumption[FIGURE[mode]];
  const litres = (value: number) => t("units.per100", { n: number(value, locale, 1) });
  return (
    <Section
      title={t("stats.consumption")}
      className="lg:col-span-2"
      action={
        <p className="text-[15px] font-semibold tabular-nums">
          {figure === null ? "-" : litres(figure)}
        </p>
      }
    >
      {data.segments.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("stats.noConsumption")}</p>
      ) : (
        <AreaLine
          label={t("stats.consumption")}
          average={data.consumption.period ?? undefined}
          values={data.segments.map((segment, index) => ({
            key: `${segment.date}-${index}`,
            value: segment.value,
            said: `${dayText(segment.date, locale)}: ${litres(segment.value)}`,
          }))}
        />
      )}
      <Segmented
        className="w-full justify-between *:flex-1 *:justify-center"
        label={t("stats.mode")}
        value={mode}
        onChange={setMode}
        options={MODES.map((value) => ({
          value,
          label: t(`stats.modes.${value}`),
          icon: ICONS[value],
        }))}
      />
      <p className="text-meta text-xs">{t("stats.consumptionHint")}</p>
      {data.consumption.onboard !== null && (
        <p className="text-meta text-xs">
          {t("stats.onboard", { value: litres(data.consumption.onboard) })}
        </p>
      )}
    </Section>
  );
}
