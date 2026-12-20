import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { nameOf } from "../../domain/categories.ts";
import { type BudgetState, stateOf, warningOf } from "../../domain/budgets.ts";
import type { Budget, Spent } from "../../domain/model.ts";
import { monthTotals } from "../../domain/report.ts";
import type { BudgetView, Budgets } from "../../shared/contract.ts";
import { firstDay, lastDay, monthOf, shiftMonth } from "../../shared/days.ts";
import { FinanceError } from "../../domain/errors.ts";
import type { SaveBudgetInput } from "../../shared/input.ts";
import { minorOfAmount } from "../../shared/money.ts";
import type { Services } from "../services.ts";
import { baseCurrency } from "../settings.ts";
import { moneyText, monthName, wordsOf } from "../words.ts";
import { type Book, categoryNamed, openBook } from "./book.ts";
import { ratesFor } from "./rates.ts";

export const monthSpan = (month: string) => ({ from: firstDay(month), to: lastDay(month) });

export const budgetName = (
  budget: Pick<Budget, "categoryId">,
  book: Book,
  locale: string,
): string => {
  const category = book.categories.find((item) => item.id === budget.categoryId);
  return category ? nameOf(category, locale) : wordsOf(locale).allSpending;
};

export function budgetView(state: BudgetState, book: Book, locale: string): BudgetView {
  const { budget } = state;
  const category = book.categories.find((item) => item.id === budget.categoryId);
  return {
    id: budget.id,
    categoryId: budget.categoryId,
    name: budgetName(budget, book, locale),
    icon: category?.icon ?? "coins",
    currency: budget.currency,
    limit: budget.amount,
    spent: state.spent,
    percent: state.percent,
    level: state.level,
    unconverted: state.unconverted,
  };
}

/** every budget against the operations of a month, the fullest first */
export async function budgetStates(
  services: Services,
  userId: string,
  month: string,
  known?: readonly Spent[],
): Promise<BudgetState[]> {
  const budgets = await services.budgets.list(userId);
  if (budgets.length === 0) return [];
  const operations = known ?? (await services.operations.list(userId, monthSpan(month)));
  const base = await baseCurrency(services);
  const currencies = new Set([
    base,
    ...budgets.map((budget) => budget.currency),
    ...operations.map((operation) => operation.currency),
  ]);
  const rates = await ratesFor(services, userId, base, currencies);
  return budgets
    .map((budget) => stateOf(budget, operations, rates))
    .toSorted((a, b) => b.percent - a.percent);
}

export const budgetLine = (state: BudgetState, book: Book, locale: string): string =>
  wordsOf(locale).budgetLine(
    budgetName(state.budget, book, locale),
    state.percent,
    moneyText(state.spent, state.budget.currency, locale),
    moneyText(state.budget.amount, state.budget.currency, locale),
  );

/** tells the owner about a budget of this month that has reached a threshold, once for each */
export async function watchBudgets(services: Services, who: OwnerContext): Promise<void> {
  const month = monthOf(todayIn(who.timeZone, services.now()));
  const [states, book] = await Promise.all([
    budgetStates(services, who.userId, month),
    openBook(services, who.userId),
  ]);
  const words = wordsOf(who.locale);
  for (const state of states) {
    const { budget } = state;
    const told = await services.budgets.told(who.userId, budget.id, month);
    const { due, stale } = warningOf(state.percent, told);
    await services.budgets.forget(who.userId, budget.id, month, stale);
    const top = due.at(-1);
    if (top === undefined) continue;
    const name = budgetName(budget, book, who.locale);
    await services.ctx.notify.send({
      userId: who.userId,
      // one message per budget and month: reaching the limit rewrites the warning before it
      key: `budget-${budget.id}-${month}`,
      title: top >= 100 ? words.exceeded(name) : words.warned(name),
      body: words.usedOf(
        moneyText(state.spent, budget.currency, who.locale),
        moneyText(budget.amount, budget.currency, who.locale),
        monthName(month, who.locale),
      ),
      actions: [{ label: words.open, navigate: "/m/finance/budgets" }],
    });
    await services.budgets.tell(who.userId, budget.id, month, due);
  }
}

