import type { EntityRef } from "@mosaic/sdk";
import { z } from "zod";
import type { MirrorKind } from "../../domain/mirror.ts";
import type { Hub } from "../hub.ts";
import { MODULE_ID } from "../module.ts";

export const TASKS = "mosaic.tasks";

export const itemRef = (entity: MirrorKind, id: string): EntityRef => ({
  module: MODULE_ID,
  entity,
  id,
});

const Listed = z.object({
  owner: z.object({ timeZone: z.string(), locale: z.string() }),
  tasks: z.array(
    z.object({
      id: z.uuid(),
      ref: z.object({ entity: z.string(), id: z.string() }),
      title: z.string(),
      dueOn: z.string().nullable(),
      done: z.boolean(),
      focusMinutes: z.number(),
    }),
  ),
});
export type SourcedTasks = z.output<typeof Listed>;

const Made = z.object({ id: z.uuid(), created: z.boolean() });

export interface NewTask {
  title: string;
  notes: string;
  dueOn: string | null;
  list: string;
  label: string;
}

/** `tasks` is optional: reading answers null without it, so nothing is concluded from its silence */
export function createTasks(hub: Hub) {
  const call = (userId: string, fn: string, args: unknown) =>
    hub.modules.call(TASKS, fn, args, { userId });

  return {
    async list(userId: string, refs?: readonly EntityRef[]): Promise<SourcedTasks | null> {
      try {
        return Listed.parse(await call(userId, "listFor", { ...(refs && { refs }) }));
      } catch (error: unknown) {
        const reason = error instanceof Error ? error.message : String(error);
        hub.logger.info("tasks are not available", { reason });
        return null;
      }
    },

    async create(userId: string, ref: EntityRef, task: NewTask) {
      return Made.parse(await call(userId, "createFor", { ref, ...task }));
    },

    async update(
      userId: string,
      ref: EntityRef,
      changes: { title?: string; dueOn?: string | null; done?: boolean },
    ): Promise<void> {
      await call(userId, "updateFor", { ref, ...changes });
    },

    async remove(userId: string, ref: EntityRef): Promise<void> {
      await call(userId, "removeFor", { ref });
    },

    /** the screen of a task, null while `tasks` shows none */
    link: (taskId: string): Promise<string | null> =>
      hub.modules.link({ module: TASKS, entity: "task", id: taskId }),
  };
}
