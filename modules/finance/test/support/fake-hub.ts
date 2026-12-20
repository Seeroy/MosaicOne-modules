import type { AiCallRequest, JsonValue, ModuleCtx, ModuleDraftRequest } from "@mosaic/sdk";
import { Kysely, PostgresDialect } from "kysely";
import type { Pool } from "pg";
import type { Hub } from "../../src/backend/hub.ts";

type Notification = Parameters<ModuleCtx["notify"]["send"]>[0];

/** the sheet of the Bank of Russia cut to two currencies, with invented rates */
export const SHEET = `<?xml version="1.0" encoding="windows-1251"?>
<ValCurs Date="03.12.2026" name="Foreign Currency Market">
<Valute ID="R01235"><NumCode>840</NumCode><CharCode>USD</CharCode><Nominal>1</Nominal><Name>Dollar</Name><Value>80,0000</Value><VunitRate>80</VunitRate></Valute>
<Valute ID="R01335"><NumCode>398</NumCode><CharCode>KZT</CharCode><Nominal>100</Nominal><Name>Tenge</Name><Value>16,0000</Value><VunitRate>0,16</VunitRate></Valute>
</ValCurs>`;

/** The context of the hub kept in memory; only the database is a real one */
export function fakeHub(pool: Pool) {
  const kv = new Map<string, JsonValue>();
  const published: string[] = [];
  const notified: Notification[] = [];
  const settings = new Map<string, JsonValue>();
  const drafts: ModuleDraftRequest[] = [];
  const asked: AiCallRequest[] = [];
  const fetched: string[] = [];
  const outside: { model: string | null; rates: boolean } = {
    /** what the model answers; null stands for a hub without a model */
    model: null,
    /** whether the Bank of Russia answers */
    rates: true,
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
    drafts: {
      create: async (request) => {
        drafts.push(request);
        return {
          id: crypto.randomUUID(),
          entity: request.entity,
          status: "pending",
          resultId: null,
          createdAt: "2026-12-03T06:00:00Z",
          expiresAt: "2026-12-04T06:00:00Z",
        };
      },
      get: async () => null,
      discard: async () => false,
    },
    ai: {
      complete: async (request) => {
        asked.push(request);
        if (outside.model === null) throw new Error("AI_NOT_CONFIGURED");
        return { text: outside.model, model: "test-model" };
      },
    },
    http: {
      fetch: async (request) => {
        fetched.push(request.url);
        if (!outside.rates) throw new Error("timeout");
        return {
          status: 200,
          url: request.url,
          headers: {},
          body: new TextEncoder().encode(SHEET),
        };
      },
    },
  };

  return { hub, published, notified, settings, drafts, asked, fetched, outside };
}

export type FakeHub = ReturnType<typeof fakeHub>;
