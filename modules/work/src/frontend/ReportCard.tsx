import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Card } from "@mosaic/ui/components/ui/card";
import { ChartBar } from "@phosphor-icons/react";
import { formatDuration } from "../duration.ts";
import { DayChart } from "./DayChart.tsx";
import { EmptyNote } from "./EmptyNote.tsx";
import { ProjectShares } from "./ProjectShares.tsx";
import type { Report } from "./work-api.ts";

export function ReportCard({ report }: { report: Report }) {
  const t = useT();
  const locale = useLocale();
  if (report.totalMinutes === 0)
    return <EmptyNote icon={ChartBar} title={t("report.empty")} text={t("report.emptyHint")} />;
  return (
    <Card className="gap-5 p-[18px]">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold">{t("report.title")}</h2>
        <p className="font-mono text-2xl font-medium tracking-tight tabular-nums">
          {formatDuration(report.totalMinutes, locale)}
        </p>
      </div>
      {report.days.length > 1 && <DayChart report={report} />}
      <ProjectShares report={report} />
    </Card>
  );
}
