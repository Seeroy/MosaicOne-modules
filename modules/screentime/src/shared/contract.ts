import { z } from "zod";
import { ERROR_CODES } from "./errors.ts";
import { CategoryFieldsSchema, Day, Id, ItemSchema, ReportSchema } from "./input.ts";
import {
  CHANNELS,
  COLORS,
  DEVICES,
  ITEM_KINDS,
  LIMIT_PERIODS,
  MATCHES,
  PERIODS,
  SCREENSHOT_STATUSES,
} from "./kinds.ts";
import { MAX_IMAGE_BYTES, MAX_IMAGES, MAX_REPORTS } from "./limits.ts";

/** What the screens send to the routes of the module and what they get back */

export const CategorySchema = CategoryFieldsSchema.extend({ id: Id });
export type CategoryView = z.output<typeof CategorySchema>;

/** minutes of a category, of the apps no rule names or of the unlisted rest */
const PartSchema = z.object({ key: z.string(), minutes: z.number() });
export type PartView = z.output<typeof PartSchema>;

export const ColumnSchema = z.object({
  from: Day,
  total: z.number(),
  /** days of the column that have figures */
  days: z.number(),
  parts: z.array(PartSchema),
});
export type ColumnView = z.output<typeof ColumnSchema>;

export const ShareSchema = PartSchema.extend({
  share: z.number(),
  /** minutes a day against the earlier period, null with too few days to compare */
  change: z.number().nullable(),
});
export type ShareView = z.output<typeof ShareSchema>;

export const AppSchema = z.object({
  key: z.string(),
  name: z.string(),
  kind: z.enum(ITEM_KINDS),
  minutes: z.number(),
  categoryId: Id.nullable(),
});
export type AppView = z.output<typeof AppSchema>;

export const LimitSchema = z.object({
  id: Id,
  categoryId: Id.nullable(),
  period: z.enum(LIMIT_PERIODS),
  minutes: z.number(),
  channel: z.enum(CHANNELS),
  enabled: z.boolean(),
});
export type LimitView = z.output<typeof LimitSchema>;

const LimitStateSchema = LimitSchema.extend({
  from: Day,
  used: z.number(),
  over: z.boolean(),
});
export type LimitStateView = z.output<typeof LimitStateSchema>;

export const OverviewSchema = z.object({
  today: Day,
  period: z.enum(PERIODS),
  date: Day,
  from: Day,
  /** the day after the last one */
  to: Day,
  total: z.number(),
  days: z.number(),
  average: z.number(),
  change: z.number().nullable(),
  columns: z.array(ColumnSchema),
  shares: z.array(ShareSchema),
  apps: z.array(AppSchema),
  appCount: z.number(),
  devices: z.array(z.object({ device: z.enum(DEVICES), minutes: z.number() })),
  categories: z.array(CategorySchema),
  limits: z.array(LimitStateSchema),
  /** the newest day with any figures, null before the first one */
  latest: Day.nullable(),
});
export type Overview = z.output<typeof OverviewSchema>;

const DayRecordSchema = z.object({
  date: Day,
  device: z.enum(DEVICES),
  totalMinutes: z.number().nullable(),
  items: z.array(ItemSchema),
});

export const DayViewSchema = z.object({ record: DayRecordSchema.nullable() });

export const TrendsSchema = z.object({
  today: Day,
  categories: z.array(CategorySchema),
  /** averages of a day with figures, oldest week first */
  weeks: z.array(ColumnSchema),
  rows: z.array(
    z.object({
      key: z.string(),
      points: z.array(z.number()),
      latest: z.number(),
      change: z.number().nullable(),
    }),
  ),
});
export type Trends = z.output<typeof TrendsSchema>;

export const RuleViewSchema = z.object({
  id: Id,
  pattern: z.string(),
  match: z.enum(MATCHES),
  categoryId: Id,
});
export type RuleView = z.output<typeof RuleViewSchema>;

export const SettingsViewSchema = z.object({
  categories: z.array(CategorySchema.extend({ color: z.enum(COLORS), minutes: z.number() })),
  rules: z.array(RuleViewSchema),
  limits: z.array(LimitStateSchema),
  /** apps of the last month that no rule names */
  unsorted: z.array(AppSchema),
});
export type SettingsView = z.output<typeof SettingsViewSchema>;

export const ScreenshotSchema = z.object({
  id: Id,
  status: z.enum(SCREENSHOT_STATUSES),
  date: Day,
  device: z.enum(DEVICES).nullable(),
  error: z.enum(ERROR_CODES).nullable(),
  stale: z.boolean(),
  reports: z.array(ReportSchema),
  createdAt: z.string(),
});
export type ScreenshotView = z.output<typeof ScreenshotSchema>;

export const ScreenshotsSchema = z.object({ screenshots: z.array(ScreenshotSchema) });

export const UploadBodySchema = z.object({
  images: z
    .array(z.base64().max(Math.ceil(MAX_IMAGE_BYTES / 3) * 4))
    .min(1)
    .max(MAX_IMAGES),
  date: Day.optional(),
  device: z.enum(DEVICES).optional(),
});
export type UploadBody = z.input<typeof UploadBodySchema>;

export const AcceptBodySchema = z.object({
  reports: z.array(ReportSchema).min(1).max(MAX_REPORTS),
});

export const DoneSchema = z.object({ done: z.literal(true) });
export const CreatedSchema = z.object({ id: Id });

export const ErrorBodySchema = z.object({ code: z.enum(ERROR_CODES) });
