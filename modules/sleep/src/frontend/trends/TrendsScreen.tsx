import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Button } from "@mosaic/ui/components/ui/button";
import { Calendar, CalendarBlank, CalendarDots, ChartLine } from "@phosphor-icons/react";
import { useState } from "react";
import { type Period, PERIODS } from "../../shared/kinds.ts";
import { useTrends } from "../api/use-sleep.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { AverageStrip } from "./AverageStrip.tsx";
import { DurationCard } from "./DurationCard.tsx";
import { PhasesCard } from "./PhasesCard.tsx";
import { ScoreCard } from "./ScoreCard.tsx";

const ICONS = { week: CalendarBlank, month: CalendarDots, quarter: Calendar } as const;

export function TrendsScreen() {
  const t = useT();
  const navigate = useNavigate();
  const [period, setPeriod] = useState<Period>("month");
  const trends = useTrends(period);
  const data = trends.data;
  const phases = data?.columns.some((column) => column.deep !== null || column.rem !== null);
  return (
    <Page>
      <PageHeader title={t("trends.title")} subtitle={t("trends.subtitle")} />
      <Segmented
        label={t("trends.period")}
        value={period}
        onChange={setPeriod}
        options={PERIODS.map((value) => ({
          value,
          label: t(`period.${value}`),
          icon: ICONS[value],
        }))}
      />
      {trends.isError && !data && (
        <LoadFailure error={trends.error} onRetry={() => void trends.refetch()} />
      )}
      {!data && !trends.isError && <Skeleton label={t("loading")} />}
      {data && !data.averages && (
        <EmptyNote
          icon={ChartLine}
          title={t("trends.empty")}
          text={t("trends.emptyText")}
          action={
            <Button variant="outline" onClick={() => navigate("/m/sleep")}>
              {t("back")}
            </Button>
          }
        />
      )}
      {data?.averages && (
        <>
          <AverageStrip data={data} />
          <DurationCard data={data} />
          <ScoreCard data={data} />
          {phases && <PhasesCard data={data} />}
        </>
      )}
    </Page>
  );
}
