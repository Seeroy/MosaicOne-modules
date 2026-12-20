import { describe, expect, test } from "bun:test";
import { parseWorkout } from "../src/domain/parse/parse.ts";
import { expandSets } from "../src/domain/sets.ts";
import { exerciseLine } from "../src/shared/format.ts";
import type { SetData } from "../src/shared/input.ts";

const TODAY = "2026-12-03";
const read = (text: string, locale = "ru") => parseWorkout(text, { today: TODAY, locale });
const exercises = (text: string, locale = "ru") =>
  read(text, locale).fields.exercises.map(({ name, sets }) => [name, expandSets(sets)]);
const times = (count: number, set: SetData) => Array.from({ length: count }, () => set);

describe("a workout told in words", () => {
  test("the phrase of the roadmap", () => {
    const parsed = read("присел 5 по 5 на 80, потом 3 км бегом за 18 минут");
    expect(parsed.unparsed).toEqual([]);
    expect(parsed.fields.exercises).toEqual([
      { name: "Приседания", kind: "strength", sets: times(5, { reps: 5, weight: 80 }) },
      { name: "Бег", kind: "run", sets: [{ distance: 3000, seconds: 1080 }] },
    ]);
  });

  test("weights written one by one, and a day behind", () => {
    const parsed = read("вчера жим лежа 80x5, 85х3, 90 кг на 1");
    expect(parsed.fields.date).toBe("2026-12-02");
    expect(exercises("вчера жим лежа 80x5, 85х3, 90 кг на 1")).toEqual([
      [
        "Жим лёжа",
        [
          { reps: 5, weight: 80 },
          { reps: 3, weight: 85 },
          { reps: 1, weight: 90 },
        ],
      ],
    ]);
  });

  test.each([
    ["подтягивания 3 по 10", "Подтягивания", times(3, { reps: 10 })],
    ["планка 3 подхода по 60 секунд", "Планка", times(3, { seconds: 60 })],
    ["20 отжиманий", "Отжимания", [{ reps: 20 }]],
    ["йога 40 минут", "Йога", [{ seconds: 2400 }]],
    ["бегал 5 км за 27:30", "Бег", [{ distance: 5000, seconds: 1650 }]],
    ["бег 3 км, за 18 минут", "Бег", [{ distance: 3000, seconds: 1080 }]],
    ["плавал 4x50 м", "Плавание", times(4, { distance: 50 })],
    ["становая 3 по 5 с весом 102,5 кг", "Становая тяга", times(3, { reps: 5, weight: 102.5 })],
    [
      "жим гантелей на наклонной 4x10 24 кг",
      "Жим гантелей на наклонной",
      times(4, { reps: 10, weight: 24 }),
    ],
  ])("%s", (text, name, sets) => {
    expect(exercises(text)).toEqual([[name, sets]]);
  });

  test.each([
    ["💪 подтягивания 3 раза по 10", "Подтягивания", times(3, { reps: 10 })],
    ["🏋️ тяга саней 3 по 10", "Тяга саней", times(3, { reps: 10 })],
    ["жим стоя 10 раз по 60 кг", "Жим стоя", [{ reps: 10, weight: 60 }]],
    ["жим лежа 80 кг на 10x5", "Жим лёжа", times(10, { reps: 5, weight: 80 })],
    ["ran 1 hr 20 min", "Бег", [{ seconds: 4800 }]],
    ["отжимания 5000 раз", "Отжимания", []],
  ])("%s", (text, name, sets) => {
    expect(exercises(text)).toEqual([[name, sets]]);
    expect(read(text).fields.avgHr).toBeUndefined();
  });

  test("pulse, effort, the start and the whole time", () => {
    const { fields } = read("в 19:30 бег 5 км за 30 мин, пульс 152, rpe 7, всего 1 час");
    expect(fields).toMatchObject({ time: "19:30", avgHr: 152, effort: 7, minutes: 60 });
  });

  test("two exercises joined by `and`", () => {
    expect(exercises("20 отжиманий и 15 подтягиваний").map(([name]) => name)).toEqual([
      "Отжимания",
      "Подтягивания",
    ]);
  });

  test("English", () => {
    expect(exercises("squat 5x5 80 kg, then run 3 km in 18 min", "en")).toEqual([
      ["Squat", times(5, { reps: 5, weight: 80 })],
      ["Running", [{ distance: 3000, seconds: 1080 }]],
    ]);
  });

  test("what means nothing is handed back", () => {
    const parsed = read("был в зале, что-то странное, присед 5 по 5 на 80");
    expect(parsed.fields.exercises).toHaveLength(1);
    expect(parsed.unparsed).toEqual(["что-то странное"]);
  });
});

describe("a line the journal writes", () => {
  test.each([
    ["Приседания", [...times(5, { reps: 5, weight: 80 }), { reps: 3, weight: 90.5 }]],
    ["Бег", [{ distance: 3000, seconds: 1080 }]],
    ["Плавание", times(4, { distance: 50, seconds: 55 })],
    ["Планка", times(3, { seconds: 60 })],
    ["Подтягивания", [{ reps: 12 }, ...times(2, { reps: 8 })]],
    ["Йога", [{ seconds: 2400 }]],
  ])("%s is read back", (name, sets) => {
    for (const locale of ["ru", "en"]) {
      const line = exerciseLine({ name, sets }, locale);
      expect(expandSets(read(line).fields.exercises[0]?.sets ?? [])).toEqual(sets);
    }
  });
});

test("a template with a count is written as it was told", () => {
  const sets = [{ count: 5, reps: 5, weight: 80 }];
  expect(exerciseLine({ name: "присед", sets }, "ru")).toBe("присед 5x5 80 кг");
});
