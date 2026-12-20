import type {
  AiCallRequest,
  JsonObject,
  JsonValue,
  ModuleDraftRequest,
  ModuleEvent,
  ModuleEventHandler,
  ModuleArtifactInput,
  NotifyRequest,
} from "@mosaic/sdk";
import { Kysely, PostgresDialect } from "kysely";
import type { Pool } from "pg";
import type { Hub } from "../../src/backend/hub.ts";

/** The context of the hub kept in memory; only the database is a real one */
export function fakeHub(pool: Pool) {
  const kv = new Map<string, JsonValue>();
  const published: Array<{ type: string; userId: string; payload: JsonObject }> = [];
  const drafts: ModuleDraftRequest[] = [];
  const discarded: string[] = [];
  const asked: AiCallRequest[] = [];
  const notified: NotifyRequest[] = [];
  const artifacts: ModuleArtifactInput[] = [];
  const settings = new Map<string, JsonValue>();
  const handlers = new Map<string, ModuleEventHandler>();
  /** an answer, or the code the core refuses with */
  const model: { answer: string; refusal: string | null } = { answer: "", refusal: null };
  const broken = { artifacts: false, notify: false, queue: false };

  const publish = (type: string, payload: JsonObject, userId: string): void => {
    if (broken.queue) throw new Error("the queue is down");
    published.push({ type, userId, payload });
  };

  const hub: Hub = {
    db: <Tables>() => new Kysely<Tables>({ dialect: new PostgresDialect({ pool }) }),
    logger: { info: () => {}, warn: () => {}, error: () => {} },
    kv: {
      get: async (userId, key) => kv.get(`${userId}/${key}`) ?? null,
      set: async (userId, key, value) => void kv.set(`${userId}/${key}`, value),
      delete: async (userId, key) => kv.delete(`${userId}/${key}`),
      list: async () => [],
    },
    events: {
      define: (type, definition) => ({
        type,
        version: definition.version,
        emit: async (payload, { userId }) =>
          publish(type, definition.payload.parse(payload), userId),
      }),
      emit: async (type, payload, { userId }) => publish(type, payload, userId),
      on: (type, handler) => void handlers.set(type, handler),
    },
    config: { get: async (key) => settings.get(key) ?? null },
    ai: {
      complete: async (request) => {
        asked.push(request);
        if (model.refusal !== null) {
          throw Object.assign(new Error(model.refusal), { refusal: { code: model.refusal } });
        }
        return { text: model.answer, model: "acme-vision" };
      },
    },
    notify: {
      send: async (request) => {
        if (broken.notify) throw new Error("no notifications");
        notified.push(request);
      },
    },
    artifacts: {
      create: async (input) => {
        if (broken.artifacts) throw new Error("MODULE_GRANT_REQUIRED");
        artifacts.push(input);
        return { id: crypto.randomUUID(), title: input.title, kind: input.kind, version: 1 };
      },
    },
    drafts: {
      create: async (request) => {
        drafts.push(request);
        return {
          id: crypto.randomUUID(),
          entity: request.entity,
          status: "pending",
          resultId: null,
          createdAt: new Date(0).toISOString(),
          expiresAt: new Date(0).toISOString(),
        };
      },
      discard: async (_userId, id) => {
        discarded.push(id);
        return true;
      },
    },
  };

  /** hands the published events of the module to its own handlers, as the queue does */
  const deliver = async (): Promise<void> => {
    for (let next = published.shift(); next; next = published.shift()) {
      const handler = handlers.get(`mosaic.screentime/${next.type}`);
      const event: ModuleEvent = {
        id: crypto.randomUUID(),
        type: next.type,
        userId: next.userId,
        source: "mosaic.screentime",
        occurredAt: new Date(0).toISOString(),
        payload: next.payload,
      };
      await handler?.(event);
    }
  };

  return {
    hub,
    published,
    drafts,
    discarded,
    asked,
    notified,
    artifacts,
    settings,
    model,
    broken,
    deliver,
  };
}

export type FakeHub = ReturnType<typeof fakeHub>;
