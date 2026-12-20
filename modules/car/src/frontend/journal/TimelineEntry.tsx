import { useLocale, useT } from "@mosaic/sdk/frontend";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { Card } from "@mosaic/ui/components/ui/card";
import type { EntryView } from "../../shared/contract.ts";
import { money, number, shortDay } from "../common/format.ts";
import { entryLook } from "./entry-look.ts";
import { entryTitle } from "./entry-title.ts";
import { SOURCE_ICONS } from "./source-icons.ts";

/** one record on the line of time: the sign of its kind and a card with what happened */
export function TimelineEntry({
  entry,
  currency,
  consumption,
  onOpen,
}: {
  entry: EntryView;
  currency: string;
  consumption: number | undefined;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const look = entryLook(entry);
  const Source = SOURCE_ICONS[entry.source];
  return (
    <li className="group relative flex gap-3 pb-3">
      <span
        aria-hidden="true"
        className="bg-border absolute top-9 bottom-0 left-[1.125rem] w-px group-last:hidden"
      />
      <IconTile icon={look.icon} tone={look.tone} round className="mt-3" />
      <Card className="min-w-0 flex-1 p-0">
        <button
          type="button"
          onClick={() => onOpen(entry.id)}
          className="hover:bg-track focus-visible:ring-ring flex cursor-pointer flex-col gap-1.5 px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
        >
          <span className="flex items-start gap-3">
            <span className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">
              {entryTitle(entry, t, locale)}
            </span>
            {entry.cost !== null && (
              <span className="shrink-0 text-[15px] font-semibold tabular-nums">
                {money(entry.cost, currency, locale)}
              </span>
            )}
          </span>
          <span className="text-muted-foreground flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px]">
            <span>{shortDay(entry.date, locale)}</span>
            {entry.odometer !== null && (
              <span className="bg-track text-foreground rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums">
                {t("units.km", { n: number(entry.odometer, locale) })}
              </span>
            )}
            {entry.place && <span className="min-w-0 truncate">{entry.place}</span>}
            {Source && (
              <>
                <Source className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="sr-only">{t(`sources.${entry.source}`)}</span>
              </>
            )}
          </span>
          {consumption !== undefined && (
            <span className="text-muted-foreground text-[13px] tabular-nums">
              {t("units.per100", { n: number(consumption, locale, 1) })}
            </span>
          )}
        </button>
      </Card>
    </li>
  );
}
