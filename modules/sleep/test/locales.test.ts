import { describe, expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import { FaqSchema, ManifestSchema } from "@mosaic/sdk";
import en from "../locales/en.json";
import ru from "../locales/ru.json";
import faq from "../faq.json";
import manifest from "../mosaic-module.json";
import { STATUS } from "../src/backend/routes/answer.ts";
import { ERROR_CODES } from "../src/shared/errors.ts";
import { NightFieldsSchema } from "../src/shared/input.ts";
import {
  FACTORS,
  FEELINGS,
  LEVELS,
  OUTSIDE,
  PERIODS,
  SCORE_PARTS,
  VERDICTS,
  WAKE_FROM,
} from "../src/shared/kinds.ts";

const keysOf = (value: object, prefix = ""): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === "object" && child !== null
      ? keysOf(child, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );

const SOURCE = `${import.meta.dir}/../src`;

const sources = async (): Promise<string[]> => {
  const files = await readdir(SOURCE, { recursive: true });
  return Promise.all(
    files
      .filter((name) => /\.tsx?$/.test(name))
      .map((name) => Bun.file(`${SOURCE}/${name}`).text()),
  );
};

describe("the words of the package", () => {
  const known = new Set(keysOf(ru));

  test("both languages have the same keys", () => {
    expect(keysOf(en).toSorted()).toEqual(keysOf(ru).toSorted());
  });

  test("every error, level, part, factor and verdict is worded", () => {
    const wanted = [
      ...ERROR_CODES.flatMap((code) =>
        ["title", "explanation", "action"].map((part) => `errors.${code}.${part}`),
      ),
      ...LEVELS.map((level) => `score.level.${level}`),
      ...SCORE_PARTS.map((part) => `score.part.${part}`),
      // the fields of a draft the owner corrects before saving
      ...Object.keys(NightFieldsSchema.shape).map((field) => `entities.night.${field}`),
      ...FEELINGS.map((value) => `feeling.${value}`),
      ...PERIODS.map((period) => `period.${period}`),
      ...OUTSIDE.map((source) => `outside.${source}`),
      ...WAKE_FROM.map((from) => `tonight.from.${from}`),
      ...VERDICTS.map((verdict) => `verdict.${verdict}`),
      ...FACTORS.flatMap((factor) => [`factor.${factor}.title`, `factor.${factor}.with`]),
      ...["deep", "rem", "light", "awake"].map((phase) => `phase.${phase}`),
      ...["future", "number", "needed", "figures"].map((problem) => `problem.${problem}`),
      ...[
        "date",
        "bedTime",
        "wakeTime",
        "asleepMinutes",
        "awakeMinutes",
        "awakenings",
        "deepMinutes",
        "remMinutes",
        "lightMinutes",
        "heartRateAvg",
        "heartRateMin",
      ].map((field) => `field.${field}`),
    ];
    expect(wanted.filter((key) => !known.has(key))).toEqual([]);
  });

  test("every key a screen or a view asks for is there", async () => {
    const asked = (await sources()).flatMap((source) =>
      [...source.matchAll(/\bt\("([\w.-]+)"/g)].map(([, key]) => key ?? ""),
    );
    expect(asked.length).toBeGreaterThan(80);
    expect(asked.filter((key) => !known.has(key))).toEqual([]);
  });

  test("the manifest declares every error with the status of the routes", () => {
    const { errors } = ManifestSchema.parse(manifest);
    const declared = Object.entries(errors).map(([code, { status }]) => [code, status]);
    expect(Object.fromEntries(declared)).toEqual(STATUS);
  });

  test("the manifest, the questions and the evals are well formed", async () => {
    expect(() => ManifestSchema.parse(manifest)).not.toThrow();
    expect(() => FaqSchema.parse(faq)).not.toThrow();
    const evals = await Bun.file(`${import.meta.dir}/../evals/sleep.yaml`).text();
    expect(Bun.YAML.parse(evals)).toMatchObject({ suite: "sleep", skills: ["sleep"] });
    const skill = await Bun.file(`${import.meta.dir}/../SKILL.md`).text();
    expect(new TextEncoder().encode(skill).byteLength).toBeLessThan(8 * 1024);
    expect(Bun.file(`${import.meta.dir}/../faq.json`).size).toBeLessThan(32 * 1024);
  });

  test("no file writes the single ellipsis character", async () => {
    const ellipsis = String.fromCodePoint(0x2026);
    const root = `${import.meta.dir}/..`;
    const files = (await readdir(root, { recursive: true })).filter(
      (name) => /\.(tsx?|json|md|yaml|sql)$/.test(name) && !name.includes("node_modules"),
    );
    const found: string[] = [];
    for (const name of files) {
      if ((await Bun.file(`${root}/${name}`).text()).includes(ellipsis)) found.push(name);
    }
    expect(found).toEqual([]);
  });
});
