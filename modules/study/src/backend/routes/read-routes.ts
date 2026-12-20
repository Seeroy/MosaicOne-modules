import type { HttpRoute } from "@mosaic/sdk";
import { IdQuerySchema } from "../../shared/contract.ts";
import {
  agendaScreen,
  itemWindow,
  scheduleScreen,
  subjectScreen,
  subjectsScreen,
} from "../overview.ts";
import type { Services } from "../services.ts";
import { askForSync } from "../subscriptions.ts";
import { ok, ownerOf, parsed, route } from "./answer.ts";

/** The screens only read here; they write through the tools, under the write policy */
export function readRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/agenda", async (request) => {
      const who = ownerOf(request);
      await askForSync(services, who.userId, who.timeZone);
      return ok(await agendaScreen(services, who));
    }),
    route("GET", "/subjects", async (request) =>
      ok(await subjectsScreen(services, ownerOf(request))),
    ),
    route("GET", "/subject", (request) =>
      parsed(IdQuerySchema, request.query, async ({ id }) =>
        ok(await subjectScreen(services, ownerOf(request), id)),
      ),
    ),
    route("GET", "/item", (request) =>
      parsed(IdQuerySchema, request.query, async ({ id }) =>
        ok(await itemWindow(services, ownerOf(request), id)),
      ),
    ),
    route("GET", "/schedule", async (request) =>
      ok(await scheduleScreen(services, ownerOf(request))),
    ),
  ];
}
