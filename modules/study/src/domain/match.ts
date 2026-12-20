import { nameKey } from "../shared/names.ts";
import type { LessonKind } from "../shared/states.ts";

interface Named {
  id: string;
  name: string;
  aliases: readonly string[];
}

/** the subject whose name or alias stands as whole words in the title, the longest one wins */
export function matchTitle<Subject extends Named>(
  title: string,
  subjects: readonly Subject[],
): Subject | null {
  const within = ` ${nameKey(title)} `;
  let best: { subject: Subject; length: number } | null = null;
  for (const subject of subjects) {
    for (const name of [subject.name, ...subject.aliases]) {
      const key = nameKey(name);
      if (key === "" || !within.includes(` ${key} `)) continue;
      if (!best || key.length > best.length) best = { subject, length: key.length };
    }
  }
  return best?.subject ?? null;
}

const KINDS: ReadonlyArray<readonly [LessonKind, RegExp]> = [
  ["lab", /(^| )(лаб[а-я]*|лр|л р|lab|labs|laboratory)( |$)/],
  ["lecture", /(^| )(лек[а-я]*|lec|lecture)( |$)/],
  ["practice", /(^| )(пр|практ[а-я]*|сем|семинар[а-я]*|practice|seminar)( |$)/],
];

/** what kind of lesson the words of a title name, null when they do not say */
export function kindOfTitle(title: string): LessonKind | null {
  const text = nameKey(title);
  return KINDS.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}
