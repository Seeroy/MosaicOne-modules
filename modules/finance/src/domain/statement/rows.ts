import type { Currency } from "../../shared/currencies.ts";
import { MAX_MERCHANT } from "../../shared/limits.ts";
import { plain } from "../text.ts";
import type { Columns } from "./columns.ts";
import type { Table } from "./table.ts";
import { readCurrency, readSum, readWhen } from "./values.ts";

export interface StatementRow {
  date: string;
  time: string | null;
  kind: "expense" | "income";
  amount: number;
  currency: Currency;
  /** false for a line in another currency than the account's */
  ours: boolean;
  description: string;
  bank?: string | undefined;
  mcc?: number | undefined;
  moved: boolean;
}

export interface Rows {
  rows: StatementRow[];
  skipped: { failed: number; unreadable: number };
  /** no sum told its direction */
  unsigned: boolean;
}

const FAILED = /^(failed|declined|отклонен|отменен|отмена|ошибка|не выполнен|rejected|canceled)/;
const OUT = /^(списание|расход|debit|покупка|снятие|expense)/;
const IN = /^(пополнение|зачисление|приход|поступление|credit|income)/;
const MOVED = /(перевод|между своими|между счетами|transfer|пополнение (счета|вклада|накоп))/;

interface Read {
  date: string;
  time: string | null;
  /** signed where the file told the direction */
  amount: number;
  told: "expense" | "income" | null;
  currency: Currency;
  ours: boolean;
  description: string;
  bank?: string | undefined;
  mcc?: number | undefined;
}

type Line = Read | "failed" | "unreadable";

function sumOf(
  row: Table[number],
  columns: Columns,
  currency: Currency,
): Pick<Read, "amount" | "told"> | null {
  if (columns.amount === undefined) {
    const out = columns.debit === undefined ? null : readSum(row[columns.debit], currency);
    const into = columns.credit === undefined ? null : readSum(row[columns.credit], currency);
    if (out && out.minor !== 0) return { amount: Math.abs(out.minor), told: "expense" };
    if (into && into.minor !== 0) return { amount: Math.abs(into.minor), told: "income" };
    return null;
  }
  const sum = readSum(row[columns.amount], currency);
  if (!sum || sum.minor === 0) return null;
  const type = columns.type === undefined ? "" : plain(row[columns.type]?.text ?? "");
  const typed = OUT.test(type) ? "expense" : IN.test(type) ? "income" : null;
  const signed = sum.minor < 0 ? "expense" : sum.signed ? "income" : null;
  return { amount: Math.abs(sum.minor), told: signed ?? typed };
}

function lineOf(row: Table[number], columns: Columns, account: Currency): Line {
  const cell = (index: number | undefined): string =>
    index === undefined ? "" : (row[index]?.text.trim() ?? "");
  if (FAILED.test(plain(cell(columns.status)))) return "failed";
  const when = readWhen(row[columns.date]);
  const named = cell(columns.currency);
  const currency = named === "" ? account : readCurrency(named);
  const sum = sumOf(row, columns, currency ?? account);
  if (!when || !sum) return "unreadable";
  const bank = cell(columns.category);
  const mcc = Number(cell(columns.mcc));
  return {
    ...when,
    ...sum,
    currency: currency ?? account,
    ours: currency === account,
    description: (cell(columns.description) || bank).slice(0, MAX_MERCHANT),
    ...(bank !== "" && { bank }),
    ...(Number.isInteger(mcc) && mcc > 0 && { mcc }),
  };
}

/** the operations under the header, oldest or newest first as the file has them */
export function rowsOf(
  table: Table,
  columns: Columns,
  account: Currency,
  unsigned: "expense" | "income",
): Rows {
  const lines = table.slice(columns.headerRow + 1).map((row) => lineOf(row, columns, account));
  const read = lines.filter((line) => typeof line !== "string");
  // a file where nothing is signed or typed has to be told what its plain sums are
  const silent = read.every((line) => line.told === null);
  const plainKind = silent ? unsigned : "income";
  return {
    rows: read.map(({ told, ...line }) => ({
      ...line,
      kind: told ?? plainKind,
      moved: MOVED.test(plain(`${line.description} ${line.bank ?? ""}`)),
    })),
    skipped: {
      failed: lines.filter((line) => line === "failed").length,
      unreadable: lines.filter((line) => line === "unreadable").length,
    },
    unsigned: silent && read.length > 0,
  };
}
