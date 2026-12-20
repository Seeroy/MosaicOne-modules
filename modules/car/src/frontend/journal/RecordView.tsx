import { RelatedRecords, useLocale, useT } from "@mosaic/sdk/frontend";
import { FormSheet } from "@mosaic/ui/components/form-sheet";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListCard } from "@mosaic/ui/components/list-card";
import { NoteBox } from "@mosaic/ui/components/note-box";
import { Button } from "@mosaic/ui/components/ui/button";
import { PencilSimple, Trash } from "@phosphor-icons/react";
import type { EntryDetail } from "../../shared/contract.ts";
import { useCarAction } from "../api/use-car-action.ts";
import { AttachedFiles } from "../common/AttachedFiles.tsx";
import { dayText, money, number } from "../common/format.ts";
import { entryTitle } from "./entry-title.ts";
import { FactRow } from "./FactRow.tsx";
import { RecordLines } from "./RecordLines.tsx";
import { TYPE_ICONS, TYPE_TONES } from "./type-icons.ts";
import { useEntryFacts } from "./use-entry-facts.ts";

export function RecordView({
  detail,
  onEdit,
  onClose,
}: {
  detail: EntryDetail;
  onEdit: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { entry, currency } = detail;
  const facts = useEntryFacts(entry, currency);
  const { act, busy } = useCarAction();
  const when = [
    dayText(entry.date, locale),
    entry.odometer === null ? "" : t("units.km", { n: number(entry.odometer, locale) }),
  ].filter(Boolean);
  const remove = async (): Promise<void> => {
    if (await act("car.remove_record", { id: entry.id })) onClose();
  };
  return (
    <FormSheet
      title={t(`types.${entry.type}`)}
      onClose={onClose}
      headerActions={
        <Button variant="ghost" size="icon" aria-label={t("record.edit")} onClick={onEdit}>
          <PencilSimple />
        </Button>
      }
    >
      <div className="flex flex-col items-center gap-2 py-2 text-center">
        <IconTile icon={TYPE_ICONS[entry.type]} tone={TYPE_TONES[entry.type]} size="lg" />
        {entry.cost !== null && (
          <p className="text-[40px] leading-none font-semibold tracking-tight tabular-nums">
            {money(entry.cost, currency, locale)}
          </p>
        )}
        <p className="text-[17px] leading-snug font-medium">{entryTitle(entry, t, locale)}</p>
        <p className="text-muted-foreground text-[13px] tabular-nums">{when.join(", ")}</p>
      </div>
      {facts.length > 0 && (
        <ListCard>
          {facts.map((fact) => (
            <FactRow key={fact.label} {...fact} />
          ))}
        </ListCard>
      )}
      {entry.items.length > 0 && (
        <RecordLines items={entry.items} total={entry.cost} currency={currency} />
      )}
      {entry.note && <NoteBox>{entry.note}</NoteBox>}
      <AttachedFiles
        id={entry.id}
        files={detail.files}
        title={t("files.title")}
        upload="/record/file"
      />
      <RelatedRecords entity="record" id={entry.id} />
      <Button
        variant="destructive"
        className="h-12 shrink-0"
        disabled={busy}
        onClick={() => void remove()}
      >
        <Trash aria-hidden="true" />
        {t("record.remove")}
      </Button>
    </FormSheet>
  );
}
