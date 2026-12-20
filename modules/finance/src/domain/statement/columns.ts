import type { ColumnMapping } from "../../shared/input.ts";
import { plain } from "../text.ts";
import type { Table } from "./table.ts";

export interface Columns extends ColumnMapping {
  currency?: number | undefined;
  category?: number | undefined;
  mcc?: number | undefined;
  status?: number | undefined;
  type?: number | undefined;
}

// the names Russian banks head their columns with, the surest first
const NAMES = {
  date: [
    "дата операции",
    "дата совершения операции",
    "operationdate",
    "дата и время операции",
    "дата",
    "date",
    "дата платежа",
    "дата проведения",
    "дата транзакции",
    "transactiondate",
    "дата обработки",
    "дата списания",
  ],
  amount: [
    "сумма платежа",
    "сумма в валюте счета",
    "сумма операции в валюте счета",
    "сумма в рублях",
    "сумма в валюте карты",
    "сумма операции",
    "сумма",
    "amount",
  ],
  debit: ["расход", "списание", "сумма списания", "по дебету", "дебет", "debit"],
  credit: [
    "приход",
    "поступление",
    "зачисление",
    "сумма зачисления",
    "по кредиту",
    "кредит",
    "credit",
  ],
  description: [
    "описание операции",
    "описание",
    "merchant",
    "наименование операции",
    "назначение платежа",
    "description",
    "детали операции",
    "получатель",
    "комментарий",
    "comment",
  ],
  category: ["категория", "категория операции", "category"],
  mcc: ["mcc", "мсс", "mcc код", "mcc-код", "код mcc"],
  status: ["статус", "статус операции", "status"],
  type: ["тип операции", "вид операции", "тип", "type"],
} as const;

// which column names the currency of which sum
const CURRENCY_OF: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["сумма платежа", ["валюта платежа"]],
  ["сумма операции в валюте счета", ["валюта счета"]],
  ["сумма в валюте счета", ["валюта счета"]],
  ["сумма в валюте карты", ["валюта карты"]],
  ["сумма в рублях", []],
  ["сумма операции", ["валюта операции", "валюта"]],
  ["", ["валюта счета", "валюта", "currency"]],
];

const headOf = (text: string): string => plain(text).replace(/^["']|["':*]+$/g, "");

/** a heading equal to one of the names, else one that only begins with it */
function find(heads: readonly string[], names: readonly string[]): number | undefined {
  for (const name of names) {
    const exact = heads.indexOf(name);
    if (exact >= 0) return exact;
  }
  for (const name of names) {
    const begins = heads.findIndex((head) => new RegExp(`^${name}[ ,(]`).test(head));
    if (begins >= 0) return begins;
  }
  return undefined;
}

export function columnsOf(row: Table[number], headerRow: number): Columns | null {
  const heads = row.map((cell) => headOf(cell.text));
  const date = find(heads, NAMES.date);
  const amount = find(heads, NAMES.amount);
  const debit = find(heads, NAMES.debit);
  const credit = find(heads, NAMES.credit);
  if (date === undefined || (amount === undefined && (debit ?? credit) === undefined)) return null;
  const sum = amount === undefined ? "" : (heads[amount] ?? "");
  const [, currencies = []] = CURRENCY_OF.find(([name]) => sum.startsWith(name)) ?? [];
  return {
    headerRow,
    date,
    amount,
    // separate columns matter only where there is no one column of sums
    debit: amount === undefined ? debit : undefined,
    credit: amount === undefined ? credit : undefined,
    description: find(heads, NAMES.description),
    currency: find(heads, currencies),
    category: find(heads, NAMES.category),
    mcc: find(heads, NAMES.mcc),
    status: find(heads, NAMES.status),
    type: find(heads, NAMES.type),
  };
}

// a bank puts a few lines about the account above the table
const HEADER_WITHIN = 30;

export function findColumns(table: Table): Columns | null {
  for (let index = 0; index < Math.min(table.length, HEADER_WITHIN); index += 1) {
    const found = columnsOf(table[index] ?? [], index);
    if (found) return found;
  }
  return null;
}
