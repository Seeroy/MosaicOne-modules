import { FinanceError } from "../errors.ts";
import { MAX_CELLS, MAX_ROWS } from "../../shared/limits.ts";
import { type Table, textCell } from "./table.ts";

const SEPARATORS = [";", "\t", ","] as const;
const SNIFFED_LINES = 15;

/** the mark that cuts the most lines into the same number of parts */
function separatorOf(text: string): string {
  const lines = text.split(/\r?\n/, SNIFFED_LINES).map((line) => line.replace(/"[^"]*"/g, ""));
  const weight = (separator: string): number => {
    const counts = lines.map((line) => line.split(separator).length - 1).filter((n) => n > 0);
    const common = Math.max(0, ...counts.map((n) => counts.filter((other) => other === n).length));
    return common * 1000 + counts.reduce((sum, n) => sum + n, 0);
  };
  return SEPARATORS.toSorted((a, b) => weight(b) - weight(a))[0] ?? ";";
}

export function readCsv(text: string): Table {
  const source = text.replace(/^\ufeff/, "");
  const separator = separatorOf(source);
  const rows: Table = [];
  let row: Table[number] = [];
  let field = "";
  let quoted = false;
  let cells = 0;
  const endField = (): void => {
    row.push(textCell(field.trim()));
    field = "";
    cells += 1;
  };
  const endRow = (): void => {
    endField();
    if (row.some((cell) => cell.text !== "")) rows.push(row);
    row = [];
    if (rows.length > MAX_ROWS || cells > MAX_CELLS) {
      throw new FinanceError("FINANCE_FILE_TOO_LARGE", "too many lines");
    }
  };
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char !== '"') field += char;
      else if (source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else quoted = false;
    } else if (char === '"' && field.trim() === "") {
      quoted = true;
      field = "";
    } else if (char === separator) endField();
    else if (char === "\n") endRow();
    else if (char !== "\r") field += char;
  }
  if (field !== "" || row.length > 0) endRow();
  return rows;
}
