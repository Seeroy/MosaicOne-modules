import { useT } from "@mosaic/sdk/frontend";
import { BigField } from "@mosaic/ui/components/big-field";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import { FieldGroup } from "@mosaic/ui/components/field-group";
import type { RecordFormProps } from "./form-props.ts";
import { useComplaint } from "./use-complaint.ts";

type Extra = "onboard" | "title" | "odometer" | "note";

/** the fields few records need, folded away until asked for or already filled */
export function Extras({ fields, ...props }: RecordFormProps & { fields: readonly Extra[] }) {
  const { draft, set, errors } = props;
  const t = useT();
  const complaint = useComplaint(props);
  const filled = fields.some((name) => draft[name] !== "" || errors[name] !== undefined);
  return (
    <Disclosure title={t("form.more")} defaultOpen={filled} className="shrink-0 px-1">
      <FieldGroup>
        {fields.map((name) => (
          <BigField
            key={name}
            label={t(`form.extra.${name}`)}
            multiline={name === "note"}
            maxLength={name === "note" ? 2000 : 200}
            {...(name === "onboard" && { inputMode: "decimal", unit: t("form.per100") })}
            {...(name === "odometer" && { inputMode: "numeric", unit: t("form.km") })}
            value={draft[name]}
            error={complaint(name)}
            onChange={(value) => set({ [name]: value })}
          />
        ))}
      </FieldGroup>
    </Disclosure>
  );
}
