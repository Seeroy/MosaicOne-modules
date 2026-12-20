import type { JsonValue } from "@mosaic/sdk";
import type { EntriesStore, Entry, NewEntry } from "../../src/backend/entries-store.ts";
import { createMemory } from "../../src/backend/memory.ts";
import type { Project, ProjectsStore } from "../../src/backend/projects-store.ts";

export const WHO = { userId: crypto.randomUUID(), locale: "ru", timeZone: "Europe/Moscow" };

/** The stores of one owner kept in memory */
export function fakeParts(clock: { now: Date }) {
  const entries = new Map<string, Entry>();
  const projects = new Map<string, Project>();
  const kv = new Map<string, JsonValue>();

  const projectNamed = (name: string) => [...projects.values()].find((item) => item.name === name);
  const patch = (id: string, changes: Partial<Entry>): void => {
    const entry = entries.get(id);
    if (entry) entries.set(id, { ...entry, ...changes });
  };
  const insert = async (_userId: string, entry: NewEntry): Promise<string> => {
    const id = crypto.randomUUID();
    const project = projects.get(entry.projectId ?? "")?.name ?? null;
    entries.set(id, { ...entry, id, project });
    return id;
  };
  const find = async (match: (entry: Entry) => boolean): Promise<Entry | null> =>
    [...entries.values()].find(match) ?? null;

  const entriesStore: EntriesStore = {
    get: async (_userId, id) => entries.get(id) ?? null,
    byIds: async (_userId, ids) => [...entries.values()].filter((item) => ids.includes(item.id)),
    running: () => find((entry) => entry.endedAt === null),
    bySource: (_userId, sourceRef) => find((entry) => entry.sourceRef === sourceRef),
    overlapping: async () => [...entries.values()],
    all: async () => [...entries.values()],
    manualAt: async () => null,
    insert,
    startAfter: async (userId, previousId, entry) => {
      if (previousId !== null) patch(previousId, { endedAt: entry.startedAt });
      return insert(userId, entry);
    },
    update: async (_userId, id, changes) => patch(id, changes),
    remove: async (_userId, id) => entries.delete(id),
  };
  const projectsStore: ProjectsStore = {
    list: async () => [...projects.values()],
    byName: async (_userId, name) => projectNamed(name) ?? null,
    update: async (_userId, id, changes) => {
      const project = projects.get(id);
      if (project) projects.set(id, { ...project, ...changes });
    },
    use: async (_userId, name) => {
      const found = projectNamed(name) ?? { id: crypto.randomUUID(), name, archived: false };
      projects.set(found.id, found);
      return found.id;
    },
  };
  const memory = createMemory({
    kv: {
      get: async (userId, key) => kv.get(`${userId}/${key}`) ?? null,
      set: async (userId, key, value) => void kv.set(`${userId}/${key}`, value),
      delete: async (userId, key) => kv.delete(`${userId}/${key}`),
      list: async () => [],
    },
  });
  return {
    entries: entriesStore,
    projects: projectsStore,
    memory,
    announce: async () => {},
    now: () => clock.now,
  };
}
