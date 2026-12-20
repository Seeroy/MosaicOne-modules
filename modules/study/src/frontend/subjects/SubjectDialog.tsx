import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { EditorDialog, editorTitle } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Switch } from "@mosaic/ui/components/ui/switch";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Books, Trash } from "@phosphor-icons/react";
import { useId, useState } from "react";
import type { SubjectDetail, SubjectName } from "../../shared/contract.ts";
import { MAX_NAME } from "../../shared/limits.ts";
import { useStudyAction } from "../api/use-study-action.ts";
import { MergeField } from "./MergeField.tsx";
import {
  isSubjectChanged,
  type SubjectDraft,
  subjectDraft,
  subjectInput,
} from "./subject-draft.ts";

export function SubjectDialog({
  open,
  subject,
  others,
  onClose,
}: {
  open: boolean;
  /** undefined for a new one */
  subject: SubjectDetail["subject"] | undefined;
  others: readonly SubjectName[];
  onClose: () => void;
}) {
  const t = useT();
  const navigate = useNavigate();
  const archivedId = useId();
  const { act, busy } = useStudyAction();
  const [base] = useState(() => subjectDraft(subject));
  const [draft, setDraft] = useState(base);
  const dirty = isSubjectChanged(base, draft);
  const set = (patch: Partial<SubjectDraft>): void => setDraft({ ...draft, ...patch });

  const save = async (): Promise<void> => {
    const input = { ...subjectInput(base, draft), ...(subject && { id: subject.id }) };
    if (await act("study.save_subject", input)) onClose();
  };
  const leave = async (tool: string, input: Record<string, unknown>, to: string): Promise<void> => {
    if (!(await act(tool, input))) return;
    onClose();
    navigate(to, { replace: true });
  };

  return (
    <EditorDialog
      open={open}
      name={base.name}
      onClose={onClose}
      mark={
        <EditorMark>
          <Books weight="duotone" />
        </EditorMark>
      }
      label={subject ? t("subject.title") : t("subject.add")}
      dirty={dirty}
      saving={busy}
      canSave={draft.name.trim() !== "" && (subject === undefined || dirty)}
      onSave={() => void save()}
      actions={
        subject && (
          <Tooltip content={t("subject.delete")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("subject.delete")}
              disabled={busy}
              onClick={() =>
                void leave("study.remove_subject", { subject: subject.id }, "/m/study/subjects")
              }
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      <input
        value={draft.name}
        onChange={(event) => set({ name: event.target.value })}
        maxLength={MAX_NAME}
        placeholder={t("fields.subject")}
        aria-label={t("fields.subject")}
        className={editorTitle}
      />
      <Input
        value={draft.teacher}
        onChange={(event) => set({ teacher: event.target.value })}
        maxLength={MAX_NAME}
        placeholder={t("fields.teacher")}
        aria-label={t("fields.teacher")}
      />
      <Input
        value={draft.aliases}
        onChange={(event) => set({ aliases: event.target.value })}
        placeholder={t("fields.aliases")}
        aria-label={t("fields.aliases")}
      />
      <p className="text-meta -mt-2 text-xs">{t("subject.aliasesHint")}</p>
      {subject && (
        <>
          <div className="flex items-center gap-3">
            <Switch
              id={archivedId}
              checked={draft.archived}
              onCheckedChange={(archived) => set({ archived })}
            />
            <label htmlFor={archivedId} className="text-sm">
              {t("subject.archived")}
            </label>
          </div>
          {others.length > 0 && (
            <MergeField
              others={others}
              disabled={busy || dirty}
              onMerge={(into) =>
                void leave(
                  "study.merge_subjects",
                  { from: subject.id, into },
                  `/m/study/subjects/${into}`,
                )
              }
            />
          )}
        </>
      )}
    </EditorDialog>
  );
}
