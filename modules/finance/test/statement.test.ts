import { describe, expect, test } from "bun:test";
import { strToU8, zipSync } from "fflate";
import { keysOf, statesOf } from "../src/domain/dedupe.ts";
import { readCsv } from "../src/domain/statement/csv.ts";
import { readStatement } from "../src/domain/statement/read.ts";
import { minorOfMachine } from "../src/domain/statement/values.ts";

// invented statements in the column layouts Russian banks export
const TBANK = [
  '"Дата операции";"Дата платежа";"Номер карты";"Статус";"Сумма операции";"Валюта операции";"Сумма платежа";"Валюта платежа";"Категория";"MCC";"Описание"',
  '"02.12.2026 18:45:10";"03.12.2026";"*0000";"OK";"-349,90";"RUB";"-349,90";"RUB";"Супермаркеты";"5411";"Acme Market"',
  '"02.12.2026 12:00:00";"02.12.2026";"*0000";"OK";"-12,00";"USD";"-960,00";"RUB";"Сервисы";"";"Acme ""Cloud"""',
  '"01.12.2026 09:00:00";"01.12.2026";"*0000";"FAILED";"-100,00";"RUB";"-100,00";"RUB";"";"";"Declined"',
  '"01.12.2026 08:00:00";"01.12.2026";"*0000";"OK";"90 000,00";"RUB";"90 000,00";"RUB";"Пополнения";"";"Перевод между счетами"',
].join("\r\n");

/** windows-1251 of the letters a statement uses */
function cp1251(text: string): Uint8Array {
  return Uint8Array.from(text, (char) => {
    const code = char.codePointAt(0) ?? 0;
    if (code < 128) return code;
    if (code >= 0x410 && code <= 0x44f) return code - 0x410 + 0xc0;
    if (code === 0x401) return 0xa8;
    if (code === 0x451) return 0xb8;
    return 0x3f;
  });
}

const rows = (bytes: Uint8Array, name = "operations.csv") => {
  const read = readStatement(bytes, name, { currency: "RUB" });
  if (read.status !== "rows") throw new Error("no rows");
  return read;
};

const column = (index: number) => String.fromCharCode(65 + index);

const cell = (value: string | number, ref: string) =>
  typeof value === "number"
    ? `<c r="${ref}"><v>${value}</v></c>`
    : `<c r="${ref}" t="inlineStr"><is><t>${value}</t></is></c>`;
function xlsx(table: ReadonlyArray<ReadonlyArray<string | number>>): Uint8Array {
  const sheet = table
    .map(
      (row, y) =>
        `<row r="${y + 1}">${row.map((value, x) => cell(value, `${column(x)}${y + 1}`)).join("")}</row>`,
    )
    .join("");
  return zipSync({
    "xl/worksheets/sheet1.xml": strToU8(`<worksheet><sheetData>${sheet}</sheetData></worksheet>`),
  });
}

