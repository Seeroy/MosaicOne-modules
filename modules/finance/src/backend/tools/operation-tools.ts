import { callLine, defineTool, type ToolDefinition, type ToolRunContext } from "@mosaic/sdk";
import type { z } from "zod";
import { nameOf } from "../../domain/categories.ts";
import { AddInput, ChangeInput, RemoveInput, TransferInput } from "../../shared/input.ts";
import { openBook } from "../actions/book.ts";
import { changeOperation, planChange, undoChange } from "../actions/change-operation.ts";
import { changed } from "../actions/changed.ts";
import {
  type Added,
  addOperation,
  addTransfer,
  mustOperation,
  planAdd,
  planTransfer,
  removeOperation,
  undoAdd,
} from "../actions/operations.ts";
import { operationView } from "../actions/views.ts";
import { warningsFor } from "../actions/warnings.ts";
import { operationLine } from "../present.ts";
import { operationRows, type Shown } from "../preview.ts";
import type { Services } from "../services.ts";
import type { OperationFields } from "../stores/operation-store.ts";
import { moneyText } from "../words.ts";
import { LABELS } from "./labels.ts";
import { AddedSnapshot, ChangedSnapshot } from "./snapshots.ts";
import { undoable } from "./undoable.ts";

export function operationTools(services: Services): ToolDefinition[] {
  /** the operation as it stands, with the budgets it pushes over their mark */
  const written = async (id: string, ctx: ToolRunContext) => {
    const operation = await mustOperation(services, ctx.userId, id);
    const book = await openBook(services, ctx.userId);
    const warnings =
      operation.kind === "expense" ? await warningsFor(services, ctx, operation) : [];
    return {
      ...operationLine(operationView(operation, book, ctx), ctx.locale),
      ...(warnings.length > 0 && { budgetWarnings: warnings }),
    };
  };

  const shownOf = async (
    fields: OperationFields,
    ctx: ToolRunContext,
    fallbackName: string,
  ): Promise<Shown> => {
    const book = await openBook(services, ctx.userId);
    const account = book.accounts.find((item) => item.id === fields.accountId);
    const target = book.accounts.find((item) => item.id === fields.toAccountId);
    const category = book.categories.find((item) => item.id === fields.categoryId);
    return {
      fields,
      currency: account?.currency ?? "RUB",
      accountName: account?.name ?? fallbackName,
      target: target && { name: target.name, currency: target.currency },
      categoryName: category && nameOf(category, ctx.locale),
    };
  };

  const adding = <Input>(
    name: string,
    run: (input: Input, ctx: ToolRunContext) => Promise<Added>,
  ) =>
    undoable(services, name, AddedSnapshot, {
      run: async (input: Input, ctx) => {
        const done = await run(input, ctx);
        await changed(services, ctx, done.id);
        return done;
      },
      back: async (done, ctx) => {
        await undoAdd(services, ctx.userId, done);
        await changed(services, ctx, done.id);
      },
      answer: (done, ctx) => written(done.id, ctx),
    });

  const add = defineTool({
    name: "finance.add",
    label: LABELS.expense,
    summary: async ({ input, ctx }) => {
      const { fields, chosen } = await planAdd(services, ctx, input);
      const label = fields.kind === "income" ? LABELS.income : LABELS.expense;
      const about = [moneyText(fields.amount, chosen.currency, ctx.locale), fields.merchant];
      return callLine(label, ctx.locale, about.filter(Boolean).join(", "));
    },
    description:
      "Record money spent or received: `кофе 250`, `вчера такси 480 с карты`, `пришла зарплата 90000` (kind income). amount is a number in the currency of the account; leave account and category out unless the owner names them, they are chosen by rules. qr takes the text of the QR code of a receipt instead of an amount. A photo of a receipt goes to finance.receipt. Can be undone",
    kind: "write",
    reversible: true,
    input: AddInput,
    ...adding<z.output<typeof AddInput>>("add", (input, ctx) => addOperation(services, ctx, input)),
  });

  const transfer = defineTool({
    name: "finance.transfer",
    label: LABELS.transfer,
    summary: async ({ input, ctx }) => {
      const { fields, from, to } = await planTransfer(services, ctx, input);
      const sum = moneyText(fields.amount, from.currency, ctx.locale);
      return callLine(LABELS.transfer, ctx.locale, `${sum}, ${from.name} → ${to.name}`);
    },
    description:
      "Move money between the owner's own accounts, such as taking cash or topping up savings: neither an expense nor income. Between currencies toAmount says how much arrived. Can be undone",
    kind: "write",
    reversible: true,
    input: TransferInput,
    ...adding<z.output<typeof TransferInput>>("transfer", (input, ctx) =>
      addTransfer(services, ctx, input),
    ),
  });

  const change = defineTool({
    name: "finance.change",
    label: LABELS.change,
    summary: async ({ input, ctx }) => {
      const { fields, before, book } = await planChange(services, ctx, input);
      const account = book.accounts.find((item) => item.id === fields.accountId);
      const sum = moneyText(fields.amount, account?.currency ?? before.currency, ctx.locale);
      return callLine(LABELS.change, ctx.locale, [sum, fields.merchant].filter(Boolean).join(", "));
    },
    description:
      "Change a recorded operation by its id: sum, account, category (null removes it), merchant, note, date or kind. remember true also makes a rule, so that the same merchant gets this category from now on. Can be undone",
    kind: "write",
    reversible: true,
    input: ChangeInput,
    ...undoable(services, "change", ChangedSnapshot, {
      run: async (input: z.output<typeof ChangeInput>, ctx) => {
        const done = await changeOperation(services, ctx, input);
        await changed(services, ctx, done.before.id);
        return done;
      },
      back: async (done, ctx) => {
        await undoChange(services, ctx.userId, done);
        await changed(services, ctx, done.before.id);
      },
      answer: (done, ctx) => written(done.before.id, ctx),
    }),
  });

  const remove = defineTool({
    name: "finance.remove",
    label: LABELS.remove,
    summary: async ({ input, ctx }) => {
      const found = await mustOperation(services, ctx.userId, input.id);
      const sum = moneyText(found.amount, found.currency, ctx.locale);
      return callLine(LABELS.remove, ctx.locale, [sum, found.merchant].filter(Boolean).join(", "));
    },
    description: "Delete an operation recorded by mistake, by its id",
    kind: "destructive",
    input: RemoveInput,
    preview: async ({ input, ctx }) => {
      const found = await mustOperation(services, ctx.userId, input.id);
      const { id: _, currency: __, ...fields } = found;
      return operationRows(await shownOf(fields, ctx, ""), ctx);
    },
    run: async ({ input, ctx }) => {
      await removeOperation(services, ctx.userId, input.id);
      await changed(services, ctx, input.id);
      return { removed: true };
    },
  });

  return [add, transfer, change, remove];
}
