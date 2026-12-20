import { RelatedRecords, useT } from "@mosaic/sdk/frontend";
import { EditorDialog, editorTitle } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Textarea } from "@mosaic/ui/components/ui/textarea";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Timer, Trash } from "@phosphor-icons/react";
import { useId, useState } from "react";
import {
  addInput,
  draftOf,
  type EntryDraft,
  isChanged,
  problemOf,
  updateInput,
} from "./entry-draft.ts";
import { ProjectSuggestions } from "./ProjectSuggestions.tsx";
import { TimeField } from "./TimeField.tsx";
import { useWorkAction } from "./use-work-action.ts";
import type { Entry, Project } from "./work-api.ts";

/** One entry, also a past one, or a new one written down after the fact */
export function EntryDialog({
  open,
  entry,
  projects,
  now,
  onClose,
}: {
  open: boolean;
  /** undefined for a new one */
  entry: Entry | undefined;
  projects: readonly Project[];
  /** the owner's wall clock, `YYYY-MM-DDTHH:mm` */
  now: string;
  onClose: () => void;
}) {
  const t = useT();
  const listId = useId();
  const { act, busy } = useWorkAction();
  const [base] = useState(() => draftOf(entry, now));
  const [draft, setDraft] = useState(base);
  const problem = problemOf(draft, now, entry ? base : null);
  const dirty = isChanged(base, draft);
  const set = (patch: Partial<EntryDraft>): void => setDraft({ ...draft, ...patch });

  const save = async (): Promise<void> => {
    const done = entry
      ? await act("work.update", updateInput(entry, draft))
      : await act("work.add", addInput(draft));
    if (done) onClose();
  };
  const remove = async (id: string): Promise<void> => {
    if (await act("work.remove", { id })) onClose();
  };

  return (
    <EditorDialog
      open={open}
      name={base.project}
      onClose={onClose}
      mark={
        <EditorMark>
          <Timer weight="duotone" />
        </EditorMark>
      }
      label={entry ? t("entry.title") : t("entry.new")}
      dirty={dirty}
      saving={busy}
      // a new entry is worth saving as it is offered, an old one only once changed
      canSave={problem === null && (entry === undefined || dirty)}
      onSave={() => void save()}
      actions={
        entry && (
          <Tooltip content={t("entry.delete")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("entry.delete")}
              disabled={busy}
              // the hub asks before anything is deleted
              onClick={() => void remove(entry.id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      <input
        value={draft.project}
        onChange={(event) => set({ project: event.target.value })}
        list={listId}
        maxLength={100}
        placeholder={t("fields.project")}
        aria-label={t("fields.project")}
        className={editorTitle}
      />
      <ProjectSuggestions id={listId} projects={projects} />
      <div className="flex flex-wrap gap-3">
        <TimeField
          label={t("fields.start")}
          value={draft.start}
          onChange={(start) => set({ start })}
        />
        <TimeField label={t("fields.end")} value={draft.end} onChange={(end) => set({ end })} />
      </div>
      {problem && (
        <p role="alert" className="text-danger text-[13px]">
          {t(`problems.${problem}`)}
        </p>
      )}
      <Input
        value={draft.tags}
        onChange={(event) => set({ tags: event.target.value })}
        placeholder={t("fields.tags")}
        aria-label={t("fields.tags")}
      />
      <Textarea
        value={draft.note}
        onChange={(event) => set({ note: event.target.value })}
        maxLength={1000}
        placeholder={t("fields.note")}
        aria-label={t("fields.note")}
      />
      {entry && <RelatedRecords entity="entry" id={entry.id} />}
    </EditorDialog>
  );
}
