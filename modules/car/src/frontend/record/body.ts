import type { EntryView } from "../../shared/contract.ts";
import type { EntryType } from "../../shared/kinds.ts";
import { numberOf, type RecordDraft, today } from "./draft.ts";
import type { RepairItem } from "../../shared/input.ts";

type Value = string | number | boolean | null | undefined;

const text = (value: string): string | undefined => value.trim() || undefined;

const amount = (value: string): number | undefined => numberOf(value) ?? undefined;

/** the fields a record of this kind carries, as the routes name them; undefined is an empty one */
function fieldsOf(type: EntryType, draft: RecordDraft): Record<string, Value> {
  const base = { odometer: amount(draft.odometer), note: text(draft.note) };
  if (type === "mileage") return base;
  const paid = {
    ...base,
    cost: amount(draft.cost),
    place: text(draft.place),
  };
  switch (type) {
    case "fuel":
      return {
        ...paid,
        liters: amount(draft.liters),
        grade: text(draft.grade),
        fullTank: draft.fullTank,
        missedPrevious: draft.missedPrevious,
        onboardConsumption: amount(draft.onboard),
      };
    case "repair":
      return { ...paid, title: text(draft.title) };
    case "expense":
      return { ...paid, title: text(draft.title), category: draft.category };
    case "tires":
      return {
        ...paid,
        title: text(draft.title),
        action: draft.action,
        season: draft.season ?? undefined,
      };
    default:
      return type satisfies never;
  }
}

const known = (fields: Record<string, Value>): Record<string, Value> =>
  Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));

/** a new record as a form sends it; today is left out, so that the hub notes the present moment */
export function recordOf(
  type: EntryType,
  car: string,
  draft: RecordDraft,
  lines: readonly RepairItem[],
): Record<string, unknown> {
  const price = numberOf(draft.price);
  return {
    ...known(fieldsOf(type, draft)),
    type,
    car,
    ...(draft.date !== "" && draft.date !== today() && { date: draft.date }),
    ...(type === "fuel" && price && { pricePerLiter: price }),
    ...(type === "repair" && lines.length > 0 && { items: lines }),
  };
}

/** only what differs from the record as it was, an emptied field is cleared with null */
export function changeOf(
  entry: EntryView,
  before: RecordDraft,
  draft: RecordDraft,
): Record<string, unknown> {
  const was = fieldsOf(entry.type, before);
  const changed = Object.entries(fieldsOf(entry.type, draft)).flatMap(([name, value]) =>
    Object.is(was[name], value) ? [] : [[name, value ?? null]],
  );
  // a new day keeps the hour the record had
  const moved = draft.date !== "" && draft.date !== before.date;
  return {
    id: entry.id,
    ...Object.fromEntries(changed),
    ...(moved && { date: `${draft.date}${entry.date.slice(10)}` }),
  };
}
