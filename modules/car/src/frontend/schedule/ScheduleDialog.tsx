import { useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { ListChecks, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import type { ScheduleView } from "../../shared/contract.ts";
import { ScheduleBody } from "../../shared/input.ts";
import { useSave } from "../api/use-save.ts";
import { Problem } from "../common/Problem.tsx";
import { draftOf, emptyLine, type LineDraft, lineOf } from "./lines.ts";
import { ScheduleLineEditor } from "./ScheduleLineEditor.tsx";

/** the whole schedule at once, saving replaces it */
export function ScheduleDialog({
  car,
  schedule,
  onClose,
}: {
  car: string;
  schedule: readonly ScheduleView[];
  onClose: () => void;
}) {
  const t = useT();
  const save = useSave("/schedule");
  const [lines, setLines] = useState<LineDraft[]>(() =>
    schedule.length > 0 ? schedule.map(draftOf) : [emptyLine()],
  );
  const [changed, setChanged] = useState(false);
  const body = { car, source: "manual" as const, items: lines.map(lineOf) };
  const change = (next: LineDraft[]): void => {
    setLines(next);
    setChanged(true);
  };
  return (
    <EditorDialog
      open
      onClose={onClose}
      mark={
        <EditorMark>
          <ListChecks weight="duotone" />
        </EditorMark>
      }
      label={t("schedule.title")}
      dirty={changed}
      saving={save.isPending}
      canSave={changed && ScheduleBody.safeParse(body).success}
      onSave={() => save.mutate(body, { onSuccess: onClose })}
    >
      {lines.map((line) => (
        <ScheduleLineEditor
          key={line.key}
          line={line}
          onChange={(next) => change(lines.map((one) => (one.key === next.key ? next : one)))}
          onRemove={() => change(lines.filter((one) => one.key !== line.key))}
        />
      ))}
      <Button
        variant="outline"
        className="self-start"
        onClick={() => change([...lines, emptyLine()])}
      >
        <Plus weight="bold" aria-hidden="true" />
        {t("schedule.addLine")}
      </Button>
      {save.error !== null && <Problem error={save.error} />}
    </EditorDialog>
  );
}
