import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { SelectField } from "@mosaic/ui/components/select-field";
import { CalendarBlank, Chalkboard, Infinity as NoDate } from "@phosphor-icons/react";
import { LESSON_KINDS } from "../../shared/states.ts";
import { DateField } from "../common/DateField.tsx";
import type { HomeworkDraft } from "./homework-draft.ts";

const isKind = (value: string): value is HomeworkDraft["lessonKind"] =>
  value === "any" || LESSON_KINDS.some((kind) => kind === value);

/** when a homework is wanted: at a coming lesson, on a date, or whenever */
export function DueFields({
  draft,
  onChange,
}: {
  draft: HomeworkDraft;
  onChange: (patch: Partial<HomeworkDraft>) => void;
}) {
  const t = useT();
  return (
    <div className="flex flex-col gap-3">
      <Segmented
        label={t("due.label")}
        value={draft.mode}
        onChange={(mode) => onChange({ mode })}
        options={[
          { value: "next_lesson", label: t("due.mode.next_lesson"), icon: Chalkboard },
          { value: "date", label: t("due.mode.date"), icon: CalendarBlank },
          { value: "none", label: t("due.mode.none"), icon: NoDate },
        ]}
      />
      {draft.mode === "date" && (
        <DateField
          label={t("due.date")}
          value={draft.date}
          onChange={(date) => onChange({ date })}
        />
      )}
      {draft.mode === "next_lesson" && (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <SelectField
              aria-label={t("due.kind")}
              className="min-w-44 flex-1"
              value={draft.lessonKind}
              onValueChange={(kind) => isKind(kind) && onChange({ lessonKind: kind })}
              options={["any", ...LESSON_KINDS].map((kind) => ({
                value: kind,
                label: t(`due.of.${kind}`),
              }))}
            />
            <DateField
              label={t("due.after")}
              value={draft.after}
              onChange={(after) => onChange({ after })}
            />
          </div>
          <p className="text-muted-foreground text-xs">{t("due.hint")}</p>
        </>
      )}
    </div>
  );
}
