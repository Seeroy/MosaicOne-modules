import { describe, expect, test } from "bun:test";
import type { EntityDefinition, ToolDefinition, ViewDefinition } from "@mosaic/sdk";
import {
  Kysely,
  DummyDriver,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
} from "kysely";
import { z } from "zod";
import manifest from "../mosaic-module.json";
import backend from "../src/backend/index.ts";

async function activated() {
  const tools: ToolDefinition[] = [];
  const entities: EntityDefinition[] = [];
  const views: ViewDefinition[] = [];
  const nothing = { register: () => {} };
  const db = new Kysely({
    dialect: {
      createAdapter: () => new PostgresAdapter(),
      createDriver: () => new DummyDriver(),
      createIntrospector: (kysely) => new PostgresIntrospector(kysely),
      createQueryCompiler: () => new PostgresQueryCompiler(),
    },
  });
  const ctx = {
    db: () => db,
    tools: { register: (added: ToolDefinition[]) => tools.push(...added) },
    entities: { register: (added: EntityDefinition) => entities.push(added) },
    views: { register: (added: ViewDefinition[]) => views.push(...added) },
    search: nothing,
    links: nothing,
    export: nothing,
    http: { routes: () => {} },
    events: { on: () => {} },
  };
  // activation touches only these parts of the context, a cast is not allowed
  await Reflect.apply(backend.activate, backend, [ctx]);
  return { tools, entities, views };
}

describe("what the module registers", () => {
  test("every entity has its card and publishes only declared events", async () => {
    const { entities, views } = await activated();
    const cards = new Set(views.map((view) => view.id));
    expect(entities.filter((entity) => !cards.has(entity.card ?? ""))).toEqual([]);
    const published = new Set(manifest.events.publishes);
    const emitted = entities.flatMap((entity) => Object.values(entity.events ?? {}));
    expect(emitted.filter((type) => !published.has(type))).toEqual([]);
  });

  test("the tools keep to the write policy and every input can be shown to a model", async () => {
    const { tools, entities } = await activated();
    expect(new Set(tools.map((tool) => tool.name)).size).toBe(tools.length);
    for (const tool of tools) {
      expect(tool.name).toStartWith("car.");
      if (tool.reversible) expect(tool.undo).toBeDefined();
      if (tool.kind === "destructive") expect(tool.preview).toBeDefined();
      if (tool.lookup) expect(tool.kind).toBe("read");
      expect(() => z.toJSONSchema(tool.input, { io: "input" })).not.toThrow();
    }
    for (const entity of entities) {
      expect(() => z.toJSONSchema(entity.schema, { io: "input" })).not.toThrow();
    }
  });
});
