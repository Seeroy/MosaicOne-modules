import { useLocale, useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Textarea } from "@mosaic/ui/components/ui/textarea";
import { CalendarBlank, Trash } from "@phosphor-icons/react";
import { MAX_NAME } from "../../shared/limits.ts";
import { weekdayLabel } from "../common/dates.ts";
import { Field } from "../common/Field.tsx";
import { LineCheck } from "./LineCheck.tsx";
import { type DayRow, readLines } from "./program-draft.ts";

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

/** One session of a programme: when it likes to be, and its exercises line by line */
export function DayEditor({
  day,
  today,
  onChange,
  onRemove,
}: {
  day: DayRow;
  today: string;
  onChange: (day: DayRow) => void;
  /** undefined for the only day, a programme keeps at least one */
  onRemove: (() => void) | undefined;
}) {
  const t = useT();
  const locale = useLocale();
  const set = (patch: Partial<DayRow>): void => onChange({ ...day, ...patch });
  return (
    <li className="bg-surface-warm rounded-control flex flex-col gap-2 p-3">
      <div className="flex items-center gap-2">
        <Input
          value={day.name}
          maxLength={MAX_NAME}
          aria-label={t("program.dayName")}
          placeholder={t("program.dayName")}
          onChange={(event) => set({ name: event.target.value })}
          className="min-w-0 flex-1 font-medium"
        />
        {onRemove && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("program.removeDay")}
            onClick={onRemove}
          >
            <Trash />
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <SelectField
          aria-label={t("program.weekday")}
          icon={CalendarBlank}
          className="min-w-44 flex-1"
          value={day.weekday || "any"}
          onValueChange={(value) => set({ weekday: value === "any" ? "" : value })}
          options={[
            { value: "any", label: t("program.anyDay") },
            ...WEEKDAYS.map((weekday) => ({
              value: String(weekday),
              label: weekdayLabel(weekday, locale),
            })),
          ]}
        />
        <Field
          type="time"
          label={t("fields.time")}
          value={day.time}
          onChange={(time) => set({ time })}
        />
        <Field
          inputMode="numeric"
          label={t("fields.minutes")}
          value={day.minutes}
          onChange={(minutes) => set({ minutes })}
        />
      </div>
      <Textarea
        value={day.lines}
        rows={4}
        aria-label={t("program.lines")}
        placeholder={t("program.linesPlaceholder")}
        onChange={(event) => set({ lines: event.target.value })}
        className="font-mono text-[13px]"
      />
      <LineCheck lines={readLines(day, today, locale)} />
    </li>
  );
}
