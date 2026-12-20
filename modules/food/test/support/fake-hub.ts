import type {
  AiCallRequest,
  CalendarEventInfo,
  JsonObject,
  JsonValue,
  ModuleArtifactInput,
  ModuleDraftRequest,
  ModuleEvent,
  ModuleEventHandler,
} from "@mosaic/sdk";
import { zonedToUtc } from "@mosaic/sdk";
import { Kysely, PostgresDialect } from "kysely";
import type { Pool } from "pg";
import type { Hub } from "../../src/backend/hub.ts";

export const ZONE = "Europe/Moscow";

/** a busy event written on the wall clock of the owner */
export function meeting(title: string, start: string, end: string): CalendarEventInfo {
  return {
    eventId: crypto.randomUUID(),
    calendarId: "acme",
    title,
    location: "",
    allDay: false,
    start,
    end,
    timeZone: ZONE,
    startsAt: zonedToUtc(start, ZONE).toISOString(),
    endsAt: zonedToUtc(end, ZONE).toISOString(),
    busy: true,
    ref: null,
  };
}

/** The context of the hub kept in memory; only the database is a real one */
export function fakeHub(pool: Pool) {
  const kv = new Map<string, JsonValue>();
  const published: Array<{ type: string; userId: string; payload: JsonObject }> = [];
  const drafts: ModuleDraftRequest[] = [];
  const discarded: string[] = [];
  const asked: AiCallRequest[] = [];
  const artifacts: ModuleArtifactInput[] = [];
  const settings = new Map<string, JsonValue>();
  const handlers = new Map<string, ModuleEventHandler>();
  const events: CalendarEventInfo[] = [];
  /** answers of other modules by `<module>/<fn>`; a missing one stands for a module not installed */
  const exported = new Map<string, (args: unknown) => unknown>();
  const called: Array<{ target: string; args: unknown }> = [];
  /** an answer, or the code the core refuses with */
  const model: { answer: string; refusal: string | null } = { answer: "", refusal: null };
  const broken = { artifacts: false, calendar: false, queue: false };
  /** what the outside answers by a part of the address, and every address that was asked */
  const web = new Map<string, { status: number; body: unknown }>();
  const fetched: Array<{ url: string; headers: Record<string, string> }> = [];

  const publish = (type: string, payload: JsonObject, userId: string): void => {
    if (broken.queue) throw new Error("the queue is down");
    published.push({ type, userId, payload });
  };

  const hub: Hub = {
    http: {
      fetch: async ({ url, headers }) => {
        fetched.push({ url, headers: headers ?? {} });
        const found = [...web].find(([part]) => url.includes(part))?.[1];
        if (!found) throw new Error("no network");
        return {
          status: found.status,
          url,
          headers: {},
          body: new TextEncoder().encode(JSON.stringify(found.body)),
        };
      },
    },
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
    calendar: {
      events: async ({ from, to }) => {
        if (broken.calendar) throw new Error("no calendar");
        return events.filter((event) => event.endsAt > from && event.startsAt < to);
      },
    },
    modules: {
      call: async (module, fn, args) => {
        const target = `${module}/${fn}`;
        called.push({ target, args });
        const answer = exported.get(target);
        if (!answer) throw new Error(`${module} is not installed`);
        return answer(args);
      },
    },
  };

  /** hands the published events of the module to its own handlers, as the queue does */
  const deliver = async (): Promise<void> => {
    for (let next = published.shift(); next; next = published.shift()) {
      const handler = handlers.get(`mosaic.food/${next.type}`);
      const event: ModuleEvent = {
        id: crypto.randomUUID(),
        type: next.type,
        userId: next.userId,
        source: "mosaic.food",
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
    artifacts,
    settings,
    events,
    exported,
    called,
    model,
    broken,
    web,
    fetched,
    deliver,
  };
}

export type FakeHub = ReturnType<typeof fakeHub>;
