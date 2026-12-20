import { describe, expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import { FaqSchema, ManifestSchema } from "@mosaic/sdk";
import en from "../locales/en.json";
import ru from "../locales/ru.json";
import faq from "../faq.json";
import manifest from "../mosaic-module.json";
import { STATUS } from "../src/backend/routes/answer.ts";
import { ERROR_CODES } from "../src/shared/errors.ts";
import { MealFieldsSchema } from "../src/shared/input.ts";
import {
  ADVICE_CODES,
  MEAL_KINDS,
  OUTSIDE,
  PERIODS,
  PRODUCT_KINDS,
  VERDICTS,
} from "../src/shared/kinds.ts";

const keysOf = (value: object, prefix = ""): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === "object" && child !== null
      ? keysOf(child, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );

const ROOT = `${import.meta.dir}/..`;

const sources = async (): Promise<string[]> => {
  const files = await readdir(`${ROOT}/src`, { recursive: true });
  return Promise.all(
    files
      // columns of the queries look like keys
      .filter((name) => /\.tsx?$/.test(name) && !name.startsWith("backend/stores"))
      .map((name) => Bun.file(`${ROOT}/src/${name}`).text()),
  );
};

describe("the words of the package", () => {
  const known = new Set(keysOf(ru));

  test("both languages have the same keys", () => {
    expect(keysOf(en).toSorted()).toEqual(keysOf(ru).toSorted());
  });

  test("every key put together from a kind is there", () => {
    const wanted = [
      ...ERROR_CODES.flatMap((code) =>
        ["title", "explanation", "action"].map((part) => `errors.${code}.${part}`),
      ),
      // the fields of a draft the owner corrects before saving
      ...Object.keys(MealFieldsSchema.shape).map((field) => `entities.meal.${field}`),
      ...ADVICE_CODES.map((code) => `advice.${code}`),
      ...MEAL_KINDS.flatMap((kind) => [`meal.${kind}`, `mealFor.${kind}`]),
      ...PERIODS.map((period) => `period.${period}`),
      ...OUTSIDE.map((source) => `outside.${source}`),
      ...VERDICTS.map((verdict) => `verdict.${verdict}`),
      ...PRODUCT_KINDS.map((kind) => `product.${kind}`),
      ...["items", "name", "kcal", "number", "future", "date", "goals", "product"].map(
        (problem) => `problem.${problem}`,
      ),
      ...["kcal", "protein", "fat", "carbs", "water", "trainingBonus"].map(
        (name) => `goals.${name}`,
      ),
    ];
    expect(wanted.filter((key) => !known.has(key))).toEqual([]);
  });

  test("every key written out in the code is there", async () => {
    // any quoted dotted word that starts like a section of the words is meant as a key
    const sections = Object.keys(ru).join("|");
    const pattern = new RegExp(`"((?:${sections})\\.[a-zA-Z]\\w*)"`, "g");
    const asked = (await sources()).flatMap((source) =>
      [...source.matchAll(pattern)].map(([, key]) => key ?? ""),
    );
    // the names of tools, views and events look the same
    const names = /^(food|draft)\.(?!waiting|alreadyWritten)/;
    expect(asked.length).toBeGreaterThan(150);
    expect(asked.filter((key) => !names.test(key) && !known.has(key))).toEqual([]);
  });

  test("the manifest declares every error with the status of the routes", () => {
    const { errors } = ManifestSchema.parse(manifest);
    const declared = Object.entries(errors).map(([code, { status }]) => [code, status]);
    expect(Object.fromEntries(declared)).toEqual(STATUS);
  });

  test("the manifest, the questions and the evals are well formed", async () => {
    expect(() => ManifestSchema.parse(manifest)).not.toThrow();
    expect(() => FaqSchema.parse(faq)).not.toThrow();
    const evals = await Bun.file(`${ROOT}/evals/food.yaml`).text();
    expect(Bun.YAML.parse(evals)).toMatchObject({ suite: "food", skills: ["food"] });
    const skill = await Bun.file(`${ROOT}/SKILL.md`).text();
    expect(new TextEncoder().encode(skill).byteLength).toBeLessThan(8 * 1024);
    expect(Bun.file(`${ROOT}/faq.json`).size).toBeLessThan(32 * 1024);
  });

  test("no file writes the single ellipsis character", async () => {
    const ellipsis = String.fromCodePoint(0x2026);
    const files = (await readdir(ROOT, { recursive: true })).filter(
      (name) => /\.(tsx?|json|md|yaml|sql)$/.test(name) && !name.includes("node_modules"),
    );
    const found: string[] = [];
    for (const name of files) {
      if ((await Bun.file(`${ROOT}/${name}`).text()).includes(ellipsis)) found.push(name);
    }
    expect(found).toEqual([]);
  });
});
