import type { CarView } from "../../shared/contract.ts";
import type { Complaints } from "./errors.ts";
import type { DraftPatch, RecordDraft } from "./draft.ts";
import type { ItemDraft } from "./items.ts";

/** what the fields of any kind of record are given */
export interface RecordFormProps {
  draft: RecordDraft;
  set: (patch: DraftPatch) => void;
  errors: Complaints;
  /** undefined until the car is read, the form works without it */
  car: CarView | undefined;
  kmPerDay: number | null;
  items: readonly ItemDraft[];
  setItems: (items: ItemDraft[]) => void;
  /** a new record, whose advice compares it with the last one */
  fresh: boolean;
}
