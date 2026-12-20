import { useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { PencilSimpleLine, Plus } from "@phosphor-icons/react";
import { type FormEvent, useId, useState } from "react";
import type { SubjectName } from "../../shared/contract.ts";
import { MAX_NAME } from "../../shared/limits.ts";
import { LESSON_KINDS } from "../../shared/states.ts";
import { useStudyAction } from "../api/use-study-action.ts";
import { DateField } from "../common/DateField.tsx";
import { SectionCard } from "../common/SectionCard.tsx";
import { SubjectSuggestions } from "../items/SubjectSuggestions.tsx";
import { isLessonKind, type LessonDraft, lessonDraft, lessonInput } from "./lesson-draft.ts";

const WEEKS = ["1", "4", "8", "16"];

/** lessons that are in no calendar, once or every week */
export function ManualLessonCard({
  subjects,
  today,
}: {
  subjects: readonly SubjectName[];
  today: string;
}) {
  const t = useT();
  const listId = useId();
  const { act, busy } = useStudyAction();
  const [draft, setDraft] = useState(() => lessonDraft(today));
  const set = (patch: Partial<LessonDraft>): void => setDraft({ ...draft, ...patch });
  const ready = draft.subject.trim() !== "" && draft.date !== "";

  const add = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (await act("study.add_lessons", lessonInput(draft))) set({ subject: "" });
  };

  return (
    <SectionCard icon={PencilSimpleLine} title={t("manual.title")}>
      <form onSubmit={(event) => void add(event)} className="flex flex-col gap-3">
        <Input
          value={draft.subject}
          onChange={(event) => set({ subject: event.target.value })}
          list={listId}
          maxLength={MAX_NAME}
          placeholder={t("fields.subject")}
          aria-label={t("fields.subject")}
        />
        <SubjectSuggestions id={listId} subjects={subjects} />
        <div className="flex flex-wrap gap-3">
          <DateField
            label={t("manual.date")}
            value={draft.date}
            onChange={(date) => set({ date })}
          />
          <DateField
            label={t("manual.time")}
            type="time"
            value={draft.start}
            onChange={(start) => set({ start })}
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <SelectField
            aria-label={t("manual.kind")}
            className="min-w-36 flex-1"
            value={draft.kind}
            onValueChange={(kind) => isLessonKind(kind) && set({ kind })}
            options={["any", ...LESSON_KINDS].map((kind) => ({
              value: kind,
              label: t(`kind.${kind}`),
            }))}
          />
          <SelectField
            aria-label={t("manual.repeat")}
            className="min-w-36 flex-1"
            value={draft.weeks}
            onValueChange={(weeks) => set({ weeks })}
            options={WEEKS.map((weeks) => ({
              value: weeks,
              label: weeks === "1" ? t("manual.once") : t("manual.weeks", { n: Number(weeks) }),
            }))}
          />
        </div>
        <Button type="submit" className="w-fit" loading={busy} disabled={!ready}>
          <Plus weight="bold" aria-hidden="true" />
          {t("manual.add")}
        </Button>
      </form>
    </SectionCard>
  );
}
