import type { ModuleCtx } from "@mosaic/sdk";
import { minorFactor } from "../money.ts";

const FINANCE = "mosaic.finance";

/** a payment becomes an expense of `finance`, once; a hub without it just goes on */
export async function recordExpense(
  ctx: ModuleCtx,
  userId: string,
  payment: { id: string; amount: number; currency: string; paid_on: string; name: string },
): Promise<void> {
  try {
    await ctx.modules.call(
      FINANCE,
      "recordExpense",
      {
        key: payment.id,
        amount: payment.amount / minorFactor(payment.currency),
        currency: payment.currency,
        date: payment.paid_on,
        merchant: payment.name,
      },
      { userId },
    );
  } catch (error: unknown) {
    ctx.logger.info("finance did not take a payment", { error: String(error) });
  }
}

/** takes the expense of a deleted payment back */
export async function removeExpense(ctx: ModuleCtx, userId: string, id: string): Promise<void> {
  try {
    await ctx.modules.call(FINANCE, "removeExpense", { key: id }, { userId });
  } catch (error: unknown) {
    ctx.logger.info("finance did not give an expense back", { error: String(error) });
  }
}
