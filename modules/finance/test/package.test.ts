import { describe, expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import { ManifestSchema, moduleErrorTexts } from "@mosaic/sdk";
import { z } from "zod";
import manifest from "../mosaic-module.json";
import en from "../locales/en.json";
import ru from "../locales/ru.json";
import { ACCOUNT_KINDS, CATEGORY_ICONS } from "../src/shared/kinds.ts";
import { ERROR_CODES } from "../src/shared/errors.ts";

const keysOf = (value: object, prefix = ""): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === "object" && child !== null
      ? keysOf(child, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );

const ROOT = `${import.meta.dir}/..`;

const sources = async (): Promise<string[]> => {
  const screens = `${ROOT}/src/frontend`;
  const files = await readdir(screens, { recursive: true });
  const paths = files.filter((name) => /\.tsx?$/.test(name)).map((name) => `${screens}/${name}`);
  paths.push(`${ROOT}/src/backend/views.ts`);
  return Promise.all(paths.map((path) => Bun.file(path).text()));
};

describe("the manifest", () => {
  test("fits the contract of the SDK", () => {
    expect(ManifestSchema.safeParse(manifest).error?.issues).toBeUndefined();
  });
});

describe("the words of the screens", () => {
  const known = new Set(keysOf(ru));

  test("both languages have the same keys", () => {
    expect(keysOf(en).toSorted()).toEqual(keysOf(ru).toSorted());
  });

  test("the manifest declares every error and the languages word it", () => {
    const { errors } = ManifestSchema.parse(manifest);
    expect(Object.keys(errors ?? {}).toSorted()).toEqual([...ERROR_CODES].toSorted());
    expect(moduleErrorTexts(errors ?? {}, { ru, en }).missing).toEqual([]);
  });

  test("every error, kind and icon is worded", () => {
    const wanted = [
      ...ERROR_CODES.flatMap((code) =>
        ["title", "explanation", "action"].map((part) => `errors.${code}.${part}`),
      ),
      ...ACCOUNT_KINDS.map((kind) => `accountKind.${kind}`),
      ...CATEGORY_ICONS.map((icon) => `icons.${icon}`),
    ];
    expect(wanted.filter((key) => !known.has(key))).toEqual([]);
  });

  test("every key a screen or a view asks for is there", async () => {
    const asked = (await sources()).flatMap((source) =>
      [...source.matchAll(/\bt\(\s*"([\w.]+)"/g)].map(([, key]) => key ?? ""),
    );
    expect(asked.length).toBeGreaterThan(150);
    expect(asked.filter((key) => !known.has(key))).toEqual([]);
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
    const suite = Suite.parse(Bun.YAML.parse(await Bun.file(`${ROOT}/evals/finance.yaml`).text()));
    const stubbed = new Set(suite.tools.map((tool) => tool.name));
    const called = suite.cases.flatMap((item) => [
      ...item.expect.tools.map((tool) => (typeof tool === "string" ? tool : tool.name)),
      ...item.expect.forbid,
    ]);
    expect(called.filter((name) => !stubbed.has(name))).toEqual([]);
  });

  test("the guide is within its limits", async () => {
    expect(Bun.file(`${ROOT}/SKILL.md`).size).toBeLessThanOrEqual(8 * 1024);
    expect(Bun.file(`${ROOT}/faq.json`).size).toBeLessThanOrEqual(32 * 1024);
  });
});
