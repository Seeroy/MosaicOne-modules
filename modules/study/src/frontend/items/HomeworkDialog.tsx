import { useLocale, useT } from "@mosaic/sdk/frontend";
import { EditorDialog, editorTitle } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Textarea } from "@mosaic/ui/components/ui/textarea";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Notebook, Trash } from "@phosphor-icons/react";
import { useId, useState } from "react";
import type { HomeworkView, SubjectName } from "../../shared/contract.ts";
import { MAX_NAME, MAX_TEXT } from "../../shared/limits.ts";
import { useStudyAction } from "../api/use-study-action.ts";
import { longDay } from "../common/dates.ts";
import { FileSection } from "../files/FileSection.tsx";
import { ItemLinks, type ItemLinksView } from "../links/ItemLinks.tsx";
import { DueFields } from "./DueFields.tsx";
import {
  type HomeworkDraft,
  homeworkDraft,
  homeworkInput,
  isChanged,
  isReady,
} from "./homework-draft.ts";
import { SubjectSuggestions } from "./SubjectSuggestions.tsx";

export function HomeworkDialog({
  open,
  homework,
  subjects,
  today,
  subject = "",
  links,
  onClose,
}: {
  open: boolean;
  /** undefined for a new one */
  homework: HomeworkView | undefined;
  subjects: readonly SubjectName[];
  today: string;
  /** the subject a new one starts with */
  subject?: string;
  /** with a saved one */
  links?: ItemLinksView;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const listId = useId();
  const { act, busy } = useStudyAction();
  const [base] = useState(() => homeworkDraft(homework, today, subject));
  const [draft, setDraft] = useState(base);
  const dirty = isChanged(base, draft);
  const set = (patch: Partial<HomeworkDraft>): void => setDraft({ ...draft, ...patch });

  const save = async (): Promise<void> => {
    const input = homeworkInput(draft);
    const done = homework
      ? await act("study.update_homework", { id: homework.id, ...input })
      : await act("study.add_homework", input);
    if (done) onClose();
  };
  const remove = async (id: string): Promise<void> => {
    if (await act("study.remove_homework", { id })) onClose();
  };

  return (
    <EditorDialog
      open={open}
      name={base.text}
      onClose={onClose}
      mark={
        <EditorMark>
          <Notebook weight="duotone" />
        </EditorMark>
      }
      label={homework ? t("homework.title") : t("homework.add")}
      dirty={dirty}
      saving={busy}
      canSave={isReady(draft) && (homework === undefined || dirty)}
      onSave={() => void save()}
      actions={
        homework && (
          <Tooltip content={t("homework.delete")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("homework.delete")}
              disabled={busy}
              // the hub asks before anything is deleted
              onClick={() => void remove(homework.id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      <input
        value={draft.subject}
        onChange={(event) => set({ subject: event.target.value })}
        list={listId}
        maxLength={MAX_NAME}
        placeholder={t("fields.subject")}
        aria-label={t("fields.subject")}
        className={editorTitle}
      />
      <SubjectSuggestions id={listId} subjects={subjects} />
      <Textarea
        value={draft.text}
        onChange={(event) => set({ text: event.target.value })}
        maxLength={MAX_TEXT}
        placeholder={t("fields.task")}
        aria-label={t("fields.task")}
      />
      <DueFields draft={draft} onChange={set} />
      {homework?.due && !dirty && (
        <p className="bg-accent-soft rounded-small px-3 py-2 text-[13px]">
          {t("due.resolved", { date: longDay(homework.due.date, locale) })}
          {homework.due.time && <span className="font-mono"> {homework.due.time}</span>}
        </p>
      )}
      {homework ? (
        <FileSection target={homework.id} role="assignment" files={homework.files} />
      ) : (
        <p className="text-meta text-xs">{t("files.afterSave")}</p>
      )}
      {homework && links && (
        <ItemLinks
          kind="homework"
          id={homework.id}
          done={homework.done}
          dirty={dirty}
          links={links}
        />
      )}
    </EditorDialog>
  );
}
