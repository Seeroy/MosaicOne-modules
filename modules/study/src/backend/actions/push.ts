import type { Subject } from "../../domain/board.ts";
import { findByName, nameKey } from "../../shared/names.ts";
import { StudyError } from "../errors.ts";
import type { LessonKind } from "../../shared/states.ts";
import type { Services } from "../services.ts";

export interface PushedSubject {
  /** the pushing package's own name for the subject, stable between pushes */
  key: string;
  name: string;
  teacher?: string | undefined;
}

export interface PushedLesson {
  /** a `key` of `subjects` */
  subject: string;
  date: string;
  start?: string | undefined;
  end?: string | undefined;
  kind?: LessonKind | null | undefined;
}

export interface Push {
  /** what the owner sees the lessons come from */
  label: string;
  /** the lessons replace everything the package pushed before from this day on */
  from: string;
  to?: string | undefined;
  subjects: PushedSubject[];
  lessons: PushedLesson[];
}

/**
 * The subject a package means: the one it was linked to before, else one of the same name or alias,
 * else a new one. The link holds when the owner renames or merges subjects
 */
async function subjectIds(
  services: Services,
  userId: string,
  source: string,
  wanted: readonly PushedSubject[],
): Promise<Map<string, string>> {
  const links = await services.lessons.links(userId, source);
  const known: Subject[] = await services.subjects.list(userId);
  const ids = new Map<string, string>();
  for (const pushed of wanted) {
    const linked = known.find((subject) => subject.id === links.get(pushed.key));
    let subject = linked ?? findByName(known, pushed.name);
    if (!subject) {
      subject = await services.subjects.add(userId, {
        name: pushed.name,
        teacher: pushed.teacher ?? "",
      });
      known.push(subject);
    } else if (subject.teacher === "" && pushed.teacher) {
      await services.subjects.update(userId, subject.id, { teacher: pushed.teacher });
    }
    if (!linked) await services.lessons.link(userId, source, pushed.key, subject.id);
    ids.set(pushed.key, subject.id);
  }
  return ids;
}

export async function pushSchedule(
  services: Services,
  userId: string,
  source: string,
  push: Push,
): Promise<{ subjects: number; lessons: number }> {
  const keys = new Set(push.subjects.map((subject) => subject.key));
  const stray = push.lessons.find((lesson) => !keys.has(lesson.subject));
  if (stray)
    throw new StudyError("STUDY_INVALID", `a lesson names the unknown subject ${stray.subject}`);
  const unnamed = push.subjects.find((subject) => nameKey(subject.name) === "");
  if (unnamed) throw new StudyError("STUDY_INVALID", `the subject ${unnamed.key} has no name`);
  const ids = await subjectIds(services, userId, source, push.subjects);
  const within = push.lessons.filter(
    (lesson) => lesson.date >= push.from && (push.to === undefined || lesson.date <= push.to),
  );
  await services.lessons.replace(
    userId,
    { id: source, label: push.label },
    { from: push.from, to: push.to ?? null },
    within.map((lesson) => ({
      subjectId: ids.get(lesson.subject) ?? "",
      date: lesson.date,
      start: lesson.start ?? null,
      end: lesson.end ?? null,
      kind: lesson.kind ?? null,
    })),
    services.now(),
  );
  await services.changed(userId);
  return { subjects: ids.size, lessons: within.length };
}
