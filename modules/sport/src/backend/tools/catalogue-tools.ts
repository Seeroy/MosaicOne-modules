import { callLine, defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { Id, Name, ProgramFieldsSchema } from "../../shared/input.ts";
import { EXERCISE_KINDS } from "../../shared/kinds.ts";
import { MAX_ALIASES } from "../../shared/limits.ts";
import { changeExercise, mergeExercises, mustExercise } from "../actions/exercises.ts";
import { mustProgram, removeProgram, saveProgram, undoProgram } from "../actions/programs.ts";
import { sessionsOf } from "../../domain/records.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";
import { ExerciseSnapshot, ProgramSnapshot } from "./snapshots.ts";

const ExerciseRef = z.string().trim().min(1).max(80).describe("its name or id");

const SavedProgram = z.object({
  id: Id,
  before: ProgramSnapshot.nullable(),
  retired: Id.nullable(),
});

/** programmes and the catalogue of exercises */
export function catalogueTools(services: Services): ToolDefinition[] {
  const program = defineTool({
    name: "sport.save_program",
    label: LABELS.saveProgram,
    summary: ({ input, ctx }) => callLine(LABELS.saveProgram, ctx.locale, input.name),
    description:
      "Create a programme or, with `id`, rewrite one: `days` are all its sessions, each a template with exercises and planned sets; a single template is a programme of one day. Keep the `key` of sessions that stay. Can be undone",
    kind: "write",
    reversible: true,
    input: ProgramFieldsSchema.extend({ id: Id.optional() }),
    run: async ({ input, ctx }) => {
      const { program: saved, ...done } = await saveProgram(services, ctx.userId, input);
      await services.memory.keep(ctx.userId, "save_program", input, { id: saved.id, ...done });
      return {
        id: saved.id,
        name: saved.name,
        active: saved.active,
        days: saved.days.map(({ key, name }) => ({ key, name })),
      };
    },
    undo: async ({ input, ctx }) => {
      const done = await services.memory.take(ctx.userId, "save_program", input, SavedProgram);
      if (!done) return { restored: false };
      await undoProgram(services, ctx.userId, done);
      return { restored: true };
    },
  });

  const dropProgram = defineTool({
    name: "sport.remove_program",
    label: LABELS.removeProgram,
    summary: async ({ input, ctx }) =>
      callLine(
        LABELS.removeProgram,
        ctx.locale,
        (await mustProgram(services, ctx.userId, input.id)).name,
      ),
    description: "Delete a programme; logged and planned workouts stay",
    kind: "destructive",
    input: z.object({ id: Id }),
    preview: async ({ input, ctx }) => ({
      kind: "summary",
      text: wordsOf(ctx.locale).removeProgram(
        (await mustProgram(services, ctx.userId, input.id)).name,
      ),
    }),
    run: async ({ input, ctx }) => ({
      removed: await removeProgram(services, ctx.userId, input.id),
    }),
  });

  const exercise = defineTool({
    name: "sport.save_exercise",
    label: LABELS.saveExercise,
    summary: async ({ input, ctx }) =>
      callLine(
        LABELS.saveExercise,
        ctx.locale,
        (await mustExercise(services, ctx.userId, input.id)).name,
      ),
    description:
      "Rename an exercise, set its kind or the other names it answers to (`aliases` replaces them). Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({
      id: Id.describe("from sport.records"),
      name: Name.optional(),
      kind: z.enum(EXERCISE_KINDS).optional(),
      aliases: z.array(Name).max(MAX_ALIASES).optional(),
    }),
    run: async ({ input, ctx }) => {
      const before = await mustExercise(services, ctx.userId, input.id);
      const saved = await changeExercise(services, ctx.userId, input);
      await services.memory.keep(ctx.userId, "save_exercise", input, before);
      return saved;
    },
    undo: async ({ input, ctx }) => {
      const before = await services.memory.take(
        ctx.userId,
        "save_exercise",
        input,
        ExerciseSnapshot,
      );
      if (!before) return { restored: false };
      await changeExercise(services, ctx.userId, before);
      return { restored: true };
    },
  });

  const merge = defineTool({
    name: "sport.merge_exercises",
    label: LABELS.mergeExercises,
    summary: ({ input, ctx }) =>
      callLine(LABELS.mergeExercises, ctx.locale, `${input.from}, ${input.into}`),
    description:
      "Join two names of one exercise: the history of `from` moves into `into`. Cannot be undone",
    kind: "destructive",
    input: z.object({ from: ExerciseRef, into: ExerciseRef }),
    preview: async ({ input, ctx }) => {
      const [from, into, journal] = await Promise.all([
        mustExercise(services, ctx.userId, input.from),
        mustExercise(services, ctx.userId, input.into),
        services.workouts.list(ctx.userId),
      ]);
      return {
        kind: "summary",
        text: wordsOf(ctx.locale).merge(from.name, into.name, sessionsOf(journal, from.id).length),
      };
    },
    run: async ({ input, ctx }) => mergeExercises(services, ctx.userId, input.from, input.into),
  });

  return [program, dropProgram, exercise, merge];
}
