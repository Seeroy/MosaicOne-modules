import type { CategoryKind } from "../shared/kinds.ts";
import { BUILTIN, builtinOf, nameOf } from "./categories.ts";
import type { Category, Rule } from "./model.ts";
import { hasStem, plain, wordsIn } from "./text.ts";

/** the longest rule of the owner whose pattern the merchant holds */
function ruleFor(rules: readonly Rule[], merchant: string): Rule | undefined {
  const text = plain(merchant);
  if (text === "") return undefined;
  return rules
    .filter((rule) => text.includes(rule.pattern))
    .toSorted((a, b) => b.pattern.length - a.pattern.length)[0];
}

export interface Guess {
  kind: CategoryKind;
  merchant: string;
  /** more words about it, such as a note */
  words?: string;
  /** the category and the card code a statement gives */
  bank?: string | undefined;
  mcc?: number | undefined;
}

const covers = (mcc: number | readonly [number, number], code: number): boolean =>
  typeof mcc === "number" ? mcc === code : code >= mcc[0] && code <= mcc[1];

function builtinKey({ kind, merchant, words = "", bank, mcc }: Guess): string | undefined {
  const said = wordsIn(`${merchant} ${words}`);
  const ofKind = BUILTIN.filter((item) => item.kind === kind);
  const called = bank ? plain(bank) : "";
  return (
    ofKind.find((item) => item.stems.some((stem) => hasStem(said, stem))) ??
    ofKind.find((item) => item.bank.includes(called)) ??
    (mcc === undefined
      ? undefined
      : ofKind.find((item) => item.mcc.some((one) => covers(one, mcc))))
  )?.key;
}

/** the owner's rules first, then a category they named themselves, then what the package knows */
export function guessCategory(
  guess: Guess,
  categories: readonly Category[],
  rules: readonly Rule[],
): Category | undefined {
  const open = categories.filter((item) => item.kind === guess.kind && !item.archived);
  const usable = rules.filter((rule) => open.some((item) => item.id === rule.categoryId));
  const ruled = ruleFor(usable, guess.merchant);
  const byRule = ruled && open.find((item) => item.id === ruled.categoryId);
  if (byRule) return byRule;
  const said = wordsIn(`${guess.merchant} ${guess.words ?? ""}`);
  const own = open.find((item) => {
    const [first, ...rest] = wordsIn(item.name ?? "");
    return first !== undefined && rest.length === 0 && hasStem(said, first.slice(0, 5));
  });
  if (own) return own;
  const key = builtinKey(guess);
  return key === undefined ? undefined : open.find((item) => item.builtin === key);
}

const namesOf = (item: Category): string[] => {
  const builtin = builtinOf(item.builtin);
  const own = [nameOf(item, "ru"), nameOf(item, "en")];
  return [...own, ...(builtin ? [builtin.key] : [])].map(plain);
};

/** a category the owner or the model named: by id, by the package's key or by name in either language */
export function findCategory(
  categories: readonly Category[],
  named: string,
  kind?: CategoryKind,
): Category | undefined {
  const ofKind = categories.filter((item) => kind === undefined || item.kind === kind);
  const wanted = plain(named);
  const exact =
    ofKind.find((item) => item.id === named) ??
    ofKind.find((item) => namesOf(item).includes(wanted));
  if (exact) return exact;
  const close = ofKind.filter((item) => namesOf(item).some((name) => name.startsWith(wanted)));
  return wanted.length >= 3 && close.length === 1 ? close[0] : undefined;
}
