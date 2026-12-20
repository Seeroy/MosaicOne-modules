import type { ToolRunContext } from "@mosaic/sdk";
import { z } from "zod";
import { createServices, type Services } from "../../src/backend/services.ts";
import { bookTools } from "../../src/backend/tools/book-tools.ts";
import { budgetTools } from "../../src/backend/tools/budget-tools.ts";
import { importTools } from "../../src/backend/tools/import-tools.ts";
import { operationTools } from "../../src/backend/tools/operation-tools.ts";
import { readTools } from "../../src/backend/tools/read-tools.ts";
import { receiptTool } from "../../src/backend/tools/receipt-tool.ts";
import type { Database } from "./database.ts";
import { type FakeHub, fakeHub } from "./fake-hub.ts";

/** a Thursday morning, 09:00 in Moscow */
export const NOW = new Date("2026-12-03T06:00:00Z");
export const TODAY = "2026-12-03";

export const toolsOf = (services: Services) => [
  ...readTools(services),
  ...operationTools(services),
  receiptTool(services),
  ...bookTools(services),
  ...budgetTools(services),
  ...importTools(services),
];

export interface World extends FakeHub {
  services: Services;
  owner: ToolRunContext;
  clock: { now: Date };
  /** runs a tool the way the core does: the input goes through its schema first */
  call(name: string, input: unknown): Promise<unknown>;
  undo(name: string, input: unknown): Promise<unknown>;
  preview(name: string, input: unknown): Promise<unknown>;
  summary(name: string, input: unknown): Promise<string | undefined>;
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
  const tools = toolsOf(services);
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
    summary: async (name, input) => tool(name).summary?.(args(name, input)),
  };
}

/** the id a write answered with */
export const idOf = (answer: unknown): string => z.object({ id: z.string() }).parse(answer).id;
