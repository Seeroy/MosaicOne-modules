import type { Currency } from "../../shared/currencies.ts";
import { FinanceError } from "../errors.ts";
import type { ColumnMapping } from "../../shared/input.ts";
import { MAX_COLUMNS, MAX_FILE_BYTES } from "../../shared/limits.ts";
import { type Columns, columnsOf, findColumns } from "./columns.ts";
import { readCsv } from "./csv.ts";
import { textOf } from "./encoding.ts";
import { type Rows, rowsOf } from "./rows.ts";
import type { Table } from "./table.ts";
import { readXlsx } from "./xlsx.ts";

const ZIP = [0x50, 0x4b, 0x03, 0x04];
const SAMPLE_ROWS = 8;

export type Statement =
  | ({ status: "rows" } & Rows)
  | { status: "columns"; sample: string[][]; headerRow: number };

function tableOf(bytes: Uint8Array, fileName: string): Table {
  if (bytes.byteLength > MAX_FILE_BYTES) throw new FinanceError("FINANCE_FILE_TOO_LARGE");
  if (ZIP.every((byte, index) => bytes[index] === byte)) return readXlsx(bytes);
  // the old binary spreadsheet and PDF are not read
  if (/\.(xls|pdf)$/i.test(fileName) || bytes.subarray(0, 1024).includes(0)) {
    if (!(bytes[0] === 0xff && bytes[1] === 0xfe)) {
      throw new FinanceError("FINANCE_FILE_UNREADABLE", "only CSV and XLSX are read");
    }
  }
  return readCsv(textOf(bytes));
}

const sampleOf = (table: Table, headerRow: number): Statement => ({
  status: "columns",
  headerRow,
  sample: table
    .slice(Math.max(0, headerRow), Math.max(0, headerRow) + SAMPLE_ROWS)
    .map((row) => row.slice(0, MAX_COLUMNS).map((cell) => cell.text.slice(0, 80))),
});

/** what the header still names, such as a status, stays beside the owner's choice of the sums */
const chosenColumns = (table: Table, mapping: ColumnMapping): Columns => ({
  ...columnsOf(table[mapping.headerRow] ?? [], mapping.headerRow),
  amount: undefined,
  debit: undefined,
  credit: undefined,
  ...mapping,
});

/** the lines of a statement, or its first ones when the owner has to point at the columns */
export function readStatement(
  bytes: Uint8Array,
  fileName: string,
  options: {
    currency: Currency;
    mapping?: ColumnMapping | undefined;
    unsigned?: "expense" | "income" | undefined;
  },
): Statement {
  const table = tableOf(bytes, fileName);
  if (table.length === 0) throw new FinanceError("FINANCE_FILE_UNREADABLE", "the file is empty");
  const { mapping, currency } = options;
  const columns = mapping ? chosenColumns(table, mapping) : findColumns(table);
  if (!columns) return sampleOf(table, 0);
  const read = rowsOf(table, columns, currency, options.unsigned ?? "expense");
  return read.rows.length === 0 && read.skipped.unreadable > 0
    ? sampleOf(table, columns.headerRow)
    : { status: "rows", ...read };
}
