import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { CalendarCheck, CalendarDot, CalendarMinus } from "@phosphor-icons/react";
import type { MarkableDay } from "../../../shared/gym/contract.ts";
import { dayText } from "../../../shared/days.ts";
import { Field } from "../../common/Field.tsx";
import { dayLabel } from "./day-label.ts";
import type { VisitDraft } from "./visit-draft.ts";

const DAY_ICON = [CalendarCheck, CalendarMinus, CalendarDot];

export function VisitWhen({
  draft,
  days,
  today,
  fixed,
  onChange,
}: {
  draft: VisitDraft;
  days: readonly MarkableDay[];
  today: string;
  /** a visit too old to be moved */
  fixed: boolean;
  onChange: (patch: Partial<VisitDraft>) => void;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <div className="flex flex-col gap-3">
      {fixed ? (
        <p className="text-sm">
          {dayText(draft.date, locale, { weekday: "long", day: "numeric", month: "long" })}
        </p>
      ) : (
        <Segmented
          label={t("gym.fields.date")}
          value={draft.date}
          // a workout of another day cannot stay picked
          onChange={(date) => onChange({ date, picked: null, second: false })}
          options={days.map((day, index) => ({
            value: day.date,
            label: dayLabel(day.date, today, locale, t),
            icon: DAY_ICON[index] ?? CalendarDot,
          }))}
        />
      )}
      <Field
        type="time"
        label={t("gym.fields.time")}
        value={draft.time}
        onChange={(time) => onChange({ time })}
        className="max-w-40"
      />
    </div>
  );
}
