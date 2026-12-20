import { useT } from "@mosaic/sdk/frontend";
import { Input } from "@mosaic/ui/components/ui/input";
import { Field } from "./Field.tsx";
import { COUNTS, LENGTHS, type NightForm } from "./night-form.ts";

const FIELDS = [...LENGTHS.filter((key) => key !== "asleepMinutes"), ...COUNTS];

/** What only a watch knows: phases, awakenings and the pulse */
export function MoreFigures({
  form,
  onChange,
}: {
  form: NightForm;
  onChange: (form: NightForm) => void;
}) {
  const t = useT();
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {FIELDS.map((key) => {
        const length = LENGTHS.some((item) => item === key);
        return (
          <Field key={key} label={t(`field.${key}`)}>
            {(id) => (
              <Input
                id={id}
                value={form[key]}
                inputMode={length ? "text" : "numeric"}
                placeholder={length ? t("field.length") : ""}
                onChange={(event) => onChange({ ...form, [key]: event.target.value })}
              />
            )}
          </Field>
        );
      })}
    </div>
  );
}
