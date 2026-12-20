import { describe, expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import en from "../locales/en.json";
import ru from "../locales/ru.json";
import { ERROR_CODES } from "../src/shared/errors.ts";
import { DUE_MODES, LAB_STATUSES, LESSON_KINDS } from "../src/shared/states.ts";

const keysOf = (value: object, prefix = ""): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === "object" && child !== null
      ? keysOf(child, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );

const SCREENS = `${import.meta.dir}/../src/frontend`;
const VIEWS = `${import.meta.dir}/../src/backend/views.ts`;

const used = async (): Promise<string[]> => {
  const keys: string[] = [];
  const files = await readdir(SCREENS, { recursive: true });
  for (const file of files.filter((name) => /\.tsx?$/.test(name))) {
    const source = await Bun.file(`${SCREENS}/${file}`).text();
    keys.push(...[...source.matchAll(/\bt\("([\w.]+)"/g)].map(([, key]) => key ?? ""));
  }
  const views = await Bun.file(VIEWS).text();
  keys.push(...[...views.matchAll(/\bt\("([\w.]+)"/g)].map(([, key]) => key ?? ""));
  return keys;
};

describe("the words of the screens", () => {
  const known = new Set(keysOf(ru));

  test("both languages have the same keys", () => {
    expect(keysOf(en).toSorted()).toEqual(keysOf(ru).toSorted());
  });

  test("every error, status and kind is worded", () => {
    const wanted = [
      ...ERROR_CODES.flatMap((code) =>
        ["title", "explanation", "action"].map((part) => `errors.${code}.${part}`),
      ),
      ...LAB_STATUSES.map((status) => `status.${status}`),
      ...["any", ...LESSON_KINDS].flatMap((kind) => [
        `kind.${kind}`,
        `due.of.${kind}`,
        `due.waitingFor.${kind}`,
      ]),
      ...DUE_MODES.map((mode) => `due.mode.${mode}`),
      ...["debts", "upcoming", "waiting", "undated"].map((group) => `agenda.${group}`),
    ];
    expect(wanted.filter((key) => !known.has(key))).toEqual([]);
  });

  test("every key a component asks for is there", async () => {
    const asked = await used();
    expect(asked.length).toBeGreaterThan(40);
    expect(asked.filter((key) => !known.has(key))).toEqual([]);
  });
});
