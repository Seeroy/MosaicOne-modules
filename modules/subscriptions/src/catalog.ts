/** every icon a subscription can wear; the frontend maps a key to a Phosphor icon */
export const ICONS = [
  "credit-card",
  "television",
  "film-slate",
  "play-circle",
  "music-notes",
  "headphones",
  "microphone",
  "game-controller",
  "cloud",
  "hard-drives",
  "code",
  "terminal",
  "robot",
  "sparkle",
  "palette",
  "camera",
  "newspaper",
  "book",
  "graduation-cap",
  "barbell",
  "heartbeat",
  "bag",
  "gift",
  "fork-knife",
  "coffee",
  "car",
  "airplane",
  "house",
  "wifi-high",
  "phone",
  "envelope-simple",
  "chat-circle",
  "shield-check",
  "globe",
  "lightning",
  "star",
  "paw-print",
  "wallet",
  "package",
  "fire",
] as const;

export type IconKey = (typeof ICONS)[number];

export const TONES = [1, 2, 3, 4, 5, 6, 7] as const;
export type Tone = (typeof TONES)[number];

/** the periods offered in a form, in months; -1 is a daily balance and 0 a single payment */
export const PERIODS = [-1, 0, 1, 3, 6, 12] as const;

export const REMINDER_CHOICES = [0, 1, 3, 7, 14] as const;
export const MAX_REMINDERS = 5;

export const CATEGORIES = [
  "video",
  "music",
  "games",
  "cloud",
  "software",
  "ai",
  "news",
  "education",
  "health",
  "shopping",
  "telecom",
  "other",
] as const;

export type CategoryKey = (typeof CATEGORIES)[number];

interface Hint {
  words: readonly string[];
  icon: IconKey;
  category: CategoryKey;
}

// matched as a part of the lower-cased name, so one entry covers a service in both alphabets
const HINTS: readonly Hint[] = [
  {
    words: [
      "netflix",
      "кинопоиск",
      "kinopoisk",
      "okko",
      "ivi",
      "more.tv",
      "premier",
      "амедиатек",
      "hbo",
      "disney",
      "apple tv",
      "wink",
    ],
    icon: "film-slate",
    category: "video",
  },
  { words: ["youtube", "twitch", "rutube", "vk видео"], icon: "play-circle", category: "video" },
  {
    words: [
      "spotify",
      "яндекс музык",
      "yandex music",
      "apple music",
      "deezer",
      "звук",
      "zvuk",
      "vk музык",
      "tidal",
    ],
    icon: "music-notes",
    category: "music",
  },
  {
    words: ["steam", "playstation", "ps plus", "xbox", "game pass", "nintendo", "epic", "ea play"],
    icon: "game-controller",
    category: "games",
  },
  {
    words: [
      "icloud",
      "google one",
      "dropbox",
      "onedrive",
      "яндекс диск",
      "yandex disk",
      "mega",
      "облак",
    ],
    icon: "cloud",
    category: "cloud",
  },
  {
    words: [
      "хостинг",
      "hosting",
      "сервер",
      "server",
      "vps",
      "домен",
      "domain",
      "aws",
      "hetzner",
      "selectel",
      "timeweb",
      "reg.ru",
      "cloudflare",
    ],
    icon: "hard-drives",
    category: "cloud",
  },
  {
    words: [
      "github",
      "jetbrains",
      "figma",
      "notion",
      "adobe",
      "cursor",
      "vercel",
      "linear",
      "obsidian",
      "1password",
      "bitwarden",
    ],
    icon: "code",
    category: "software",
  },
  {
    words: [
      "chatgpt",
      "openai",
      "claude",
      "anthropic",
      "copilot",
      "midjourney",
      "perplexity",
      "gemini",
    ],
    icon: "sparkle",
    category: "ai",
  },
  {
    words: ["vpn", "nord", "proton", "surfshark", "антивирус", "kaspersky", "касперск"],
    icon: "shield-check",
    category: "software",
  },
  {
    words: ["telegram", "дзен", "zen", "patreon", "boosty"],
    icon: "chat-circle",
    category: "other",
  },
  {
    words: ["gym", "фитнес", "fitness", "world class", "спорт", "sport", "зал"],
    icon: "barbell",
    category: "health",
  },
  {
    words: ["duolingo", "skyeng", "coursera", "udemy", "stepik", "школа", "курс", "course"],
    icon: "graduation-cap",
    category: "education",
  },
  {
    words: ["литрес", "litres", "kindle", "bookmate", "audible", "storytel", "книг"],
    icon: "book",
    category: "education",
  },
  {
    words: [
      "мтс",
      "mts",
      "билайн",
      "beeline",
      "мегафон",
      "megafon",
      "tele2",
      "теле2",
      "ростелеком",
      "интернет",
      "internet",
      "связь",
    ],
    icon: "wifi-high",
    category: "telecom",
  },
  {
    words: [
      "самокат",
      "ozon",
      "wildberries",
      "сбер прайм",
      "sber",
      "яндекс плюс",
      "yandex plus",
      "яндекс go",
      "delivery",
      "доставк",
      "прайм",
      "prime",
    ],
    icon: "bag",
    category: "shopping",
  },
  {
    words: ["газет", "журнал", "news", "новост", "medium", "the "],
    icon: "newspaper",
    category: "news",
  },
];

export interface Guess {
  icon: IconKey;
  category: CategoryKey;
}

/** an icon and a category for a name people type; nothing when the name says nothing */
export function guessService(name: string): Guess | undefined {
  const key = name.trim().toLocaleLowerCase();
  if (key.length < 2) return undefined;
  const hit = HINTS.find((hint) => hint.words.some((word) => key.includes(word)));
  return hit && { icon: hit.icon, category: hit.category };
}
