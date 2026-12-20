import type {
  CalendarEventInfo,
  JsonValue,
  ModuleArtifactInput,
  ModuleCalendarInfo,
  NotifyRequest,
} from "@mosaic/sdk";
import { Kysely, PostgresDialect } from "kysely";
import type { Pool } from "pg";
import type { Hub } from "../../src/backend/hub.ts";
import { fakeNotes } from "./fake-notes.ts";
import { fakeTasks } from "./fake-tasks.ts";

export const CALENDAR = "0193b0f0-0000-7000-8000-000000000001";

/** The context of the hub kept in memory; only the database is a real one */
export function fakeHub(pool: Pool) {
  const kv = new Map<string, JsonValue>();
  const notices: NotifyRequest[] = [];
  const published: string[] = [];
  const artifacts: ModuleArtifactInput[] = [];
  const events: CalendarEventInfo[] = [];
  const calendars: ModuleCalendarInfo[] = [
    { id: CALENDAR, name: "Acme classes", color: "blue", isDefault: false },
  ];

  const tasks = fakeTasks();
  const notes = fakeNotes();
  const settings = new Map<string, JsonValue>();

  const hub: Hub = {
    config: { get: async (key) => settings.get(key) ?? null },
    modules: {
      call: async (module, fn, args, { userId }) => {
        const other = module === "mosaic.tasks" ? tasks : notes;
        if (other.absent) throw new Error(`Module ${module} is not active`);
        return other.call(userId, fn, args);
      },
      link: async ({ module, id }) => {
        const slug = module.slice("mosaic.".length);
        return (module === "mosaic.tasks" ? tasks : notes).absent ? null : `/m/${slug}/${id}`;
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
    notify: { send: async (notice) => void notices.push(notice), hold: async () => {} },
    events: {
      define: (type, definition) => ({
        type,
        version: definition.version,
        emit: async () => void published.push(type),
      }),
      emit: async (type) => void published.push(type),
      on: () => {},
    },
    calendar: {
      calendars: async () => calendars,
      events: async ({ from, to }) =>
        events.filter((event) => event.startsAt < to && event.endsAt > from),
    },
    artifacts: {
      create: async (input) => {
        artifacts.push(input);
        return { id: crypto.randomUUID(), title: input.title, kind: input.kind, version: 1 };
      },
    },
  };

  return { hub, notices, published, artifacts, events, calendars, tasks, notes, settings };
}

export type FakeHub = ReturnType<typeof fakeHub>;
