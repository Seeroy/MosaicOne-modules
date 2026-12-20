import type { Currency } from "../shared/currencies.ts";
import { formatMoney } from "../shared/money.ts";

const RU = {
  module: "Финансы",
  open: "Открыть",
  mainAccount: "Основной счёт",
  expense: "Расход",
  income: "Доход",
  transfer: "Перевод",
  noCategory: "Без категории",
  allSpending: "Все расходы",
  date: "Дата",
  time: "Время",
  sum: "Сумма",
  account: "Счёт",
  category: "Категория",
  merchant: "Где или что",
  note: "Заметка",
  operations: "Операции",
  warned: (name: string) => `Бюджет «${name}»: потрачено 80%`,
  exceeded: (name: string) => `Бюджет «${name}» исчерпан`,
  usedOf: (spent: string, limit: string, month: string) =>
    `Потрачено ${spent} из ${limit} за ${month}`,
  budgetLine: (name: string, percent: number, spent: string, limit: string) =>
    `${name}: ${percent}% (${spent} из ${limit})`,
  yesterday: (sum: string) => `Вчера потрачено ${sum}`,
  today: (sum: string) => `Сегодня потрачено ${sum}`,
  month: (sum: string) => `За месяц расходы ${sum}`,
  monthIncome: (sum: string) => `доходы ${sum}`,
  noAccounts: "Счетов пока нет. Запишите расход, например /finance_add кофе 250",
  nothing: "В этом месяце операций нет",
  addHint:
    "Напишите, что и сколько: /finance_add кофе 250, /finance_add +5000 возврат или пришлите текст QR-кода чека",
  recorded: "Этот чек уже записан",
  badQr: "Это не похоже на QR-код кассового чека",
  imported: (count: number) => `Операций из выписки: ${count}`,
  total: "Всего",
  categoryGone: (count: number) => `Операции этой категории останутся без категории: ${count}`,
  receiptLooksLike: "Похоже на уже записанную операцию того же дня на ту же сумму",
  receiptKnown: "Этот чек уже записан, повторно он не спишется",
};

type Words = typeof RU;

const EN: Words = {
  module: "Finance",
  open: "Open",
  mainAccount: "Main account",
  expense: "Expense",
  income: "Income",
  transfer: "Transfer",
  noCategory: "No category",
  allSpending: "All spending",
  date: "Date",
  time: "Time",
  sum: "Sum",
  account: "Account",
  category: "Category",
  merchant: "Where or what",
  note: "Note",
  operations: "Operations",
  warned: (name) => `Budget "${name}": 80% used`,
  exceeded: (name) => `Budget "${name}" is used up`,
  usedOf: (spent, limit, month) => `${spent} of ${limit} spent in ${month}`,
  budgetLine: (name, percent, spent, limit) => `${name}: ${percent}% (${spent} of ${limit})`,
  yesterday: (sum) => `Spent yesterday: ${sum}`,
  today: (sum) => `Spent today: ${sum}`,
  month: (sum) => `Spent this month: ${sum}`,
  monthIncome: (sum) => `income ${sum}`,
  noAccounts: "No accounts yet. Record an expense, such as /finance_add coffee 250",
  nothing: "No operations this month",
  addHint:
    "Say what and how much: /finance_add coffee 250, /finance_add +5000 refund, or send the text of a receipt QR code",
  recorded: "This receipt is already recorded",
  badQr: "This does not look like the QR code of a receipt",
  imported: (count) => `Operations of the statement: ${count}`,
  total: "Total",
  categoryGone: (count) => `Operations of the category are left without one: ${count}`,
  receiptLooksLike: "Looks like an operation of the same day and sum that is already recorded",
  receiptKnown: "This receipt is already recorded and is not charged again",
};

export const wordsOf = (locale: string): Words => (locale === "en" ? EN : RU);

const dated = (day: string, locale: string, options: Intl.DateTimeFormatOptions): string =>
  new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ru-RU", {
    ...options,
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));

export const longDay = (day: string, locale: string): string =>
  dated(day, locale, { day: "numeric", month: "long" });

export const monthName = (month: string, locale: string): string =>
  dated(`${month}-01`, locale, { month: "long" });

export const moneyText = (minor: number, currency: Currency, locale: string): string =>
  formatMoney(minor, currency, locale === "en" ? "en-US" : "ru-RU");
