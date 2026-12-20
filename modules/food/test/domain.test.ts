import { describe, expect, test } from "bun:test";
import { adviceFor, freeIn, type Today } from "../src/domain/advice.ts";
import { decodeLine, decodePixels, validBarcode } from "../src/domain/barcode.ts";
import { targetOf, verdictOf } from "../src/domain/goals.ts";
import { kindAt } from "../src/domain/meal-kind.ts";
import { reweighed, totalsOf } from "../src/domain/nutrition.ts";
import { foundIn, searchUrl, searchWords } from "../src/domain/openfood.ts";
import { parsePhrase } from "../src/domain/phrase.ts";
import { cookedOf } from "../src/domain/recipe.ts";
import { basicFood } from "../src/domain/reference.ts";
import { itemsIn } from "../src/domain/vision.ts";
import type { ProductView } from "../src/shared/contract.ts";
import { GoalsSchema } from "../src/shared/input.ts";
import { pictureOf } from "./support/barcode-picture.ts";

const TODAY = "2026-12-03";

describe("a line of words", () => {
  test("weights, counts, the meal and the day", () => {
    expect(parsePhrase("вчера на завтрак овсянка 60 г и банан", TODAY)).toMatchObject({
      date: "2026-12-02",
      kind: "breakfast",
      items: [{ name: "овсянка", grams: 60 }, { name: "банан" }],
      unread: [],
    });
    expect(parsePhrase("2 яйца, стакан кефира 2,5%, суп 250 ккал в 13:30", TODAY)).toMatchObject({
      time: "13:30",
      items: [
        { name: "яйца", count: 2 },
        { name: "кефира 2,5%", grams: 250 },
        { name: "суп", kcal: 250 },
      ],
    });
    expect(parsePhrase("I ate rice 180g and 1.5 apples", TODAY).items).toMatchObject([
      { name: "rice", grams: 180 },
      { name: "apples", count: 1.5 },
    ]);
  });

  test("a count in words or pieces multiplies the weight of one", () => {
    expect(
      parsePhrase("два стакана молока, пол чашки чая, йогурт 2 шт 150 г", TODAY).items,
    ).toEqual([
      { name: "молока", grams: 500 },
      { name: "чая", grams: 100 },
      { name: "йогурт", grams: 300 },
    ]);
  });

  test("what names no food is left unread", () => {
    expect(parsePhrase("150 г", TODAY)).toMatchObject({ items: [], unread: ["150 г"] });
  });
});

describe("plain foods", () => {
  test("are found by whole words, never by a look-alike", () => {
    expect(basicFood("гречки")?.en).toBe("Buckwheat, cooked");
    expect(basicFood("сыр")).toBeDefined();
    expect(basicFood("сырок глазированный")).toBeNull();
    expect(basicFood("пастила")).toBeNull();
    expect(basicFood("рисовый пудинг с манго")).toBeNull();
  });
});

describe("figures", () => {
  test("another weight rescales a portion and totals say when macros are missing", () => {
    const item = {
      name: "Acme",
      grams: 100,
      kcal: 200,
      protein: 10,
      fat: null,
      carbs: 20,
      productId: null,
      estimated: false,
    };
    expect(reweighed(item, 150)).toMatchObject({ grams: 150, kcal: 300, protein: 15, fat: null });
    expect(totalsOf([item])).toMatchObject({ kcal: 200, protein: 10, fat: 0, partial: true });
  });

  test("a recipe spreads its ingredients over the weight of the ready dish", () => {
    const parts = [{ name: "a", grams: 100, kcal: 360, protein: 12, fat: 6, carbs: 62 }];
    expect(cookedOf(parts, 300)).toMatchObject({ grams: 300, kcal: 120, protein: 4 });
  });

  test("a done workout raises the energy goal by its share of the extra", () => {
    const goals = GoalsSchema.parse({ kcal: 2000, protein: 120, trainingBonus: 300 });
    expect(targetOf(goals, "rest")).toMatchObject({ kcal: 2000, bonus: 0 });
    expect(targetOf(goals, "light")).toMatchObject({ kcal: 2150, bonus: 150 });
    expect(targetOf(goals, "hard")).toMatchObject({ kcal: 2450, protein: 120 });
    expect(targetOf(GoalsSchema.parse({ trainingBonus: 300 }), "hard").bonus).toBe(0);
    expect([verdictOf(1700, 2000), verdictOf(2100, 2000), verdictOf(2300, 2000)]).toEqual([
      "under",
      "within",
      "over",
    ]);
  });

  test("the time of day names the meal", () => {
    expect([kindAt("08:00"), kindAt("13:00"), kindAt("19:00"), kindAt("23:30")]).toEqual([
      "breakfast",
      "lunch",
      "dinner",
      "snack",
    ]);
  });
});

const curd: ProductView = {
  id: "0b9f0f2e-0009-7000-8000-000000000601",
  kind: "food",
  name: "Творог Acme",
  brand: "",
  barcode: null,
  kcal: 110,
  protein: 18,
  fat: 2,
  carbs: 4,
  portionGrams: 200,
  cookedGrams: null,
  ingredients: [],
  favorite: true,
  origin: "own",
};

