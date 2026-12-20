import { XMLParser } from "fast-xml-parser";
import { unzipSync } from "fflate";
import { z } from "zod";
import { FinanceError } from "../errors.ts";
import { MAX_CELLS, MAX_COLUMNS, MAX_ROWS, MAX_UNPACKED_BYTES } from "../../shared/limits.ts";
import { type Cell, type Table, textCell } from "./table.ts";

// only the text and the sheets are unpacked: styles, pictures and macros are never read
const WANTED = /^xl\/(sharedStrings\.xml|worksheets\/[^/]+\.xml)$/;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseTagValue: false,
  parseAttributeValue: false,
  isArray: (name) => ["si", "r", "row", "c"].includes(name),
});

const Text = z.union([z.string(), z.object({ "#text": z.string().default("") })]);
const Run = z.object({ t: Text.optional() });
const Rich = z.object({ t: Text.optional(), r: z.array(Run).optional() });
const Shared = z.object({ sst: z.object({ si: z.array(Rich.or(z.literal(""))).optional() }) });
const CellNode = z.object({
  "@_r": z.string().optional(),
  "@_t": z.string().optional(),
  v: Text.optional(),
  is: Rich.optional(),
});
const Sheet = z.object({
  worksheet: z.object({
    sheetData: z
      .object({
        row: z.array(z.object({ c: z.array(CellNode).optional() }).or(z.literal(""))).optional(),
      })
      .or(z.literal("")),
  }),
});

const plainText = (node: z.output<typeof Text> | undefined): string =>
  typeof node === "string" ? node : (node?.["#text"] ?? "");

const richText = (node: z.output<typeof Rich> | undefined): string =>
  node === undefined
    ? ""
    : node.r
      ? node.r.map((run) => plainText(run.t)).join("")
      : plainText(node.t);

function unpack(bytes: Uint8Array): Record<string, Uint8Array> {
  let unpacked = 0;
  let tooLarge = false;
  try {
    const files = unzipSync(bytes, {
      filter: (file) => {
        if (tooLarge || !WANTED.test(file.name)) return false;
        // a stored entry is copied at its packed size, whatever it declares
        unpacked += Math.max(file.size, file.originalSize);
        tooLarge = unpacked > MAX_UNPACKED_BYTES;
        return !tooLarge;
      },
    });
    if (tooLarge) throw new FinanceError("FINANCE_FILE_TOO_LARGE", "unpacks to too much");
    return files;
  } catch (error: unknown) {
    if (error instanceof FinanceError) throw error;
    throw new FinanceError("FINANCE_FILE_UNREADABLE", "broken archive");
  }
}

function parsed<Schema extends z.ZodType>(bytes: Uint8Array, schema: Schema): z.output<Schema> {
  const text = new TextDecoder().decode(bytes);
  // a workbook has no document type, one would only bring entities to expand
  if (text.includes("<!DOCTYPE")) throw new FinanceError("FINANCE_FILE_UNREADABLE", "doctype");
  const result = schema.safeParse(parser.parse(text));
  if (!result.success) throw new FinanceError("FINANCE_FILE_UNREADABLE", "not a worksheet");
  return result.data;
}

/** `AB12` to a zero-based column */
function columnOf(reference: string | undefined, fallback: number): number {
  const letters = /^[A-Z]{1,3}/.exec(reference ?? "")?.[0];
  if (!letters) return fallback;
  let column = 0;
  for (const letter of letters) column = column * 26 + letter.charCodeAt(0) - 64;
  return column - 1;
}

function cellOf(node: z.output<typeof CellNode>, shared: readonly string[]): Cell {
  const type = node["@_t"];
  const value = plainText(node.v);
  if (type === "inlineStr") return textCell(richText(node.is).trim());
  if (type === "s") return textCell((shared[Number(value)] ?? "").trim());
  return { text: value.trim(), numeric: (type === undefined || type === "n") && value !== "" };
}

function readSheet(bytes: Uint8Array, shared: readonly string[]): Table {
  const data = parsed(bytes, Sheet).worksheet.sheetData;
  const rows = data === "" ? [] : (data.row ?? []);
  if (rows.length > MAX_ROWS) throw new FinanceError("FINANCE_FILE_TOO_LARGE", "too many rows");
  let cells = 0;
  const table: Table = [];
  for (const row of rows) {
    const line: Table[number] = [];
    for (const node of row === "" ? [] : (row.c ?? [])) {
      const column = columnOf(node["@_r"], line.length);
      cells += 1;
      if (column >= MAX_COLUMNS) continue;
      if (cells > MAX_CELLS) throw new FinanceError("FINANCE_FILE_TOO_LARGE", "too many cells");
      while (line.length < column) line.push(textCell(""));
      line[column] = cellOf(node, shared);
    }
    if (line.some((cell) => cell.text !== "")) table.push(line);
  }
  return table;
}

/** the sheet of a workbook with the most lines, which is where a statement keeps its operations */
export function readXlsx(bytes: Uint8Array): Table {
  const files = unpack(bytes);
  const strings = files["xl/sharedStrings.xml"];
  const shared = strings
    ? (parsed(strings, Shared).sst.si ?? []).map((item) => richText(item === "" ? undefined : item))
    : [];
  const sheets = Object.entries(files)
    .filter(([name]) => name.startsWith("xl/worksheets/"))
    .map(([, sheet]) => readSheet(sheet, shared));
  const longest = sheets.toSorted((a, b) => b.length - a.length)[0];
  if (!longest) throw new FinanceError("FINANCE_FILE_UNREADABLE", "no worksheet");
  return longest;
}
