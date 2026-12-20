import { type OwnerContext, todayIn } from "@mosaic/sdk";
import { nameOf } from "../../domain/categories.ts";
import type { Spent } from "../../domain/model.ts";
import { byCategory, monthTotals, spentByDay, sumIn, totalsOf } from "../../domain/report.ts";
import type { CategoryShare, OperationList, Overview } from "../../shared/contract.ts";
import { daysOfMonth, firstDay, lastDay, monthOf, shiftMonth } from "../../shared/days.ts";
import { PAGE_SIZE, TREND_MONTHS } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import { baseCurrency } from "../settings.ts";
import type { OperationFilter } from "../stores/operation-store.ts";
import { wordsOf } from "../words.ts";
import { type Book, openBook } from "./book.ts";
import { budgetStates, budgetView } from "./budgets.ts";
import { mustOperation } from "./operations.ts";
import { ratesFor } from "./rates.ts";
import { operationView } from "./views.ts";

const RECENT = 6;

function shareView(
  share: { categoryId: string | null; amount: number; count: number },
  book: Book,
  locale: string,
): CategoryShare {
  const category = book.categories.find((item) => item.id === share.categoryId);
  return {
    ...share,
    name: category ? nameOf(category, locale) : wordsOf(locale).noCategory,
    icon: category?.icon ?? "other",
  };
}

/** the days of the month before that match the days of `month` gone by */
function beforeOf(history: readonly Spent[], month: string, today: string): Spent[] {
  const previous = shiftMonth(month, -1);
  const gone = month === monthOf(today) ? today.slice(8) : "31";
  return history.filter((item) => monthOf(item.date) === previous && item.date.slice(8) <= gone);
}

export async function overview(
  services: Services,
  who: OwnerContext,
  asked?: string,
): Promise<Overview> {
  const today = todayIn(who.timeZone, services.now());
  const month = asked ?? monthOf(today);
  const [history, recent, book, base] = await Promise.all([
    services.operations.list(who.userId, {
      from: firstDay(shiftMonth(month, 1 - TREND_MONTHS)),
      to: lastDay(month),
    }),
    services.operations.list(who.userId, {}, RECENT),
    openBook(services, who.userId),
    baseCurrency(services),
  ]);
  const rates = await ratesFor(
    services,
    who.userId,
    base,
    new Set([base, ...history.map((item) => item.currency)]),
  );
  const shown = history.filter((item) => monthOf(item.date) === month);
  const totals = totalsOf(shown, base, rates);
  const earlier = beforeOf(history, month, today).filter((item) => item.kind === "expense");
  const states = await budgetStates(services, who.userId, month, shown);
  return {
    today,
    month,
    base,
    ...totals,
    before: sumIn(earlier, base, rates).amount,
    byCategory: byCategory(shown, base, rates).map((share) => shareView(share, book, who.locale)),
    byDay: spentByDay(shown, daysOfMonth(month), base, rates),
    months: monthTotals(history, month, TREND_MONTHS, base, rates),
    budgets: states.map((state) => budgetView(state, book, who.locale)),
    recent: recent.map((operation) => operationView(operation, book, who)),
    ratesDay: rates?.day ?? null,
  };
}

export async function operationList(
  services: Services,
  who: OwnerContext,
  filter: OperationFilter,
  shown: number = PAGE_SIZE,
): Promise<OperationList> {
  const [operations, total, book] = await Promise.all([
    services.operations.list(who.userId, filter, shown),
    services.operations.count(who.userId, filter),
    openBook(services, who.userId),
  ]);
  return { total, operations: operations.map((item) => operationView(item, book, who)) };
}

export async function operationDetail(services: Services, who: OwnerContext, id: string) {
  const [operation, book] = await Promise.all([
    mustOperation(services, who.userId, id),
    openBook(services, who.userId),
  ]);
  return { operation: operationView(operation, book, who) };
}
