import type { EntityDefinition, ToolRunContext } from "@mosaic/sdk";
import type { Kysely } from "kysely";
import { z } from "zod";
import type { CarDb } from "../../src/backend/db.ts";
import {
  carEntity,
  scheduleEntity,
  tireSwapEntity,
} from "../../src/backend/entities/garage-entities.ts";
import {
  expenseEntity,
  fuelEntity,
  mileageEntity,
  repairEntity,
  tireWorkEntity,
} from "../../src/backend/entities/record-entities.ts";
import { policyEntity } from "../../src/backend/entities/policy-entity.ts";
import { carRoutes } from "../../src/backend/routes/routes.ts";
import { createServices, type Services } from "../../src/backend/services.ts";
import { draftTools } from "../../src/backend/tools/draft-tools.ts";
import { insuranceTools } from "../../src/backend/tools/insurance-tools.ts";
import { reportTools } from "../../src/backend/tools/report-tools.ts";
import { readTools } from "../../src/backend/tools/read-tools.ts";
import { removeTools } from "../../src/backend/tools/remove-tools.ts";
import { writeTools } from "../../src/backend/tools/write-tools.ts";
import type { Database } from "./database.ts";
import { type FakeHub, fakeHub } from "./fake-hub.ts";

/** a Thursday morning, 09:00 in Moscow */
export const NOW = new Date("2026-12-03T06:00:00Z");

export const toolsOf = (services: Services) => [
  ...readTools(services),
  ...draftTools(services),
  ...writeTools(services),
  ...removeTools(services),
  ...insuranceTools(services),
  ...reportTools(services),
];

const entitiesOf = (services: Services) => [
  carEntity(services),
  fuelEntity(services),
  repairEntity(services),
  expenseEntity(services),
  mileageEntity(services),
  tireWorkEntity(services),
  tireSwapEntity(services),
  scheduleEntity(services),
  policyEntity(services),
];

export interface World extends FakeHub {
  services: Services;
  owner: ToolRunContext;
  clock: { now: Date };
  /** runs a tool the way the core does: the input goes through its schema first */
  call(name: string, input: unknown): Promise<unknown>;
  undo(name: string, input: unknown): Promise<unknown>;
  preview(name: string, input: unknown): Promise<unknown>;
  /** the owner presses "Save" on the draft made last, after the look the card takes */
  save(): Promise<{ id: string; note: string | undefined; duplicateOf: string | undefined }>;
  /** a request of a screen */
  request(
    method: string,
    path: string,
    input?: unknown,
  ): Promise<{ status: number; body: unknown }>;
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
    attachments: fake.attachments,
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
  const entities: EntityDefinition<z.ZodType, CarDb>[] = entitiesOf(services);
  const db: Kysely<CarDb> = fake.hub.db<CarDb>();
  const routes = carRoutes(services);
  return {
    ...fake,
    services,
    owner,
    clock,
    call: async (name, input) => tool(name).run(args(name, input)),
    undo: async (name, input) => tool(name).undo?.(args(name, input)),
    preview: async (name, input) => tool(name).preview?.(args(name, input)),
    save: async () => {
      const draft = fake.drafts.at(-1);
      const entity = entities.find((item) => item.name === draft?.entity);
      if (!draft || !entity) throw new Error("no draft");
      const payload = entity.schema.parse(draft.payload);
      const look = await entity.evaluate?.(owner, payload);
      const { id } = await db.transaction().execute((tx) => entity.commit(owner, payload, tx));
      return { id, note: look?.note, duplicateOf: look?.duplicateOf };
    },
    request: async (method, path, input) => {
      const found = routes.find((item) => item.method === method && item.path === path);
      if (!found) throw new Error(`no route ${method} ${path}`);
      const asked = z.record(z.string(), z.unknown()).parse(input ?? {});
      return found.handler({
        userId: owner.userId,
        locale: owner.locale,
        timeZone: owner.timeZone,
        query: method === "GET" ? z.record(z.string(), z.string()).parse(asked) : {},
        body: method === "GET" ? undefined : asked,
        method,
        path,
      });
    },
  };
}

export const idOf = (answer: unknown): string => z.object({ id: z.string() }).parse(answer).id;
