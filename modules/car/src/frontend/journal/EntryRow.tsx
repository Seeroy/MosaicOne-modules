import { useLocale, useT } from "@mosaic/sdk/frontend";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListRow } from "@mosaic/ui/components/list-row";
import type { EntryView } from "../../shared/contract.ts";
import { money, number, shortDay } from "../common/format.ts";
import { entryLook } from "./entry-look.ts";
import { entryTitle } from "./entry-title.ts";

export function EntryRow({
  entry,
  currency,
  onOpen,
}: {
  entry: EntryView;
  currency: string;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const look = entryLook(entry);
  const note = [
    shortDay(entry.date, locale),
    entry.odometer === null ? "" : t("units.km", { n: number(entry.odometer, locale) }),
    entry.place ?? "",
  ].filter(Boolean);
  return (
    <ListRow
      lead={<IconTile icon={look.icon} tone={look.tone} />}
      title={entryTitle(entry, t, locale)}
      note={note.join(", ")}
      end={entry.cost === null ? undefined : money(entry.cost, currency, locale)}
      chevron
      onClick={() => onOpen(entry.id)}
    />
  );
}
