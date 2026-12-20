import type { HttpResponse, ToolRunContext } from "@mosaic/sdk";
import { insightRoutes } from "../../src/backend/routes/insight-routes.ts";
import { nightRoutes } from "../../src/backend/routes/night-routes.ts";
import { screenshotRoutes } from "../../src/backend/routes/screenshot-routes.ts";
import { createServices, type Services } from "../../src/backend/services.ts";
import { subscribe } from "../../src/backend/subscriptions.ts";
import { nightTools } from "../../src/backend/tools/night-tools.ts";
import { readTools } from "../../src/backend/tools/read-tools.ts";
import { shiftDay } from "../../src/shared/days.ts";
import type { Database } from "./database.ts";
import { type FakeHub, fakeHub, ZONE } from "./fake-hub.ts";

/** a Thursday evening in Moscow */
export const NOW = new Date("2026-12-03T17:00:00Z");
export const TODAY = "2026-12-03";
export const day = (back: number): string => shiftDay(TODAY, -back);

export interface World extends FakeHub {
  services: Services;
  owner: ToolRunContext;
  /** runs a tool the way the core does: the input goes through its schema first */
  call(name: string, input: unknown): Promise<unknown>;
  undo(name: string, input: unknown): Promise<unknown>;
  preview(name: string, input: unknown): Promise<unknown>;
  request(
    method: string,
    path: string,
    sent?: { body?: unknown; query?: Record<string, string> },
  ): Promise<HttpResponse>;
}

/** a fresh owner on a shared database, so tests do not see each other */
export function world(database: Database, now: Date = NOW): World {
  const fake = fakeHub(database.pool);
  const services = createServices(fake.hub, () => now);
  subscribe(fake.hub.events, services);
  const owner: ToolRunContext = {
    userId: crypto.randomUUID(),
    locale: "ru",
    timeZone: ZONE,
    signal: new AbortController().signal,
  };
  const tools = [...readTools(services), ...nightTools(services)];
  const routes = [
    ...nightRoutes(services),
    ...insightRoutes(services),
    ...screenshotRoutes(services),
  ];
  const tool = (name: string) => {
    const found = tools.find((item) => item.name === name);
    if (!found) throw new Error(`no tool ${name}`);
    return found;
  };
  return {
    ...fake,
    services,
    owner,
    call: async (name, input) =>
      tool(name).run({ input: tool(name).input.parse(input), ctx: owner }),
    undo: async (name, input) =>
      tool(name).undo?.({ input: tool(name).input.parse(input), ctx: owner }),
    preview: async (name, input) =>
      tool(name).preview?.({ input: tool(name).input.parse(input), ctx: owner }),
    request: async (method, path, sent = {}) => {
      const found = routes.find((route) => route.method === method && route.path === path);
      if (!found) throw new Error(`no route ${method} ${path}`);
      return found.handler({
        method,
        path,
        query: sent.query ?? {},
        body: sent.body,
        userId: owner.userId,
        locale: owner.locale,
        timeZone: owner.timeZone,
      });
    },
  };
}
