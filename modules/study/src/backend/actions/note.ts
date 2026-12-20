import { clipLine, type OwnerContext } from "@mosaic/sdk";
import { idOf } from "../../domain/board.ts";
import type { NoteTarget, NoteView } from "../../shared/contract.ts";
import { StudyError } from "../errors.ts";
import { MAX_NOTE_TITLE } from "../../shared/limits.ts";
import { itemRef } from "../clients/tasks.ts";
import { loadBoard } from "../load-board.ts";
import { MODULE_ID } from "../module.ts";
import type { Services } from "../services.ts";
import { dayMonth, wordsOf } from "../words.ts";
import { allTasks, fullTitle } from "./items.ts";

const noteRef = (entity: NoteTarget, id: string) =>
  entity === "subject" ? { module: MODULE_ID, entity, id } : itemRef(entity, id);

/** the notes of a lab, a homework or a subject; null while there is no module of notes */
export async function notesOf(
  services: Services,
  userId: string,
  entity: NoteTarget,
  id: string,
): Promise<NoteView[] | null> {
  const notes = await services.notes.list(userId, noteRef(entity, id));
  if (!notes) return null;
  return Promise.all(
    notes.map(async (note) => ({ ...note, path: await services.notes.link(note.id) })),
  );
}

export interface Taken {
  id: string;
  created: boolean;
  entity: NoteTarget;
  targetId: string;
  path: string | null;
}

/** the note of a lab or homework, or of a class of a subject on a day; asking again opens the same one */
export async function takeNote(
  services: Services,
  who: OwnerContext,
  input: { id: string; date?: string | undefined },
): Promise<Taken> {
  const board = await loadBoard(services, who);
  const subject = board.subjects.find((item) => item.id === input.id);
  const task = allTasks(board).find((item) => idOf(item) === input.id);
  const words = wordsOf(who.locale);
  const target: { entity: NoteTarget; title: string } | null = subject
    ? {
        entity: "subject",
        title: input.date ? words.classNote(subject.name, dayMonth(input.date)) : subject.name,
      }
    : task
      ? { entity: task.type, title: fullTitle(board, task) }
      : null;
  if (!target) throw new StudyError("STUDY_NOT_FOUND", "no such subject, lab or homework");
  if (!(await services.notes.available()))
    throw new StudyError("STUDY_NOTES_UNAVAILABLE", "the module notes is not active");
  const made = await services.notes.create(who.userId, noteRef(target.entity, input.id), {
    title: clipLine(target.title, MAX_NOTE_TITLE),
    label: words.module,
  });
  await services.changed(who.userId);
  return {
    ...made,
    entity: target.entity,
    targetId: input.id,
    path: await services.notes.link(made.id),
  };
}

export async function dropNote(
  services: Services,
  userId: string,
  note: { entity: NoteTarget; targetId: string; id: string },
): Promise<boolean> {
  const removed = await services.notes.remove(userId, noteRef(note.entity, note.targetId), note.id);
  if (removed) await services.changed(userId);
  return removed;
}
