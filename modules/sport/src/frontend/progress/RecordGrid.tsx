import { useLocale, useNavigate, useT } from "@mosaic/sdk/frontend";
import { Card } from "@mosaic/ui/components/ui/card";
import { Trophy } from "@phosphor-icons/react";
import type { RecordView } from "../../shared/contract.ts";
import { formatSets, recordValue } from "../../shared/format.ts";
import { dayText } from "../common/dates.ts";

/** the bests of an exercise, each leads to the workout that set it */
export function RecordGrid({ records }: { records: readonly RecordView[] }) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {records.map((record) => (
        <li key={record.type} className="flex">
          <button
            type="button"
            onClick={() => navigate(`/m/sport/${record.workoutId}`)}
            className="focus-visible:ring-ring rounded-card flex w-full cursor-pointer text-left outline-none focus-visible:ring-2"
          >
            <Card className="w-full gap-1 p-4">
              <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
                <Trophy weight="duotone" className="text-accent-text size-4" aria-hidden="true" />
                {t(`record.${record.type}`)}
              </span>
              <span className="font-mono text-2xl font-medium tracking-tight tabular-nums">
                {recordValue(record, locale)}
              </span>
              <span className="text-meta font-mono text-xs">
                {dayText(record.date, locale, { day: "numeric", month: "short", year: "numeric" })}
                {record.set && ` · ${formatSets([record.set], locale)}`}
              </span>
              {record.type === "e1rm" && (
                <span className="text-meta text-[11px]">{t("record.e1rmHint")}</span>
              )}
            </Card>
          </button>
        </li>
      ))}
    </ul>
  );
}
