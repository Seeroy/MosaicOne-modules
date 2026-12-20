import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import { ReplaceSchema } from "../../shared/contract.ts";
import { Id, NightFieldsSchema } from "../../shared/input.ts";
import { removeNight, replaceNight, saveNight, scoredNight } from "../actions/nights.ts";
import type { Services } from "../services.ts";
import { route } from "./answer.ts";

const ById = z.object({ id: Id });
const done = { done: true } as const;

/** the forms of the owner, which work without a model */
export function nightRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/night", ById, async ({ id }, owner) => {
      const [night] = await services.nights.byIds(owner.userId, [id]);
      return { night: night ? await scoredNight(services, owner.userId, night) : null };
    }),
    // a new entry never wipes a night that is there, it fills it in
    route(
      "POST",
      "/night",
      NightFieldsSchema,
      async (fields, owner) => {
        await saveNight(services, owner, fields, "manual");
        return done;
      },
      { records: "sleep.log" },
    ),
    route("PUT", "/night", ReplaceSchema, async ({ id, ...fields }, owner) => {
      await replaceNight(services, owner, id, fields);
      return done;
    }),
    route("DELETE", "/night", ById, async ({ id }, owner) => {
      await removeNight(services, owner.userId, id);
      return done;
    }),
  ];
}
