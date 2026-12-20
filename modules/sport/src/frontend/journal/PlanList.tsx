import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { X } from "@phosphor-icons/react";
import type { Proposal } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/format.ts";
import { dayText } from "../common/dates.ts";
import { KindMark } from "../common/KindMark.tsx";

/** the sessions offered, each can be left out */
export function PlanList({
  sessions,
  onRemove,
}: {
  sessions: Proposal["sessions"];
  onRemove: (index: number) => void;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <ul className="flex flex-col">
      {sessions.map((session, index) => (
        <li
          key={`${session.date}/${session.title}/${session.time}`}
          className="border-border flex items-center gap-3 border-b py-2.5 last:border-b-0"
        >
          <KindMark kind={session.kind} planned />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{session.title}</span>
            <span className="text-muted-foreground font-mono text-xs">
              {dayText(session.date, locale, { weekday: "short", day: "numeric", month: "short" })}
              {` ${session.time ?? t("plan.anyTime")}`}
              {` · ${formatMinutes(session.minutes, locale)}`}
            </span>
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t("plan.leaveOut", { name: session.title })}
            onClick={() => onRemove(index)}
          >
            <X />
          </Button>
        </li>
      ))}
    </ul>
  );
}
