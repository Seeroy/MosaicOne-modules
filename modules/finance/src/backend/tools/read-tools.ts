import { callLine, defineTool, type ToolDefinition } from "@mosaic/sdk";
import { z } from "zod";
import { nameOf } from "../../domain/categories.ts";
import { sumIn } from "../../domain/report.ts";
import { Day, Month } from "../../shared/input.ts";
import { OPERATION_KINDS } from "../../shared/kinds.ts";
import { MAX_MERCHANT } from "../../shared/limits.ts";
import { balances } from "../actions/accounts.ts";
import { accountNamed, categoryNamed, openBook } from "../actions/book.ts";
import { operationList, overview } from "../actions/overview.ts";
import { ratesFor } from "../actions/rates.ts";
import { budgetBrief, operationLine, shareLine, sumLine } from "../present.ts";
import type { Services } from "../services.ts";
import { baseCurrency } from "../settings.ts";
import { moneyText } from "../words.ts";
import { LABELS } from "./labels.ts";

const OverviewInput = z.object({ month: Month.optional().describe("YYYY-MM, the current one") });

const OperationsInput = z.object({
  from: Day.optional(),
  to: Day.optional().describe("the last day, inclusive"),
  kind: z.enum(OPERATION_KINDS).optional(),
  account: z.string().min(1).max(80).optional().describe("name or id"),
  category: z.string().min(1).max(80).optional().describe("name or id"),
  query: z
    .string()
    .trim()
    .min(1)
    .max(MAX_MERCHANT)
    .optional()
    .describe("words of merchant or note"),
  limit: z.number().int().min(1).max(100).default(30),
});

// sums over a longer list would be of a part of it, the answer says so
const SUMMED = 5000;

export function readTools(services: Services): ToolDefinition[] {
  const look = defineTool({
    name: "finance.overview",
    label: LABELS.overview,
    summary: ({ input, ctx }) => callLine(LABELS.overview, ctx.locale, input.month),
    description:
      "The money of a month at a glance: spent, received, spending by category, budgets, balances of the accounts. Answer `сколько я потратил в этом месяце`, `хватает ли бюджета` with it",
    kind: "read",
    lookup: true,
    input: OverviewInput,
    run: async ({ input, ctx }) => {
      const [month, held] = await Promise.all([
        overview(services, ctx, input.month),
        balances(services, ctx.userId),
      ]);
      const text = (minor: number) => moneyText(minor, month.base, ctx.locale);
      return {
        month: month.month,
        currency: month.base,
        expense: text(month.expense),
        income: text(month.income),
        expenseOfSameDaysMonthBefore: text(month.before),
        categories: month.byCategory.map((item) => shareLine(item, month.base, ctx.locale)),
        budgets: month.budgets.map((item) => budgetBrief(item, ctx.locale)),
        accounts: held.accounts
          .filter((item) => !item.archived)
          .map((item) => ({
            name: item.name,
            ...sumLine(item.balance, item.currency, ctx.locale),
          })),
        total: text(held.total),
        notCountedForWantOfRate: month.unconverted.map((item) =>
          moneyText(item.amount, item.currency, ctx.locale),
        ),
        ratesOfBankOfRussiaFor: month.ratesDay ?? undefined,
      };
    },
  });

  const operations = defineTool({
    name: "finance.operations",
    label: LABELS.operations,
    summary: ({ input, ctx }) =>
      callLine(LABELS.operations, ctx.locale, input.query ?? input.category),
    description:
      "Find expenses, income and transfers by period, kind, account, category or words, the newest first, with their sums. Use it for `сколько ушло на такси за ноябрь`, and to find the id before a change or a removal",
    kind: "read",
    lookup: true,
    input: OperationsInput,
    run: async ({ input, ctx }) => {
      const book = await openBook(services, ctx.userId);
      const filter = {
        from: input.from,
        to: input.to,
        kind: input.kind,
        query: input.query,
        accountId: input.account ? accountNamed(book, input.account).id : undefined,
        categoryId: input.category ? categoryNamed(book, input.category).id : undefined,
      };
      const [listed, all, base] = await Promise.all([
        operationList(services, ctx, filter, input.limit),
        services.operations.list(ctx.userId, filter, SUMMED),
        baseCurrency(services),
      ]);
      const rates = await ratesFor(
        services,
        ctx.userId,
        base,
        new Set([base, ...all.map((item) => item.currency)]),
      );
      const sumOf = (kind: "expense" | "income"): string =>
        moneyText(
          sumIn(
            all.filter((item) => item.kind === kind),
            base,
            rates,
          ).amount,
          base,
          ctx.locale,
        );
      return {
        found: listed.total,
        expense: sumOf("expense"),
        income: sumOf("income"),
        sumsCoverOnlyTheNewest: listed.total > SUMMED ? SUMMED : undefined,
        operations: listed.operations.map((item) => operationLine(item, ctx.locale)),
      };
    },
  });

  const accounts = defineTool({
    name: "finance.accounts",
    label: LABELS.accounts,
    description: "The accounts and cards of the owner with their balances and the total",
    kind: "read",
    lookup: true,
    input: z.object({}),
    run: async ({ ctx }) => {
      const held = await balances(services, ctx.userId);
      return {
        accounts: held.accounts.map((item) => ({
          id: item.id,
          name: item.name,
          kind: item.kind,
          balance: sumLine(item.balance, item.currency, ctx.locale),
          default: item.isDefault || undefined,
          archived: item.archived || undefined,
        })),
        total: sumLine(held.total, held.base, ctx.locale),
        withoutRate: held.noRate,
      };
    },
  });

  const categories = defineTool({
    name: "finance.categories",
    label: LABELS.categories,
    description:
      "The categories of expenses and income, and the rules that put a merchant into a category",
    kind: "read",
    lookup: true,
    input: z.object({}),
    run: async ({ ctx }) => {
      const book = await openBook(services, ctx.userId);
      const named = (id: string): string => {
        const found = book.categories.find((item) => item.id === id);
        return found ? nameOf(found, ctx.locale) : "";
      };
      return {
        categories: book.categories
          .filter((item) => !item.archived)
          .map((item) => ({ id: item.id, name: named(item.id), kind: item.kind })),
        rules: book.rules.map((rule) => ({
          id: rule.id,
          pattern: rule.pattern,
          category: named(rule.categoryId),
        })),
      };
    },
  });

  return [look, operations, accounts, categories];
}
