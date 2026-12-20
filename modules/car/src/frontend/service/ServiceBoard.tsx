import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListCard } from "@mosaic/ui/components/list-card";
import { ListRow } from "@mosaic/ui/components/list-row";
import { NoteBox } from "@mosaic/ui/components/note-box";
import { Button } from "@mosaic/ui/components/ui/button";
import { ListChecks, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { useCarData } from "../api/use-car.ts";
import { Loaded } from "../common/Loaded.tsx";
import { ReminderLine } from "../common/ReminderLine.tsx";
import { Section } from "../common/Section.tsx";
import { ReminderDialog } from "./ReminderDialog.tsx";

export function ServiceBoard({ car, archived }: { car: string; archived: boolean }) {
  const t = useT();
  const navigate = useNavigate();
  const data = useCarData(car);
  const [adding, setAdding] = useState(false);
  return (
    <Loaded query={data}>
      {({ reminders, schedule }) => {
        const due = reminders.filter((item) => item.active && item.state !== "ok").length;
        return (
          <div className="flex flex-col gap-6">
            {due > 0 && <NoteBox tone="warn">{t("service.dueNote", { n: due })}</NoteBox>}
            <Section
              bare
              title={t("service.reminders")}
              action={
                <span className="text-muted-foreground text-sm tabular-nums">
                  {reminders.length}
                </span>
              }
            >
              {reminders.length > 0 ? (
                <ListCard>
                  {reminders.map((reminder) => (
                    <ReminderLine
                      key={reminder.id}
                      reminder={reminder}
                      onOpen={(id) => navigate(`/m/car/service/${id}`)}
                    />
                  ))}
                </ListCard>
              ) : (
                <ListCard>
                  <ListRow wrap title={t("service.empty")} note={t("service.emptyText")} />
                </ListCard>
              )}
              {!archived && (
                <Button variant="primary" className="h-12" onClick={() => setAdding(true)}>
                  <Plus weight="bold" aria-hidden="true" />
                  {t("service.add")}
                </Button>
              )}
            </Section>
            <ListCard>
              <ListRow
                lead={<IconTile icon={ListChecks} tone={3} />}
                title={t("schedule.title")}
                note={t("schedule.count", { n: schedule.length })}
                chevron
                onClick={() => navigate("/m/car/schedule")}
              />
            </ListCard>
            {adding && <ReminderDialog car={car} onClose={() => setAdding(false)} />}
          </div>
        );
      }}
    </Loaded>
  );
}
