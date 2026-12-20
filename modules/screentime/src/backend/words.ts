import type { LimitState } from "../domain/limits.ts";
import { formatMinutes } from "../shared/duration.ts";
import { type Device, UNLISTED, UNSORTED } from "../shared/kinds.ts";
import type { Category } from "../domain/model.ts";

// text the module writes itself outside views: notifications, briefs, cards of tools, command replies

const RU = {
  module: "Экранное время",
  open: "Открыть",
  unsorted: "Без категории",
  unlisted: "Не перечислено",
  date: "День",
  device: "Устройство",
  category: "Категория",
  limit: "Лимит",
  allTime: "всё экранное время",
  removing: "Удалить",
  wholeDay: "все записи за день",
  perDay: "в день",
  perWeek: "в неделю",
  devices: { mac: "Mac", iphone: "iPhone / iPad", android: "Android", other: "Другое устройство" },
  logHint: "Напишите приложения и время: /screentime_log youtube 1ч 20м, telegram 40м, всего 5ч",
  unread: (pieces: string) => `Не разобрано: ${pieces}`,
  nothing: "Записей экранного времени за сегодня и вчера нет",
  yesterday: "Вчера",
  today: "Сегодня",
  atScreen: (day: string, time: string) => `${day} у экрана ${time}`,
  over: (name: string, used: string, limit: string) => `Выше лимита «${name}»: ${used} из ${limit}`,
  limitTitle: (name: string) => `Лимит «${name}» превышен`,
  limitDay: (used: string, limit: string, day: string) =>
    `${used} при лимите ${limit}, день ${day}`,
  limitWeek: (used: string, limit: string, day: string) =>
    `${used} при лимите ${limit}, неделя с ${day}`,
  screen: (time: string) => `Экран ${time}`,
  draftWaiting: "Черновик ждёт решения владельца",
  merged: "За этот день уже есть записи: перечисленные приложения обновятся, остальные останутся",
};

type Words = typeof RU;

const EN: Words = {
  module: "Screen time",
  open: "Open",
  unsorted: "No category",
  unlisted: "Not listed",
  date: "Day",
  device: "Device",
  category: "Category",
  limit: "Limit",
  allTime: "all screen time",
  removing: "Remove",
  wholeDay: "everything of the day",
  perDay: "a day",
  perWeek: "a week",
  devices: { mac: "Mac", iphone: "iPhone / iPad", android: "Android", other: "Another device" },
  logHint: "Name apps and time: /screentime_log youtube 1h 20m, telegram 40m, total 5h",
  unread: (pieces) => `Not read: ${pieces}`,
  nothing: "No screen time is written down for today or yesterday",
  yesterday: "Yesterday",
  today: "Today",
  atScreen: (day, time) => `${day} at the screen: ${time}`,
  over: (name, used, limit) => `Over the limit of ${name}: ${used} of ${limit}`,
  limitTitle: (name) => `Over the limit of ${name}`,
  limitDay: (used, limit, day) => `${used} against ${limit}, ${day}`,
  limitWeek: (used, limit, day) => `${used} against ${limit}, week of ${day}`,
  screen: (time) => `Screen ${time}`,
  draftWaiting: "The draft waits for the owner",
  merged: "The day already has figures: the apps listed here are updated, the others stay",
};

export const wordsOf = (locale: string): Words => (locale === "ru" ? RU : EN);

export const dayMonth = (day: string): string => `${day.slice(8, 10)}.${day.slice(5, 7)}`;

export function sliceName(
  key: string,
  categories: ReadonlyArray<Pick<Category, "id" | "name">>,
  locale: string,
): string {
  const words = wordsOf(locale);
  if (key === UNSORTED) return words.unsorted;
  if (key === UNLISTED) return words.unlisted;
  return categories.find((category) => category.id === key)?.name ?? words.unsorted;
}

export const deviceName = (device: Device, locale: string): string =>
  wordsOf(locale).devices[device];

export function limitWarning(
  locale: string,
  state: LimitState,
  category: string | null,
): { title: string; body: string; open: string } {
  const words = wordsOf(locale);
  const used = formatMinutes(state.used, locale);
  const limit = formatMinutes(state.limit.minutes, locale);
  const line = state.limit.period === "day" ? words.limitDay : words.limitWeek;
  return {
    title: words.limitTitle(category ?? words.allTime),
    body: line(used, limit, dayMonth(state.from)),
    open: words.open,
  };
}
