import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Input } from "@mosaic/ui/components/ui/input";
import { Textarea } from "@mosaic/ui/components/ui/textarea";
import { Smiley } from "@phosphor-icons/react";
import { FEELINGS } from "../../shared/kinds.ts";
import { MAX_NOTE } from "../../shared/limits.ts";
import { formatMinutes } from "../../shared/duration.ts";
import { Field } from "./Field.tsx";
import { MoreFigures } from "./MoreFigures.tsx";
import { type NightForm, readForm } from "./night-form.ts";

const NONE = "none";

/** The fields of one night, shared by a new entry, a saved one and a read screenshot */
export function NightFormFields({
  form,
  today,
  onChange,
}: {
  form: NightForm;
  today: string;
  onChange: (form: NightForm) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const read = readForm(form, today);
  const set = (key: keyof NightForm) => (value: string) => onChange({ ...form, [key]: value });
  const detailed = [form.deepMinutes, form.remMinutes, form.awakeMinutes, form.heartRateAvg].some(
    (value) => value !== "",
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label={t("field.date")}>
          {(id) => (
            <Input
              id={id}
              type="date"
              max={today}
              value={form.date}
              onChange={(event) => set("date")(event.target.value)}
            />
          )}
        </Field>
        <Field label={t("field.bedTime")}>
          {(id) => (
            <Input
              id={id}
              type="time"
              value={form.bedTime}
              onChange={(event) => set("bedTime")(event.target.value)}
            />
          )}
        </Field>
        <Field label={t("field.wakeTime")}>
          {(id) => (
            <Input
              id={id}
              type="time"
              value={form.wakeTime}
              onChange={(event) => set("wakeTime")(event.target.value)}
            />
          )}
        </Field>
        <Field label={t("field.asleepMinutes")}>
          {(id) => (
            <Input
              id={id}
              value={form.asleepMinutes}
              placeholder={
                "asleep" in read ? formatMinutes(read.asleep, locale) : t("field.length")
              }
              onChange={(event) => set("asleepMinutes")(event.target.value)}
            />
          )}
        </Field>
        <Field label={t("field.feeling")}>
          {(id) => (
            <SelectField
              id={id}
              icon={Smiley}
              value={form.feeling || NONE}
              onValueChange={(value) => set("feeling")(value === NONE ? "" : value)}
              options={[
                { value: NONE, label: t("feeling.none") },
                ...FEELINGS.map((value) => ({
                  value: String(value),
                  label: t(`feeling.${value}`),
                })),
              ]}
            />
          )}
        </Field>
      </div>
      <Disclosure
        title={t("field.more")}
        defaultOpen={detailed}
        titleClassName="text-muted-foreground text-xs"
      >
        <MoreFigures form={form} onChange={onChange} />
      </Disclosure>
      <Field label={t("field.note")}>
        {(id) => (
          <Textarea
            id={id}
            value={form.note}
            maxLength={MAX_NOTE}
            placeholder={t("field.notePlaceholder")}
            onChange={(event) => set("note")(event.target.value)}
          />
        )}
      </Field>
    </div>
  );
}
