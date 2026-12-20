import { type OwnerContext, todayIn } from "@mosaic/sdk";
import type { Homework, ResolvedHomework } from "../../domain/board.ts";
import { StudyError } from "../errors.ts";
import type { DueMode, LessonKind } from "../../shared/states.ts";
import { loadBoard } from "../load-board.ts";
import type { Services } from "../services.ts";
import type { DueFields, HomeworkFields } from "../stores/homework-store.ts";
import { attachFiles, type NewFile } from "./files.ts";
import { ensureSubject, type Ensured, mustSubject } from "./subjects.ts";

export interface DueInput {
  due?: DueMode | undefined;
  /** with `date` */
  date?: string | undefined;
  /** with `next_lesson`: the day after which to look, the day of the lesson it was given at */
  after?: string | undefined;
  lessonKind?: LessonKind | null | undefined;
}

const today = (services: Services, who: OwnerContext): string =>
  todayIn(who.timeZone, services.now());

function impliedMode(input: DueInput): DueMode | undefined {
  if (input.date !== undefined) return "date";
  return input.after !== undefined || input.lessonKind ? "next_lesson" : undefined;
}

/** without a word about it a homework is for the next lesson, with a date for that date */
function dueFields(input: DueInput, now: string, before?: Homework): DueFields {
  const mode = input.due ?? impliedMode(input) ?? before?.mode ?? "next_lesson";
  switch (mode) {
    case "none":
      return { mode, dueOn: null, after: null, lessonKind: null };
    case "date": {
      const dueOn = input.date ?? before?.dueOn;
      if (!dueOn) throw new StudyError("STUDY_INVALID", "a task due by a date needs the date");
      return { mode, dueOn, after: null, lessonKind: null };
    }
    case "next_lesson": {
      const kept = before?.mode === "next_lesson" ? before : undefined;
      const lessonKind =
        input.lessonKind === undefined ? (kept?.lessonKind ?? null) : input.lessonKind;
      return { mode, dueOn: null, after: input.after ?? kept?.after ?? now, lessonKind };
    }
    default:
      return mode satisfies never;
  }
}

export async function mustHomework(
  services: Services,
  userId: string,
  id: string,
): Promise<Homework> {
  const found = await services.homework.get(userId, id);
  if (!found)
    throw new StudyError("STUDY_NOT_FOUND", "no such homework, take the id from study.overview");
  return found;
}

/** the homework with the date the schedule gives it now */
export async function resolvedHomework(
  services: Services,
  who: OwnerContext,
  id: string,
): Promise<ResolvedHomework> {
  const board = await loadBoard(services, who);
  const found = board.homework.find((item) => item.id === id);
  if (!found) throw new StudyError("STUDY_NOT_FOUND", "no such homework");
  return found;
}

export interface AddHomework extends DueInput {
  subject: string;
  text: string;
  files?: NewFile[] | undefined;
}

export async function addHomework(
  services: Services,
  who: OwnerContext,
  input: AddHomework,
): Promise<Ensured & { id: string }> {
  const fields = dueFields(input, today(services, who));
  const ensured = await ensureSubject(services, who.userId, input.subject);
  const { id } = await services.homework.add(who.userId, {
    ...fields,
    subjectId: ensured.subject.id,
    text: input.text,
  });
  await attachFiles(
    services,
    who.userId,
    { subjectId: ensured.subject.id, labId: null, homeworkId: id },
    "assignment",
    input.files ?? [],
  );
  await services.changed(who.userId);
  return { ...ensured, id };
}

export interface UpdateHomework extends DueInput {
  id: string;
  subject?: string | undefined;
  text?: string | undefined;
}

export async function updateHomework(
  services: Services,
  who: OwnerContext,
  input: UpdateHomework,
): Promise<Homework> {
  const before = await mustHomework(services, who.userId, input.id);
  const dueTouched = [input.due, input.date, input.after, input.lessonKind].some(
    (value) => value !== undefined,
  );
  const fields: Partial<HomeworkFields> = {
    ...(input.text !== undefined && { text: input.text }),
    ...(dueTouched && dueFields(input, today(services, who), before)),
  };
  if (input.subject !== undefined) {
    fields.subjectId = (await ensureSubject(services, who.userId, input.subject)).subject.id;
    await services.files.moveHomework(who.userId, input.id, fields.subjectId);
  }
  await services.homework.update(who.userId, input.id, fields);
  await services.changed(who.userId);
  return before;
}

/** puts back what `updateHomework` returned */
export async function restoreHomework(
  services: Services,
  userId: string,
  before: HomeworkFields & { id: string },
): Promise<void> {
  const { id, subjectId, text, mode, dueOn, after, lessonKind } = before;
  await mustSubject(services, userId, subjectId);
  await services.homework.update(userId, id, { subjectId, text, mode, dueOn, after, lessonKind });
  await services.files.moveHomework(userId, id, subjectId);
  await services.changed(userId);
}

export async function setHomeworkDone(
  services: Services,
  who: OwnerContext,
  id: string,
  done: boolean,
): Promise<Homework> {
  const before = await mustHomework(services, who.userId, id);
  if (before.done === done) return before;
  const due = done ? ((await resolvedHomework(services, who, id)).due?.date ?? null) : null;
  await services.homework.setDone(who.userId, id, done ? services.now() : null, due);
  await services.changed(who.userId);
  return before;
}

export async function removeHomework(
  services: Services,
  userId: string,
  ids: readonly string[],
): Promise<number> {
  const removed = await services.homework.remove(userId, ids);
  if (removed > 0) await services.changed(userId);
  return removed;
}
