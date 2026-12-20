import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Barbell } from "@phosphor-icons/react";
import type { VisitView } from "../../../shared/gym/contract.ts";
import { dayText } from "../../../shared/days.ts";

export function VisitRow({ visit, onOpen }: { visit: VisitView; onOpen: (id: string) => void }) {
  const t = useT();
  const locale = useLocale();
  const detail = visit.workout?.exercises.join(" · ") || visit.note;
  return (
    <li className="border-border border-t first:border-t-0">
      <button
        type="button"
        onClick={() => onOpen(visit.id)}
        className="hover:bg-surface-warm focus-visible:ring-ring rounded-control flex w-full items-center gap-3 px-2 py-2.5 text-left outline-none focus-visible:ring-2"
      >
        <span className="bg-surface-warm rounded-small flex size-11 shrink-0 flex-col items-center justify-center leading-none">
          <span className="font-mono text-base font-medium">{Number(visit.date.slice(8))}</span>
          <span className="text-meta text-[11px]">
            {dayText(visit.date, locale, { month: "short" })}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-sm font-medium">
            {visit.workoutId && (
              <Barbell
                weight="duotone"
                className="text-accent-text size-4 shrink-0"
                aria-hidden="true"
              />
            )}
            <span className="truncate">{visit.workoutTitle || t("gym.visit.plain")}</span>
          </span>
          {detail && <span className="text-muted-foreground block truncate text-xs">{detail}</span>}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-0.5 text-xs">
          {visit.time && <span className="font-mono">{visit.time}</span>}
          <span className={visit.club ? "text-meta max-w-32 truncate" : "text-warn"}>
            {visit.club ?? t("gym.visit.uncharged")}
          </span>
        </span>
      </button>
    </li>
  );
}
