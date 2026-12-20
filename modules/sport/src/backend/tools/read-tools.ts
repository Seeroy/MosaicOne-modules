import { callLine, defineTool, todayIn, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { METRICS_OF, seriesOf } from "../../domain/progress.ts";
import { measureOfSessions, recordsOf, sessionsOf } from "../../domain/records.ts";
import { shiftDay } from "../../shared/days.ts";
import { Day, Id } from "../../shared/input.ts";
import { WORKOUT_KINDS, WORKOUT_STATUSES } from "../../shared/kinds.ts";
import { mustExercise } from "../actions/exercises.ts";
import { proposeWeek } from "../actions/week.ts";
import { mustWorkout } from "../actions/workouts.ts";
import { weekSummary } from "../overview.ts";
import { briefOf, recordBook } from "../present.ts";
import type { Services } from "../services.ts";
import { exerciseText, recordText } from "../words.ts";
import { offerWeek } from "../week-plan.ts";
import { LABELS } from "./labels.ts";

// a tool answer is cut at 12k characters
const MAX_LISTED = 30;
const MAX_EXERCISES = 40;
const MAX_POINTS = 12;
const DEFAULT_DAYS = 28;

export function readTools(services: Services): ToolDefinition[] {
  const journal = defineTool({
    name: "sport.journal",
    label: LABELS.journal,
    description:
      "Workouts of a period with ids, newest first: done, planned and skipped. By default the last four weeks and everything planned",
    kind: "read",
    lookup: true,
    input: z.object({
      from: Day.optional(),
      to: Day.optional().describe("the last day of the period"),
      status: z.enum(WORKOUT_STATUSES).optional(),
      kind: z.enum(WORKOUT_KINDS).optional(),
      exercise: z.string().trim().min(1).max(80).optional().describe("only workouts with it"),
    }),
    run: async ({ input, ctx }) => {
      const today = todayIn(ctx.timeZone, services.now());
      const all = await services.workouts.list(ctx.userId);
      const exercise = input.exercise
        ? await mustExercise(services, ctx.userId, input.exercise)
        : null;
      const from = input.from ?? shiftDay(today, -DEFAULT_DAYS);
      const found = all.filter(
        (item) =>
          item.date >= from &&
          (input.to === undefined || item.date <= input.to) &&
          (input.status === undefined || item.status === input.status) &&
          (input.kind === undefined || item.kind === input.kind) &&
          (!exercise || item.entries.some((entry) => entry.exerciseId === exercise.id)),
      );
      const records = recordBook(all);
      return {
        today,
        total: found.length,
        workouts: found.slice(0, MAX_LISTED).map((item) => briefOf(item, ctx.locale, records)),
      };
    },
  });

  const workout = defineTool({
    name: "sport.workout",
    label: LABELS.workout,
    description: "One workout in full, with every set as numbers: read it before correcting sets",
    kind: "read",
    lookup: true,
    input: z.object({ id: Id }),
    run: async ({ input, ctx }) => {
      const found = await mustWorkout(services, ctx.userId, input.id);
      return {
        ...briefOf(found, ctx.locale),
        exercises: found.entries.map(({ name, kind, sets, note }) => ({ name, kind, sets, note })),
      };
    },
  });

  const records = defineTool({
    name: "sport.records",
    label: LABELS.records,
    description:
      "The personal records of every exercise, with exercise ids and how many workouts each has",
    kind: "read",
    lookup: true,
    input: z.object({}),
    run: async ({ ctx }) => {
      const [all, exercises] = await Promise.all([
        services.workouts.list(ctx.userId),
        services.exercises.list(ctx.userId),
      ]);
      const found = exercises
        .map((exercise) => ({ exercise, sessions: sessionsOf(all, exercise.id) }))
        .toSorted((a, b) => b.sessions.length - a.sessions.length);
      return {
        total: found.length,
        exercises: found.slice(0, MAX_EXERCISES).map(({ exercise, sessions }) => ({
          id: exercise.id,
          name: exercise.name,
          sessions: sessions.length,
          records: recordsOf(sessions).map(
            (record) => `${record.type}: ${recordText(record, ctx.locale)} (${record.date})`,
          ),
        })),
      };
    },
  });

  const progress = defineTool({
    name: "sport.progress",
    label: LABELS.progress,
    summary: ({ input, ctx }) => callLine(LABELS.progress, ctx.locale, input.exercise),
    description:
      "How one exercise went over time: records, the latest sessions and the points of its charts (e1rm and weights in kg, speed in km/h, distance in km)",
    kind: "read",
    lookup: true,
    input: z.object({ exercise: z.string().trim().min(1).max(80).describe("its name or id") }),
    run: async ({ input, ctx }) => {
      const exercise = await mustExercise(services, ctx.userId, input.exercise);
      const sessions = sessionsOf(await services.workouts.list(ctx.userId), exercise.id);
      const measure = measureOfSessions(sessions);
      return {
        id: exercise.id,
        name: exercise.name,
        sessions: sessions.length,
        tooFewForATrend: sessions.length < 3,
        records: recordsOf(sessions).map(
          (record) => `${record.type}: ${recordText(record, ctx.locale)} (${record.date})`,
        ),
        latest: sessions
          .slice(-MAX_POINTS)
          .map(({ date, sets }) => `${date}: ${exerciseText({ name: "", sets }, ctx.locale)}`),
        charts: METRICS_OF[measure].map((metric) => ({
          metric,
          points: seriesOf(sessions, metric)
            .slice(-MAX_POINTS)
            .map(({ date, value }) => ({ date, value })),
        })),
      };
    },
  });

  const summary = defineTool({
    name: "sport.summary",
    label: LABELS.summary,
    description:
      "A week of training in numbers, counted by code: totals, the load of each day, the average week of the four before, new records. For a review of the week or of how hard it was",
    kind: "read",
    lookup: true,
    input: z.object({ week: Day.optional().describe("any day of the week, this one by default") }),
    run: ({ input, ctx }) => weekSummary(services, ctx, input),
  });

  const programs = defineTool({
    name: "sport.programs",
    label: LABELS.programs,
    description:
      "Programmes and templates with their sessions, ids and keys; the active one is what the week is planned from",
    kind: "read",
    lookup: true,
    input: z.object({}),
    run: async ({ ctx }) => ({
      programs: (await services.programs.list(ctx.userId)).map((program) => ({
        ...program,
        days: program.days.map((day) => ({
          ...day,
          exercises: day.exercises.map((exercise) => ({
            name: exercise.name,
            sets: exercise.sets,
            ...(exercise.note && { note: exercise.note }),
          })),
        })),
      })),
    }),
  });

  const propose = defineTool({
    name: "sport.propose_week",
    label: LABELS.propose,
    description:
      "Plan the coming seven days: code puts the sessions of the active programme (or the usual number of workouts) into free time of the calendar and weighs the load. Writes nothing: the plan waits as a draft card; sport.accept_week writes the sessions when the owner agrees in the chat. Never offer a time it did not return",
    kind: "read",
    input: z.object({
      from: Day.optional().describe("the first day, today by default"),
      sessions: z.number().int().min(1).max(7).optional().describe("with no active programme"),
      draft: z.boolean().default(true),
    }),
    run: async ({ input, ctx }) => {
      const proposal = await proposeWeek(services, ctx, input);
      if (!input.draft || proposal.sessions.length === 0) return proposal;
      const draftId = await offerWeek(services, ctx.userId, {
        from: proposal.from,
        sessions: proposal.sessions,
      });
      return { ...proposal, draftId };
    },
  });

  return [journal, workout, records, progress, summary, programs, propose];
}
