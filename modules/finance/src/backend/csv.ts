import type { OperationView } from "../shared/contract.ts";
import { decimalOfMinor } from "../shared/money.ts";

const HEADER = "date,time,kind,amount,currency,account,to_account,to_amount,category,merchant,note";

// a cell that begins like a formula would run in a spreadsheet
const cell = (value: string | null): string => {
  const text = value ?? "";
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

export function toCsv(operations: readonly OperationView[]): string {
  const lines = operations
    .toReversed()
    .map((item) =>
      [
        item.date,
        item.time,
        item.kind,
        decimalOfMinor(item.amount, item.currency),
        item.currency,
        item.accountName,
        item.toAccountName,
        item.toAmount === null || item.toCurrency === null
          ? null
          : decimalOfMinor(item.toAmount, item.toCurrency),
        item.categoryName,
        item.merchant,
        item.note,
      ]
        .map(cell)
        .join(","),
    );
  return `${[HEADER, ...lines].join("\n")}\n`;
}
