import type { OwnerContext } from "@mosaic/sdk";
import { addDays } from "@mosaic/sdk";
import { agendaOf, isDebt, nextLessonOf, progressOf } from "../domain/board.ts";
import type {
  Agenda,
  Item,
  Schedule,
  SubjectCard,
  SubjectDetail,
  Subjects,
} from "../shared/contract.ts";
import { StudyError } from "./errors.ts";
import { notesOf } from "./actions/note.ts";
import { taskLinkOf } from "./actions/task-link.ts";
import { loadAll, loadBoard } from "./load-board.ts";
import { filesAt, homeworkView, labView, lessonView, taskView } from "./present.ts";
import type { Services } from "./services.ts";

const DONE_SHOWN = 15;
const LESSON_DAYS = 28;
const SUBJECT_LESSONS = 8;

const namesOf = (subjects: ReadonlyArray<{ id: string; name: string; archived: boolean }>) =>
  subjects.filter((subject) => !subject.archived).map(({ id, name }) => ({ id, name }));

export async function agendaScreen(services: Services, who: OwnerContext): Promise<Agenda> {
  const board = await loadBoard(services, who);
  const agenda = agendaOf(board);
  const view = (tasks: typeof agenda.debts) => tasks.map((task) => taskView(board, task));
  return {
    today: board.today,
    debts: view(agenda.debts),
    upcoming: view(agenda.upcoming),
    waiting: view(agenda.waiting),
    undated: view(agenda.undated),
    done: board.homework
      .filter((item) => item.done)
      .toSorted((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""))
      .slice(0, DONE_SHOWN)
      .map((item) => homeworkView(board, item)),
    subjects: namesOf(board.subjects),
  };
}

export async function subjectsScreen(services: Services, who: OwnerContext): Promise<Subjects> {
  const board = await loadBoard(services, who);
  const subjects = board.subjects.map((subject): SubjectCard => {
    const labs = board.labs.filter((lab) => lab.subjectId === subject.id);
    const homework = board.homework.filter((item) => item.subjectId === subject.id && !item.done);
    const next = nextLessonOf(board, subject.id);
    return {
      id: subject.id,
      name: subject.name,
      teacher: subject.teacher,
      archived: subject.archived,
      labs: labs.map(({ id, title, status }) => ({ id, title, status })),
      submitted: progressOf(board.labs, subject.id).submitted,
      openHomework: homework.length,
      debts: [
        ...labs.map((lab) => isDebt({ type: "lab", lab }, board.today)),
        ...homework.map((item) => isDebt({ type: "homework", homework: item }, board.today)),
      ].filter(Boolean).length,
      nextLesson: next && lessonView(board, next),
    };
  });
  return { today: board.today, subjects };
}

export async function subjectScreen(
  services: Services,
  who: OwnerContext,
  id: string,
): Promise<SubjectDetail> {
  const board = await loadBoard(services, who);
  const subject = board.subjects.find((item) => item.id === id);
  if (!subject) throw new StudyError("STUDY_NOT_FOUND");
  const homework = board.homework
    .filter((item) => item.subjectId === id)
    .toSorted(
      (a, b) =>
        Number(a.done) - Number(b.done) ||
        (a.due?.date ?? "9999").localeCompare(b.due?.date ?? "9999"),
    );
  const notes = await notesOf(services, who.userId, "subject", id);
  return {
    today: board.today,
    notes,
    subject,
    labs: board.labs.filter((lab) => lab.subjectId === id).map((lab) => labView(board, lab)),
    homework: homework.map((item) => homeworkView(board, item)),
    files: filesAt(board, { subjectId: id }),
    lessons: board.lessons
      .filter((lesson) => lesson.subjectId === id && lesson.date >= board.today)
      .slice(0, SUBJECT_LESSONS)
      .map((lesson) => lessonView(board, lesson)),
    others: namesOf(board.subjects).filter((other) => other.id !== id),
  };
}

export async function itemWindow(services: Services, who: OwnerContext, id: string): Promise<Item> {
  const board = await loadBoard(services, who);
  const lab = board.labs.find((item) => item.id === id);
  const homework = board.homework.find((item) => item.id === id);
  const task = lab ? labView(board, lab) : homework ? homeworkView(board, homework) : null;
  if (!task) throw new StudyError("STUDY_NOT_FOUND");
  const [taskLink, notes] = await Promise.all([
    taskLinkOf(services, who.userId, task.type, id),
    notesOf(services, who.userId, task.type, id),
  ]);
  return { today: board.today, task, subjects: namesOf(board.subjects), taskLink, notes };
}

export async function scheduleScreen(services: Services, who: OwnerContext): Promise<Schedule> {
  const [{ board, calendarId, unmatched }, calendars, sources] = await Promise.all([
    loadAll(services, who),
    services.ctx.calendar.calendars(who.userId),
    services.lessons.sources(who.userId),
  ]);
  const last = addDays(board.today, LESSON_DAYS);
  return {
    today: board.today,
    calendarId,
    calendars: calendars.map(({ id, name }) => ({ id, name })),
    sources: sources.map((source) => ({ ...source, syncedAt: source.syncedAt.toISOString() })),
    lessons: board.lessons
      .filter((lesson) => lesson.date >= board.today && lesson.date <= last)
      .map((lesson) => lessonView(board, lesson)),
    unmatched,
    subjects: namesOf(board.subjects),
  };
}
