import { isDay, isTime } from "../shared/days.ts";
import { minorOfDecimal } from "../shared/money.ts";

export interface FiscalReceipt {
  /** `income` for money that came back to the owner */
  kind: "expense" | "income";
  /** kopecks */
  amount: number;
  date: string;
  time: string;
  /** the fiscal drive, the document number and its sign: one receipt has one such key */
  key: string;
}

// 1 a purchase, 2 its return, 3 money paid out to the buyer, 4 the return of that
const KINDS: Readonly<Record<string, FiscalReceipt["kind"]>> = {
  "1": "expense",
  "2": "income",
  "3": "income",
  "4": "expense",
};

const WHEN = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?$/;

/** The text of the QR code on a Russian fiscal receipt; it is read here and sent nowhere */
export function readFiscalQr(text: string): FiscalReceipt | null {
  const query = text.slice(text.indexOf("t="));
  const fields = new URLSearchParams(query.trim());
  const when = WHEN.exec(fields.get("t") ?? "");
  const amount = minorOfDecimal(fields.get("s") ?? "", "RUB");
  const [drive, document, sign] = ["fn", "i", "fp"].map((name) => fields.get(name) ?? "");
  const kind = KINDS[fields.get("n") ?? "1"];
  if (!when || amount === null || amount <= 0 || !kind) return null;
  if (![drive, document, sign].every((part) => /^\d{1,20}$/.test(part ?? ""))) return null;
  const date = `${when[1]}-${when[2]}-${when[3]}`;
  const time = `${when[4]}:${when[5]}`;
  if (!isDay(date) || !isTime(time)) return null;
  return { kind, amount, date, time, key: `${drive}:${document}:${sign}` };
}

/** whether a text holds the QR line of a receipt at all */
export const looksLikeFiscalQr = (text: string): boolean =>
  /(^|[?&\s])t=\d{8}T\d{4}/.test(text) && /(^|&)fn=\d/.test(text);
