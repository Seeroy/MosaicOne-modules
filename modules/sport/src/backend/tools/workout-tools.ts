import {
  callLine,
  defineTool,
  describeWhen,
  todayIn,
  type ToolDefinition,
  type ToolRunContext,
} from "@mosaic/sdk";
import { z } from "zod";
import {
  Id,
  PlannedSessionSchema,
  ProgramRefSchema,
  WorkoutFieldsSchema,
} from "../../shared/input.ts";
import { MAX_PLANNED } from "../../shared/limits.ts";
import {
  addWorkout,
  changeWorkout,
  completeWorkout,
  mustWorkout,
  recordOf,
  removeWorkout,
  restoreWorkout,
} from "../actions/workouts.ts";
import { acceptWeek } from "../actions/week.ts";
import type { Workout } from "../../domain/model.ts";
import { workoutPreview } from "../preview.ts";
import { briefOf, recordBook, titleOf } from "../present.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";
import { WorkoutSnapshot } from "./snapshots.ts";

const Draft = WorkoutFieldsSchema.extend({
  program: ProgramRefSchema.optional().describe(
    "a session of a programme from sport.programs: its exercises are taken when none are given",
  ),
});

const Save = Draft.extend({
  id: Id.optional().describe("the workout to change; left out, a new one is written"),
});

const Complete = WorkoutFieldsSchema.omit({ status: true }).extend({ id: Id });

const Saved = z.object({ id: Id, before: WorkoutSnapshot.nullable() });
const Planned = z.object({ ids: z.array(Id) });

export function workoutTools(services: Services): ToolDefinition[] {
  const written = async (ctx: ToolRunContext, workout: Workout) =>
    briefOf(workout, ctx.locale, recordBook(await services.workouts.list(ctx.userId)));

  const lineOf = async (ctx: ToolRunContext, id: string): Promise<string> => {
    const workout = await mustWorkout(services, ctx.userId, id);
    const when = describeWhen(workout.date, ctx.timeZone, ctx.locale);
    return `${titleOf(workout, ctx.locale)}, ${when}`;
  };

  const log = defineTool({
    name: "sport.log_workout",
    label: LABELS.log,
    summary: ({ input, ctx }) =>
      callLine(
        LABELS.log,
        ctx.locale,
        input.exercises?.map((item) => item.name).join(", ") ??
          input.title ??
          describeWhen(
            input.date ?? todayIn(ctx.timeZone, services.now()),
            ctx.timeZone,
            ctx.locale,
          ),
      ),
    description:
      "Write down a workout the owner tells about or plans: every exercise with its sets. `squat 5 by 5 at 80, then 3 km in 18 minutes` is two exercises: sets [{count:5,reps:5,weight:80}] and [{distance:3000,seconds:1080}]. The owner reads the draft and confirms it",
    kind: "write",
    input: Draft,
    preview: ({ input, ctx }) => workoutPreview(services, ctx, input),
    run: async ({ input, ctx }) => written(ctx, await addWorkout(services, ctx, input)),
  });

  const save = defineTool({
    name: "sport.save_workout",
    label: LABELS.save,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.save, ctx.locale, input.id ? await lineOf(ctx, input.id) : input.title),
    description:
      "Change a workout by its id: move it, rename, correct sets (`exercises` replaces them all), mark `skipped`. Only the fields given change. The form of the screen also adds workouts with it; for a workout the owner tells about use sport.log_workout. Can be undone",
    kind: "write",
    reversible: true,
    input: Save,
    run: async ({ input, ctx }) => {
      const { id, program, ...fields } = input;
      const before = id ? recordOf(await mustWorkout(services, ctx.userId, id)) : null;
      const workout = id
        ? await changeWorkout(services, ctx, id, fields)
        : await addWorkout(services, ctx, { ...fields, program });
      await services.memory.keep(ctx.userId, "save_workout", input, { id: workout.id, before });
      return written(ctx, workout);
    },
    undo: async ({ input, ctx }) => {
      const done = await services.memory.take(ctx.userId, "save_workout", input, Saved);
      if (!done) return { restored: false };
      if (done.before) await restoreWorkout(services, ctx.userId, done.id, done.before);
      else await removeWorkout(services, ctx.userId, done.id);
      return { restored: true };
    },
  });

  const complete = defineTool({
    name: "sport.complete_workout",
    label: LABELS.complete,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.complete, ctx.locale, await lineOf(ctx, input.id)),
    description:
      "Mark a planned workout done, with what really happened when the owner says it (`exercises` replaces the planned sets). Can be undone",
    kind: "write",
    reversible: true,
    input: Complete,
    run: async ({ input, ctx }) => {
      const { id, ...results } = input;
      const before = recordOf(await mustWorkout(services, ctx.userId, id));
      const workout = await completeWorkout(services, ctx, id, results);
      await services.memory.keep(ctx.userId, "complete_workout", input, { id, before });
      return written(ctx, workout);
    },
    undo: async ({ input, ctx }) => {
      const done = await services.memory.take(ctx.userId, "complete_workout", input, Saved);
      if (!done?.before) return { restored: false };
      await restoreWorkout(services, ctx.userId, done.id, done.before);
      return { restored: true };
    },
  });

  const remove = defineTool({
    name: "sport.remove_workout",
    label: LABELS.remove,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.remove, ctx.locale, await lineOf(ctx, input.id)),
    description: "Delete a workout for good",
    kind: "destructive",
    input: z.object({ id: Id }),
    preview: async ({ input, ctx }) => ({
      kind: "summary",
      text: wordsOf(ctx.locale).removeWorkout(await lineOf(ctx, input.id)),
    }),
    run: async ({ input, ctx }) => ({
      removed: await removeWorkout(services, ctx.userId, input.id),
    }),
  });

  const accept = defineTool({
    name: "sport.accept_week",
    label: LABELS.acceptWeek,
    summary: ({ input, ctx }) =>
      callLine(LABELS.acceptWeek, ctx.locale, input.sessions.map((item) => item.title).join(", ")),
    description:
      "Put planned workouts into the journal and the calendar layer, usually the sessions sport.propose_week returned and the owner agreed to. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({ sessions: z.array(PlannedSessionSchema).min(1).max(MAX_PLANNED) }),
    run: async ({ input, ctx }) => {
      const ids = await acceptWeek(services, ctx, input.sessions);
      await services.memory.keep(ctx.userId, "accept_week", input, { ids });
      return { planned: ids.length, ids };
    },
    undo: async ({ input, ctx }) => {
      const done = await services.memory.take(ctx.userId, "accept_week", input, Planned);
      for (const id of done?.ids ?? []) await removeWorkout(services, ctx.userId, id);
      return { removed: done?.ids.length ?? 0 };
    },
  });

  return [log, save, complete, remove, accept];
}
