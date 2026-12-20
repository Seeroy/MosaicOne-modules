import type { Currency } from "../../shared/currencies.ts";
import { accountFor } from "../accounts.ts";
import type { Account } from "../model.ts";
import { hasStem, wordsIn } from "../text.ts";
import { sumIn } from "./amount.ts";
import { dayIn } from "./day.ts";

export interface MoneyPhrase {
  kind: "expense" | "income";
  decimal: string;
  currency: Currency | null;
  date: string;
  accountId: string | null;
  merchant: string;
}

export interface TransferPhrase {
  kind: "transfer";
  decimal: string;
  currency: Currency | null;
  date: string;
  fromId: string;
  toId: string;
}

export type Phrase = MoneyPhrase | TransferPhrase;

const MAX_WORDS = 10;

const INCOME_STEMS = [
  "зарплат",
  "получил",
  "пришл",
  "пришел",
  "доход",
  "возврат",
  "вернул",
  "кэшбэк",
  "кешбэк",
  "кешбек",
  "стипенди",
  "подработ",
  "salary",
  "income",
  "refund",
  "cashback",
  "received",
];
// whole words: a stem would catch "премиум" and "авансовый"
const INCOME_WORDS = ["аванс", "премия", "премию"];
const TRANSFER =
  /(?<![\p{L}])(перев[её]л[аи]?|перевод|перевести|переведи|перекинул[аи]?|transfer(red)?)(?![\p{L}])/iu;
const WITHDRAWAL = /(?<![\p{L}])(снял[аи]?|снятие|withdrew)(?![\p{L}])/iu;
// words that say only that cash was taken, so "снял квартиру" stays an expense
const CASH_ONLY =
  /^(?:снял[аи]?|снятие|withdrew|с|со|из|в|from|at|an|the|нал|налич\p{L}*|cash|ден[ье]г\p{L}*|money|карт\p{L}*|card|банкомат\p{L}*|atm)$/u;
const BETWEEN = /(?<![\p{L}])(?:с|со|из|from)\s+(.+?)\s+(?:на|в|to)\s+(.+)$/iu;
const BACKWARDS = /(?<![\p{L}])(?:на|в|to)\s+(.+?)\s+(?:с|со|из|from)\s+(.+)$/iu;
const FILLER =
  /^(?:(?:потратил[аи]?|потрачено|купил[аи]?|заплатил[аи]?|оплатил[аи]?|расход|доход|получил[аи]?|spent|paid|bought|за|на|в|for|on)(?![\p{L}])\s*)+/iu;
// a count or a price of one piece: the total is not what is written
const COUNTED =
  /(?<![\p{L}])(?:два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|пара|пару|несколько|каждый|каждая|two|three|four|five|each|по(?=\s+\d))(?![\p{L}])/iu;
const BY_ACCOUNT =
  /(?<![\p{L}])(?:(?:с|со|из|на|по|from|by|in)\s+)?(наличными|наличкой|налом|наличка|картой|cash)(?![\p{L}])/iu;
const FROM_ACCOUNT = /(?<![\p{L}])(?:с|со|из|на|по|from)\s+(\p{L}+(?:\s+\p{L}+)?)\s*$/iu;

const tidy = (text: string): string =>
  text
    .replace(/\s+/g, " ")
    .replace(/^[\s,.;:!—–-]+|[\s,.;:!—–-]+$/g, "")
    .trim();

const cut = (text: string, from: number, to: number): string =>
  `${text.slice(0, from)} ${text.slice(to)}`;

const isIncome = (text: string): boolean => {
  const words = wordsIn(text);
  return (
    words.some((word) => INCOME_WORDS.includes(word)) ||
    INCOME_STEMS.some((stem) => hasStem(words, stem))
  );
};

function transferOf(
  text: string,
  accounts: readonly Account[],
): { fromId: string; toId: string } | null {
  const ahead = BETWEEN.exec(text);
  const behind = ahead ? null : BACKWARDS.exec(text);
  const from = ahead?.[1] ?? behind?.[2];
  const to = ahead?.[2] ?? behind?.[1];
  const source = from ? accountFor(accounts, from) : undefined;
  const target = to ? accountFor(accounts, to) : undefined;
  return source && target && source.id !== target.id
    ? { fromId: source.id, toId: target.id }
    : null;
}

/** cash taken out of a machine moves from a card to cash, both of the same currency */
function withdrawalOf(accounts: readonly Account[]): { fromId: string; toId: string } | null {
  const cash = accountFor(accounts, "наличные");
  const card = accountFor(
    accounts.filter((item) => item.currency === cash?.currency),
    "карта",
  );
  return cash && card ? { fromId: card.id, toId: cash.id } : null;
}

/** the account a phrase names, and the phrase without it */
function accountIn(
  text: string,
  accounts: readonly Account[],
): { accountId: string | null; rest: string } {
  const instrument = BY_ACCOUNT.exec(text);
  const trailing = instrument ? null : FROM_ACCOUNT.exec(text);
  const found = instrument ?? trailing;
  const word = found?.[1];
  const account = word ? accountFor(accounts, word) : undefined;
  if (!found || !account) return { accountId: null, rest: text };
  return { accountId: account.id, rest: cut(text, found.index, found.index + found[0].length) };
}

/** a short phrase about money read by rules alone; null when they are not sure */
export function parsePhrase(
  text: string,
  { today, accounts: all }: { today: string; accounts: readonly Account[] },
): Phrase | null {
  const accounts = all.filter((item) => !item.archived);
  const whole = text.trim();
  if (whole.endsWith("?") || /^(сколько|покажи|how|show)(?![\p{L}])/iu.test(whole)) return null;
  if (COUNTED.test(whole)) return null;
  const day = dayIn(whole, today);
  const sum = sumIn(day.rest);
  if (!sum || day.date > today) return null;
  const rest = tidy(cut(day.rest, sum.from, sum.to));
  if (wordsIn(rest).length > MAX_WORDS) return null;
  const base = { decimal: sum.decimal, currency: sum.currency, date: day.date };
  const withdrawal = WITHDRAWAL.test(rest);
  if (TRANSFER.test(rest) || withdrawal) {
    const onlyCash = wordsIn(rest).every((word) => CASH_ONLY.test(word));
    const between =
      transferOf(rest, accounts) ?? (withdrawal && onlyCash ? withdrawalOf(accounts) : null);
    const source = accounts.find((item) => item.id === between?.fromId);
    // the sum leaves the first account, so it has to be in its currency
    if (!between || (sum.currency && sum.currency !== source?.currency)) return null;
    return { ...base, kind: "transfer", ...between };
  }
  const income = sum.sign === "+" || (sum.sign === null && isIncome(rest));
  const { accountId, rest: named } = accountIn(rest, accounts);
  const merchant = tidy(tidy(named).replace(FILLER, ""));
  return { ...base, kind: income ? "income" : "expense", accountId, merchant };
}
