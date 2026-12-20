import {
  callLine,
  defineTool,
  describeWhen,
  type ToolDefinition,
  type ToolRunContext,
} from "@mosaic/sdk";
import { z } from "zod";
import {
  addHomework,
  mustHomework,
  removeHomework,
  restoreHomework,
  setHomeworkDone,
  updateHomework,
} from "../actions/homework.ts";
import { removeEmptySubject } from "../actions/subjects.ts";
import { DUE_MODES, LESSON_KINDS } from "../../shared/states.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";
import { homeworkAnswer } from "./read-tools.ts";
import { DueShape, Files, Id, SubjectRef, Text } from "./schemas.ts";

const Added = z.object({ id: Id, createdSubject: Id.nullable() });

const Before = z.object({
  id: Id,
  subjectId: Id,
  text: z.string(),
  mode: z.enum(DUE_MODES),
  dueOn: z.string().nullable(),
  after: z.string().nullable(),
  lessonKind: z.enum(LESSON_KINDS).nullable(),
});

export function homeworkTools(services: Services): ToolDefinition[] {
  const named = async (ctx: ToolRunContext, id: string): Promise<string> =>
    (await mustHomework(services, ctx.userId, id)).text;

  const add = defineTool({
    name: "study.add_homework",
    label: LABELS.addHomework,
    summary: ({ input, ctx }) =>
      callLine(
        LABELS.addHomework,
        ctx.locale,
        `${input.subject}: ${input.text}${input.date ? `, ${describeWhen(input.date, ctx.timeZone, ctx.locale)}` : ""}`,
      ),
    description:
      "Note a homework of a subject; an unknown subject is created. By default it is due at the next lesson of the subject and finds that lesson in the schedule by itself. Attach files of the message (a photo of the assignment) with `files`. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({ subject: SubjectRef, text: Text, ...DueShape, files: Files.optional() }),
    run: async ({ input, ctx }) => {
      const added = await addHomework(services, ctx, input);
      await services.memory.keep(ctx.userId, "add_homework", input, {
        id: added.id,
        createdSubject: added.created ? added.subject.id : null,
      });
      return {
        ...(await homeworkAnswer(services, ctx, added.id)),
        createdSubject: added.created,
      };
    },
    undo: async ({ input, ctx }) => {
      const done = await services.memory.take(ctx.userId, "add_homework", input, Added);
      if (!done) return { removed: false };
      const removed = await removeHomework(services, ctx.userId, [done.id]);
      await removeEmptySubject(services, ctx.userId, done.createdSubject);
      return { removed: removed > 0 };
    },
  });

  const update = defineTool({
    name: "study.update_homework",
    label: LABELS.updateHomework,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.updateHomework, ctx.locale, await named(ctx, input.id)),
    description: "Change a homework: its text, subject or deadline. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({ id: Id, subject: SubjectRef.optional(), text: Text.optional(), ...DueShape }),
    run: async ({ input, ctx }) => {
      const before = await updateHomework(services, ctx, input);
      await services.memory.keep(ctx.userId, "update_homework", input, { ...before });
      return homeworkAnswer(services, ctx, input.id);
    },
    undo: async ({ input, ctx }) => {
      const before = await services.memory.take(ctx.userId, "update_homework", input, Before);
      if (before) await restoreHomework(services, ctx.userId, before);
      return { restored: before !== null };
    },
  });

  const complete = defineTool({
    name: "study.complete_homework",
    label: LABELS.completeHomework,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.completeHomework, ctx.locale, await named(ctx, input.id)),
    description: "Mark a homework done, or open it again with done=false. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({ id: Id, done: z.boolean().default(true) }),
    run: async ({ input, ctx }) => {
      const before = await setHomeworkDone(services, ctx, input.id, input.done);
      await services.memory.keep(ctx.userId, "complete_homework", input, before.done);
      return homeworkAnswer(services, ctx, input.id);
    },
    undo: async ({ input, ctx }) => {
      const was = await services.memory.take(ctx.userId, "complete_homework", input, z.boolean());
      if (was !== null) await setHomeworkDone(services, ctx, input.id, was);
      return { restored: was !== null };
    },
  });

  const remove = defineTool({
    name: "study.remove_homework",
    label: LABELS.removeHomework,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.removeHomework, ctx.locale, await named(ctx, input.id)),
    description: "Delete a homework for good",
    kind: "destructive",
    input: z.object({ id: Id }),
    preview: async ({ input, ctx }) => ({
      kind: "summary",
      text: wordsOf(ctx.locale).removeHomework(await named(ctx, input.id)),
    }),
    run: async ({ input, ctx }) => ({
      removed: (await removeHomework(services, ctx.userId, [input.id])) > 0,
    }),
  });

  return [add, update, complete, remove];
}
