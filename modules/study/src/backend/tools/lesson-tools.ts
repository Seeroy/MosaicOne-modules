import { callLine, defineTool, describeWhen, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import {
  addLessons,
  chooseCalendar,
  dropSource,
  mustManualLesson,
  removeLessons,
} from "../actions/lessons.ts";
import { mustSubject, removeEmptySubject } from "../actions/subjects.ts";
import type { Services } from "../services.ts";
import { MAX_REPEAT_WEEKS } from "../../shared/limits.ts";
import { LESSON_KINDS, MANUAL_SOURCE } from "../../shared/states.ts";
import { wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";
import { Day, Id, SubjectRef, Time } from "./schemas.ts";

const Added = z.object({ ids: z.array(Id), createdSubject: Id.nullable() });
const Chosen = z.object({ before: Id.nullable() });
const Removed = z.object({
  subjectId: Id,
  date: z.string(),
  start: z.string().nullable(),
  end: z.string().nullable(),
  kind: z.enum(LESSON_KINDS).nullable(),
});

export function lessonTools(services: Services): ToolDefinition[] {
  const add = defineTool({
    name: "study.add_lessons",
    label: LABELS.addLessons,
    summary: ({ input, ctx }) =>
      callLine(
        LABELS.addLessons,
        ctx.locale,
        `${input.subject}, ${describeWhen(input.date, ctx.timeZone, ctx.locale)}`,
      ),
    description:
      "Note lessons of a subject by hand, for lessons that are in no calendar: a day, optionally a time and a kind, optionally repeated weekly. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({
      subject: SubjectRef,
      date: Day,
      start: Time.optional(),
      end: Time.optional(),
      kind: z.enum(LESSON_KINDS).optional(),
      weeks: z.number().int().min(1).max(MAX_REPEAT_WEEKS).optional(),
    }),
    run: async ({ input, ctx }) => {
      const added = await addLessons(services, ctx, input);
      await services.memory.keep(ctx.userId, "add_lessons", input, {
        ids: added.ids,
        createdSubject: added.created ? added.subject.id : null,
      });
      return { subject: added.subject.name, lessons: added.ids.length };
    },
    undo: async ({ input, ctx }) => {
      const done = await services.memory.take(ctx.userId, "add_lessons", input, Added);
      if (!done) return { removed: 0 };
      const removed = await removeLessons(services, ctx.userId, done.ids);
      await removeEmptySubject(services, ctx.userId, done.createdSubject);
      return { removed };
    },
  });

  const remove = defineTool({
    name: "study.remove_lesson",
    label: LABELS.removeLesson,
    summary: async ({ input, ctx }) => {
      const lesson = await mustManualLesson(services, ctx.userId, input.id);
      return callLine(
        LABELS.removeLesson,
        ctx.locale,
        describeWhen(lesson.date, ctx.timeZone, ctx.locale),
      );
    },
    description:
      "Remove a lesson added by hand (its id is in study.subject). Lessons of the calendar are changed in the calendar. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({ id: Id }),
    run: async ({ input, ctx }) => {
      const { subjectId, date, start, end, kind } = await mustManualLesson(
        services,
        ctx.userId,
        input.id,
      );
      await services.memory.keep(ctx.userId, "remove_lesson", input, {
        subjectId,
        date,
        start,
        end,
        kind,
      });
      return { removed: await removeLessons(services, ctx.userId, [input.id]) };
    },
    undo: async ({ input, ctx }) => {
      const lesson = await services.memory.take(ctx.userId, "remove_lesson", input, Removed);
      if (!lesson) return { restored: false };
      await mustSubject(services, ctx.userId, lesson.subjectId);
      await services.lessons.add(ctx.userId, MANUAL_SOURCE, [lesson]);
      await services.changed(ctx.userId);
      return { restored: true };
    },
  });

  const calendar = defineTool({
    name: "study.set_calendar",
    label: LABELS.setCalendar,
    description:
      "Choose the calendar of the hub the lessons are read from: its events are matched to subjects by title. null reads none. Ids are in study.subjects. Can be undone",
    kind: "write",
    reversible: true,
    input: z.object({ calendarId: Id.nullable() }),
    run: async ({ input, ctx }) => {
      const before = await chooseCalendar(services, ctx.userId, input.calendarId);
      await services.memory.keep(ctx.userId, "set_calendar", input, { before });
      return { calendarId: input.calendarId };
    },
    undo: async ({ input, ctx }) => {
      const kept = await services.memory.take(ctx.userId, "set_calendar", input, Chosen);
      if (!kept) return { restored: false };
      const known = await services.ctx.calendar.calendars(ctx.userId);
      // it may have been deleted since
      const before = known.find((item) => item.id === kept.before)?.id ?? null;
      await chooseCalendar(services, ctx.userId, before);
      return { restored: true, calendarId: before };
    },
  });

  const source = defineTool({
    name: "study.remove_source",
    label: LABELS.removeSource,
    description:
      "Remove every lesson a package pushed (its id is in study.subjects as lessonPackages); subjects and work stay. The package brings them back on its next push",
    kind: "destructive",
    input: z.object({ source: z.string().min(1).max(100) }),
    preview: async ({ input, ctx }) => {
      const found = (await services.lessons.sources(ctx.userId)).find(
        (item) => item.id === input.source,
      );
      return {
        kind: "summary",
        text: wordsOf(ctx.locale).removeSource(found?.label ?? input.source),
      };
    },
    run: async ({ input, ctx }) => ({
      removed: await dropSource(services, ctx.userId, input.source),
    }),
  });

  return [add, remove, calendar, source];
}
