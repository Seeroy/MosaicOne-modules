import { useLocale, useT } from "@mosaic/sdk/frontend";
import { CaretRight } from "@phosphor-icons/react";
import type { NightView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { dayRow } from "../common/dates.ts";
import { ScoreBadge } from "../common/ScoreBadge.tsx";

export function NightRow({ night, onOpen }: { night: NightView; onOpen: () => void }) {
  const t = useT();
  const locale = useLocale();
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="rounded-small focus-visible:ring-ring hover:bg-surface-warm -mx-2 flex min-h-12 w-[calc(100%+1rem)] cursor-pointer items-center gap-3 px-2 py-2 text-left outline-none focus-visible:ring-2"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[13.5px] font-medium">{dayRow(night.date, locale)}</span>
          <span className="text-muted-foreground truncate text-xs">
            {[
              night.bedTime && night.wakeTime ? `${night.bedTime} - ${night.wakeTime}` : null,
              night.feeling === null ? null : t(`feeling.${night.feeling}`),
              night.note || null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
        <span className="font-mono text-sm whitespace-nowrap">
          {formatMinutes(night.asleep, locale)}
        </span>
        <ScoreBadge score={night.quality.score} level={night.quality.level} />
        <CaretRight weight="bold" className="text-meta size-3.5 shrink-0" aria-hidden="true" />
      </button>
    </li>
  );
}
