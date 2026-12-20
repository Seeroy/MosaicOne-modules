import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { cn } from "@mosaic/ui/lib/utils";
import { CheckCircle, Plus } from "@phosphor-icons/react";
import type { MarkableDay } from "../../../shared/gym/contract.ts";
import { dayText } from "../../../shared/days.ts";
import { chargeNote } from "./charge-note.ts";
import { dayLabel } from "./day-label.ts";

/** One of the days that can still be marked: a tap marks it, a marked one opens its visit */
export function DayTile({
  day,
  today,
  busy,
  onMark,
  onOpen,
}: {
  day: MarkableDay;
  today: string;
  busy: boolean;
  onMark: () => void;
  onOpen: (visitId: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const [visit, ...others] = day.visits;
  const main = day.date === today;
  const label = dayLabel(day.date, today, locale, t);
  return (
    <li
      className={cn(
        "rounded-control flex min-w-0 flex-col gap-2 border p-3",
        visit ? "bg-accent-soft border-transparent" : "border-border-strong border-dashed",
      )}
    >
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-meta font-mono text-xs">{dayText(day.date, locale)}</span>
      </p>
      {visit ? (
        <button
          type="button"
          onClick={() => onOpen(visit.id)}
          className="focus-visible:ring-ring rounded-small flex min-h-10 items-center gap-2 text-left text-[13px] outline-none focus-visible:ring-2"
        >
          <CheckCircle
            weight="duotone"
            className="text-accent-text size-6 shrink-0"
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span className="block truncate font-medium">
              {visit.workoutTitle || t("gym.days.marked")}
            </span>
            <span className="text-muted-foreground block truncate text-xs">
              {[visit.time, others.length > 0 && t("gym.days.more", { n: others.length })]
                .filter(Boolean)
                .join(" · ") ||
                (visit.club ?? t("gym.visit.uncharged"))}
            </span>
          </span>
        </button>
      ) : (
        <>
          <Button
            variant={main ? "primary" : "secondary"}
            disabled={busy}
            onClick={onMark}
            aria-label={t("gym.days.markOn", { day: label })}
          >
            <Plus weight="bold" aria-hidden="true" />
            {t("gym.days.mark")}
          </Button>
          <p className="text-muted-foreground text-xs">{chargeNote(day, locale, t)}</p>
        </>
      )}
    </li>
  );
}
