import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { ListMagnifyingGlass } from "@phosphor-icons/react";
import { useState } from "react";
import { PAGE_SIZE } from "../../shared/limits.ts";
import { useRecords } from "../api/use-car.ts";
import { EmptyNote } from "../common/EmptyNote.tsx";
import { money } from "../common/format.ts";
import { Loaded } from "../common/Loaded.tsx";
import { PeriodFilter } from "../common/PeriodFilter.tsx";
import { usePeriod } from "../common/use-period.ts";
import { MonthGroup } from "./MonthGroup.tsx";
import { type TypeChoice, TypeFilter } from "./TypeFilter.tsx";

const PERIODS = ["month", "quarter", "year", "all", "dates"] as const;

/** the history of a car: filters, months with their sums and the records on a line of time */
export function Journal({ car, onOpen }: { car: string; onOpen: (id: string) => void }) {
  const t = useT();
  const locale = useLocale();
  const [type, setType] = useState<TypeChoice>("all");
  const [shown, setShown] = useState(PAGE_SIZE);
  const period = usePeriod<(typeof PERIODS)[number]>("period", "all");
  const records = useRecords({
    ...period.query,
    car,
    type: type === "all" ? undefined : type,
    shown: String(shown),
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <TypeFilter value={type} onChange={setType} />
      <PeriodFilter values={PERIODS} state={period} words="periods" />
      <Loaded query={records}>
        {({ car: found, entries, total, cost, months, consumption }) => {
          const currency = found?.currency ?? "RUB";
          if (entries.length === 0) {
            return (
              <EmptyNote
                icon={ListMagnifyingGlass}
                title={t("journal.empty")}
                text={t("journal.emptyText")}
              />
            );
          }
          return (
            <>
              <p className="text-muted-foreground font-mono text-xs tabular-nums">
                {t("journal.total", { n: total, sum: money(cost, currency, locale) })}
              </p>
              {months.map((month) => {
                const own = entries.filter((entry) => entry.date.startsWith(month.key));
                return (
                  own.length > 0 && (
                    <MonthGroup
                      key={month.key}
                      month={month}
                      entries={own}
                      currency={currency}
                      consumption={consumption}
                      onOpen={onOpen}
                    />
                  )
                );
              })}
              {total > entries.length && (
                <Button
                  variant="ghost"
                  className="self-center"
                  onClick={() => setShown(shown + PAGE_SIZE)}
                >
                  {t("more")}
                </Button>
              )}
            </>
          );
        }}
      </Loaded>
    </div>
  );
}
