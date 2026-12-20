import { type OwnerContext, todayIn } from "@mosaic/sdk";
import type { Lab } from "../../domain/board.ts";
import { StudyError } from "../errors.ts";
import { MAX_NEW_LABS } from "../../shared/limits.ts";
import type { LabStatus } from "../../shared/states.ts";
import type { Services } from "../services.ts";
import type { LabFields } from "../stores/lab-store.ts";
import { wordsOf } from "../words.ts";
import { ensureSubject, type Ensured } from "./subjects.ts";

export async function mustLab(
  services: Services,
  userId: string,
  id: string,
): Promise<Lab & { previousStatus: LabStatus | null }> {
  const found = await services.labs.get(userId, id);
  if (!found)
    throw new StudyError("STUDY_NOT_FOUND", "no such lab, take the id from study.subject");
  return found;
}

export interface AddLabs {
  subject: string;
  titles?: string[] | undefined;
  /** that many numbered labs after the ones there are */
  count?: number | undefined;
  due?: string | undefined;
}

/** with 1 and 3 left of three labs, the count alone would give the third number again */
function numbered(taken: readonly string[], count: number, name: (n: number) => string): string[] {
  const titles: string[] = [];
  for (let n = taken.length + 1; titles.length < count; n += 1) {
    if (!taken.includes(name(n))) titles.push(name(n));
  }
  return titles;
}

export async function addLabs(
  services: Services,
  who: OwnerContext,
  input: AddLabs,
): Promise<Ensured & { labs: Lab[] }> {
  const wanted = input.titles?.length ?? input.count ?? 0;
  if (wanted === 0)
    throw new StudyError("STUDY_INVALID", "give the titles or the count of the labs");
  if (wanted > MAX_NEW_LABS)
    throw new StudyError("STUDY_INVALID", `at most ${MAX_NEW_LABS} labs at once`);
  const ensured = await ensureSubject(services, who.userId, input.subject);
  const existing = (await services.labs.list(who.userId))
    .filter((lab) => lab.subjectId === ensured.subject.id)
    .map((lab) => lab.title);
  const titles = input.titles ?? numbered(existing, wanted, wordsOf(who.locale).labNumber);
  const labs = await services.labs.add(who.userId, ensured.subject.id, titles, input.due ?? null);
  await services.changed(who.userId);
  return { ...ensured, labs };
}

export interface SetLab {
  id: string;
  status?: LabStatus | undefined;
  title?: string | undefined;
  /** null takes the date off */
  due?: string | null | undefined;
  note?: string | undefined;
}

/** moving to or away from "submitted" keeps the day and the way back */
function statusFields(
  before: { status: LabStatus },
  status: LabStatus,
  today: string,
): Partial<LabFields> {
  if (status === before.status) return {};
  return {
    status,
    submittedOn: status === "submitted" ? today : null,
    ...(status === "submitted" && { previousStatus: before.status }),
  };
}

export async function setLab(
  services: Services,
  who: OwnerContext,
  input: SetLab,
): Promise<Lab & { previousStatus: LabStatus | null }> {
  const before = await mustLab(services, who.userId, input.id);
  const today = todayIn(who.timeZone, services.now());
  await services.labs.update(who.userId, input.id, {
    ...(input.status !== undefined && statusFields(before, input.status, today)),
    ...(input.title !== undefined && { title: input.title }),
    ...(input.due !== undefined && { dueOn: input.due }),
    ...(input.note !== undefined && { note: input.note }),
  });
  await services.changed(who.userId);
  return before;
}

/** puts back what `setLab` returned */
export async function restoreLab(
  services: Services,
  userId: string,
  before: Lab & { previousStatus: LabStatus | null },
): Promise<void> {
  const { id, title, status, dueOn, note, submittedOn, previousStatus } = before;
  await services.labs.update(userId, id, {
    title,
    status,
    dueOn,
    note,
    submittedOn,
    previousStatus,
  });
  await services.changed(userId);
}

export async function removeLabs(
  services: Services,
  userId: string,
  ids: readonly string[],
): Promise<number> {
  const removed = await services.labs.remove(userId, ids);
  if (removed > 0) await services.changed(userId);
  return removed;
}
