import type { EntryView } from "../../shared/contract.ts";
import type { ExpenseCategory, Season, TireAction } from "../../shared/kinds.ts";

/** a record while it is typed: every number stays the text of its field */
export interface RecordDraft {
  date: string;
  odometer: string;
  liters: string;
  price: string;
  cost: string;
  /** the total was typed by hand, so nothing counts it any more */
  costTouched: boolean;
  title: string;
  place: string;
  note: string;
  grade: string;
  onboard: string;
  category: ExpenseCategory;
  action: TireAction;
  season: Season | null;
  fullTank: boolean;
  missedPrevious: boolean;
}

export type DraftPatch = Partial<RecordDraft>;

const pad = (value: number): string => String(value).padStart(2, "0");

export function today(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const typed = (value: number | null): string =>
  value === null ? "" : String(value).replace(".", ",");

/** the number of a field: null when it is empty, NaN when it is not a number */
export function numberOf(text: string): number | null {
  const bare = text.replaceAll(/\s/g, "").replace(",", ".");
  return bare === "" ? null : Number(bare);
}

export const blankDraft = (patch: DraftPatch = {}): RecordDraft => ({
  date: today(),
  odometer: "",
  liters: "",
  price: "",
  cost: "",
  costTouched: false,
  title: "",
  place: "",
  note: "",
  grade: "",
  onboard: "",
  category: "other",
  action: "mounting",
  season: null,
  fullTank: true,
  missedPrevious: false,
  ...patch,
});

export const draftOf = (entry: EntryView): RecordDraft =>
  blankDraft({
    date: entry.date.slice(0, 10),
    odometer: typed(entry.odometer),
    liters: typed(entry.liters),
    price: typed(entry.pricePerLiter),
    cost: typed(entry.cost),
    costTouched: entry.cost !== null,
    title: entry.title ?? "",
    place: entry.place ?? "",
    note: entry.note ?? "",
    grade: entry.grade ?? "",
    onboard: typed(entry.onboardConsumption),
    ...(entry.category && { category: entry.category }),
    ...(entry.action && { action: entry.action }),
    season: entry.season,
    fullTank: entry.fullTank ?? true,
    missedPrevious: entry.missedPrevious ?? false,
  });
