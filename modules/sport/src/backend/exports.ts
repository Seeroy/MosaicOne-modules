import { type ExportCallContext, type ExportHandler, todayIn } from "@mosaic/sdk";
import { z } from "zod";
import { durationOf, levelOf, loadOf } from "../domain/load.ts";
import { totalsOf } from "../domain/measure.ts";
import type { Workout } from "../domain/model.ts";
import { parseWorkout } from "../domain/parse/parse.ts";
import { daysBetween, shiftDay } from "../shared/days.ts";
import { Day, Id, WorkoutFieldsSchema } from "../shared/input.ts";
import { WORKOUT_STATUSES } from "../shared/kinds.ts";
import { MAX_DESCRIPTION } from "../shared/limits.ts";
import { addWorkout, removeWorkout } from "./actions/workouts.ts";
import { titleOf } from "./present.ts";
import type { Services } from "./services.ts";

const MAX_DAYS = 366;

const Period = z
  .object({ from: Day, to: Day.describe("the last day, inclusive") })
  .refine(({ from, to }) => from <= to && daysBetween(from, to) < MAX_DAYS, "up to a year");

const WorkoutsArgs = Period.safeExtend({ status: z.enum(WORKOUT_STATUSES).default("done") });
const OneArgs = z.object({ id: Id });
const Key = z.string().min(1).max(200);
const AddArgs = WorkoutFieldsSchema.extend({ key: Key });
const RemoveArgs = z.object({ key: Key });
const ReadArgs = z.object({ text: z.string().trim().min(1).max(MAX_DESCRIPTION) });

/** what another package gets of a workout; the shape is a promise to its callers */
function shared(workout: Workout, locale: string) {
  const { minutes, estimated } = durationOf(workout);
  const { tonnage, distance } = totalsOf(workout);
  return {
    id: workout.id,
    date: workout.date,
    time: workout.time,
    title: titleOf(workout, locale),
    kind: workout.kind,
    status: workout.status,
    minutes,
    estimated,
    effort: workout.effort,
    avgHr: workout.avgHr,
    load: loadOf(workout),
    tonnage,
    distance,
    exercises: workout.entries.map(({ name, kind, sets }) => ({ name, kind, sets })),
  };
}

const sumOf = (items: readonly Workout[], pick: (item: Workout) => number): number =>
  items.reduce((total, item) => total + pick(item), 0);

function dayLoadOf(date: string, workouts: readonly Workout[]) {
  const there = workouts.filter((item) => item.date === date);
  const done = there.filter((item) => item.status === "done");
  const planned = there.filter((item) => item.status === "planned");
  const load = sumOf(done, loadOf);
  return {
    date,
    workouts: done.length,
    minutes: sumOf(done, (item) => durationOf(item).minutes),
    load,
    level: levelOf(load),
    /** some minutes were counted from the sets or assumed */
    estimated: done.some((item) => durationOf(item).estimated),
    planned: {
      workouts: planned.length,
      load: sumOf(planned, loadOf),
      start: planned.flatMap((item) => item.time ?? []).toSorted()[0] ?? null,
    },
  };
}

const ownerOf = ({ userId, locale, timeZone }: ExportCallContext) => ({ userId, locale, timeZone });

/** reads for other packages; a workout added by key can be taken back only by its caller */
export function sportExports(services: Services): Record<string, ExportHandler> {
  return {
    workouts: async (args, ctx) => {
      const { from, to, status } = WorkoutsArgs.parse(args);
      const found = await services.workouts.list(ctx.userId, { from, to: shiftDay(to, 1), status });
      return { workouts: found.map((item) => shared(item, ctx.locale)) };
    },
    dayLoad: async (args, ctx) => {
      const { from, to } = Period.parse(args);
      const found = await services.workouts.list(ctx.userId, { from, to: shiftDay(to, 1) });
      return {
        today: todayIn(ctx.timeZone, services.now()),
        days: Array.from({ length: daysBetween(from, to) + 1 }, (_, index) =>
          dayLoadOf(shiftDay(from, index), found),
        ),
      };
    },
    workout: async (args, ctx) => {
      const found = await services.workouts.get(ctx.userId, OneArgs.parse(args).id);
      return { workout: found ? shared(found, ctx.locale) : null };
    },
    readWorkout: (args, ctx) => {
      const { text } = ReadArgs.parse(args);
      const today = todayIn(ctx.timeZone, services.now());
      const { fields, unparsed } = parseWorkout(text, { today, locale: ctx.locale });
      return { workout: fields, unparsed };
    },
    addWorkout: async (args, ctx) => {
      const { key, ...fields } = AddArgs.parse(args);
      const before = await services.workouts.bySource(ctx.userId, ctx.caller, key);
      if (before) return { workout: shared(before, ctx.locale), created: false };
      const origin = { source: ctx.caller, sourceKey: key };
      const added = await addWorkout(services, ownerOf(ctx), fields, origin);
      return { workout: shared(added, ctx.locale), created: true };
    },
    removeWorkout: async (args, ctx) => {
      const { key } = RemoveArgs.parse(args);
      const found = await services.workouts.bySource(ctx.userId, ctx.caller, key);
      return { removed: found ? await removeWorkout(services, ctx.userId, found.id) : false };
    },
  };
}
