import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Badge } from "@mosaic/ui/components/ui/badge";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { PencilSimple } from "@phosphor-icons/react";
import type { ProgramView } from "../../shared/contract.ts";
import { exerciseLine, formatMinutes } from "../../shared/format.ts";
import { useSportAction } from "../api/use-sport-action.ts";
import { weekdayLabel } from "../common/dates.ts";

export function ProgramCard({ program, onOpen }: { program: ProgramView; onOpen: () => void }) {
  const t = useT();
  const locale = useLocale();
  const { act, busy } = useSportAction();
  const activate = (): void => {
    const { id, name, note, days } = program;
    void act("sport.save_program", { id, name, note, days, active: true });
  };
  return (
    <Card className="gap-3 p-4">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate text-lg font-semibold">{program.name}</h2>
        {program.active ? (
          <Badge>{t("program.active")}</Badge>
        ) : (
          <Button variant="outline" size="sm" disabled={busy} onClick={activate}>
            {t("program.activate")}
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("program.edit", { name: program.name })}
          onClick={onOpen}
        >
          <PencilSimple />
        </Button>
      </header>
      {program.note && <p className="text-muted-foreground text-[13px]">{program.note}</p>}
      <ol className="flex flex-col gap-2">
        {program.days.map((day) => (
          <li key={day.key} className="bg-surface-warm rounded-control flex flex-col gap-1 p-3">
            <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium">
              {day.name}
              <span className="text-meta font-mono text-xs font-normal">
                {[
                  day.weekday === null ? undefined : weekdayLabel(day.weekday, locale),
                  day.time ?? undefined,
                  formatMinutes(day.minutes, locale),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </p>
            {day.exercises.length > 0 && (
              <ul className="text-muted-foreground flex flex-col font-mono text-xs">
                {day.exercises.map((exercise, index) => (
                  // an exercise may stand in a session twice
                  // oxlint-disable-next-line react/no-array-index-key
                  <li key={`${exercise.name}/${index}`} className="truncate">
                    {exerciseLine(exercise, locale)}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
}
