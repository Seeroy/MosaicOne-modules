import { useT } from "@mosaic/sdk/frontend";
import { Card } from "@mosaic/ui/components/ui/card";
import { Timer } from "@phosphor-icons/react";
import { RunningTimer } from "./RunningTimer.tsx";
import { StartForm } from "./StartForm.tsx";
import { useMinutesSince } from "./use-minutes-since.ts";
import { useWorkAction } from "./use-work-action.ts";
import type { Current, Project } from "./work-api.ts";

/** The warm card of the screen: the running timer, or the way to start one */
export function TimerCard({
  current,
  projects,
  updatedAt,
  onOpen,
}: {
  current: Current;
  projects: readonly Project[];
  updatedAt: number;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const { act, busy } = useWorkAction();
  const { running } = current;
  const passed = useMinutesSince(updatedAt, running !== null);
  return (
    <Card variant="warm" className="h-full min-h-[11rem] justify-between gap-4 p-[18px]">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Timer weight="duotone" className="text-accent-text size-4" aria-hidden="true" />
        {t("timer.title")}
        {running && (
          <span
            aria-hidden="true"
            className="bg-mnt size-2 animate-pulse rounded-full motion-reduce:animate-none"
          />
        )}
      </h2>
      {running ? (
        <RunningTimer
          entry={running}
          minutes={running.minutes + passed}
          today={current.today}
          busy={busy}
          onOpen={() => onOpen(running.id)}
          onStop={() => void act("work.stop", { entryId: running.id })}
        />
      ) : (
        <>
          <p className="text-muted-foreground text-[13px]">{t("timer.idle")}</p>
          <StartForm
            projects={projects}
            busy={busy}
            onStart={(input) => void act("work.start", input)}
          />
        </>
      )}
    </Card>
  );
}
