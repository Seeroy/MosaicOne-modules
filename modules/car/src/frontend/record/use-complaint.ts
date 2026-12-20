import { useLocale, useT } from "@mosaic/sdk/frontend";
import { number } from "../common/format.ts";
import type { RecordFormProps } from "./form-props.ts";
import type { RecordDraft } from "./draft.ts";

/** the words under a field that keeps the record from being saved */
export function useComplaint({ errors, car }: RecordFormProps) {
  const t = useT();
  const locale = useLocale();
  return (name: keyof RecordDraft): string | undefined => {
    const found = errors[name];
    if (!found) return undefined;
    return t(`complaints.${found}`, { km: number(car?.odometer ?? 0, locale) });
  };
}
