import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { keysOf, type Moving, statesOf } from "../../domain/dedupe.ts";
import type { Account, Operation } from "../../domain/model.ts";
import { guessCategory } from "../../domain/rules.ts";
import { readStatement } from "../../domain/statement/read.ts";
import type { ImportView, Preview, PreviewRow } from "../../shared/contract.ts";
import { FinanceError } from "../../domain/errors.ts";
import type { ApplyImportInput, PreviewBody } from "../../shared/input.ts";
import type { KeptRow } from "../db.ts";
import type { Services } from "../services.ts";
import type { Import } from "../stores/import-store.ts";
import type { OperationFields } from "../stores/operation-store.ts";
import { accountNamed, type Book, openBook } from "./book.ts";

const LISTED = 10;

const movingOf = (row: Omit<KeptRow, "key">): Moving => ({
  date: row.date,
  time: row.time,
  change: row.kind === "income" ? row.amount : -row.amount,
  description: row.description,
});

/** what the account already holds over the days of the file */
async function heldOver(
  services: Services,
  userId: string,
  accountId: string,
  rows: readonly KeptRow[],
): Promise<Operation[]> {
  const days = rows.map((row) => row.date).toSorted();
  const [from] = days;
  return services.operations.list(userId, { accountId, from, to: days.at(-1) });
}

async function looked(
  services: Services,
  userId: string,
  account: Account,
  rows: readonly KeptRow[],
  book: Book,
): Promise<PreviewRow[]> {
  const ours = rows.filter((row) => row.ours);
  const existing = ours.length > 0 ? await heldOver(services, userId, account.id, ours) : [];
  const states = statesOf(ours.map(movingOf), existing, account.id);
  const stateOf = new Map(ours.map((row, index) => [row, states[index] ?? "new"]));
  return rows.map((row, index) => ({
    index,
    date: row.date,
    time: row.time,
    kind: row.kind,
    amount: row.amount,
    currency: row.currency,
    description: row.description,
    categoryId:
      guessCategory(
        { kind: row.kind, merchant: row.description, bank: row.bank, mcc: row.mcc },
        book.categories,
        book.rules,
      )?.id ?? null,
    state: stateOf.get(row) ?? "foreign",
    moved: row.moved,
  }));
}

/** reads a file and shows what it would add; nothing reaches the journal */
export async function previewImport(
  services: Services,
  who: OwnerContext,
  body: PreviewBody,
): Promise<Preview> {
  const book = await openBook(services, who.userId);
  const account = accountNamed(book, body.accountId);
  const bytes = new Uint8Array(Buffer.from(body.data, "base64"));
  const read = readStatement(bytes, body.fileName, {
    currency: account.currency,
    mapping: body.mapping,
    unsigned: body.unsigned,
  });
  if (read.status === "columns") return read;
  if (read.rows.length === 0) throw new FinanceError("FINANCE_NOTHING_TO_IMPORT");
  const keys = keysOf(read.rows.map(movingOf));
  const rows = read.rows.map((row, index): KeptRow => ({ ...row, key: keys[index] ?? "" }));
  const importId = await services.imports.keep(who.userId, account.id, body.fileName, rows);
  return {
    status: "rows",
    importId,
    currency: account.currency,
    rows: await looked(services, who.userId, account, rows, book),
    skipped: read.skipped,
    unsigned: read.unsigned,
  };
}

export async function mustImport(
  services: Services,
  userId: string,
  id: string,
  status: Import["status"],
): Promise<Import> {
  const found = await services.imports.get(userId, id);
  if (!found || found.status !== status) {
    throw new FinanceError("FINANCE_IMPORT_GONE", "read the file again on the screen");
  }
  return found;
}

/** the operations a "yes" to a preview would write */
export async function planImport(
  services: Services,
  who: OwnerContext,
  input: ApplyImportInput,
): Promise<{ kept: Import; many: OperationFields[] }> {
  const kept = await mustImport(services, who.userId, input.importId, "preview");
  const book = await openBook(services, who.userId);
  const account = accountNamed(book, kept.accountId);
  const rows = await looked(services, who.userId, account, kept.rows, book);
  const wanted = input.include && new Set(input.include);
  const many = rows
    .filter(
      (row) => row.state !== "foreign" && (wanted ? wanted.has(row.index) : row.state === "new"),
    )
    .map((row): OperationFields => {
      const chosen = input.categories?.[String(row.index)];
      const categoryId = chosen === undefined ? row.categoryId : chosen;
      const fits = book.categories.some((c) => c.id === categoryId && c.kind === row.kind);
      return {
        kind: row.kind,
        date: row.date,
        time: row.time,
        accountId: account.id,
        amount: row.amount,
        toAccountId: null,
        toAmount: null,
        categoryId: fits ? categoryId : null,
        merchant: row.description,
        note: "",
        source: "import",
        receiptKey: null,
        importId: kept.id,
        importKey: kept.rows[row.index]?.key ?? null,
      };
    });
  if (many.length === 0) throw new FinanceError("FINANCE_NOTHING_TO_IMPORT");
  return { kept, many };
}

export async function applyImport(
  services: Services,
  who: OwnerContext,
  input: ApplyImportInput,
): Promise<{ importId: string; added: number }> {
  const { kept, many } = await planImport(services, who, input);
  await services.atomic(async (stores) => {
    // the first yes moves the preview on, a second one finds nothing to move
    const moved = await stores.imports.move(who.userId, kept.id, "preview", "applied", many.length);
    if (!moved) throw new FinanceError("FINANCE_IMPORT_GONE", "it has been added already");
    await stores.operations.insertMany(who.userId, many);
  });
  return { importId: kept.id, added: many.length };
}

/** takes the operations of a file out again; `preview` lets the same file be added anew */
export async function dropImport(
  services: Services,
  userId: string,
  id: string,
  to: "preview" | "reverted",
): Promise<number> {
  return services.atomic(async (stores) => {
    const moved = await stores.imports.move(userId, id, "applied", to, 0);
    return moved ? stores.operations.removeImported(userId, id) : 0;
  });
}

export async function importList(services: Services, who: OwnerContext): Promise<ImportView[]> {
  const [done, accounts] = await Promise.all([
    services.imports.done(who.userId, LISTED),
    services.accounts.list(who.userId),
  ]);
  return done.flatMap((item) =>
    item.status === "preview"
      ? []
      : [
          {
            id: item.id,
            fileName: item.fileName,
            accountName: accounts.find((account) => account.id === item.accountId)?.name ?? "",
            added: item.added,
            status: item.status,
            day: item.appliedAt ? todayIn(who.timeZone, item.appliedAt) : "",
          },
        ],
  );
}
