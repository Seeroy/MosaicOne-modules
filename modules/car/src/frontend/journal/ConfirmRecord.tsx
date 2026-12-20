import { useT } from "@mosaic/sdk/frontend";
import { FormSheet } from "@mosaic/ui/components/form-sheet";
import { IconTile } from "@mosaic/ui/components/icon-tile";
import { ListCard } from "@mosaic/ui/components/list-card";
import { NoteBox } from "@mosaic/ui/components/note-box";
import { Button } from "@mosaic/ui/components/ui/button";
import { Check, Trash } from "@phosphor-icons/react";
import type { CarView, CheckData } from "../../shared/contract.ts";
import type { RepairItem } from "../../shared/input.ts";
import type { EntryType } from "../../shared/kinds.ts";
import { dayText } from "../common/format.ts";
import { Problem } from "../common/Problem.tsx";
import type { RecordDraft } from "../record/draft.ts";
import { FactRow } from "./FactRow.tsx";
import { TYPE_ICONS, TYPE_TONES } from "./type-icons.ts";
import { useDraftFacts } from "./use-draft-facts.ts";

/** the record as it will be written, saved only by the button */
export function ConfirmRecord({
  type,
  draft,
  lines,
  car,
  check,
  saving,
  error,
  onSave,
  onEdit,
  onClose,
}: {
  type: EntryType;
  draft: RecordDraft;
  lines: readonly RepairItem[];
  car: CarView | undefined;
  check: CheckData;
  saving: boolean;
  error: unknown;
  onSave: () => void;
  onEdit: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const { title, facts, locale } = useDraftFacts(type, draft, lines, car);
  const warnings = [
    ...(check.duplicate
      ? [t("warnings.duplicateOn", { day: dayText(check.duplicate.date, locale) })]
      : []),
    ...check.warnings,
  ];
  return (
    <FormSheet
      title={t("confirm.question")}
      tall={false}
      onClose={onClose}
      footer={
        <>
          <Button variant="primary" className="h-12 flex-1" loading={saving} onClick={onSave}>
            <Check weight="bold" aria-hidden="true" />
            {t("confirm.save")}
          </Button>
          <Button variant="outline" className="h-12" disabled={saving} onClick={onEdit}>
            {t("confirm.edit")}
          </Button>
          <Button
            variant="destructive"
            className="size-12"
            size="icon"
            aria-label={t("confirm.drop")}
            disabled={saving}
            onClick={onClose}
          >
            <Trash />
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-3 px-1">
        <IconTile icon={TYPE_ICONS[type]} tone={TYPE_TONES[type]} size="lg" />
        <div className="flex min-w-0 flex-col">
          <p className="text-[17px] leading-snug font-semibold">{title}</p>
          <p className="text-muted-foreground text-[13px]">{t("confirm.draft")}</p>
        </div>
      </div>
      <ListCard>
        {facts.map((fact) => (
          <FactRow key={fact.label} {...fact} />
        ))}
      </ListCard>
      {warnings.map((warning) => (
        <NoteBox key={warning} tone="warn">
          {warning}
        </NoteBox>
      ))}
      {error !== null && <Problem error={error} />}
    </FormSheet>
  );
}
