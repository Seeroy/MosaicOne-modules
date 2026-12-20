import type { Color, Match } from "../shared/kinds.ts";

export interface DefaultCategory {
  name: { ru: string; en: string };
  color: Color;
  /** names the first rules put into it */
  exact: readonly string[];
  contains: readonly string[];
}

/** what a new owner starts with, every line of it can be changed or removed */
export const DEFAULT_CATEGORIES: readonly DefaultCategory[] = [
  {
    name: { ru: "Работа", en: "Work" },
    color: "tasks",
    exact: ["code", "terminal", "терминал", "mail", "почта", "pages", "numbers", "keynote"],
    contains: ["xcode", "visual studio", "slack", "figma", "zoom", "github", "jira", "notion"],
  },
  {
    name: { ru: "Видео", en: "Video" },
    color: "subscriptions",
    exact: ["tv", "кино"],
    contains: ["youtube", "netflix", "twitch", "кинопоиск", "rutube", "vimeo"],
  },
  {
    name: { ru: "Общение", en: "Messaging" },
    color: "tg-inbox",
    exact: ["messages", "сообщения", "телефон", "phone", "facetime"],
    contains: ["telegram", "whatsapp", "discord", "signal", "viber"],
  },
  {
    name: { ru: "Соцсети", en: "Social" },
    color: "notes",
    exact: ["x", "vk", "вк", "x.com", "vk.com", "threads"],
    contains: ["instagram", "tiktok", "twitter", "reddit", "facebook", "вконтакте", "pinterest"],
  },
  {
    name: { ru: "Учёба", en: "Study" },
    color: "work",
    exact: ["books", "книги"],
    contains: ["anki", "duolingo", "coursera", "stepik", "wikipedia"],
  },
  {
    name: { ru: "Игры", en: "Games" },
    color: "reminders",
    exact: ["chess", "шахматы"],
    contains: ["steam", "minecraft", "roblox", "chess.com"],
  },
];

export const rulesOf = (category: DefaultCategory): Array<{ pattern: string; match: Match }> => [
  ...category.exact.map((pattern) => ({ pattern, match: "exact" as const })),
  ...category.contains.map((pattern) => ({ pattern, match: "contains" as const })),
];
