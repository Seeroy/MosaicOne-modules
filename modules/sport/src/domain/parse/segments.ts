import { mentionsExercise } from "./lexicon.ts";
import { normalized } from "./normalize.ts";

const BREAKS =
  /(?<!\d)[,.](?!\d)|(?<=\d)[,.](?=\s)|[;\n+]|(?<![\p{L}])(?:потом|затем|после этого|then|plus|плюс)(?![\p{L}])/gu;
const AND = /\s(?:и|and)\s/gu;

function cut(text: string, pattern: RegExp, keep: (rest: string) => boolean): string[] {
  const parts: string[] = [];
  let from = 0;
  for (const match of normalized(text).matchAll(pattern)) {
    const end = match.index + match[0].length;
    if (!keep(text.slice(end))) continue;
    parts.push(text.slice(from, match.index));
    from = end;
  }
  parts.push(text.slice(from));
  return parts;
}

/** the pieces a description is made of, in the words of the owner */
export const segmentsOf = (text: string): string[] =>
  cut(text, BREAKS, () => true)
    // "and" separates only when another exercise follows: "1 час и 10 минут" stays whole
    .flatMap((part) => cut(part, AND, (rest) => mentionsExercise(rest.split(AND)[0] ?? "")))
    .map((part) => part.trim())
    .filter((part) => part !== "");
