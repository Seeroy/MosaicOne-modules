import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { CalendarCheck, CheckCircle, SkipForward } from "@phosphor-icons/react";
import { WORKOUT_STATUSES } from "../../shared/kinds.ts";
import { Field } from "../common/Field.tsx";
import type { WorkoutForm } from "./workout-draft.ts";

const STATUS_ICON = { planned: CalendarCheck, done: CheckCircle, skipped: SkipForward };

export function WhenFields({
  form,
  onChange,
}: {
  form: WorkoutForm;
  onChange: (patch: Partial<WorkoutForm>) => void;
}) {
  const t = useT();
  return (
    <>
      <Segmented
        label={t("fields.status")}
        value={form.status}
        onChange={(status) => onChange({ status })}
        options={WORKOUT_STATUSES.map((status) => ({
          value: status,
          label: t(`status.${status}`),
          icon: STATUS_ICON[status],
        }))}
      />
      <div className="flex flex-wrap gap-3">
        <Field
          type="date"
          label={t("fields.date")}
          value={form.date}
          onChange={(date) => onChange({ date })}
          className="min-w-36"
        />
        <Field
          type="time"
          label={t("fields.time")}
          value={form.time}
          onChange={(time) => onChange({ time })}
        />
        <Field
          inputMode="numeric"
          label={t("fields.minutes")}
          value={form.minutes}
          onChange={(minutes) => onChange({ minutes })}
        />
        <Field
          inputMode="numeric"
          label={t("fields.effort")}
          value={form.effort}
          onChange={(effort) => onChange({ effort })}
        />
        <Field
          inputMode="numeric"
          label={t("fields.avgHr")}
          value={form.avgHr}
          onChange={(avgHr) => onChange({ avgHr })}
        />
      </div>
    </>
  );
}
