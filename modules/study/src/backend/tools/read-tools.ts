import { defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { findSubject, mustSubject } from "../actions/subjects.ts";
import { loadBoard } from "../load-board.ts";
import { agendaScreen, scheduleScreen, subjectScreen, subjectsScreen } from "../overview.ts";
import type { Services } from "../services.ts";
import { LABELS } from "./labels.ts";
import { SubjectRef } from "./schemas.ts";

// a tool answer is cut at 12k characters
const MAX_TASKS = 15;
const MAX_SHOWN_TEXT = 200;

export function readTools(services: Services): ToolDefinition[] {
  const overview = defineTool({
    name: "study.overview",
    label: LABELS.overview,
    description:
      "Open study work: debts, what is due by date, homework waiting for a lesson and work without a deadline, with ids. Filter by one subject",
    kind: "read",
    input: z.object({ subject: SubjectRef.optional() }),
    run: async ({ input, ctx }) => {
      const only = input.subject
        ? (await mustSubject(services, ctx.userId, input.subject)).id
        : null;
      const { today, debts, upcoming, waiting, undated } = await agendaScreen(services, ctx);
      const brief = (tasks: typeof debts) =>
        tasks
          .filter((task) => only === null || task.subjectId === only)
          .slice(0, MAX_TASKS)
          .map(({ files, ...task }) => ({
            ...task,
            ...(task.type === "homework"
              ? { text: task.text.slice(0, MAX_SHOWN_TEXT) }
              : { note: task.note.slice(0, MAX_SHOWN_TEXT) }),
            subjectId: undefined,
            ...(files.length > 0 && { files: files.length }),
          }));
      return {
        today,
        debts: brief(debts),
        upcoming: brief(upcoming),
        waitingForLesson: brief(waiting),
        noDeadline: brief(undated),
      };
    },
  });

  const subjects = defineTool({
    name: "study.subjects",
    label: LABELS.subjects,
    description:
      "Every subject with its teacher, labs submitted of all, open homework, debts and next lesson; also the calendars to read lessons from and the chosen one",
    kind: "read",
    input: z.object({}),
    run: async ({ ctx }) => {
      const [{ subjects: found }, schedule] = await Promise.all([
        subjectsScreen(services, ctx),
        scheduleScreen(services, ctx),
      ]);
      return {
        subjects: found.map(({ labs, nextLesson, ...subject }) => ({
          ...subject,
          labs: labs.length,
          nextLesson: nextLesson && {
            date: nextLesson.date,
            start: nextLesson.start,
            kind: nextLesson.kind,
          },
        })),
        calendarId: schedule.calendarId,
        calendars: schedule.calendars,
        lessonPackages: schedule.sources,
      };
    },
  });

  const subject = defineTool({
    name: "study.subject",
    label: LABELS.subject,
    summary: async ({ input, ctx }) =>
      (await findSubject(services, ctx.userId, input.subject))?.name ?? input.subject,
    description:
      "One subject in full: its labs with statuses and ids, homework, files and the coming lessons with ids",
    kind: "read",
    input: z.object({ subject: SubjectRef }),
    run: async ({ input, ctx }) => {
      const found = await mustSubject(services, ctx.userId, input.subject);
      const detail = await subjectScreen(services, ctx, found.id);
      return {
        subject: detail.subject,
        labs: detail.labs.map(({ id, title, status, dueOn, note, debt, files }) => ({
          id,
          title,
          status,
          dueOn,
          note: note.slice(0, MAX_SHOWN_TEXT),
          debt,
          files: files.map((file) => ({ id: file.id, name: file.name, role: file.role })),
        })),
        homework: detail.homework
          .slice(0, MAX_TASKS)
          .map(({ id, text, mode, due, done, debt }) => ({
            id,
            text: text.slice(0, MAX_SHOWN_TEXT),
            mode,
            due,
            done,
            debt,
          })),
        files: detail.files.map(({ id, name }) => ({ id, name })),
        lessons: detail.lessons.map(({ id, date, start, kind, source }) => ({
          id,
          date,
          start,
          kind,
          source,
        })),
      };
    },
  });

  return [overview, subjects, subject];
}

/** how a homework stands after a write: the date it got from the schedule, if any */
export async function homeworkAnswer(
  services: Services,
  ctx: Parameters<typeof loadBoard>[1],
  id: string,
) {
  const board = await loadBoard(services, ctx);
  const item = board.homework.find((homework) => homework.id === id);
  if (!item) return { id };
  return {
    id,
    subject: board.subjects.find((found) => found.id === item.subjectId)?.name ?? "",
    text: item.text,
    mode: item.mode,
    due: item.due,
    waitingForLesson: item.mode === "next_lesson" && item.due === null,
    done: item.done,
  };
}
