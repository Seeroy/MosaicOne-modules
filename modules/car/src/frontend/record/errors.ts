import type { EntryType } from "../../shared/kinds.ts";
import { numberOf, type RecordDraft, today } from "./draft.ts";

export type Complaint = "liters" | "odometer" | "whole" | "below" | "title" | "cost" | "number";

export type Complaints = Partial<Record<keyof RecordDraft, Complaint>>;

const positive = (text: string): boolean => (numberOf(text) ?? 0) > 0;

function odometerComplaint(
  type: EntryType,
  draft: RecordDraft,
  last: number | null,
): Complaint | null {
  const value = numberOf(draft.odometer);
  if (value === null) return type === "mileage" ? "odometer" : null;
  if (!Number.isInteger(value) || value <= 0) return "whole";
  // a record of an earlier day may well show less, the check of the hub warns about it
  if (last === null || draft.date !== today()) return null;
  if (type === "mileage") return value <= last ? "below" : null;
  return type === "fuel" && value < last ? "below" : null;
}

/** what keeps a new record from being checked: only what it makes no sense without */
export function complaintsOf(type: EntryType, draft: RecordDraft, last: number | null): Complaints {
  const found: Complaints = {};
  const odometer = odometerComplaint(type, draft, last);
  if (odometer) found.odometer = odometer;
  if (type === "fuel" && !positive(draft.liters)) found.liters = "liters";
  if (type === "repair" && draft.title.trim() === "") found.title = "title";
  if ((type === "repair" || type === "expense") && !positive(draft.cost)) found.cost = "cost";
  for (const name of ["price", "cost", "onboard"] as const) {
    const value = numberOf(draft[name]);
    if (value !== null && !(value >= 0)) found[name] = "number";
  }
  return found;
}
