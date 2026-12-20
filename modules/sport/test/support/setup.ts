import type { ToolRunContext } from "@mosaic/sdk";
import { z } from "zod";
import { membershipTools } from "../../src/backend/gym/tools/membership-tools.ts";
import { gymReadTools } from "../../src/backend/gym/tools/read-tools.ts";
import { visitTools } from "../../src/backend/gym/tools/visit-tools.ts";
import { createServices, type Services } from "../../src/backend/services.ts";
import { catalogueTools } from "../../src/backend/tools/catalogue-tools.ts";
import { readTools } from "../../src/backend/tools/read-tools.ts";
import { workoutTools } from "../../src/backend/tools/workout-tools.ts";
import type { Database } from "./database.ts";
import { type FakeHub, fakeHub } from "./fake-hub.ts";

/** a Thursday morning, 09:00 in Moscow */
export const NOW = new Date("2026-12-03T06:00:00Z");
export const TODAY = "2026-12-03";

export interface World extends FakeHub {
  services: Services;
  owner: ToolRunContext;
  clock: { now: Date };
  /** runs a tool the way the core does: the input goes through its schema first */
  call(name: string, input: unknown): Promise<unknown>;
  undo(name: string, input: unknown): Promise<unknown>;
  preview(name: string, input: unknown): Promise<unknown>;
}

/** a fresh owner on a shared database, so tests do not see each other */
export function world(database: Database): World {
  const fake = fakeHub(database.pool);
  const clock = { now: NOW };
  const services = createServices(fake.hub, () => clock.now);
  const owner: ToolRunContext = {
    userId: crypto.randomUUID(),
    locale: "ru",
    timeZone: "Europe/Moscow",
    signal: new AbortController().signal,
  };
  const tools = [
    ...readTools(services),
    ...workoutTools(services),
    ...catalogueTools(services),
    ...gymReadTools(services),
    ...visitTools(services),
    ...membershipTools(services),
  ];
  const tool = (name: string) => {
    const found = tools.find((item) => item.name === name);
    if (!found) throw new Error(`no tool ${name}`);
    return found;
  };
  const args = (name: string, input: unknown) => ({
    input: tool(name).input.parse(input),
    ctx: owner,
  });
  return {
    ...fake,
    services,
    owner,
    clock,
    call: async (name, input) => tool(name).run(args(name, input)),
    undo: async (name, input) => tool(name).undo?.(args(name, input)),
    preview: async (name, input) => tool(name).preview?.(args(name, input)),
  };
}

/** the id a write answered with */
export const idOf = (answer: unknown): string => z.object({ id: z.string() }).parse(answer).id;

export const pass = async (
  { call }: World,
  fields: Record<string, unknown> = {},
): Promise<string> => {
  const saved = await call("sport.save_membership", {
    club: "Acme Fit",
    visits: 12,
    startsOn: "2026-11-01",
    endsOn: "2027-02-28",
    ...fields,
  });
  return idOf(saved);
};
