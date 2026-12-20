import { useLocale } from "@mosaic/sdk/frontend";
import type { EntryView, RecordList } from "../../shared/contract.ts";
import { money, monthTitle } from "../common/format.ts";
import { TimelineEntry } from "./TimelineEntry.tsx";

export function MonthGroup({
  month,
  entries,
  currency,
  consumption,
  onOpen,
}: {
  month: RecordList["months"][number];
  entries: readonly EntryView[];
  currency: string;
  consumption: RecordList["consumption"];
  onOpen: (id: string) => void;
}) {
  const locale = useLocale();
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-baseline justify-between gap-3 px-1 text-[17px] font-semibold">
        <span className="first-letter:uppercase">{monthTitle(month.key, locale)}</span>
        <span className="text-muted-foreground text-sm font-medium tabular-nums">
          {money(month.cost, currency, locale)}
        </span>
      </h2>
      <ol>
        {entries.map((entry) => (
          <TimelineEntry
            key={entry.id}
            entry={entry}
            currency={currency}
            consumption={consumption[entry.id]}
            onOpen={onOpen}
          />
        ))}
      </ol>
    </section>
  );
}
