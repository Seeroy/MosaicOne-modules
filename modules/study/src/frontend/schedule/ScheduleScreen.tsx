import { useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { CalendarDots, Chalkboard } from "@phosphor-icons/react";
import { useSchedule } from "../api/use-study.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { SectionCard } from "../common/SectionCard.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import { CalendarCard } from "./CalendarCard.tsx";
import { LessonList } from "./LessonList.tsx";
import { ManualLessonCard } from "./ManualLessonCard.tsx";
import { SourcesCard } from "./SourcesCard.tsx";
import { UnmatchedCard } from "./UnmatchedCard.tsx";

/** The screen at `/m/study/schedule`: where the lessons come from and what is coming */
export function ScheduleScreen() {
  const t = useT();
  const schedule = useSchedule();
  const data = schedule.data;
  return (
    <Page>
      <PageHeader title={t("schedule.title")} subtitle={t("schedule.subtitle")} />
      {schedule.isError && !data && (
        <LoadFailure error={schedule.error} onRetry={() => void schedule.refetch()} />
      )}
      {!data && !schedule.isError && <Skeleton label={t("loading")} />}
      {data && (
        <div className="grid items-start gap-3 lg:grid-cols-[3fr_2fr]">
          <div className="flex min-w-0 flex-col gap-3">
            {data.lessons.length > 0 ? (
              <SectionCard icon={Chalkboard} title={t("lesson.coming")} meta={data.lessons.length}>
                <LessonList lessons={data.lessons} />
              </SectionCard>
            ) : (
              <EmptyNote
                icon={CalendarDots}
                title={t("schedule.empty")}
                text={t("schedule.emptyText")}
              />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <CalendarCard schedule={data} />
            {data.unmatched.length > 0 && <UnmatchedCard titles={data.unmatched} />}
            {data.sources.length > 0 && <SourcesCard sources={data.sources} />}
            <ManualLessonCard subjects={data.subjects} today={data.today} />
          </div>
        </div>
      )}
    </Page>
  );
}
