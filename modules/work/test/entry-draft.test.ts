import { describe, expect, test } from "bun:test";
import { draftOf, parseTags, problemOf, updateInput } from "../src/frontend/entry-draft.ts";
import type { Entry } from "../src/frontend/work-api.ts";

const now = "2026-12-04T15:00";
const entry: Entry = {
  id: "0b9f0f2e-0009-7000-8000-000000000001",
  project: "Acme",
  note: "",
  tags: ["review"],
  start: "2026-12-04T10:00",
  end: "2026-12-04T12:00",
  startedAt: "2026-12-04T07:00:00.000Z",
  minutes: 120,
  source: "manual",
};

describe("the form of an entry", () => {
  test("a new one offers the hour that has just passed", () => {
    expect(draftOf(undefined, now)).toMatchObject({ start: "2026-12-04T14:00", end: now });
  });

  test("says what the hub would refuse", () => {
    const draft = draftOf(entry, now);
    expect(problemOf(draft, now, draft)).toBeNull();
    expect(problemOf({ ...draft, end: "" }, now, draft)).toBe("noEnd");
    const running = { ...draft, end: "" };
    expect(problemOf({ ...running, start: "2026-12-04T11:00" }, now, running)).toBeNull();
    expect(problemOf({ ...draft, end: "2026-12-04T09:00" }, now, draft)).toBe("order");
    expect(problemOf({ ...draft, end: "2026-12-04T16:00" }, now, draft)).toBe("future");
    expect(problemOf({ ...draft, start: "2026-12-02T10:00" }, now, draft)).toBe("tooLong");
  });

  test("untouched times are not checked again", () => {
    const short = { ...draftOf(entry, now), start: entry.start, end: entry.start };
    expect(problemOf({ ...short, note: "Acme" }, now, short)).toBeNull();
    expect(problemOf(short, now, null)).toBe("order");
  });

  test("sends only what changed, an emptied project as null", () => {
    expect(updateInput(entry, { ...draftOf(entry, now), project: " " })).toEqual({
      id: entry.id,
      project: null,
    });
  });

  test("tags are split by commas without blanks and repeats", () => {
    expect(parseTags(" review, , call,review ")).toEqual(["review", "call"]);
  });
});
