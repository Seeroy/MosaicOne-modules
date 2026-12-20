import { callLine, defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { NOTE_TARGETS } from "../../shared/contract.ts";
import { DUE_MODES, LESSON_KINDS } from "../../shared/states.ts";
import { dropNote, takeNote } from "../actions/note.ts";
import { sendToTasks, takeBackFromTasks } from "../actions/task-link.ts";
import type { Services } from "../services.ts";
import { LABELS } from "./labels.ts";
import { Day, Id } from "./schemas.ts";

const Kind = z.enum(["lab", "homework"]);

const Mirror = z.object({
  itemId: Id,
  kind: Kind,
  taskId: Id.nullable(),
  title: z.string(),
  dueOn: z.string().nullable(),
  done: z.boolean(),
  rule: z
    .object({
      mode: z.enum(DUE_MODES),
      dueOn: z.string().nullable(),
      after: z.string().nullable(),
      lessonKind: z.enum(LESSON_KINDS).nullable(),
      date: z.string().nullable(),
    })
    .nullable(),
});

const Sent = z.object({ before: Mirror.nullable(), kind: Kind }).nullable();

const Noted = z.object({ id: Id, targetId: Id, entity: z.enum(NOTE_TARGETS) }).nullable();

/** what study keeps in other modules: a task and a note */
export function linkTools(services: Services): ToolDefinition[] {
  const send = defineTool({
    name: "study.send_to_tasks",
    label: LABELS.sendToTasks,
    description:
      "Put a lab or homework into the tasks module now: one the owner removed from tasks, or a lab without a deadline that is not started yet. Open work with a deadline and every open homework get there by themselves, do not call it for them. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({ id: Id.describe("id of a lab or homework") }),
    run: async ({ input, ctx }) => {
      const sent = await sendToTasks(services, ctx, input.id);
      const { before, kind } = sent;
      await services.memory.keep(
        ctx.userId,
        "send_to_tasks",
        input,
        sent.created
          ? { kind, before: before && { ...before, rule: before.rule && { ...before.rule } } }
          : null,
      );
      return { taskId: sent.taskId, created: sent.created };
    },
    undo: async ({ input, ctx }) => {
      const sent = await services.memory.take(ctx.userId, "send_to_tasks", input, Sent);
      if (sent) await takeBackFromTasks(services, ctx.userId, input.id, sent);
      return { removed: sent !== null };
    },
  });

  const note = defineTool({
    name: "study.note",
    label: LABELS.note,
    summary: ({ input, ctx }) => callLine(LABELS.note, ctx.locale, input.date ?? ""),
    description:
      "Open the note of a lab, a homework or a class, creating an empty one in the notes module the first time: `id` of a lab or homework, or of a subject with the `date` of its class. Returns the note id to write into with the notes tools. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({
      id: Id.describe("id of a lab, homework or subject"),
      date: Day.optional().describe("YYYY-MM-DD of the class, with the id of a subject"),
    }),
    run: async ({ input, ctx }) => {
      const taken = await takeNote(services, ctx, input);
      const { id, targetId, entity, created, path } = taken;
      await services.memory.keep(
        ctx.userId,
        "note",
        input,
        created ? { id, targetId, entity } : null,
      );
      return { noteId: id, created, path };
    },
    undo: async ({ input, ctx }) => {
      const made = await services.memory.take(ctx.userId, "note", input, Noted);
      return { removed: made !== null && (await dropNote(services, ctx.userId, made)) };
    },
  });

  return [send, note];
}
