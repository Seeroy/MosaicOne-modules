import { z } from "zod";
import { Time } from "./input.ts";
import { type AdviceTone, type AdviceCode, MEAL_KINDS } from "./kinds.ts";

export const PickSchema = z.object({
  name: z.string(),
  grams: z.number(),
  kcal: z.number(),
  protein: z.number(),
});
export type Pick = z.output<typeof PickSchema>;

/** one counted remark about the day; the words are put to it where it is shown */
export const AdviceSchema = z.discriminatedUnion("code", [
  z.object({ code: z.literal("noGoal") }),
  z.object({ code: z.literal("nothingYet") }),
  z.object({ code: z.literal("over"), kcal: z.number() }),
  z.object({
    code: z.literal("left"),
    kcal: z.number(),
    meals: z.array(z.enum(MEAL_KINDS)),
    each: z.number(),
  }),
  z.object({ code: z.literal("protein"), grams: z.number(), picks: z.array(PickSchema) }),
  z.object({ code: z.literal("beforeWorkout"), start: Time, eatBy: Time }),
  z.object({ code: z.literal("afterWorkout"), kcal: z.number() }),
  z.object({ code: z.literal("workoutAdds") }),
  z.object({ code: z.literal("busyMeal"), meal: z.enum(MEAL_KINDS), from: Time, to: Time }),
  z.object({ code: z.literal("lowSoFar"), percent: z.number() }),
  z.object({ code: z.literal("water"), ml: z.number() }),
]);
export type Advice = z.output<typeof AdviceSchema>;

export const ADVICE_TONE = {
  noGoal: "note",
  nothingYet: "note",
  over: "watch",
  left: "note",
  protein: "note",
  beforeWorkout: "note",
  afterWorkout: "good",
  workoutAdds: "note",
  busyMeal: "watch",
  lowSoFar: "watch",
  water: "note",
} as const satisfies Record<AdviceCode, AdviceTone>;

type Words = (key: string, params?: Readonly<Record<string, string | number>>) => string;

const pickText = (pick: Pick, t: Words): string =>
  t("advice.pick", {
    name: pick.name,
    grams: pick.grams,
    kcal: pick.kcal,
    protein: pick.protein,
  });

/** the sentence of a remark, the same in screens, views, the brief and tools */
export function adviceText(advice: Advice, t: Words): string {
  switch (advice.code) {
    case "noGoal":
    case "nothingYet":
    case "workoutAdds":
      return t(`advice.${advice.code}`);
    case "over":
    case "afterWorkout":
      return t(`advice.${advice.code}`, { kcal: advice.kcal });
    case "left":
      return advice.meals.length === 0
        ? t("advice.left", { kcal: advice.kcal })
        : t(advice.meals.length === 1 ? "advice.leftFor" : "advice.leftSplit", {
            kcal: advice.kcal,
            each: advice.each,
            meals: advice.meals.map((kind) => t(`mealFor.${kind}`)).join(t("advice.and")),
          });
    case "protein":
      return advice.picks.length === 0
        ? t("advice.protein", { grams: advice.grams })
        : t("advice.proteinWith", {
            grams: advice.grams,
            picks: advice.picks.map((pick) => pickText(pick, t)).join("; "),
          });
    case "beforeWorkout":
      return t("advice.beforeWorkout", { start: advice.start, eatBy: advice.eatBy });
    case "busyMeal":
      return t("advice.busyMeal", {
        meal: t(`mealFor.${advice.meal}`),
        from: advice.from,
        to: advice.to,
      });
    case "lowSoFar":
      return t("advice.lowSoFar", { percent: advice.percent });
    case "water":
      return t("advice.water", { ml: advice.ml });
    default:
      return advice satisfies never;
  }
}
