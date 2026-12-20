import { defineView, type Translate, type UiNode, type ViewDefinition } from "@mosaic/sdk";
import { z } from "zod";
import type { Overview } from "../shared/contract.ts";
import { amountOfMinor } from "../shared/money.ts";
import { Month } from "../shared/input.ts";
import { balances, type Balances } from "./actions/accounts.ts";
import { overview } from "./actions/overview.ts";
import type { Services } from "./services.ts";
import { moneyText, monthName, wordsOf } from "./words.ts";

const TOP_CATEGORIES = 3;
const TOP_BUDGETS = 2;
const MAX_ROWS = 12;

type Shown = Overview & { locale: string };

const footer = (t: Translate, to: string): UiNode => ({ type: "link", label: t("view.open"), to });

function monthCard(shown: Shown, t: Translate): UiNode {
  const { locale, base, month } = shown;
  const text = (minor: number): string => moneyText(minor, base, locale);
  const empty = shown.expense === 0 && shown.income === 0;
  const children: UiNode[] = [{ type: "stat", label: t("view.spent"), value: text(shown.expense) }];
  if (empty) children.push({ type: "empty", title: wordsOf(locale).nothing, icon: "note" });
  else {
    if (shown.expense > 0) {
      children.push({
        type: "chart",
        kind: "bar",
        label: t("view.byDay"),
        values: shown.byDay.map((day) => amountOfMinor(day.amount, base)),
        labels: shown.byDay.map((day) => String(Number(day.date.slice(8)))),
      });
    }
    for (const budget of shown.budgets.slice(0, TOP_BUDGETS)) {
      children.push({
        type: "meter",
        value: Math.min(budget.percent, 100),
        max: 100,
        label: `${budget.name}: ${budget.percent}%`,
      });
    }
    children.push({
      type: "list",
      items: shown.byCategory.slice(0, TOP_CATEGORIES).map((share) => ({
        type: "row",
        title: share.name,
        meta: text(share.amount),
      })),
    });
  }
  return {
    type: "card",
    title: t("view.month", { month: monthName(month, locale) }),
    sub: `${t("view.income")}: ${text(shown.income)}`,
    children,
    footer: footer(t, "/m/finance"),
  };
}

function spendingCard(shown: Shown, t: Translate): UiNode {
  const { locale, base, month } = shown;
  return {
    type: "card",
    title: t("view.spending", { month: monthName(month, locale) }),
    sub: moneyText(shown.expense, base, locale),
    children: [
      shown.byCategory.length === 0
        ? { type: "empty", title: wordsOf(locale).nothing, icon: "note" }
        : {
            type: "table",
            columns: [wordsOf(locale).category, wordsOf(locale).sum],
            rows: shown.byCategory
              .slice(0, MAX_ROWS)
              .map((share) => [share.name, moneyText(share.amount, base, locale)]),
          },
    ],
    footer: footer(t, "/m/finance/operations"),
  };
}

function accountsCard(held: Balances & { locale: string }, t: Translate): UiNode {
  const { locale } = held;
  const open = held.accounts.filter((item) => !item.archived);
  return {
    type: "card",
    title: t("view.accounts"),
    sub: `${wordsOf(locale).total}: ${moneyText(held.total, held.base, locale)}`,
    children: [
      open.length === 0
        ? { type: "empty", title: t("view.noAccounts"), icon: "note" }
        : {
            type: "list",
            items: open.slice(0, MAX_ROWS).map((item) => ({
              type: "row",
              title: item.name,
              meta: moneyText(item.balance, item.currency, locale),
              to: `/m/finance/accounts/${item.id}`,
            })),
          },
    ],
    footer: footer(t, "/m/finance/accounts"),
  };
}

export function financeViews(services: Services): ViewDefinition[] {
  return [
    defineView({
      id: "finance.month",
      title: { ru: "Расходы за месяц", en: "Spending of the month" },
      params: z.object({}),
      widget: { kind: "card" },
      load: async ({ ctx }): Promise<Shown> => ({
        ...(await overview(services, ctx)),
        locale: ctx.locale,
      }),
      render: monthCard,
    }),
    defineView({
      id: "finance.spending",
      title: { ru: "Расходы по категориям", en: "Spending by category" },
      params: z.object({ month: Month.optional() }),
      load: async ({ params, ctx }): Promise<Shown> => ({
        ...(await overview(services, ctx, params.month)),
        locale: ctx.locale,
      }),
      render: spendingCard,
    }),
    defineView({
      id: "finance.accounts-list",
      title: { ru: "Счета", en: "Accounts" },
      params: z.object({}),
      widget: { kind: "list", maxItems: MAX_ROWS },
      load: async ({ ctx }) => ({
        ...(await balances(services, ctx.userId)),
        locale: ctx.locale,
      }),
      render: accountsCard,
    }),
  ];
}
