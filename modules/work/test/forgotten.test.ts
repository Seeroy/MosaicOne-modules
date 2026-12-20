import { describe, expect, test } from "bun:test";
import { forgottenEnd } from "../src/backend/forgotten.ts";

const zone = "Europe/Moscow";
// 21:00 in Moscow on Friday
const evening = new Date("2026-12-04T18:00:00Z");

describe("a forgotten timer", () => {
  test("is offered the end of the working day it started in", () => {
    expect(forgottenEnd(new Date("2026-12-04T07:00:00Z"), "19:00", zone, evening)).toBe(
      "2026-12-04T19:00",
    );
    expect(forgottenEnd(new Date("2026-12-03T07:00:00Z"), "19:00", zone, evening)).toBe(
      "2026-12-03T19:00",
    );
  });

  test("started after the end of the day is left alone while it is short", () => {
    expect(forgottenEnd(new Date("2026-12-04T17:00:00Z"), "19:00", zone, evening)).toBeUndefined();
  });

  test("that runs for most of a day is asked about with no earlier end", () => {
    expect(forgottenEnd(new Date("2026-12-03T17:00:00Z"), "19:00", zone, evening)).toBeNull();
  });
});
