import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { ChartLineUp } from "@phosphor-icons/react";
import { useProgress } from "../api/use-sport.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { ExerciseTable } from "./ExerciseTable.tsx";
import { WeeklyChart } from "./WeeklyChart.tsx";

export function ProgressOverview() {
  const t = useT();
  const navigate = useNavigate();
  const progress = useProgress();
  const data = progress.data;
  const bare = data?.exercises.length === 0 && data.weeks.every((week) => week.workouts === 0);
  return (
    <Page>
      <PageHeader title={t("progress.title")} subtitle={t("progress.subtitle")} />
      {progress.isError && !data && (
        <LoadFailure
          error={progress.error}
          back="/m/sport/progress"
          onRetry={() => void progress.refetch()}
        />
      )}
      {!data && !progress.isError && <Skeleton label={t("loading")} />}
      {bare && (
        <EmptyNote icon={ChartLineUp} title={t("progress.empty")} text={t("progress.emptyText")} />
      )}
      {data && !bare && (
        <>
          <WeeklyChart weeks={data.weeks} />
          {data.exercises.length > 0 && (
            <ExerciseTable
              exercises={data.exercises}
              onOpen={(id) => navigate(`/m/sport/progress/${id}`)}
            />
          )}
        </>
      )}
    </Page>
  );
}
