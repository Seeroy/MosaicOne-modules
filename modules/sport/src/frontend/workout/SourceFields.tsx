import { useLocale, useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { ClipboardText, Sparkle } from "@phosphor-icons/react";
import { WORKOUT_KINDS } from "../../shared/kinds.ts";
import { usePrograms } from "../api/use-sport.ts";
import { KIND_ICON } from "../common/kind-look.ts";
import { exerciseRowOf, type WorkoutForm } from "./workout-draft.ts";

/** the kind of the workout, and for a new one the session of a programme to start from */
export function SourceFields({
  form,
  fresh,
  onChange,
}: {
  form: WorkoutForm;
  fresh: boolean;
  onChange: (patch: Partial<WorkoutForm>) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const programs = usePrograms();
  const sessions = (programs.data?.programs ?? []).flatMap((program) =>
    program.days.map((day) => ({ program, day, value: `${program.id}/${day.key}` })),
  );
  const start = (value: string): void => {
    const found = sessions.find((item) => item.value === value);
    if (!found) return;
    const { program, day } = found;
    onChange({
      program: { id: program.id, day: day.key },
      title: day.name,
      time: form.time || (day.time ?? ""),
      minutes: form.status === "planned" ? String(day.minutes) : form.minutes,
      exercises: day.exercises.map(exerciseRowOf),
    });
  };
  return (
    <div className="flex flex-wrap gap-2">
      <SelectField
        aria-label={t("fields.kind")}
        className="min-w-44 flex-1"
        value={form.kind}
        onValueChange={(value) =>
          onChange({ kind: WORKOUT_KINDS.find((item) => item === value) ?? "auto" })
        }
        options={[
          { value: "auto", label: t("fields.kindAuto"), icon: Sparkle },
          ...WORKOUT_KINDS.map((kind) => ({
            value: kind,
            label: t(`kinds.${kind}`),
            icon: KIND_ICON[kind],
          })),
        ]}
      />
      {fresh && sessions.length > 0 && (
        <SelectField
          aria-label={t("fields.template")}
          placeholder={t("fields.template")}
          icon={ClipboardText}
          className="min-w-52 flex-1"
          value={form.program ? `${form.program.id}/${form.program.day}` : null}
          onValueChange={start}
          options={sessions.map(({ program, day, value }) => ({
            value,
            label: day.name,
            group: program.name,
            ...(day.weekday !== null && {
              hint: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(
                new Date(Date.UTC(2026, 0, 4 + day.weekday)),
              ),
            }),
          }))}
        />
      )}
    </div>
  );
}
