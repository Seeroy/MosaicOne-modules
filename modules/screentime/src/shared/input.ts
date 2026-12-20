import { z } from "zod";
import { isDay } from "./days.ts";
import { CHANNELS, COLORS, DEVICES, ITEM_KINDS, LIMIT_PERIODS, MATCHES } from "./kinds.ts";
import {
  MAX_CATEGORY_NAME,
  MAX_ITEMS,
  MAX_NAME,
  MAX_WEEK_MINUTES,
  MINUTES_IN_DAY,
} from "./limits.ts";

export const Id = z.uuid();
export const Day = z.string().refine(isDay, "a real day YYYY-MM-DD");
export const Minutes = z.number().int().min(1).max(MINUTES_IN_DAY);
export const DeviceSchema = z
  .enum(DEVICES)
  .describe("mac, iphone (also iPad), android or other; Digital Wellbeing is android");
export const Name = z.string().trim().min(1).max(MAX_NAME);
export const CategoryName = z.string().trim().min(1).max(MAX_CATEGORY_NAME);

export const ItemSchema = z.object({
  name: Name.describe("the app or site exactly as written"),
  kind: z
    .enum(ITEM_KINDS)
    .optional()
    .describe("`site` for a web address, told from the name when left out"),
  minutes: Minutes.describe("whole minutes: `1 h 20 min` is 80"),
});
export type Item = z.output<typeof ItemSchema>;

export const ReportSchema = z.object({
  date: Day.describe("the day the figures are of"),
  device: DeviceSchema,
  totalMinutes: Minutes.nullable()
    .optional()
    .describe("the total of the whole day as the system shows it, null or left out when not shown"),
  items: z.array(ItemSchema).max(MAX_ITEMS).describe("every app and site that is listed"),
});
export type Report = z.output<typeof ReportSchema>;

export const CategoryFieldsSchema = z.object({
  id: Id.optional(),
  name: CategoryName,
  color: z.enum(COLORS),
});
export type CategoryFields = z.output<typeof CategoryFieldsSchema>;

export const RuleFieldsSchema = z.object({
  pattern: Name,
  match: z.enum(MATCHES),
  categoryId: Id,
});
export type RuleFields = z.output<typeof RuleFieldsSchema>;

export const LimitFieldsSchema = z.object({
  /** null limits all the screen time */
  categoryId: Id.nullable(),
  period: z.enum(LIMIT_PERIODS),
  minutes: z.number().int().min(1).max(MAX_WEEK_MINUTES),
  channel: z.enum(CHANNELS),
  enabled: z.boolean(),
});
export type LimitFields = z.output<typeof LimitFieldsSchema>;
