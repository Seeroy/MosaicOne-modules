import type {
  ChatAttachment,
  JsonValue,
  ModuleArtifactInput,
  ModuleDraftRequest,
  ToolAttachments,
} from "@mosaic/sdk";
import { Kysely, PostgresDialect } from "kysely";
import type { Pool } from "pg";
import type { Hub } from "../../src/backend/hub.ts";
import { fakeReminders } from "./fake-reminders.ts";

export const chatFile = (name: string, mime = "image/jpeg"): ChatAttachment => ({
  id: crypto.randomUUID(),
  name,
  mime,
  size: 1000,
  path: `/api/artifacts/${name}/download`,
});

/** The context of the hub kept in memory; only the database is a real one */
export function fakeHub(pool: Pool) {
  const kv = new Map<string, JsonValue>();
  const published: string[] = [];
  const settings = new Map<string, JsonValue>();
  const drafts: ModuleDraftRequest[] = [];
  const stored: ModuleArtifactInput[] = [];
  /** the files of the message being answered */
  const sent: ChatAttachment[] = [];
  const kept = new Map<string, ChatAttachment>();
  const released: string[] = [];
  const outside: { memory: string | null; filesAllowed: boolean } = {
    memory: null,
    filesAllowed: true,
  };

  const reminders = fakeReminders();

  const attachments: ToolAttachments = {
    list: async () => sent.map((file) => ({ ...file, current: true })),
    keep: async (id) => {
      const file = sent.find((item) => item.id === id);
      if (!file) throw new Error("no such attachment");
      kept.set(id, file);
      return file;
    },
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
    modules: { call: (_, fn, args) => reminders.call(fn, args) },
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
    memory: {
      read: async () => outside.memory,
      write: async (_, content) => void (outside.memory = content),
      append: async (_, text) =>
        void (outside.memory = outside.memory ? `${outside.memory}\n${text}` : text),
      shared: { read: async () => null, write: async () => {} },
    },
    attachments: {
      get: async (_, id) => kept.get(id) ?? null,
      read: async () => null,
      release: async (_, id) => {
        released.push(id);
        return kept.delete(id);
      },
    },
    artifacts: {
      create: async (input) => {
        if (!outside.filesAllowed) {
          throw Object.assign(new Error("needs the owner's permission"), {
            refusal: { code: "MODULE_GRANT_REQUIRED" },
          });
        }
        stored.push(input);
        return { id: crypto.randomUUID(), title: input.title, kind: input.kind, version: 1 };
      },
      update: async () => {
        throw new Error("not used");
      },
      get: async () => null,
      list: async () => [],
    },
  };

  return {
    hub,
    published,
    settings,
    drafts,
    stored,
    sent,
    kept,
    released,
    outside,
    attachments,
    reminders: reminders.held,
  };
}

export type FakeHub = ReturnType<typeof fakeHub>;
