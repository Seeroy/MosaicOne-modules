import type { AiCallRequest, JsonValue, ModuleCtx, ModuleDraftRequest } from "@mosaic/sdk";
import { Kysely, PostgresDialect } from "kysely";
import type { Pool } from "pg";
import type { Hub } from "../../src/backend/hub.ts";
import { fakeReminders } from "./fake-reminders.ts";

type Notification = Parameters<ModuleCtx["notify"]["send"]>[0];

/** The context of the hub kept in memory; only the database is a real one */
export function fakeHub(pool: Pool) {
  const kv = new Map<string, JsonValue>();
  const published: string[] = [];
  const drafts: ModuleDraftRequest[] = [];
  const asked: AiCallRequest[] = [];
  const settings = new Map<string, JsonValue>();
  const notified: Notification[] = [];
  const reminders = fakeReminders();
  const calendar: { slots: Array<{ start: string; end: string }>; broken: boolean } = {
    slots: [],
    broken: false,
  };
  /** null stands for a hub with no model */
  const model: { answer: string | null } = { answer: null };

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
        emit: async () => void published.push(type),
      }),
      emit: async (type) => void published.push(type),
      on: () => {},
    },
    config: { get: async (key) => settings.get(key) ?? null },
    notify: {
      send: async (notification) => void notified.push(notification),
      hold: async () => {},
    },
    modules: { call: async (_module, fn, args) => reminders.call(fn, args) },
    ai: {
      complete: async (request) => {
        asked.push(request);
        if (model.answer === null) throw new Error("AI_NOT_CONFIGURED");
        return { text: model.answer, model: "acme-model" };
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
      discard: async () => true,
    },
    calendar: {
      freeSlots: async () => {
        if (calendar.broken) throw new Error("no calendar");
        return calendar.slots;
      },
    },
  };

  return {
    hub,
    published,
    drafts,
    asked,
    settings,
    calendar,
    model,
    notified,
    reminders: reminders.state,
  };
}

export type FakeHub = ReturnType<typeof fakeHub>;
