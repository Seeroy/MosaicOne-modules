import { callLine, defineTool, type ToolDefinition, type ToolRunContext } from "@mosaic/sdk";
import { z } from "zod";
import { formatMinutes } from "../../shared/duration.ts";
import { ScreenTimeError } from "../../domain/errors.ts";
import { CategoryName, Id, LimitFieldsSchema, Name, RuleFieldsSchema } from "../../shared/input.ts";
import { CHANNELS, LIMIT_PERIODS, MATCHES } from "../../shared/kinds.ts";
import { MAX_WEEK_MINUTES } from "../../shared/limits.ts";
import { nameKey } from "../../shared/names.ts";
import {
  type Book,
  categoryNamed,
  freeColor,
  readBook,
  saveCategory,
  saveRule,
  takeBackRule,
} from "../actions/book.ts";
import { removeLimit, saveLimit, takeBackLimit } from "../actions/limits.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";

const SetCategory = z.object({
  app: Name.describe("the app or site, as written in the figures"),
  category: CategoryName.describe("name of a category; a new one is made when there is none"),
  match: z
    .enum(MATCHES)
    .default("exact")
    .describe("`contains` puts every name holding this piece into the category"),
});

const SetLimit = z.object({
  category: CategoryName.optional().describe("left out, the limit is on all screen time"),
  period: z.enum(LIMIT_PERIODS).default("day"),
  minutes: z.number().int().min(1).max(MAX_WEEK_MINUTES),
  channel: z
    .enum(CHANNELS)
    .default("notify")
    .describe("`notify` sends a notification, `brief` only mentions it in the brief"),
  enabled: z.boolean().default(true),
});

const RemoveLimit = z.object({
  category: CategoryName.optional().describe("left out, the limit on all screen time"),
  period: z.enum(LIMIT_PERIODS).default("day"),
});

const KeptRule = z.object({
  ruleId: Id,
  before: RuleFieldsSchema.nullable(),
  madeCategory: Id.nullable(),
});

const KeptLimit = z.object({ id: Id, before: LimitFieldsSchema.nullable() });

function categoryId(book: Book, name: string | undefined): string | null {
  if (name === undefined) return null;
  const found = categoryNamed(book, name);
  if (found) return found.id;
  const known = book.categories.map((category) => category.name).join(", ");
  throw new ScreenTimeError("SCREENTIME_NOT_FOUND", `no category ${name}, there are: ${known}`);
}

export function bookTools(services: Services): ToolDefinition[] {
  const limitOf = async (ctx: ToolRunContext, input: z.output<typeof RemoveLimit>) => {
    const book = await readBook(services, ctx);
    return services.limits.find(ctx.userId, categoryId(book, input.category), input.period);
  };

  const setCategory = defineTool({
    name: "screentime.set_category",
    label: LABELS.category,
    summary: ({ input, ctx }) =>
      callLine(LABELS.category, ctx.locale, `${input.app} - ${input.category}`),
    description:
      "Put an app or a site into a category by a rule, which recounts the past too: `count Figma as study`. Can be undone",
    kind: "write",
    reversible: true,
    input: SetCategory,
    run: async ({ input, ctx }) => {
      const book = await readBook(services, ctx);
      const known = categoryNamed(book, input.category);
      const category =
        known ??
        (await saveCategory(services, ctx, { name: input.category, color: freeColor(book) }));
      const before = book.rules.find((rule) => rule.key === nameKey(input.app));
      const rule = await saveRule(services, ctx, {
        pattern: input.app,
        match: input.match,
        categoryId: category.id,
      });
      await services.memory.keep(ctx.userId, "screentime.set_category", input, {
        ruleId: rule.id,
        before: before
          ? { pattern: before.pattern, match: before.match, categoryId: before.categoryId }
          : null,
        madeCategory: known ? null : category.id,
      });
      return { app: input.app, category: category.name, madeCategory: !known };
    },
    undo: async ({ input, ctx }) => {
      const kept = await services.memory.take(
        ctx.userId,
        "screentime.set_category",
        input,
        KeptRule,
      );
      if (kept) await takeBackRule(services, ctx, kept);
    },
  });

  const setLimit = defineTool({
    name: "screentime.set_limit",
    label: LABELS.limit,
    summary: ({ input, ctx }) => {
      const words = wordsOf(ctx.locale);
      const per = input.period === "day" ? words.perDay : words.perWeek;
      return callLine(
        LABELS.limit,
        ctx.locale,
        `${input.category ?? words.allTime}: ${formatMinutes(input.minutes, ctx.locale)} ${per}`,
      );
    },
    description:
      "Set or change a limit of a category or of all screen time, per day or week, or switch it off. A limit only warns, nothing is blocked. Can be undone",
    kind: "write",
    reversible: true,
    input: SetLimit,
    run: async ({ input, ctx }) => {
      const book = await readBook(services, ctx);
      const fields = { ...input, categoryId: categoryId(book, input.category) };
      const before = await services.limits.find(ctx.userId, fields.categoryId, input.period);
      const limit = await saveLimit(services, ctx, fields);
      await services.memory.keep(ctx.userId, "screentime.set_limit", input, {
        id: limit.id,
        before: before && LimitFieldsSchema.parse(before),
      });
      return {
        category: input.category ?? null,
        period: limit.period,
        limit: formatMinutes(limit.minutes, ctx.locale),
        enabled: limit.enabled,
      };
    },
    undo: async ({ input, ctx }) => {
      const kept = await services.memory.take(ctx.userId, "screentime.set_limit", input, KeptLimit);
      if (kept) await takeBackLimit(services, ctx, kept);
    },
  });

  const drop = defineTool({
    name: "screentime.remove_limit",
    label: LABELS.removeLimit,
    summary: ({ input, ctx }) =>
      callLine(LABELS.removeLimit, ctx.locale, input.category ?? wordsOf(ctx.locale).allTime),
    description:
      "Delete a limit for good. To pause one use screentime.set_limit with enabled false",
    kind: "destructive",
    input: RemoveLimit,
    preview: async ({ input, ctx }) => {
      const words = wordsOf(ctx.locale);
      const limit = await limitOf(ctx, input);
      return {
        kind: "properties",
        rows: [
          { label: words.category, value: input.category ?? words.allTime },
          {
            label: words.limit,
            value: limit
              ? `${formatMinutes(limit.minutes, ctx.locale)} ${limit.period === "day" ? words.perDay : words.perWeek}`
              : "-",
          },
        ],
      };
    },
    run: async ({ input, ctx }) => {
      const limit = await limitOf(ctx, input);
      if (!limit) throw new ScreenTimeError("SCREENTIME_NOT_FOUND", "no such limit");
      await removeLimit(services, ctx.userId, limit.id);
      return { removed: true };
    },
  });

  return [setCategory, setLimit, drop];
}
