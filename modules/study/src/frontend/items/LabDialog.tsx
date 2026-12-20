import { useT } from "@mosaic/sdk/frontend";
import { EditorDialog, editorTitle } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { Textarea } from "@mosaic/ui/components/ui/textarea";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Flask, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { LabView } from "../../shared/contract.ts";
import { MAX_NAME, MAX_NOTE } from "../../shared/limits.ts";
import { LAB_STATUSES, type LabStatus } from "../../shared/states.ts";
import { useStudyAction } from "../api/use-study-action.ts";
import { DateField } from "../common/DateField.tsx";
import { FileSection } from "../files/FileSection.tsx";
import { ItemLinks, type ItemLinksView } from "../links/ItemLinks.tsx";
import { STATUS_ICONS } from "../subjects/status-look.ts";
import { isLabChanged, type LabDraft, labDraft, labInput } from "./lab-draft.ts";

const isStatus = (value: string): value is LabStatus =>
  LAB_STATUSES.some((status) => status === value);

export function LabDialog({
  open,
  lab,
  links,
  onClose,
}: {
  open: boolean;
  lab: LabView;
  links: ItemLinksView;
  onClose: () => void;
}) {
  const t = useT();
  const { act, busy } = useStudyAction();
  const [base] = useState(() => labDraft(lab));
  const [draft, setDraft] = useState(base);
  const dirty = isLabChanged(base, draft);
  const set = (patch: Partial<LabDraft>): void => setDraft({ ...draft, ...patch });

  const save = async (): Promise<void> => {
    if (await act("study.set_lab", { id: lab.id, ...labInput(base, draft) })) onClose();
  };
  const remove = async (): Promise<void> => {
    if (await act("study.remove_lab", { id: lab.id })) onClose();
  };

  return (
    <EditorDialog
      open={open}
      name={base.title}
      onClose={onClose}
      mark={
        <EditorMark>
          <Flask weight="duotone" />
        </EditorMark>
      }
      label={`${t("lab.title")} · ${lab.subject}`}
      dirty={dirty}
      saving={busy}
      canSave={dirty && draft.title.trim() !== ""}
      onSave={() => void save()}
      actions={
        <Tooltip content={t("lab.delete")}>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("lab.delete")}
            disabled={busy}
            onClick={() => void remove()}
          >
            <Trash />
          </Button>
        </Tooltip>
      }
    >
      <input
        value={draft.title}
        onChange={(event) => set({ title: event.target.value })}
        maxLength={MAX_NAME}
        placeholder={t("fields.title")}
        aria-label={t("fields.title")}
        className={editorTitle}
      />
      <div className="flex flex-wrap items-end gap-3">
        <SelectField
          aria-label={t("lab.status")}
          className="min-w-44 flex-1"
          value={draft.status}
          onValueChange={(status) => isStatus(status) && set({ status })}
          options={LAB_STATUSES.map((status) => ({
            value: status,
            label: t(`status.${status}`),
            icon: STATUS_ICONS[status],
          }))}
        />
        <DateField label={t("lab.due")} value={draft.due} onChange={(due) => set({ due })} />
      </div>
      <Textarea
        value={draft.note}
        onChange={(event) => set({ note: event.target.value })}
        maxLength={MAX_NOTE}
        placeholder={t("fields.note")}
        aria-label={t("fields.note")}
      />
      <FileSection
        target={lab.id}
        role="assignment"
        title={t("files.assignment")}
        files={lab.files.filter((file) => file.role !== "report")}
      />
      <FileSection
        target={lab.id}
        role="report"
        title={t("files.report")}
        files={lab.files.filter((file) => file.role === "report")}
      />
      <ItemLinks
        kind="lab"
        id={lab.id}
        done={lab.status === "submitted"}
        dirty={dirty}
        links={links}
      />
    </EditorDialog>
  );
}
