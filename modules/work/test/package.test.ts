import { expect, test } from "bun:test";
import { ManifestSchema, moduleErrorTexts } from "@mosaic/sdk";
import en from "../locales/en.json";
import ru from "../locales/ru.json";
import manifest from "../mosaic-module.json";
import { Day } from "../src/backend/schemas.ts";

test("every error of the manifest is worded", () => {
  const { errors } = ManifestSchema.parse(manifest);
  expect(Object.keys(errors ?? {})).toContain("NO_TIMER");
  expect(moduleErrorTexts(errors ?? {}, { ru, en }).missing).toEqual([]);
});

test("a day that does not exist is refused", () => {
  expect(Day.safeParse("2026-12-31").success).toBe(true);
  expect(Day.safeParse("2026-13-01").success).toBe(false);
  expect(Day.safeParse("2026-02-30").success).toBe(false);
});
