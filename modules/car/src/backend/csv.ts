import type { EntryView } from "../shared/contract.ts";

const COLUMNS = [
  "date",
  "type",
  "odometer",
  "cost",
  "liters",
  "title",
  "place",
  "category",
  "note",
] as const;

// a cell that starts like a formula would be run by a spreadsheet
const cell = (value: unknown): string => {
  const text = value === null || value === undefined ? "" : String(value);
  const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[";\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

export const toCsv = (entries: readonly EntryView[]): string =>
  `\uFEFF${[
    COLUMNS.join(";"),
    ...entries.map((entry) => COLUMNS.map((column) => cell(entry[column])).join(";")),
  ].join("\r\n")}\r\n`;
