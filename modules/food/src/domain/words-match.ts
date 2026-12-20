// matching of food names across the endings of Russian and English words

export const tokensOf = (text: string): string[] =>
  text
    .toLowerCase()
    .replaceAll("ё", "е")
    .split(/[^a-zа-я0-9%]+/)
    .filter(Boolean);

const stemOf = (token: string): string =>
  token.length > 5 ? token.slice(0, -2) : token.length > 3 ? token.slice(0, -1) : token;

function sameWord(one: string, other: string): boolean {
  if (one === other) return true;
  if (Math.abs(one.length - other.length) > 2) return false;
  const [short, long] = one.length <= other.length ? [one, other] : [other, one];
  return short.length >= 3 && long.startsWith(stemOf(short));
}

/** both names are made of the same words, in any order */
export function sameName(one: string, other: string): boolean {
  const left = tokensOf(one);
  const rest = tokensOf(other);
  if (left.length === 0 || left.length !== rest.length) return false;
  return left.every((token) => {
    const at = rest.findIndex((candidate) => sameWord(token, candidate));
    if (at < 0) return false;
    rest.splice(at, 1);
    return true;
  });
}
