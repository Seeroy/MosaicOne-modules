import { describe, expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import { ManifestSchema } from "@mosaic/sdk";
import { z } from "zod";
import en from "../locales/en.json";
import ru from "../locales/ru.json";
import manifest from "../mosaic-module.json";
import { STATUS } from "../src/backend/routes/answer.ts";
import { ENTITY } from "../src/backend/entities/names.ts";
import { ERROR_CODES } from "../src/shared/errors.ts";
import * as input from "../src/shared/input.ts";
import { PolicyFields } from "../src/shared/insurance-input.ts";
import {
  BODY_TYPES,
  CONSUMPTION_MODES,
  ENTRY_TYPES,
  EXPENSE_CATEGORIES,
  FUEL_TYPES,
  ITEM_KINDS,
  REPORT_KINDS,
  SEASONS,
  TIRE_ACTIONS,
  TIRE_STATUSES,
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
      .filter((name) => /\.tsx?$/.test(name))
      .map((name) => Bun.file(`${ROOT}/src/${name}`).text()),
  );
};

const worded = <Value extends string>(prefix: string, values: readonly Value[]): string[] =>
  values.map((value) => `${prefix}.${value}`);

describe("the manifest", () => {
  test("fits the contract of the SDK", () => {
    expect(ManifestSchema.safeParse(manifest).error?.issues).toBeUndefined();
  });

  test("declares every refusal with the status the routes answer with", () => {
    const { errors } = ManifestSchema.parse(manifest);
    const declared = Object.entries(errors).map(([code, { status }]) => [code, status]);
    expect(Object.fromEntries(declared)).toEqual(STATUS);
  });
});

describe("the words", () => {
  const known = new Set(keysOf(ru));

  test("both languages have the same keys", () => {
    expect(keysOf(en).toSorted()).toEqual(keysOf(ru).toSorted());
  });

  test("every error and kind is worded", () => {
    const wanted = [
      ...ERROR_CODES.flatMap((code) =>
        worded(`errors.${code}`, ["title", "explanation", "action"]),
      ),
      ...worded("types", ENTRY_TYPES),
      ...worded("new", ENTRY_TYPES),
      ...worded("categories", EXPENSE_CATEGORIES),
      ...worded("itemKinds", ITEM_KINDS),
      ...worded("tireActions", TIRE_ACTIONS),
      ...worded("seasons", SEASONS),
      ...worded("seasonSet", SEASONS),
      ...worded("bodyTypes", BODY_TYPES),
      ...worded("fuelTypes", FUEL_TYPES),
      ...worded("consumptionModes", CONSUMPTION_MODES),
      ...worded("tireStatuses", TIRE_STATUSES),
      ...worded("report", REPORT_KINDS),
    ];
    expect(wanted.filter((key) => !known.has(key))).toEqual([]);
  });

  test("every field of a draft has a label", () => {
    const schemas = {
      car: input.CarFields,
      fuel: input.FuelFields,
      repair: input.RepairFields,
      expense: input.ExpenseFields,
      mileage: input.MileageFields,
      tireWork: input.TireWorkFields,
      tireSwap: input.TireSwapFields,
      schedule: input.ScheduleFields,
      policy: PolicyFields,
    } satisfies Record<keyof typeof ENTITY, z.ZodObject>;
    const wanted = Object.entries(schemas).flatMap(([name, schema]) =>
      worded(`entities.${name}`, Object.keys(schema.shape)),
    );
    expect(wanted.filter((key) => !known.has(key))).toEqual([]);
  });

  test("every key asked for by name is there", async () => {
    const asked = (await sources()).flatMap((source) =>
      [...source.matchAll(/\bt\(\s*"([\w.]+)"/g)].map(([, key]) => key ?? ""),
    );
    expect(asked.length).toBeGreaterThan(150);
    expect(asked.filter((key) => !known.has(key))).toEqual([]);
  });

  test("every field of a form has a label", async () => {
    const forms = (await sources()).flatMap((source) =>
      [
        ...source.matchAll(
          /name: "(\w+)", kind: "(?:text|textarea|number|boolean|select|date|datetime)"/g,
        ),
      ].map(([, name]) => `fields.${name}`),
    );
    expect(forms.length).toBeGreaterThan(20);
    expect(forms.filter((key) => !known.has(key))).toEqual([]);
  });

  test("no text carries the single ellipsis character", async () => {
    const texts = [JSON.stringify(ru), JSON.stringify(en), ...(await sources())];
    expect(texts.filter((text) => text.includes(String.fromCharCode(0x2026)))).toEqual([]);
  });
});

const Call = z.union([z.string(), z.object({ name: z.string() })]);
const Suite = z.object({
  tools: z.array(z.object({ name: z.string() })),
  cases: z.array(
    z.object({
      name: z.string(),
      user: z.string(),
      expect: z.object({
        tools: z.array(Call).default([]),
        forbid: z.array(z.string()).default([]),
      }),
    }),
  ),
});

describe("the guide of the agent", () => {
  test("the evals stub every tool they name", async () => {
    const suite = Suite.parse(Bun.YAML.parse(await Bun.file(`${ROOT}/evals/car.yaml`).text()));
    const stubbed = new Set(suite.tools.map((tool) => tool.name));
    const called = suite.cases.flatMap((item) => [
      ...item.expect.tools.map((tool) => (typeof tool === "string" ? tool : tool.name)),
      ...item.expect.forbid,
    ]);
    expect(called.filter((name) => !stubbed.has(name))).toEqual([]);
  });

  test("the guide is within its limits", () => {
    expect(Bun.file(`${ROOT}/SKILL.md`).size).toBeLessThanOrEqual(8 * 1024);
    expect(Bun.file(`${ROOT}/faq.json`).size).toBeLessThanOrEqual(32 * 1024);
  });
});
