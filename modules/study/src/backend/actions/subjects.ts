import type { Subject } from "../../domain/board.ts";
import { findByName, nameKey } from "../../shared/names.ts";
import { StudyError } from "../errors.ts";
import type { Services } from "../services.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** by id or by name, written the way people say it */
export async function findSubject(
  services: Services,
  userId: string,
  ref: string,
): Promise<Subject | null> {
  if (UUID.test(ref)) return services.subjects.get(userId, ref);
  return findByName(await services.subjects.list(userId), ref);
}

export async function mustSubject(
  services: Services,
  userId: string,
  ref: string,
): Promise<Subject> {
  const found = await findSubject(services, userId, ref);
  if (found) return found;
  const known = (await services.subjects.list(userId)).map((subject) => subject.name);
  throw new StudyError(
    "STUDY_NOT_FOUND",
    `no subject "${ref}", there are: ${known.join(", ") || "none"}`,
  );
}

export interface Ensured {
  subject: Subject;
  created: boolean;
}

/** the first word about a subject makes it */
export async function ensureSubject(
  services: Services,
  userId: string,
  ref: string,
): Promise<Ensured> {
  const found = await findSubject(services, userId, ref);
  if (found) return { subject: found, created: false };
  if (UUID.test(ref)) throw new StudyError("STUDY_NOT_FOUND", `no subject ${ref}`);
  mustBeName(ref);
  const subject = await services.subjects.add(userId, { name: capitalized(ref) });
  return { subject, created: true };
}

/** names are told apart by letters and digits, so "???" would name nothing */
function mustBeName(name: string): void {
  if (nameKey(name) === "") throw new StudyError("STUDY_INVALID", "a subject needs a name");
}

const capitalized = (name: string): string => {
  const trimmed = name.replaceAll(/\s+/g, " ").trim();
  return trimmed.slice(0, 1).toUpperCase() + trimmed.slice(1);
};

export interface SubjectInput {
  /** the subject to change; a new one when it names nothing */
  id?: string | undefined;
  name: string;
  teacher?: string | undefined;
  aliases?: string[] | undefined;
  archived?: boolean | undefined;
}

export interface SavedSubject {
  subject: Subject;
  /** what it was before, null when the save made it */
  before: Subject | null;
}

export async function saveSubject(
  services: Services,
  userId: string,
  input: SubjectInput,
): Promise<SavedSubject> {
  mustBeName(input.name);
  const before = await findSubject(services, userId, input.id ?? input.name);
  if (input.id !== undefined && !before) throw new StudyError("STUDY_NOT_FOUND", "no such subject");
  const clash = (await services.subjects.list(userId)).find(
    (other) => other.id !== before?.id && nameKey(other.name) === nameKey(input.name),
  );
  if (clash) throw new StudyError("STUDY_INVALID", `"${clash.name}" is another subject already`);
  const fields = {
    // naming a subject does not rename it, only a save by id does
    name: before && input.id === undefined ? before.name : input.name,
    ...(input.teacher !== undefined && { teacher: input.teacher }),
    ...(input.aliases !== undefined && { aliases: input.aliases }),
    ...(input.archived !== undefined && { archived: input.archived }),
  };
  let id: string;
  if (before) {
    await services.subjects.update(userId, before.id, fields);
    id = before.id;
  } else id = (await services.subjects.add(userId, fields)).id;
  await services.changed(userId);
  return { subject: await mustSubject(services, userId, id), before };
}

/** one subject written down twice becomes one, the other name stays as an alias */
export async function mergeSubjects(
  services: Services,
  userId: string,
  from: string,
  into: string,
): Promise<Subject> {
  const source = await mustSubject(services, userId, from);
  const target = await mustSubject(services, userId, into);
  if (source.id === target.id) throw new StudyError("STUDY_INVALID", "both names are one subject");
  const aliases = [...new Set([...target.aliases, source.name, ...source.aliases])];
  await services.subjects.merge(userId, source.id, {
    ...target,
    aliases,
    teacher: target.teacher || source.teacher,
  });
  await services.changed(userId);
  return mustSubject(services, userId, target.id);
}

export async function removeSubject(
  services: Services,
  userId: string,
  id: string,
): Promise<boolean> {
  const removed = await services.subjects.remove(userId, id);
  if (removed) await services.changed(userId);
  return removed;
}

/** undo of what made a subject; one that got more since stays */
export async function removeEmptySubject(
  services: Services,
  userId: string,
  id: string | null,
): Promise<boolean> {
  const removed = id !== null && (await services.subjects.removeEmpty(userId, id));
  if (removed) await services.changed(userId);
  return removed;
}
