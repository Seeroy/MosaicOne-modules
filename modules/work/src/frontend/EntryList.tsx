import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Card } from "@mosaic/ui/components/ui/card";
import { EntryRow } from "./EntryRow.tsx";
import { formatDay } from "./period.ts";
import type { Entry } from "./work-api.ts";

/** The entries of the period under the days they started on, the newest first */
export function EntryList({
  entries,
  onOpen,
}: {
  entries: readonly Entry[];
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  if (entries.length === 0) return null;
  const days = Map.groupBy(entries, (entry) => entry.start.slice(0, 10));
  return (
    <Card className="gap-3 p-[18px]">
      <h2 className="text-sm font-semibold">{t("entries.title")}</h2>
      {[...days].map(([day, ofDay]) => (
        <section key={day} className="flex flex-col gap-0.5">
          <h3 className="text-meta px-2 text-xs font-medium">
            {formatDay(day, locale, { weekday: "short", day: "numeric", month: "long" })}
          </h3>
          <ul className="flex flex-col">
            {ofDay.map((entry) => (
              <li key={entry.id}>
                <EntryRow entry={entry} onOpen={() => onOpen(entry.id)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Card>
  );
}
