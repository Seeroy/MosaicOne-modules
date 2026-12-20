import { useT } from "@mosaic/sdk/frontend";
import { Card } from "@mosaic/ui/components/ui/card";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import { CalendarDots, CheckCircle, HourglassMedium, Tray, Warning } from "@phosphor-icons/react";
import type { Agenda } from "../../shared/contract.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { SectionCard } from "../common/SectionCard.tsx";
import { TaskList } from "./TaskList.tsx";

const GROUPS = [
  { key: "debts", icon: Warning },
  { key: "upcoming", icon: CalendarDots },
  { key: "waiting", icon: HourglassMedium },
  { key: "undated", icon: Tray },
] as const;

/** debts first, then what has a date, what waits for a lesson and what has no deadline */
export function AgendaBoard({ agenda, onOpen }: { agenda: Agenda; onOpen: (id: string) => void }) {
  const t = useT();
  const filled = GROUPS.filter(({ key }) => agenda[key].length > 0);
  return (
    <>
      {filled.length === 0 && (
        <EmptyNote icon={CheckCircle} title={t("agenda.clear")} text={t("agenda.clearText")} />
      )}
      {filled.map(({ key, icon }) => (
        <SectionCard key={key} icon={icon} title={t(`agenda.${key}`)} meta={agenda[key].length}>
          <TaskList tasks={agenda[key]} today={agenda.today} onOpen={onOpen} />
        </SectionCard>
      ))}
      {agenda.done.length > 0 && (
        <Card className="px-4 py-1">
          <Disclosure title={t("agenda.done", { n: agenda.done.length })}>
            <TaskList tasks={agenda.done} today={agenda.today} onOpen={onOpen} />
          </Disclosure>
        </Card>
      )}
    </>
  );
}
