import { type ScreenProps, useLinkedItem, useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { DownloadSimple, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { EntryList } from "./EntryList.tsx";
import { EntryWindow, type Opened } from "./EntryWindow.tsx";
import { NormCard } from "./NormCard.tsx";
import { PeriodBar } from "./PeriodBar.tsx";
import { ReportCard } from "./ReportCard.tsx";
import { ProjectList } from "./ProjectList.tsx";
import { ProjectWindow } from "./ProjectWindow.tsx";
import { TimerCard } from "./TimerCard.tsx";
import { useCsv } from "./use-csv.ts";
import { useOverview } from "./use-overview.ts";
import { WorkSkeleton } from "./WorkSkeleton.tsx";
import type { Period } from "./work-api.ts";

/** The screen at `/m/work`; `/m/work/<id>` opens an entry over it, `/m/work/projects/<id>` a project */
export function WorkScreen({ path, params }: Partial<ScreenProps>) {
  const t = useT();
  const [period, setPeriod] = useState<Period>("week");
  const [date, setDate] = useState<string | undefined>();
  const [adding, setAdding] = useState(false);
  const onProject = path === "/projects/:id";
  const linked = useLinkedItem("/m/work", onProject ? undefined : params?.["id"]);
  const project = useLinkedItem("/m/work/projects", onProject ? params?.["id"] : undefined);
  const overview = useOverview(period, date);
  const csv = useCsv(period, date);
  const data = overview.data;
  const opened: Opened | null = linked.id
    ? { kind: "entry", id: linked.id }
    : adding
      ? { kind: "new" }
      : null;

  return (
    <Page>
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              loading={csv.saving}
              disabled={!data || data.report.totalMinutes === 0}
              onClick={() => void csv.download()}
            >
              <DownloadSimple weight="bold" aria-hidden="true" />
              CSV
            </Button>
            <Button disabled={!data} onClick={() => setAdding(true)}>
              <Plus weight="bold" aria-hidden="true" />
              {t("entry.add")}
            </Button>
          </div>
        }
      />

      {overview.isError && (
        <ErrorNotice
          title={t("error.title")}
          explanation={t("error.explanation")}
          action={t("error.retry")}
          onAction={() => void overview.refetch()}
        />
      )}

      {data && (
        <EntryWindow
          opened={opened}
          projects={data.projects}
          now={data.now}
          onClose={() => (linked.id ? linked.close() : setAdding(false))}
        />
      )}

      {!data ? (
        !overview.isError && <WorkSkeleton label={t("loading")} />
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-[3fr_2fr]">
            {/* the step of the package in the tour of the hub lights this */}
            <div data-tour="work.timer">
              <TimerCard
                current={data.current}
                projects={data.projects}
                updatedAt={overview.dataUpdatedAt}
                onOpen={linked.open}
              />
            </div>
            <NormCard current={data.current} />
          </div>
          <PeriodBar
            period={period}
            date={date ?? data.current.today}
            today={data.current.today}
            report={data.report}
            onPeriod={setPeriod}
            onDate={setDate}
          />
          <ReportCard report={data.report} />
          <EntryList entries={data.entries} onOpen={linked.open} />
          <ProjectList projects={data.projects} onOpen={project.open} />
          <ProjectWindow id={project.id} projects={data.projects} onClose={project.close} />
        </>
      )}
    </Page>
  );
}
