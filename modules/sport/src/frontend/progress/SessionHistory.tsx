import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { ClockCounterClockwise } from "@phosphor-icons/react";
import type { ExerciseDetail } from "../../shared/contract.ts";
import { formatSets } from "../../shared/format.ts";
import { dayText } from "../common/dates.ts";
import { SectionCard } from "../common/SectionCard.tsx";

export function SessionHistory({ history }: { history: ExerciseDetail["history"] }) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  return (
    <SectionCard icon={ClockCounterClockwise} title={t("progress.history")} meta={history.length}>
      <ul className="flex flex-col">
        {history.map((session) => (
          <li key={session.workoutId} className="border-border border-b last:border-b-0">
            <button
              type="button"
              onClick={() => navigate(`/m/sport/${session.workoutId}`)}
              className="focus-visible:ring-ring rounded-control hover:bg-surface-warm flex w-full cursor-pointer items-baseline gap-3 px-2 py-2.5 text-left font-mono text-xs transition-colors outline-none focus-visible:ring-2 motion-reduce:transition-none"
            >
              <span className="text-meta w-20 shrink-0">{dayText(session.date, locale)}</span>
              <span className="min-w-0 flex-1 break-words">
                {session.sets.length > 0 ? formatSets(session.sets, locale) : t("progress.noSets")}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
