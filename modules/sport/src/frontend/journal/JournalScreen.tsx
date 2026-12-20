import { type ScreenProps, useLastOpened, useLinkedItem, useT } from "@mosaic/sdk/frontend";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Button } from "@mosaic/ui/components/ui/button";
import { CalendarPlus, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { PAGE_SIZE } from "../../shared/limits.ts";
import { useJournal } from "../api/use-sport.ts";
import { LoadFailure } from "../common/LoadFailure.tsx";
import { Skeleton } from "../common/Skeleton.tsx";
import type { Opened } from "../workout/opened.ts";
import { WorkoutWindow } from "../workout/WorkoutWindow.tsx";
import { DescribeCard } from "./DescribeCard.tsx";
import { JournalLists } from "./JournalLists.tsx";
import { PlanDialog } from "./PlanDialog.tsx";
import { WeekCard } from "./WeekCard.tsx";
import { WeekNumbers } from "./WeekNumbers.tsx";

/** The screen at `/m/sport`; `/m/sport/<id>` opens a workout over it */
export function JournalScreen({ params }: Partial<ScreenProps>) {
  const t = useT();
  const [week, setWeek] = useState<string>();
  const [shown, setShown] = useState(PAGE_SIZE);
  const journal = useJournal(week, shown);
  const linked = useLinkedItem("/m/sport", params?.["id"]);
  const [adding, setAdding] = useState<Opened | null>(null);
  const [planning, setPlanning] = useState(false);
  // a fresh window each time, so a week left out the last time is back
  const plan = useLastOpened(planning ? "plan" : null);
  const data = journal.data;
  const opened: Opened | null =
    adding ?? (linked.id === undefined ? null : { kind: "saved", id: linked.id });

  return (
    <Page>
      <PageHeader
        title={t("journal.title")}
        subtitle={t("journal.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={!data} onClick={() => setPlanning(true)}>
              <CalendarPlus weight="duotone" aria-hidden="true" />
              {t("plan.open")}
            </Button>
            <Button
              variant="primary"
              disabled={!data}
              onClick={() => setAdding({ kind: "new", fields: {} })}
            >
              <Plus weight="bold" aria-hidden="true" />
              {t("journal.add")}
            </Button>
          </div>
        }
      />
      <div data-tour="sport.describe">
        <DescribeCard onRead={setAdding} />
      </div>
      {journal.isError && !data && (
        <LoadFailure error={journal.error} back="/m/sport" onRetry={() => void journal.refetch()} />
      )}
      {!data && !journal.isError && <Skeleton label={t("loading")} />}
      {data && (
        <>
          <WeekNumbers week={data.week} />
          <WeekCard
            week={data.week}
            today={data.today}
            onWeek={setWeek}
            onOpen={(workout) => linked.open(workout.id)}
            onAdd={(date) => setAdding({ kind: "new", fields: { date } })}
          />
          <JournalLists
            journal={data}
            onOpen={(workout) => linked.open(workout.id)}
            onMore={() => setShown(shown + PAGE_SIZE)}
            loadingMore={journal.isPlaceholderData}
          />
          <WorkoutWindow
            opened={opened}
            names={data.exerciseNames}
            today={data.today}
            onClose={() => (adding ? setAdding(null) : linked.close())}
          />
        </>
      )}
      {plan && <PlanDialog key={plan.opening} open={planning} onClose={() => setPlanning(false)} />}
    </Page>
  );
}
