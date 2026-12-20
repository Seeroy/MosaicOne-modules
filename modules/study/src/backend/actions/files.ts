import { StudyError } from "../errors.ts";
import type { FileRole } from "../../shared/states.ts";
import type { Services } from "../services.ts";
import type { Place } from "../stores/file-store.ts";

export interface NewFile {
  artifactId: string;
  name: string;
}

/** the place a subject, a lab or a homework of the owner is */
export async function placeOf(services: Services, userId: string, id: string): Promise<Place> {
  if (await services.subjects.get(userId, id)) {
    return { subjectId: id, labId: null, homeworkId: null };
  }
  const lab = await services.labs.get(userId, id);
  if (lab) return { subjectId: lab.subjectId, labId: id, homeworkId: null };
  const homework = await services.homework.get(userId, id);
  if (homework) return { subjectId: homework.subjectId, labId: null, homeworkId: id };
  throw new StudyError("STUDY_NOT_FOUND", "no subject, lab or homework with this id");
}

export const roleFor = (place: Place): FileRole =>
  place.labId === null && place.homeworkId === null ? "material" : "assignment";

/** files that already hang there are left alone */
export async function attachFiles(
  services: Services,
  userId: string,
  place: Place,
  role: FileRole,
  files: readonly NewFile[],
): Promise<string[]> {
  if (files.length === 0) return [];
  const known = (await services.files.list(userId)).filter(
    (file) => file.labId === place.labId && file.homeworkId === place.homeworkId,
  );
  const added: string[] = [];
  for (const file of files) {
    const there = known.some(
      (item) => item.artifactId === file.artifactId && item.subjectId === place.subjectId,
    );
    if (!there) added.push(await services.files.add(userId, { ...place, ...file, role }));
  }
  return added;
}

export async function detachFiles(
  services: Services,
  userId: string,
  ids: readonly string[],
): Promise<number> {
  const removed = await services.files.remove(userId, ids);
  if (removed > 0) await services.changed(userId);
  return removed;
}
