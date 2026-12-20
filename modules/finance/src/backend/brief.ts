import type { BriefProvider } from "@mosaic/sdk";
import { sumIn } from "../domain/report.ts";
import { monthOf, shiftDay } from "../shared/days.ts";
import { WARN_PERCENT } from "../shared/limits.ts";
import { openBook } from "./actions/book.ts";
import { budgetLine, budgetStates, monthSpan } from "./actions/budgets.ts";
import { ratesFor } from "./actions/rates.ts";
import type { Services } from "./services.ts";
import { baseCurrency } from "./settings.ts";
import { moneyText, wordsOf } from "./words.ts";

/** the morning looks back at yesterday and the month, the evening at today; nothing spent, nothing said */
export function financeBrief(services: Services): BriefProvider {
  return async ({ edition, userId, date, locale }) => {
    const month = monthOf(date);
    const day = edition === "morning" ? shiftDay(date, -1) : date;
    const [history, ofDay, base] = await Promise.all([
      services.operations.list(userId, monthSpan(month)),
      services.operations.list(userId, { from: day, to: day, kind: "expense" }),
      baseCurrency(services),
    ]);
    const rates = await ratesFor(
      services,
      userId,
      base,
      new Set([base, ...[...history, ...ofDay].map((item) => item.currency)]),
    );
    const words = wordsOf(locale);
    const spent = (items: typeof history): number => sumIn(items, base, rates).amount;
    const lines: string[] = [];
    if (ofDay.length > 0) {
      const sum = moneyText(spent(ofDay), base, locale);
      lines.push(edition === "morning" ? words.yesterday(sum) : words.today(sum));
    }
    if (edition === "morning") {
      const expense = spent(history.filter((item) => item.kind === "expense"));
      if (expense > 0) lines.push(words.month(moneyText(expense, base, locale)));
      const states = await budgetStates(services, userId, month, history);
      const close = states.filter((state) => state.percent >= WARN_PERCENT);
      if (close.length > 0) {
        const book = await openBook(services, userId);
        lines.push(...close.slice(0, 3).map((state) => budgetLine(state, book, locale)));
      }
    }
    if (lines.length === 0) return [];
    return [
      { title: words.module, lines, actions: [{ label: words.open, navigate: "/m/finance" }] },
    ];
  };
}