describe("a CSV statement", () => {
  test("in windows-1251 with the payment sum, failed lines left out", () => {
    const read = rows(cp1251(TBANK));
    expect(read.skipped).toEqual({ failed: 1, unreadable: 0 });
    expect(read.unsigned).toBe(false);
    expect(read.rows.map((row) => [row.date, row.kind, row.amount, row.description])).toEqual([
      ["2026-12-02", "expense", 34_990, "Acme Market"],
      ["2026-12-02", "expense", 96_000, 'Acme "Cloud"'],
      ["2026-12-01", "income", 9_000_000, "Перевод между счетами"],
    ]);
    expect(read.rows[0]).toMatchObject({ time: "18:45", bank: "Супермаркеты", mcc: 5411 });
    expect(read.rows[2]?.moved).toBe(true);
  });

  test("with the type of the operation instead of a sign", () => {
    const read = rows(
      new TextEncoder().encode(
        "operationDate,merchant,amount,currency,type\n2026-12-01,Acme Cafe,250.00,RUR,Списание\n2026-12-01,Acme Pay,1000.00,RUR,Пополнение\n2026-12-01,Acme Intl,5.00,USD,Списание\n",
      ),
    );
    expect(read.rows.map((row) => [row.kind, row.amount, row.ours])).toEqual([
      ["expense", 25_000, true],
      ["income", 100_000, true],
      ["expense", 500, false],
    ]);
  });

  test("a sum in the currency of the account is not marked by that of the operation", () => {
    const read = rows(
      new TextEncoder().encode(
        "Дата операции;Валюта операции;Сумма операции в валюте счета;Описание\n01.12.2026;USD;-960,00;Acme Cloud\n",
      ),
    );
    expect(read.rows[0]).toMatchObject({ amount: 96_000, currency: "RUB", ours: true });
  });

  test("with debit and credit apart, under lines about the account", () => {
    const read = rows(
      new TextEncoder().encode(
        "Выписка по счету\nДата;Описание;Расход;Приход\n01.12.2026;Аренда;45 000,00;\n02.12.2026;Возврат;;150,5\nИтого;;45000;150,5\n",
      ),
    );
    expect(read.rows.map((row) => [row.kind, row.amount])).toEqual([
      ["expense", 4_500_000],
      ["income", 15_050],
    ]);
    expect(read.skipped.unreadable).toBe(1);
  });

  test("unsigned sums are told by the owner", () => {
    const bytes = new TextEncoder().encode("Дата;Сумма\n01.12.2026;100\n");
    expect(rows(bytes).unsigned).toBe(true);
    expect(rows(bytes).rows[0]?.kind).toBe("expense");
    const read = readStatement(bytes, "a.csv", { currency: "RUB", unsigned: "income" });
    expect(read.status === "rows" && read.rows[0]?.kind).toBe("income");
  });

  test("with unknown headers asks for the columns and then reads by them", () => {
    const bytes = new TextEncoder().encode("когда;что;почём\n01.12.2026;Acme;-100\n");
    const asked = readStatement(bytes, "a.csv", { currency: "RUB" });
    expect(asked.status).toBe("columns");
    const read = readStatement(bytes, "a.csv", {
      currency: "RUB",
      mapping: { headerRow: 0, date: 0, description: 1, amount: 2 },
    });
    expect(read.status === "rows" && read.rows[0]).toMatchObject({ amount: 10_000 });
  });

  test("the columns the owner points at win over the headings", () => {
    const bytes = new TextEncoder().encode(
      "Дата;Сумма;Ушло;Статус\n01.12.2026;7;45;FAILED\n02.12.2026;7;50;OK\n",
    );
    const read = readStatement(bytes, "a.csv", {
      currency: "RUB",
      mapping: { headerRow: 0, date: 0, debit: 2 },
    });
    expect(read.status === "rows" && read.rows.map((row) => [row.kind, row.amount])).toEqual([
      ["expense", 5_000],
    ]);
  });

  test("quoted marks and line breaks stay inside a cell", () => {
    expect(readCsv('a;"b;\nc";d\n').map((row) => row.map((item) => item.text))).toEqual([
      ["a", "b;\nc", "d"],
    ]);
  });

  test("binary files are refused", () => {
    expect(() =>
      readStatement(new Uint8Array([0xd0, 0xcf, 0, 0]), "a.xls", { currency: "RUB" }),
    ).toThrow("FINANCE_FILE_UNREADABLE");
    expect(() => readStatement(new Uint8Array(), "a.csv", { currency: "RUB" })).toThrow();
  });
});

describe("an XLSX statement", () => {
  test("with serial dates and numbers as the sheet stores them", () => {
    const read = rows(
      xlsx([
        ["Дата операции", "Описание", "Сумма операции"],
        [46_358.5, "Acme Market", -100.49999999999999],
        ["05.12.2026", "Acme", "+1 000,00"],
      ]),
      "a.xlsx",
    );
    expect(read.rows[0]).toMatchObject({ date: "2026-12-02", time: "12:00", amount: 10_050 });
    expect(read.rows[1]).toMatchObject({ kind: "income", amount: 100_000 });
  });

  test("machine numbers round to a minor unit", () => {
    expect(minorOfMachine("1.2345E3", "RUB")).toBe(123_450);
    expect(minorOfMachine("-0.005", "RUB")).toBe(-1);
    expect(minorOfMachine("abc", "RUB")).toBeNull();
  });

  test("a broken archive is unreadable", () => {
    const bytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3]);
    expect(() => readStatement(bytes, "a.xlsx", { currency: "RUB" })).toThrow("FINANCE_FILE");
  });
});

describe("what is already in the journal", () => {
  const line = { date: "2026-12-01", time: null, change: -100, description: "Acme" };

  test("equal lines of one file are numbered", () => {
    expect(new Set(keysOf([line, line])).size).toBe(2);
  });

  test("one operation answers one line", () => {
    const typed = {
      id: "1",
      kind: "expense" as const,
      date: "2026-12-01",
      time: null,
      accountId: "a",
      amount: 100,
      toAccountId: null,
      toAmount: null,
      categoryId: null,
      merchant: "",
      note: "",
      source: "manual" as const,
      receiptKey: null,
      importId: null,
      importKey: null,
    };
    expect(statesOf([line, line], [typed], "a")).toEqual(["likely", "new"]);
    const [, second = ""] = keysOf([line, line]);
    expect(statesOf([line, line], [{ ...typed, importKey: second }], "a")).toEqual(["new", "same"]);
  });
});
