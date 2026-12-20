import { callLine, defineTool, type ToolDefinition, type ToolRunContext } from "@mosaic/sdk";
import { z } from "zod";
import { addLabs, mustLab, removeLabs, restoreLab, setLab } from "../actions/labs.ts";
import { removeEmptySubject } from "../actions/subjects.ts";
import type { Services } from "../services.ts";
import { MAX_NEW_LABS, MAX_NOTE } from "../../shared/limits.ts";
import { LAB_STATUSES } from "../../shared/states.ts";
import { wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";
import { Day, Id, Name, SubjectRef } from "./schemas.ts";

const Added = z.object({ ids: z.array(Id), createdSubject: Id.nullable() });

const Before = z.object({
  id: Id,
  subjectId: Id,
  title: z.string(),
  status: z.enum(LAB_STATUSES),
  dueOn: z.string().nullable(),
  note: z.string(),
  submittedOn: z.string().nullable(),
  previousStatus: z.enum(LAB_STATUSES).nullable(),
});

export function labTools(services: Services): ToolDefinition[] {
  const named = async (ctx: ToolRunContext, id: string): Promise<string> =>
    (await mustLab(services, ctx.userId, id)).title;

  const add = defineTool({
    name: "study.add_labs",
    label: LABELS.addLabs,
    summary: ({ input, ctx }) =>
      callLine(
        LABELS.addLabs,
        ctx.locale,
        `${input.subject}: ${input.titles?.join(", ") ?? input.count ?? ""}`,
      ),
    description:
      "Add lab works of a subject: either their `titles`, or `count` to make that many numbered ones. An unknown subject is created. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({
      subject: SubjectRef,
      titles: z.array(Name).min(1).max(MAX_NEW_LABS).optional(),
      count: z.number().int().min(1).max(MAX_NEW_LABS).optional(),
      due: Day.optional().describe("a deadline for all of them, when the owner names one"),
    }),
    run: async ({ input, ctx }) => {
      const added = await addLabs(services, ctx, input);
      await services.memory.keep(ctx.userId, "add_labs", input, {
        ids: added.labs.map((lab) => lab.id),
        createdSubject: added.created ? added.subject.id : null,
      });
      return {
        subject: added.subject.name,
        createdSubject: added.created,
        labs: added.labs.map(({ id, title }) => ({ id, title })),
      };
    },
    undo: async ({ input, ctx }) => {
      const done = await services.memory.take(ctx.userId, "add_labs", input, Added);
      if (!done) return { removed: 0 };
      const removed = await removeLabs(services, ctx.userId, done.ids);
      await removeEmptySubject(services, ctx.userId, done.createdSubject);
      return { removed };
    },
  });

  const set = defineTool({
    name: "study.set_lab",
    label: LABELS.setLab,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.setLab, ctx.locale, await named(ctx, input.id)),
    description:
      "Change a lab: status (not_started, in_progress, ready to hand in, submitted, rework = sent back), title, deadline or note. Take the id from study.subject. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({
      id: Id,
      status: z.enum(LAB_STATUSES).optional(),
      title: Name.optional(),
      due: Day.nullable().optional().describe("null takes the deadline off"),
      note: z.string().max(MAX_NOTE).optional(),
    }),
    run: async ({ input, ctx }) => {
      const before = await setLab(services, ctx, input);
      await services.memory.keep(ctx.userId, "set_lab", input, { ...before });
      const { id, title, status, dueOn, submittedOn } = await mustLab(
        services,
        ctx.userId,
        input.id,
      );
      return { id, title, status, dueOn, submittedOn };
    },
    undo: async ({ input, ctx }) => {
      const before = await services.memory.take(ctx.userId, "set_lab", input, Before);
      if (before) await restoreLab(services, ctx.userId, before);
      return { restored: before !== null };
    },
  });

  const remove = defineTool({
    name: "study.remove_lab",
    label: LABELS.removeLab,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.removeLab, ctx.locale, await named(ctx, input.id)),
    description: "Delete a lab work for good",
    kind: "destructive",
    input: z.object({ id: Id }),
    preview: async ({ input, ctx }) => ({
      kind: "summary",
      text: wordsOf(ctx.locale).removeLab(await named(ctx, input.id)),
    }),
    run: async ({ input, ctx }) => ({
      removed: (await removeLabs(services, ctx.userId, [input.id])) > 0,
    }),
  });

  return [add, set, remove];
}
