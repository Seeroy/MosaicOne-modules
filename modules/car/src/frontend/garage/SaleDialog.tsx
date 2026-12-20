import { useT } from "@mosaic/sdk/frontend";
import type { CarView } from "../../shared/contract.ts";
import { ArchiveInput } from "../../shared/input.ts";
import { useCarAction } from "../api/use-car-action.ts";
import { FormDialog } from "../common/FormDialog.tsx";
import type { FieldValues } from "../forms/specs.ts";
import { bodyOf } from "../forms/values.ts";
import { SALE_FIELDS } from "./car-fields.ts";

/** "sold, in the archive": without a day of sale the car is only put away */
export function SaleDialog({ car, onClose }: { car: CarView; onClose: () => void }) {
  const t = useT();
  const { act, busy } = useCarAction();
  const inputOf = (values: FieldValues) => ({ ...bodyOf(values), car: car.id });
  const sell = async (values: FieldValues): Promise<void> => {
    if (await act("car.archive", inputOf(values))) onClose();
  };
  return (
    <FormDialog
      title={t("car.sell")}
      currency={car.currency}
      specs={SALE_FIELDS}
      initial={{}}
      changed
      saving={busy}
      error={null}
      valid={(values) => ArchiveInput.safeParse(inputOf(values)).success}
      onSave={(values) => void sell(values)}
      onClose={onClose}
    >
      <p className="text-muted-foreground text-[13px]">{t("car.sellAbout")}</p>
    </FormDialog>
  );
}
