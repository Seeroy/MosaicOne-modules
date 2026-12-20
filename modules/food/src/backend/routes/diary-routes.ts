import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import { PhraseBody } from "../../shared/contract.ts";
import { Day, Id, MealFieldsSchema, Water } from "../../shared/input.ts";
import { MEAL_KINDS, PERIODS } from "../../shared/kinds.ts";
import { dayOf } from "../actions/day.ts";
import { changeMeal, readWords, removeMeal, repeatMeals, saveMeal } from "../actions/meals.ts";
import { reportOf } from "../actions/report.ts";
import { addWater, takeBackWater } from "../actions/water.ts";
import type { Services } from "../services.ts";
import { done, route } from "./answer.ts";

const ById = z.object({ id: Id });
const OfDay = z.object({ date: Day.optional() });
const Changed = z.object({ id: Id, fields: MealFieldsSchema });
const Repeat = z.object({ from: Day, kind: z.enum(MEAL_KINDS), date: Day });

export function diaryRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/day", OfDay, ({ date }, owner) => dayOf(services, owner, date)),
    route("GET", "/meal", ById, async ({ id }, owner) => ({
      meal: await services.meals.get(owner.userId, id),
    })),
    route("POST", "/meal", MealFieldsSchema, async (fields, owner) => ({
      id: (await saveMeal(services, owner, fields, "manual")).id,
    })),
    route("PUT", "/meal", Changed, async ({ id, fields }, owner) => {
      await changeMeal(services, owner, id, fields);
      return done;
    }),
    route("DELETE", "/meal", ById, async ({ id }, owner) => {
      await removeMeal(services, owner.userId, id);
      return done;
    }),
    // reads words into the fields of a meal, the owner saves them from the form
    route("POST", "/phrase", PhraseBody, ({ text, date }, owner) =>
      readWords(services, owner, text, date),
    ),
    route("POST", "/repeat", Repeat, async (body, owner) => {
      await repeatMeals(services, owner, body, "manual");
      return done;
    }),
    route("POST", "/water", z.object({ ml: Water, date: Day }), async ({ ml, date }, owner) => {
      await addWater(services, owner, ml, date);
      return done;
    }),
    route("DELETE", "/water", z.object({ date: Day }), async ({ date }, owner) => {
      await takeBackWater(services, owner.userId, date);
      return done;
    }),
    route(
      "GET",
      "/report",
      z.object({ period: z.enum(PERIODS).default("week") }),
      ({ period }, owner) => reportOf(services, owner, period),
    ),
  ];
}
