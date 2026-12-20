export const DEVICES = ["mac", "iphone", "android", "other"] as const;
export type Device = (typeof DEVICES)[number];

export const ITEM_KINDS = ["app", "site"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export const PERIODS = ["day", "week", "month"] as const;
export type Period = (typeof PERIODS)[number];

export const LIMIT_PERIODS = ["day", "week"] as const;
export type LimitPeriod = (typeof LIMIT_PERIODS)[number];

/** `notify` sends a notification, `brief` only speaks in the brief and on the screens */
export const CHANNELS = ["notify", "brief"] as const;
export type Channel = (typeof CHANNELS)[number];

export const MATCHES = ["exact", "contains"] as const;
export type Match = (typeof MATCHES)[number];

// the order keeps neighbours of a stacked column apart for colour-blind readers
export const COLORS = [
  "tasks",
  "subscriptions",
  "tg-inbox",
  "notes",
  "work",
  "reminders",
  "calendar",
  "car",
] as const;
export type Color = (typeof COLORS)[number];

export const SOURCES = ["manual", "chat", "screenshot"] as const;
export type Source = (typeof SOURCES)[number];

export const SCREENSHOT_STATUSES = ["queued", "reading", "ready", "failed"] as const;
export type ScreenshotStatus = (typeof SCREENSHOT_STATUSES)[number];

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];

/** time of apps no rule names, and time of the total the screenshot did not list */
export const UNSORTED = "unsorted";
export const UNLISTED = "unlisted";
