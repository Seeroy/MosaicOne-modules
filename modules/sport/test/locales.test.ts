import { describe, expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import { z } from "zod";
import en from "../locales/en.json";
import ru from "../locales/ru.json";
import { ERROR_CODES } from "../src/shared/errors.ts";
import {
  MEMBERSHIP_KINDS,
  MEMBERSHIP_STATUSES,
  UNCHARGED_REASONS,
} from "../src/shared/gym/states.ts";
import { METRICS, RECORD_TYPES, WORKOUT_KINDS, WORKOUT_STATUSES } from "../src/shared/kinds.ts";

const keysOf = (value: object, prefix = ""): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === "object" && child !== null
      ? keysOf(child, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );

const SCREENS = `${import.meta.dir}/../src/frontend`;
const VIEWS = ["views.ts", "week-plan.ts", "gym/views.ts"].map(
  (file) => `${import.meta.dir}/../src/backend/${file}`,
);

const used = async (): Promise<string[]> => {
  const files = await readdir(SCREENS, { recursive: true });
  const paths = files.filter((name) => /\.tsx?$/.test(name)).map((name) => `${SCREENS}/${name}`);
  const sources = await Promise.all([...paths, ...VIEWS].map((path) => Bun.file(path).text()));
  return sources.flatMap((source) =>
    [...source.matchAll(/\bt\("([\w.]+)"/g)].map(([, key]) => key ?? ""),
  );
};

describe("the words of the screens", () => {
  const known = new Set(keysOf(ru));

  test("both languages have the same keys", () => {
    expect(keysOf(en).toSorted()).toEqual(keysOf(ru).toSorted());
  });

  test("every error, status, kind, reason, record and metric is worded", () => {
    const wanted = [
      ...ERROR_CODES.flatMap((code) =>
        ["title", "explanation", "action"].map((part) => `errors.${code}.${part}`),
      ),
      ...WORKOUT_STATUSES.map((status) => `status.${status}`),
      ...WORKOUT_KINDS.map((kind) => `kinds.${kind}`),
      ...RECORD_TYPES.map((type) => `record.${type}`),
      ...METRICS.flatMap((metric) => [`metric.${metric}`, `unit.${metric}`]),
      ...MEMBERSHIP_STATUSES.map((status) => `gym.status.${status}`),
      ...MEMBERSHIP_KINDS.map((kind) => `gym.kind.${kind}`),
      ...UNCHARGED_REASONS.map((reason) => `gym.charge.${reason}`),
      ...["from", "order", "outside", "overlap"].map((key) => `gym.freeze.problems.${key}`),
      ...["club", "visits", "used", "start", "end", "order", "time", "unread", "pick"].map(
        (key) => `gym.problems.${key}`,
      ),
    ];
    expect(wanted.filter((key) => !known.has(key))).toEqual([]);
  });

  test("every key a screen or a view asks for is there", async () => {
    const asked = await used();
    expect(asked.length).toBeGreaterThan(100);
    expect(asked.filter((key) => !known.has(key))).toEqual([]);
  });
});

const Call = z.union([z.string(), z.object({ name: z.string() })]);
const Suite = z.object({
  tools: z.array(z.object({ name: z.string() })),
  cases: z.array(
    z.object({
      /** the tools of the hub a case stubs for itself */
      tools: z.array(z.object({ name: z.string() })).default([]),
      expect: z.object({
        tools: z.array(Call).default([]),
        forbid: z.array(z.string()).default([]),
      }),
    }),
  ),
});

describe("the guide of the agent", () => {
  test("the evals stub every tool they name", async () => {
    const suite = Suite.parse(
      Bun.YAML.parse(await Bun.file(`${import.meta.dir}/../evals/sport.yaml`).text()),
    );
    const stubbed = new Set(
      [suite, ...suite.cases].flatMap((item) => item.tools.map((tool) => tool.name)),
    );
    const called = suite.cases.flatMap((item) => [
      ...item.expect.tools.map((tool) => (typeof tool === "string" ? tool : tool.name)),
      ...item.expect.forbid,
    ]);
    expect(called.filter((name) => !stubbed.has(name))).toEqual([]);
  });
});
