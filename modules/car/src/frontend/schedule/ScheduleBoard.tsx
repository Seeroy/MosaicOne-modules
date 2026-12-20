import { useT } from "@mosaic/sdk/frontend";
import { ListCard } from "@mosaic/ui/components/list-card";
import { NoteBox } from "@mosaic/ui/components/note-box";
import { ListChecks, Sparkle } from "@phosphor-icons/react";
import { useState } from "react";
import { useCarData } from "../api/use-car.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { Loaded } from "../common/Loaded.tsx";
import { ScheduleActions } from "./ScheduleActions.tsx";
import { ScheduleDialog } from "./ScheduleDialog.tsx";
import { ScheduleRow } from "./ScheduleRow.tsx";

export function ScheduleBoard({ car, archived }: { car: string; archived: boolean }) {
  const t = useT();
  const data = useCarData(car);
  const [editing, setEditing] = useState(false);
  return (
    <Loaded query={data}>
      {({ schedule, summary, car: found }) => (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
          {schedule.length === 0 ? (
            <EmptyNote
              icon={ListChecks}
              title={t("schedule.empty")}
              text={t("schedule.emptyText")}
            />
          ) : (
            <>
              <NoteBox icon={Sparkle}>{t(`scheduleSources.${schedule[0]?.source}`)}</NoteBox>
              <ListCard>
                {schedule.map((line, index) => (
                  // two lines may be called the same
                  <ScheduleRow
                    key={`${index}-${line.title}`}
                    line={line}
                    kmPerDay={summary.kmPerDay}
                  />
                ))}
              </ListCard>
            </>
          )}
          {!archived && (
            <ScheduleActions
              car={car}
              name={found.name}
              empty={schedule.length === 0}
              onEdit={() => setEditing(true)}
            />
          )}
          {editing && (
            <ScheduleDialog car={car} schedule={schedule} onClose={() => setEditing(false)} />
          )}
        </div>
      )}
    </Loaded>
  );
}
