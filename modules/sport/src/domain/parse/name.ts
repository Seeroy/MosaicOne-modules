import { capitalized, nameKey } from "../../shared/names.ts";
import { knownExercise, type KnownExercise } from "./lexicon.ts";

// words that carry no part of a name; those inside one, as in `жим на наклонной`, stay
const FILLERS = new Set(
  (
    "я мы сегодня вчера позавчера завтра сделал сделала делал делала был была " +
    "за по на с со в и еще тоже всего подход подхода подходов раз раза кг " +
    "тренировка тренировку тренировке потом затем минут дистанция время вес весом пульс " +
    "утром вечером днем немного около примерно быстро медленно зал зале " +
    "morning evening about gym " +
    "did done then for in at with weight the a an of today yesterday tomorrow workout sets reps total"
  ).split(" "),
);

const isFiller = (word: string): boolean => FILLERS.has(nameKey(word));

const trimmed = (words: readonly string[]): string[] => {
  const from = words.findIndex((word) => !isFiller(word));
  if (from < 0) return [];
  const to = words.findLastIndex((word) => !isFiller(word));
  return words.slice(from, to + 1);
};

export interface NamedExercise {
  name: string;
  known: KnownExercise | null;
}

/** the exercise the words left over name: a known one under its own name, else the words as said */
export function nameIn(words: string, locale: string): NamedExercise | null {
  const said = words.split(/[^\p{L}\p{N}°-]+/u).filter((word) => /\p{L}/u.test(word));
  const core = trimmed(said);
  // `на велике` is a form of its own though it begins with a filler
  const found =
    knownExercise(core.filter((word) => !isFiller(word)).join(" ")) ??
    knownExercise(core.join(" ")) ??
    knownExercise(said.join(" "));
  if (found) return { name: locale === "en" ? found.en : found.ru, known: found };
  return core.length === 0
    ? null
    : { name: capitalized(core.join(" ").toLowerCase()), known: null };
}
