import { type ExportHandler, type OwnerContext, todayIn } from "@mosaic/sdk";
import { z } from "zod";
import { isCurrency } from "../shared/currencies.ts";
import { FinanceError } from "../domain/errors.ts";
import { Day } from "../shared/input.ts";
import { MAX_AMOUNT, MAX_MERCHANT, MAX_NOTE } from "../shared/limits.ts";
import { changed } from "./actions/changed.ts";
import { planAdd, removeOperation, writePlanned } from "./actions/operations.ts";
import type { Services } from "./services.ts";

const Key = z.string().min(1).max(100);

const RecordArgs = z.object({
  key: Key,
  amount: z.number().positive().max(MAX_AMOUNT),
  currency: z.string(),
  date: Day,
  merchant: z.string().trim().max(MAX_MERCHANT),
  note: z.string().trim().max(MAX_NOTE).optional(),
});

const RemoveArgs = z.object({ key: Key });

export type Recorded =
  | { status: "recorded" | "already"; operationId: string }
  /** `currency` the journal does not keep, or no account in it among the owner's accounts */
  | { status: "skipped"; reason: "currency" | "account" };

async function record(
  services: Services,
  who: OwnerContext,
  key: string,
  args: z.output<typeof RecordArgs>,
): Promise<Recorded> {
  const { currency } = args;
  if (!isCurrency(currency)) return { status: "skipped", reason: "currency" };
  const known = await services.external.operationOf(who.userId, key);
  if (known) return { status: "already", operationId: known };
  const today = todayIn(who.timeZone, services.now());
  try {
    const added = await services.atomic(async (stores) => {
      const planned = await planAdd(
        services,
        who,
        {
          kind: "expense",
          amount: args.amount,
          currency,
          merchant: args.merchant,
          // a payment dated by another clock may be a day ahead of the owner's
          date: args.date > today ? today : args.date,
          ...(args.note && { note: args.note }),
        },
        stores,
      );
      const written = await writePlanned(stores, who.userId, planned);
      await stores.external.keep(who.userId, key, written.id);
      return written;
    });
    await changed(services, who, added.id);
    return { status: "recorded", operationId: added.id };
  } catch (error: unknown) {
    if (error instanceof FinanceError && error.code === "FINANCE_CURRENCY_MISMATCH") {
      return { status: "skipped", reason: "account" };
    }
    // two calls with one key at once: the second one finds what the first wrote
    const raced = await services.external.operationOf(who.userId, key);
    if (raced) return { status: "already", operationId: raced };
    throw error;
  }
}

// the caller is part of the key, so that one package cannot reach the expenses of another
const keyOf = (caller: string, key: string): string => `${caller}:${key}`;

/** What other packages may call: a payment they know of becomes an expense of the journal, once */
export function financeExports(services: Services): Record<string, ExportHandler> {
  return {
    recordExpense: async (args, context) => {
      const parsed = RecordArgs.parse(args);
      return record(services, context, keyOf(context.caller, parsed.key), parsed);
    },
    removeExpense: async (args, context) => {
      const key = keyOf(context.caller, RemoveArgs.parse(args).key);
      const id = await services.external.operationOf(context.userId, key);
      if (!id) return { removed: false };
      await removeOperation(services, context.userId, id);
      await changed(services, context, id);
      return { removed: true };
    },
  };
}
