import type { ToolRunContext } from "@mosaic/sdk";
import { createServices, type Services } from "../../src/backend/services.ts";
import { fileTools } from "../../src/backend/tools/file-tools.ts";
import { homeworkTools } from "../../src/backend/tools/homework-tools.ts";
import { labTools } from "../../src/backend/tools/lab-tools.ts";
import { lessonTools } from "../../src/backend/tools/lesson-tools.ts";
import { subjectTools } from "../../src/backend/tools/subject-tools.ts";
import type { Database } from "./database.ts";
import { type FakeHub, fakeHub } from "./fake-hub.ts";

/** a Tuesday morning */
export const NOW = new Date("2026-11-10T06:00:00Z");

export interface World extends FakeHub {
  services: Services;
  owner: ToolRunContext;
  clock: { now: Date };
  /** runs a tool the way the core does: the input goes through its schema first */
  call(name: string, input: unknown): Promise<unknown>;
  undo(name: string, input: unknown): Promise<unknown>;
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
    ...homeworkTools(services),
    ...labTools(services),
    ...lessonTools(services),
    ...subjectTools(services),
    ...fileTools(services),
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
  };
}
