import {
  type CommandDefinition,
  type CommandResult,
  type JsonObject,
  type OwnerContext,
  todayIn,
} from "@mosaic/sdk";
import { z } from "zod";
import { parsePhrase } from "../domain/phrase/parse.ts";
import { looksLikeFiscalQr, readFiscalQr } from "../domain/receipt-qr.ts";
import { FinanceError } from "../domain/errors.ts";
import { AddInput, TransferInput } from "../shared/input.ts";
import { balances } from "./actions/accounts.ts";
import { openBook } from "./actions/book.ts";
import { planAdd, planTransfer } from "./actions/operations.ts";
import { overview } from "./actions/overview.ts";
import type { Services } from "./services.ts";
import { moneyText, monthName, wordsOf } from "./words.ts";

const SHOWN = 5;

const json = (input: object): JsonObject => JSON.parse(JSON.stringify(input));

/** what the words ask to be written, checked before the tool is named, so that a refusal is a reply */
async function callOf(services: Services, args: string, ctx: OwnerContext): Promise<CommandResult> {
  const words = wordsOf(ctx.locale);
  if (looksLikeFiscalQr(args)) {
    if (!readFiscalQr(args)) return { reply: words.badQr };
    const input = AddInput.parse({ qr: args.trim() });
    await planAdd(services, ctx, input);
    return { tool: "finance.add", input: { qr: args.trim() } };
  }
  const book = await openBook(services, ctx.userId);
  const today = todayIn(ctx.timeZone, services.now());
  const phrase = parsePhrase(args, { today, accounts: book.accounts });
  if (!phrase) return { reply: words.addHint };
  const money = { amount: Number(phrase.decimal), date: phrase.date };
  if (phrase.kind === "transfer") {
    const input = { ...money, from: phrase.fromId, to: phrase.toId };
    await planTransfer(services, ctx, TransferInput.parse(input));
    return { tool: "finance.transfer", input: json(input) };
  }
  const input = {
    ...money,
    kind: phrase.kind,
    source: "phrase",
    ...(phrase.currency && { currency: phrase.currency }),
    ...(phrase.accountId && { account: phrase.accountId }),
    ...(phrase.merchant && { merchant: phrase.merchant }),
  };
  await planAdd(services, ctx, AddInput.parse(input));
  return { tool: "finance.add", input: json(input) };
}

async function addCommand(
  services: Services,
  args: string,
  ctx: OwnerContext,
): Promise<CommandResult> {
  const words = wordsOf(ctx.locale);
  if (args === "") return { reply: words.addHint };
  try {
    return await callOf(services, args, ctx);
  } catch (error: unknown) {
    // a sum or a text beyond the limits of the input
    if (error instanceof z.ZodError) return { reply: words.addHint };
    if (!(error instanceof FinanceError)) throw error;
    if (error.code === "FINANCE_RECEIPT_RECORDED") return { reply: words.recorded };
    if (error.code === "FINANCE_BAD_QR") return { reply: words.badQr };
    return { reply: words.addHint };
  }
}

async function monthCommand(services: Services, ctx: OwnerContext): Promise<CommandResult> {
  const words = wordsOf(ctx.locale);
  const month = await overview(services, ctx);
  if (month.expense === 0 && month.income === 0) return { reply: words.nothing };
  const text = (minor: number): string => moneyText(minor, month.base, ctx.locale);
  const lines = [
    `${monthName(month.month, ctx.locale)}: ${words.month(text(month.expense))}, ${words.monthIncome(text(month.income))}`,
    ...month.byCategory.slice(0, SHOWN).map((item) => `• ${item.name}: ${text(item.amount)}`),
    ...month.budgets
      .slice(0, SHOWN)
      .map((item) =>
        words.budgetLine(
          item.name,
          item.percent,
          moneyText(item.spent, item.currency, ctx.locale),
          moneyText(item.limit, item.currency, ctx.locale),
        ),
      ),
  ];
  return { reply: lines.join("\n") };
}

async function balanceCommand(services: Services, ctx: OwnerContext): Promise<CommandResult> {
  const words = wordsOf(ctx.locale);
  const held = await balances(services, ctx.userId);
  const open = held.accounts.filter((item) => !item.archived);
  if (open.length === 0) return { reply: words.noAccounts };
  const lines = open.map(
    (item) => `• ${item.name}: ${moneyText(item.balance, item.currency, ctx.locale)}`,
  );
  if (open.length > 1)
    lines.push(`${words.total}: ${moneyText(held.total, held.base, ctx.locale)}`);
  return { reply: lines.join("\n") };
}

/** The bot commands `/finance_add`, `/finance_month` and `/finance_balance`, all without a model */
export function financeCommands(services: Services): CommandDefinition[] {
  return [
    {
      name: "add",
      description: {
        ru: "Записать расход: /finance_add кофе 250",
        en: "Record an expense: /finance_add coffee 250",
      },
      run: ({ args, ctx }) => addCommand(services, args, ctx),
    },
    {
      name: "month",
      description: { ru: "Расходы и бюджеты месяца", en: "Spending and budgets of the month" },
      run: ({ ctx }) => monthCommand(services, ctx),
    },
    {
      name: "balance",
      description: { ru: "Остатки на счетах", en: "Balances of the accounts" },
      run: ({ ctx }) => balanceCommand(services, ctx),
    },
  ];
}
