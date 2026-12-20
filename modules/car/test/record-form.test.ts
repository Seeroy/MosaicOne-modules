import { describe, expect, test } from "bun:test";
import { changeOf, recordOf } from "../src/frontend/record/body.ts";
import { patched, withLines } from "../src/frontend/record/derive.ts";
import { blankDraft, draftOf, today } from "../src/frontend/record/draft.ts";
import { complaintsOf } from "../src/frontend/record/errors.ts";
import { blankItem, itemsOf } from "../src/frontend/record/items.ts";
import type { EntryView } from "../src/shared/contract.ts";
import { ChangeInput, RecordBody } from "../src/shared/input.ts";

const CAR = "Acme Roadster";

const fill: EntryView = {
  id: "01990000-0000-7000-8000-000000000001",
  carId: "01990000-0000-7000-8000-000000000002",
  type: "fuel",
  date: "2026-05-04T09:30",
  odometer: 50_430,
  cost: 2088,
  title: null,
  place: "Acme Fuel",
  note: null,
  source: "chat",
  liters: 36,
  pricePerLiter: 58,
  grade: "AI-95",
  fullTank: true,
  missedPrevious: false,
  onboardConsumption: null,
  action: null,
  season: null,
  category: null,
  items: [],
};

describe("a record while it is typed", () => {
  test("the total follows litres and price until it is typed", () => {
    const counted = patched(patched(blankDraft(), { liters: "43" }), { price: "63,10" });
    expect(counted.cost).toBe("2713,30");
    const typed = patched(counted, { cost: "2700" });
    expect(patched(typed, { liters: "44" }).cost).toBe("2700");
    expect(patched(typed, { price: "60" }).cost).toBe("2580");
  });

  test("the total of a work order follows its lines", () => {
    const lines = [{ ...blankItem("part"), name: "Oil", quantity: "4", unitPrice: "1200" }];
    expect(withLines(blankDraft(), lines).cost).toBe("4800");
    expect(withLines(patched(blankDraft(), { cost: "5000" }), lines).cost).toBe("5000");
    const spaced = [{ ...blankItem("part"), name: "Oil", unitPrice: "1 200,50" }];
    expect(withLines(blankDraft(), spaced).cost).toBe("1200,50");
    expect(itemsOf(spaced)).toEqual([{ kind: "part", name: "Oil", unitPrice: 1200.5 }]);
  });

  test("only what a record makes no sense without keeps it from being checked", () => {
    expect(complaintsOf("fuel", blankDraft(), 50_000)).toEqual({ liters: "liters" });
    expect(complaintsOf("mileage", blankDraft({ odometer: "49000" }), 50_000)).toEqual({
      odometer: "below",
    });
    // a day gone by may show less than the last reading
    const earlier = blankDraft({ odometer: "49000", date: "2020-01-01" });
    expect(complaintsOf("mileage", earlier, 50_000)).toEqual({});
  });

  test("a new record of today names no date and fits its contract", () => {
    const draft = blankDraft({ liters: "40", price: "62,5", cost: "2500", date: today() });
    const body = recordOf("fuel", CAR, draft, []);
    expect(body).not.toHaveProperty("date");
    expect(RecordBody.safeParse(body).success).toBe(true);
  });

  test("a change sends only what differs and keeps the hour of a moved day", () => {
    const before = draftOf(fill);
    expect(changeOf(fill, before, before)).toEqual({ id: fill.id });
    const after = { ...before, place: "", cost: "2100", date: "2026-05-05" };
    const change = changeOf(fill, before, after);
    expect(change).toEqual({ id: fill.id, place: null, cost: 2100, date: "2026-05-05T09:30" });
    expect(ChangeInput.safeParse(change).success).toBe(true);
  });
});
