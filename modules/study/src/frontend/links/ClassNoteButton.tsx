import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { NotePencil } from "@phosphor-icons/react";
import { useTakeNote } from "./use-take-note.ts";

export function ClassNoteButton({
  subjectId,
  date,
  when,
}: {
  subjectId: string;
  date: string;
  /** the day as the row says it */
  when: string;
}) {
  const t = useT();
  const { take, busy } = useTakeNote();
  const label = t("notes.addFor", { when });
  return (
    <Tooltip content={label}>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        disabled={busy}
        onClick={() => void take(subjectId, date)}
      >
        <NotePencil weight="duotone" />
      </Button>
    </Tooltip>
  );
}
