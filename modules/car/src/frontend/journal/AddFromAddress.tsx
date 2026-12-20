import { useNavigate } from "@mosaic/sdk/frontend";
import { ENTRY_TYPES } from "../../shared/kinds.ts";
import { NewRecordDialog } from "./NewRecordDialog.tsx";

/** the form a link such as /m/car/add/fuel opens, closing it leaves the journal behind */
export function AddFromAddress({ type, car }: { type: string; car: string }) {
  const navigate = useNavigate();
  const known = ENTRY_TYPES.find((value) => value === type);
  if (!known) return null;
  const close = () => navigate("/m/car/journal", { replace: true });
  return <NewRecordDialog type={known} car={car} onClose={close} />;
}
