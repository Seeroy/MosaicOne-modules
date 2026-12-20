import { useLocale, useT } from "@mosaic/sdk/frontend";
import { UiSchema } from "@mosaic/ui/components/ui-schema/render";
import { CaretRight } from "@phosphor-icons/react";
import type { ExerciseSummary } from "../../shared/contract.ts";
import { recordValue } from "../../shared/format.ts";
import { dayText } from "../common/dates.ts";
import { KindMark } from "../common/KindMark.tsx";

export function ExerciseRow({
  exercise,
  onOpen,
}: {
  exercise: ExerciseSummary;
  onOpen: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { headline } = exercise;
  return (
    <li className="border-border border-b last:border-b-0">
      <button
        type="button"
        onClick={onOpen}
        className="focus-visible:ring-ring rounded-control hover:bg-surface-warm flex w-full cursor-pointer items-center gap-3 p-2 text-left transition-colors outline-none focus-visible:ring-2 motion-reduce:transition-none"
      >
        <KindMark kind={exercise.kind} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">{exercise.name}</span>
          <span className="text-meta font-mono text-xs">
            {t("progress.sessions", { n: exercise.sessions, last: dayText(exercise.last, locale) })}
          </span>
        </span>
        {exercise.spark.length > 1 && (
          <span className="max-sm:hidden" aria-hidden="true">
            <UiSchema
              schema={{ type: "chart", kind: "sparkline", values: [...exercise.spark] }}
              options={{ locale }}
            />
          </span>
        )}
        {headline && (
          <span className="flex shrink-0 flex-col items-end">
            <span className="font-mono text-sm font-medium tabular-nums">
              {recordValue(headline, locale)}
            </span>
            <span className="text-meta text-[11px]">{t(`record.${headline.type}`)}</span>
          </span>
        )}
        <CaretRight className="text-meta size-4 shrink-0" aria-hidden="true" />
      </button>
    </li>
  );
}
