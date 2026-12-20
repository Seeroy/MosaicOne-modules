import type { Currency } from "../shared/currencies.ts";
import type { AccountKind } from "../shared/kinds.ts";
import type { Account } from "./model.ts";
import { plain, wordsIn } from "./text.ts";

const KIND_STEMS: ReadonlyArray<readonly [AccountKind, readonly string[]]> = [
  ["cash", ["налич", "налом", "нал", "cash"]],
  ["savings", ["вклад", "накоп", "копилк", "сбережен", "savings", "deposit"]],
  ["card", ["карт", "card"]],
];

const matchesStem = (word: string, stem: string): boolean =>
  stem.length < 4 ? word === stem : word.startsWith(stem);

const kindNamed = (word: string): AccountKind | undefined =>
  KIND_STEMS.find(([, stems]) => stems.some((stem) => matchesStem(word, stem)))?.[0];

/** a word stripped of the ending Russian puts on it */
const stemOf = (word: string): string => (word.length > 4 ? word.slice(0, -2) : word);

/** how many words of the text are the name of the account, zero when it is not meant */
function named(account: Account, words: readonly string[]): number {
  const parts = wordsIn(account.name).filter((part) => kindNamed(part) === undefined);
  return parts.filter((part) => words.some((word) => word.startsWith(stemOf(part)))).length;
}

const ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const byWeight = (a: Account, b: Account): number => Number(b.isDefault) - Number(a.isDefault);

/** the account a few words mean: its name, or its kind such as cash; undefined when it is unclear */
export function accountFor(accounts: readonly Account[], text: string): Account | undefined {
  const open = accounts.filter((item) => !item.archived);
  const whole = plain(text);
  const exact = accounts.find((item) => item.id === text || plain(item.name) === whole);
  // an id that matches none is no name, its digits must not be taken for one
  if (exact || ID.test(text)) return exact;
  const words = wordsIn(text);
  const scored = open
    .map((account) => ({ account, score: named(account, words) }))
    .filter((item) => item.score > 0)
    .toSorted((a, b) => b.score - a.score);
  const [best, next] = scored;
  if (best && (!next || next.score < best.score)) return best.account;
  const kind = words.map(kindNamed).find((item) => item !== undefined);
  if (!kind) return undefined;
  const pool = best ? scored.map((item) => item.account) : open;
  return pool.filter((item) => item.kind === kind).toSorted(byWeight)[0];
}

/** where money goes when nobody said: the default account of the currency, else the first of it */
export const accountOfCurrency = (
  accounts: readonly Account[],
  currency: Currency,
): Account | undefined =>
  accounts.filter((item) => !item.archived && item.currency === currency).toSorted(byWeight)[0];
