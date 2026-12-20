import { callLine, defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import {
  mergeSubjects,
  mustSubject,
  removeEmptySubject,
  removeSubject,
  saveSubject,
} from "../actions/subjects.ts";
import type { Services } from "../services.ts";
import { MAX_NAME } from "../../shared/limits.ts";
import { wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";
import { Id, Name, SubjectRef } from "./schemas.ts";

const Saved = z.object({
  id: Id,
  before: z
    .object({
      name: z.string(),
      teacher: z.string(),
      aliases: z.array(z.string()),
      archived: z.boolean(),
    })
    .nullable(),
});

export function subjectTools(services: Services): ToolDefinition[] {
  const save = defineTool({
    name: "study.save_subject",
    label: LABELS.saveSubject,
    summary: ({ input, ctx }) => callLine(LABELS.saveSubject, ctx.locale, input.name),
    description:
      "Add a subject, or change the teacher, other names (aliases, also used to find its lessons in the calendar) or archive of an existing one. Give `id` to rename it. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({
      id: Id.optional().describe("only to rename a subject"),
      name: Name,
      teacher: z.string().trim().max(MAX_NAME).optional(),
      aliases: z.array(Name).max(20).optional().describe("replaces the other names"),
      archived: z.boolean().optional().describe("a finished subject is hidden"),
    }),
    run: async ({ input, ctx }) => {
      const saved = await saveSubject(services, ctx.userId, input);
      const { name, teacher, aliases, archived } = saved.before ?? saved.subject;
      await services.memory.keep(ctx.userId, "save_subject", input, {
        id: saved.subject.id,
        before: saved.before && { name, teacher, aliases, archived },
      });
      return { ...saved.subject, created: saved.before === null };
    },
    undo: async ({ input, ctx }) => {
      const done = await services.memory.take(ctx.userId, "save_subject", input, Saved);
      if (!done) return { restored: false };
      if (!done.before) {
        return { restored: await removeEmptySubject(services, ctx.userId, done.id) };
      }
      await services.subjects.update(ctx.userId, done.id, done.before);
      await services.changed(ctx.userId);
      return { restored: true };
    },
  });

  const merge = defineTool({
    name: "study.merge_subjects",
    label: LABELS.mergeSubjects,
    summary: ({ input, ctx }) =>
      callLine(LABELS.mergeSubjects, ctx.locale, `${input.from} -> ${input.into}`),
    description:
      "Merge a subject written down twice: labs, homework, files and lessons of `from` move into `into`, and the name of `from` becomes its alias",
    kind: "destructive",
    input: z.object({ from: SubjectRef, into: SubjectRef }),
    preview: async ({ input, ctx }) => {
      const from = await mustSubject(services, ctx.userId, input.from);
      const into = await mustSubject(services, ctx.userId, input.into);
      return { kind: "summary", text: wordsOf(ctx.locale).mergeSubjects(from.name, into.name) };
    },
    run: ({ input, ctx }) => mergeSubjects(services, ctx.userId, input.from, input.into),
  });

  const remove = defineTool({
    name: "study.remove_subject",
    label: LABELS.removeSubject,
    summary: async ({ input, ctx }) =>
      callLine(
        LABELS.removeSubject,
        ctx.locale,
        (await mustSubject(services, ctx.userId, input.subject)).name,
      ),
    description:
      "Delete a subject with all its labs and homework. To only hide a finished subject use study.save_subject with archived",
    kind: "destructive",
    input: z.object({ subject: SubjectRef }),
    preview: async ({ input, ctx }) => {
      const subject = await mustSubject(services, ctx.userId, input.subject);
      const labs = (await services.labs.list(ctx.userId)).filter(
        (lab) => lab.subjectId === subject.id,
      ).length;
      const homework = (await services.homework.list(ctx.userId)).filter(
        (item) => item.subjectId === subject.id,
      ).length;
      return {
        kind: "summary",
        text: wordsOf(ctx.locale).removeSubject(subject.name, labs, homework),
      };
    },
    run: async ({ input, ctx }) => {
      const subject = await mustSubject(services, ctx.userId, input.subject);
      return { removed: await removeSubject(services, ctx.userId, subject.id) };
    },
  });

  return [save, merge, remove];
}
