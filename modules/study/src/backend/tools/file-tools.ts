import { defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { attachFiles, detachFiles, placeOf, roleFor } from "../actions/files.ts";
import type { Services } from "../services.ts";
import { StudyError } from "../errors.ts";
import { FILE_ROLES } from "../../shared/states.ts";
import { LABELS } from "./labels.ts";
import { Files, Id } from "./schemas.ts";

const Added = z.array(Id);
const Removed = z.object({
  subjectId: Id,
  labId: Id.nullable(),
  homeworkId: Id.nullable(),
  role: z.enum(FILE_ROLES),
  artifactId: Id,
  name: z.string(),
});

export function fileTools(services: Services): ToolDefinition[] {
  const attach = defineTool({
    name: "study.attach_files",
    label: LABELS.attach,
    description:
      "Hang files the owner sent in the chat on a subject, a lab or a homework (`to` is its id). role: material for a subject, assignment or report for a lab. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({ to: Id, role: z.enum(FILE_ROLES).optional(), files: Files }),
    run: async ({ input, ctx }) => {
      const place = await placeOf(services, ctx.userId, input.to);
      const ids = await attachFiles(
        services,
        ctx.userId,
        place,
        input.role ?? roleFor(place),
        input.files,
      );
      await services.memory.keep(ctx.userId, "attach_files", input, ids);
      await services.changed(ctx.userId);
      return { attached: ids.length };
    },
    undo: async ({ input, ctx }) => {
      const ids = await services.memory.take(ctx.userId, "attach_files", input, Added);
      return { removed: ids ? await detachFiles(services, ctx.userId, ids) : 0 };
    },
  });

  const detach = defineTool({
    name: "study.detach_file",
    label: LABELS.detach,
    description:
      "Take a file off a subject, a lab or a homework (id of the file from study.subject). The file stays in Artifacts. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({ id: Id }),
    run: async ({ input, ctx }) => {
      const file = await services.files.get(ctx.userId, input.id);
      if (!file) throw new StudyError("STUDY_NOT_FOUND", "no such file");
      const { id: _, ...kept } = file;
      await services.memory.keep(ctx.userId, "detach_file", input, kept);
      return { removed: await detachFiles(services, ctx.userId, [input.id]) };
    },
    undo: async ({ input, ctx }) => {
      const file = await services.memory.take(ctx.userId, "detach_file", input, Removed);
      if (!file) return { restored: false };
      const { homeworkId, labId, subjectId } = file;
      const place = await placeOf(services, ctx.userId, homeworkId ?? labId ?? subjectId);
      await services.files.add(ctx.userId, { ...file, ...place });
      await services.changed(ctx.userId);
      return { restored: true };
    },
  });

  return [attach, detach];
}