const afternoon = (changes: Partial<Today>): Today => ({
  time: "15:30",
  totals: { kcal: 900, protein: 40, fat: 30, carbs: 100, partial: false },
  target: { kcal: 2200, protein: 130, fat: null, carbs: null, water: 2000, bonus: 0 },
  water: 250,
  eaten: new Set(["breakfast", "lunch"]),
  training: null,
  busy: [],
  shelf: [curd],
  ...changes,
});

const codes = (today: Today) => adviceFor(today).map((item) => item.code);

describe("remarks about today", () => {
  test("what is left, the protein from own products and the water", () => {
    const found = adviceFor(afternoon({}));
    expect(found.map((item) => item.code)).toEqual(["left", "protein", "water"]);
    expect(found[0]).toMatchObject({ kcal: 1300, meals: ["dinner"], each: 1300 });
    expect(found[1]).toMatchObject({ grams: 90, picks: [{ name: "Творог Acme", grams: 200 }] });
    expect(found[2]).toMatchObject({ ml: 1750 });
  });

  test("a goal gone over is told instead of what is left", () => {
    const totals = { kcal: 2500, protein: 140, fat: 0, carbs: 0, partial: false };
    expect(adviceFor(afternoon({ totals, water: 2000 }))).toEqual([{ code: "over", kcal: 300 }]);
  });

  test("a workout ahead, one done and a busy window", () => {
    const planned = { level: "rest" as const, planned: true, plannedStart: "19:00" };
    expect(adviceFor(afternoon({ training: planned }))).toContainEqual({
      code: "beforeWorkout",
      start: "19:00",
      eatBy: "17:30",
    });
    const done = { level: "moderate" as const, planned: false, plannedStart: null };
    const target = { ...afternoon({}).target, kcal: 2500, bonus: 300 };
    expect(codes(afternoon({ training: done, target }))).toContain("afterWorkout");
    expect(adviceFor(afternoon({ time: "17:00", busy: [{ start: 1050, end: 1300 }] }))[0]).toEqual({
      code: "busyMeal",
      meal: "dinner",
      from: "17:30",
      to: "21:40",
    });
    expect(freeIn([{ start: 720, end: 780 }], 720, 900)).toBe(780);
  });

  test("without a goal it only asks for one", () => {
    const target = { kcal: null, protein: null, fat: null, carbs: null, water: null, bonus: 0 };
    expect(codes(afternoon({ target }))).toEqual(["noGoal"]);
  });
});

describe("an answer of the model", () => {
  test("keeps what can be so and marks it an estimate", () => {
    const found = itemsIn(
      'Here: {"items":[{"name":"Гречка","grams":"200 g","kcal":220,"protein":8,"fat":2,"carbs":42},' +
        '{"name":"Вода","grams":10,"kcal":900},{"name":"Соус","grams":30,"protein":1,"fat":10,"carbs":2}]}',
    );
    expect(found).toMatchObject([
      { name: "Гречка", grams: 200, kcal: 220, estimated: true },
      { name: "Соус", kcal: 102 },
    ]);
  });

  test("anything but the asked shape is nothing", () => {
    expect(itemsIn("I cannot tell")).toBeNull();
    expect(itemsIn("{oops}")).toBeNull();
    expect(itemsIn('{"items":[]}')).toEqual([]);
  });
});

describe("Open Food Facts", () => {
  test("only the words of a name go into the address", () => {
    expect(searchWords('  йогурт "Acme" (2%) AND:* ')).toBe("йогурт Acme 2% AND");
    const url = new URL(searchUrl("йогурт", 5));
    expect([...url.searchParams.keys()]).toEqual(["q", "page_size", "langs", "fields"]);
  });

  test("a product is read with kilojoules and a language on its brand", () => {
    const raw = {
      code: "4600000000008",
      product_name: "Acme bar",
      product_name_ru: "Батончик",
      brands: ["xx:acme"],
      nutriments: { energy_100g: 1500, proteins_100g: "30", fat_100g: 500 },
    };
    expect(foundIn(raw, "ru")).toMatchObject({
      name: "Батончик",
      brand: "acme",
      kcal: 358.5,
      protein: 30,
      fat: null,
    });
    expect(foundIn({ product_name: "No energy" }, "ru")).toBeNull();
  });
});

describe("barcodes", () => {
  test("the check digit", () => {
    expect(validBarcode("4600000000008")).toBe(true);
    expect(validBarcode("4600000000000")).toBe(false);
    expect(validBarcode("96385074")).toBe(true);
    expect(validBarcode("036000291452")).toBe(true);
  });

  test("EAN-13 and EAN-8 are read from pixels, either way round and at odd scales", () => {
    for (const code of ["4600000000008", "5901234123457", "96385074"]) {
      for (const scale of [2, 2.6, 4]) {
        const { pixels, width, height } = pictureOf(code, scale);
        expect(decodePixels(pixels, width, height)).toBe(code);
      }
      const { pixels, width } = pictureOf(code, 3, 1);
      const line = Array.from({ length: width }, (_, at) => pixels[at * 4] ?? 0);
      expect(decodeLine(line.toReversed())).toBe(code);
    }
  });

  test("a blank picture holds nothing", () => {
    const blank = new Uint8ClampedArray(200 * 50 * 4).fill(220);
    expect(decodePixels(blank, 200, 50)).toBeNull();
  });
});
