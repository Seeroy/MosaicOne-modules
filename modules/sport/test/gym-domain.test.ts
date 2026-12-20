import { describe, expect, test } from "bun:test";
import { chargeFor } from "../src/domain/gym/charge.ts";
import type { Membership } from "../src/domain/gym/model.ts";
import { noticesFor } from "../src/domain/gym/notices.ts";
import { type Held, stateOf } from "../src/domain/gym/state.ts";
import { dayIn } from "../src/backend/gym/commands.ts";
import { endAfter } from "../src/frontend/gym/pass/membership-draft.ts";

const TODAY = "2026-12-03";
const RULES = { noticeDays: 7, lowVisits: 2 };

const membership = (patch: Partial<Membership> = {}): Membership => ({
  id: crypto.randomUUID(),
  club: "Acme Fit",
  kind: "visits",
  visitsTotal: 12,
  usedBefore: 0,
  startsOn: "2026-11-01",
  endsOn: "2027-02-28",
  note: "",
  freezes: [],
  ...patch,
});

const held = (patch: Partial<Membership> = {}, charged = 0): Held => {
  const item = membership(patch);
  return { membership: item, state: stateOf(item, charged, TODAY) };
};

const frozen = (from: string, until: string | null) => ({ id: crypto.randomUUID(), from, until });

describe("where a membership stands", () => {
  test("a pack counts what was used here and before", () => {
    expect(held({ usedBefore: 3 }, 2).state).toMatchObject({ status: "active", used: 5, left: 7 });
    expect(held({ usedBefore: 10 }, 2).state).toMatchObject({ status: "spent", left: 0 });
  });

  test("a freeze pushes the end by its days", () => {
    const { state } = held({ freezes: [frozen("2026-12-01", "2026-12-10")] });
    expect(state).toMatchObject({ status: "frozen", end: "2027-03-10" });
  });

  test("an unlimited one has no visits to count", () => {
    const { state } = held({ kind: "unlimited", visitsTotal: null }, 30);
    expect(state).toMatchObject({ status: "active", left: null, used: 30 });
  });
});

describe("what a visit is charged to", () => {
  test("the one that runs out first", () => {
    const soon = held({ endsOn: "2026-12-20" });
    expect(chargeFor([held(), soon], TODAY).held).toBe(soon);
  });

  test("nothing while frozen, and it says why", () => {
    const stopped = held({ freezes: [frozen("2026-12-01", null)] });
    expect(chargeFor([stopped], TODAY)).toEqual({ held: null, reason: "frozen" });
    expect(chargeFor([], TODAY)).toEqual({ held: null, reason: "none" });
  });
});

const wanted = (all: Held[]) =>
  noticesFor(all, RULES, `${TODAY}T09:00`).map(({ kind, at }) => `${kind} ${at}`);

describe("what the owner should hear", () => {
  test("the end is told a week ahead", () => {
    expect(wanted([held({ endsOn: "2026-12-31" })])).toEqual(["end 2026-12-24T10:00"]);
  });

  test("few visits left are told the next morning", () => {
    expect(wanted([held({ endsOn: null }, 10)])).toEqual(["left 2026-12-03T10:00"]);
  });

  test("a membership with a successor is no news", () => {
    const old = held({ endsOn: null }, 12);
    expect(wanted([old, held({ endsOn: null })])).toEqual([]);
    const ending = held({ endsOn: "2026-12-10" });
    const next = held({ startsOn: "2026-12-11", endsOn: "2027-12-11" });
    expect(wanted([ending, next])).toEqual(["end 2027-12-04T10:00"]);
    const elsewhere = held({ club: "Acme Pool", startsOn: "2026-12-11", endsOn: "2027-12-11" });
    expect(wanted([ending, elsewhere])).toContain("end 2026-12-03T10:00");
  });
});

describe("words and terms", () => {
  test("the day named in a command", () => {
    expect(dayIn("вчера присед 5 по 5", TODAY)).toEqual({
      date: "2026-12-02",
      rest: "присед 5 по 5",
    });
    expect(dayIn("позавчера", TODAY)).toEqual({ date: "2026-12-01", rest: "" });
  });

  test("a term of months ends the day before the same date", () => {
    expect(endAfter("2026-12-03", 3)).toBe("2027-03-02");
    expect(endAfter("2026-11-30", 3)).toBe("2027-02-27");
    expect(endAfter("2026-01-01", 12)).toBe("2026-12-31");
  });
});