export async function budgetScreen(
  services: Services,
  who: OwnerContext,
  month?: string,
): Promise<Budgets> {
  const shown = month ?? monthOf(todayIn(who.timeZone, services.now()));
  const history = await services.operations.list(who.userId, {
    from: firstDay(shiftMonth(shown, -3)),
    to: lastDay(shown),
  });
  const inMonth = history.filter((item) => monthOf(item.date) === shown);
  const [states, book, base] = await Promise.all([
    budgetStates(services, who.userId, shown, inMonth),
    openBook(services, who.userId),
    baseCurrency(services),
  ]);
  const before = history.filter((item) => monthOf(item.date) < shown && item.kind === "expense");
  const rates = await ratesFor(
    services,
    who.userId,
    base,
    new Set([base, ...before.map((item) => item.currency)]),
  );
  // the months that have any operations at all, so that a young journal is not averaged with nothing
  const months = new Set(before.map((item) => monthOf(item.date))).size;
  const categories = [null, ...new Set(before.map((item) => item.categoryId).filter(Boolean))];
  const usual = categories.map((categoryId) => {
    const of = categoryId === null ? before : before.filter((i) => i.categoryId === categoryId);
    const sum = monthTotals(of, shiftMonth(shown, -1), 3, base, rates).reduce(
      (total, item) => total + item.expense,
      0,
    );
    return { categoryId, amount: months === 0 ? 0 : Math.trunc(sum / months) };
  });
  return {
    month: shown,
    budgets: states.map((state) => budgetView(state, book, who.locale)),
    usual,
  };
}

export interface BudgetSaved {
  id: string;
  /** null for a budget that was not there */
  before: Budget | null;
}

export async function planBudget(
  services: Services,
  who: OwnerContext,
  input: SaveBudgetInput,
): Promise<{ fields: Omit<Budget, "id">; before: Budget | null; book: Book }> {
  const book = await openBook(services, who.userId);
  const categoryId = input.category ? categoryNamed(book, input.category, "expense").id : null;
  const budgets = await services.budgets.list(who.userId);
  const before = budgets.find((budget) => budget.categoryId === categoryId) ?? null;
  const currency = input.currency ?? before?.currency ?? (await baseCurrency(services));
  const amount = minorOfAmount(input.amount, currency);
  if (amount === null) throw new FinanceError("FINANCE_BAD_AMOUNT", `too fine for ${currency}`);
  return { fields: { categoryId, amount, currency }, before, book };
}

export async function saveBudget(
  services: Services,
  who: OwnerContext,
  input: SaveBudgetInput,
): Promise<BudgetSaved> {
  const { fields, before } = await planBudget(services, who, input);
  if (before) {
    await services.budgets.update(who.userId, before.id, fields);
    return { id: before.id, before };
  }
  const { id } = await services.budgets.insert(who.userId, fields);
  return { id, before: null };
}

export async function mustBudget(services: Services, userId: string, id: string): Promise<Budget> {
  const found = (await services.budgets.list(userId)).find((budget) => budget.id === id);
  if (!found) throw new FinanceError("FINANCE_NOT_FOUND", `no budget ${id}`);
  return found;
}

export async function removeBudget(
  services: Services,
  userId: string,
  id: string,
): Promise<Budget> {
  const budget = await mustBudget(services, userId, id);
  await services.budgets.remove(userId, id);
  return budget;
}

export async function undoSaveBudget(
  services: Services,
  userId: string,
  { id, before }: BudgetSaved,
): Promise<void> {
  if (before) await services.budgets.update(userId, id, before);
  else await services.budgets.remove(userId, id);
}
