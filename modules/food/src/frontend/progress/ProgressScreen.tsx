import { useLastOpened, useNavigate, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Button } from "@mosaic/ui/components/ui/button";
import {
  Bread,
  CalendarBlank,
  CalendarDots,
  ChartBar,
  Drop,
  Egg,
  Jar,
} from "@phosphor-icons/react";
import { useState } from "react";
import type { Goals } from "../../shared/input.ts";
import { type Period, PERIODS } from "../../shared/kinds.ts";
import { useGoals, useReport } from "../api/use-food.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { AverageStrip } from "./AverageStrip.tsx";
import { EnergyCard } from "./EnergyCard.tsx";
import { GoalsCard } from "./GoalsCard.tsx";
import { GoalsDialog } from "./GoalsDialog.tsx";
import { MeasureCard } from "./MeasureCard.tsx";

const ICONS = { week: CalendarBlank, month: CalendarDots } as const;

export function ProgressScreen() {
  const t = useT();
  const navigate = useNavigate();
  const [period, setPeriod] = useState<Period>("week");
  const report = useReport(period);
  const goals = useGoals();
  const [editing, setEditing] = useState<Goals | null>(null);
  const shown = useLastOpened(editing);
  const data = report.data;
  const written = data?.days.some((day) => day.meals > 0 || day.water > 0);
  return (
    <Page>
      <PageHeader title={t("progress.title")} subtitle={t("progress.subtitle")} />
      {goals.data && (
        <GoalsCard goals={goals.data.goals} onEdit={() => setEditing(goals.data.goals)} />
      )}
      {goals.isError && !goals.data && (
        <LoadFailure error={goals.error} onRetry={() => void goals.refetch()} />
      )}
      <Segmented
        label={t("progress.period")}
        value={period}
        onChange={setPeriod}
        options={PERIODS.map((value) => ({
          value,
          label: t(`period.${value}`),
          icon: ICONS[value],
        }))}
      />
      {report.isError && !data && (
        <LoadFailure error={report.error} onRetry={() => void report.refetch()} />
      )}
      {!data && !report.isError && <Skeleton label={t("loading")} />}
      {data && !written && (
        <EmptyNote
          icon={ChartBar}
          title={t("progress.empty")}
          text={t("progress.emptyText")}
          action={
            <Button variant="outline" onClick={() => navigate("/m/food")}>
              {t("back")}
            </Button>
          }
        />
      )}
      {data && written && (
        <>
          {data.averages && <AverageStrip averages={data.averages} />}
          <EnergyCard report={data} />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <MeasureCard report={data} measure="protein" icon={Egg} />
            <MeasureCard report={data} measure="fat" icon={Jar} />
            <MeasureCard report={data} measure="carbs" icon={Bread} />
            <MeasureCard report={data} measure="water" icon={Drop} />
          </div>
        </>
      )}
      {shown && (
        <GoalsDialog
          key={shown.opening}
          open={editing !== null}
          goals={shown.value}
          onClose={() => setEditing(null)}
        />
      )}
    </Page>
  );
}
