import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { CalendarCheck, ClockCounterClockwise, PersonSimpleRun } from "@phosphor-icons/react";
import type { Journal, WorkoutView } from "../../shared/contract.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { SectionCard } from "../common/SectionCard.tsx";
import { WorkoutList } from "./WorkoutList.tsx";

/** The plan ahead and what is already behind */
export function JournalLists({
  journal,
  onOpen,
  onMore,
  loadingMore,
}: {
  journal: Journal;
  onOpen: (workout: WorkoutView) => void;
  onMore: () => void;
  loadingMore: boolean;
}) {
  const t = useT();
  const { upcoming, history, today, more } = journal;
  if (upcoming.length === 0 && history.length === 0) {
    return (
      <EmptyNote icon={PersonSimpleRun} title={t("journal.empty")} text={t("journal.emptyText")} />
    );
  }
  return (
    <>
      {upcoming.length > 0 && (
        <SectionCard icon={CalendarCheck} title={t("journal.upcoming")} meta={upcoming.length}>
          <WorkoutList workouts={upcoming} today={today} onOpen={onOpen} />
        </SectionCard>
      )}
      {history.length > 0 && (
        <SectionCard icon={ClockCounterClockwise} title={t("journal.history")}>
          <WorkoutList workouts={history} today={today} onOpen={onOpen} />
          {more && (
            <Button
              variant="outline"
              size="sm"
              className="self-center"
              loading={loadingMore}
              onClick={onMore}
            >
              {t("journal.more")}
            </Button>
          )}
        </SectionCard>
      )}
    </>
  );
}
