// a work order words the same job in its own way, so lines of work are compared by the roots of their words

// what says that something is done and not to what
const NOISE =
  /^(замен\p{L}*|смен[аыу]|помен\p{L}*|проверк\p{L}*|обслуживани\p{L}*|комплект\p{L}*|работ\p{L}*|новы\p{L}|для|в|на|и|с|со|по|то|шт|change[ds]?|replace\p{L}*|replacing|check|service|new|and|the|of)$/u;

const ENDING =
  /(иями|ями|ами|ого|его|ому|ему|ыми|ими|ая|яя|ое|ее|ые|ие|ый|ий|ой|ую|юю|ых|их|ым|им|ом|ем|ах|ях|ов|ев|ей|ам|ям|а|я|о|е|ы|и|у|ю|ь|й)$/u;

// stems that lose a vowel or have a twin word
const SAME: Record<string, string> = {
  колодок: "колодк",
  ремня: "ремн",
  ремен: "ремн",
  свечей: "свеч",
  двигател: "мотор",
  двс: "мотор",
  моторн: "мотор",
  engine: "мотор",
  motor: "мотор",
  oil: "масл",
  filter: "фильтр",
};

// 5w40 on a canister is engine oil whether it says so or not
const VISCOSITY = /^\d{1,2}w\d{2}$/;

function rootOf(word: string): string {
  const known = SAME[word];
  if (known) return known;
  const stem = word.length > 3 ? word.replace(ENDING, "") : word;
  const cut = stem.length < 3 ? word : stem;
  return SAME[cut] ?? (/^[a-z]{4,}s$/.test(cut) ? cut.slice(0, -1) : cut);
}

export function rootsOf(text: string): Set<string> {
  const words = text
    .toLocaleLowerCase()
    .replaceAll("ё", "е")
    .replace(/(\dw)-(?=\d)/g, "$1")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word !== "" && !NOISE.test(word));
  const roots = new Set(words.map(rootOf));
  if (words.some((word) => VISCOSITY.test(word))) roots.add("мотор").add("масл");
  return roots;
}

export interface Job {
  title: string;
  /** other ways to call it, each enough on its own */
  words: readonly string[];
}

const SPLIT = /\s+(?:и|and)\s+|[,+;]/iu;

function covers(wanted: string, lines: readonly Set<string>[]): boolean {
  const roots = [...rootsOf(wanted)];
  return roots.length > 0 && lines.some((line) => roots.every((root) => line.has(root)));
}

/** whether the lines of a record say that the job was done */
export function doneBy(job: Job, lines: readonly string[]): boolean {
  const read = lines.map(rootsOf);
  if (job.words.some((phrase) => covers(phrase, read))) return true;
  if (covers(job.title, read)) return true;
  // "oil and the oil filter" may stand on two lines
  const parts = job.title.split(SPLIT).filter((part) => rootsOf(part).size > 0);
  return parts.length > 1 && parts.every((part) => covers(part, read));
}
