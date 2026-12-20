/** a name as it is compared: case, "ё" and punctuation do not tell subjects apart */
export const nameKey = (name: string): string =>
  name
    .toLowerCase()
    .replaceAll("ё", "е")
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

// Russian endings are cut off, so "по физике" finds "Физика"
const stemOf = (word: string): string => {
  if (!/^[а-я]+$/.test(word) || word.length <= 3) return word;
  return word.slice(0, word.length > 4 ? -2 : -1);
};

export const stemKey = (name: string): string => nameKey(name).split(" ").map(stemOf).join(" ");

/** whether a text has the words of a search in any case or ending; an empty search is in every text */
export const holds = (text: string, query: string): boolean =>
  nameKey(text).includes(nameKey(query)) || stemKey(text).includes(stemKey(query));

interface Named {
  name: string;
  aliases: readonly string[];
}

const namesOf = ({ name, aliases }: Named): string[] => [name, ...aliases];

/** the subject a name means: written the same, else the only one with the same word stems */
export function findByName<Subject extends Named>(
  subjects: readonly Subject[],
  name: string,
): Subject | null {
  const key = nameKey(name);
  const exact = subjects.find((subject) => namesOf(subject).some((own) => nameKey(own) === key));
  if (exact) return exact;
  const stem = stemKey(name);
  const close = subjects.filter((subject) => namesOf(subject).some((own) => stemKey(own) === stem));
  return close.length === 1 ? (close[0] ?? null) : null;
}
