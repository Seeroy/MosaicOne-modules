import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Progress } from "@mosaic/ui/components/ui/progress";
import { formatDuration } from "../duration.ts";
import type { Report } from "./work-api.ts";

/** Where the time of the period went, the busiest project first */
export function ProjectShares({ report }: { report: Report }) {
  const t = useT();
  const locale = useLocale();
  return (
    <ul className="flex flex-col gap-3" aria-label={t("report.byProject")}>
      {report.projects.map((project) => (
        <li key={project.name ?? ""} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className={project.name === null ? "text-muted-foreground" : "font-medium"}>
              {project.name ?? t("noProject")}
            </span>
            <span className="font-mono whitespace-nowrap tabular-nums">
              {formatDuration(project.minutes, locale)}
            </span>
          </div>
          <Progress value={project.minutes} max={report.totalMinutes} />
        </li>
      ))}
    </ul>
  );
}
