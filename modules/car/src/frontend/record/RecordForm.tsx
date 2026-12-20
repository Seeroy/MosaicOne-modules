import type { EntryType } from "../../shared/kinds.ts";
import { ExpenseForm } from "./ExpenseForm.tsx";
import { FuelForm } from "./FuelForm.tsx";
import type { RecordFormProps } from "./form-props.ts";
import { MileageForm } from "./MileageForm.tsx";
import { RepairForm } from "./RepairForm.tsx";
import { TireWorkForm } from "./TireWorkForm.tsx";

export function RecordForm({ type, ...props }: RecordFormProps & { type: EntryType }) {
  switch (type) {
    case "fuel":
      return <FuelForm {...props} />;
    case "repair":
      return <RepairForm {...props} />;
    case "expense":
      return <ExpenseForm {...props} />;
    case "mileage":
      return <MileageForm {...props} />;
    case "tires":
      return <TireWorkForm {...props} />;
    default:
      return type satisfies never;
  }
}
