import { callLine, defineTool, type ToolDefinition, type ToolRunContext } from "@mosaic/sdk";
import type { z } from "zod";
import { nameOf } from "../../domain/categories.ts";
import {
  RemoveInput,
  SaveAccountInput,
  SaveCategoryInput,
  SaveRuleInput,
} from "../../shared/input.ts";
import {
  planAccount,
  removableAccount,
  saveAccount,
  undoSaveAccount,
} from "../actions/accounts.ts";
import { openBook } from "../actions/book.ts";
import { changed } from "../actions/changed.ts";
import {
  categoryUse,
  removeRule,
  saveCategory,
  saveRule,
  undoSaveCategory,
  undoSaveRule,
} from "../actions/categories.ts";
import { sumLine } from "../present.ts";
import { summaryText } from "../preview.ts";
import type { Services } from "../services.ts";
import { wordsOf } from "../words.ts";
import { LABELS } from "./labels.ts";
import { AccountSnapshot, CategorySnapshot, RuleSnapshot } from "./snapshots.ts";
import { undoable } from "./undoable.ts";

export function bookTools(services: Services): ToolDefinition[] {
  const account = defineTool({
    name: "finance.save_account",
    label: LABELS.saveAccount,
    summary: async ({ input, ctx }) =>
      callLine(
        LABELS.saveAccount,
        ctx.locale,
        (await planAccount(services, ctx, input)).fields.name,
      ),
    description:
      "Add an account, card, cash or savings, or change one by id: name, currency, openingBalance (the money on it before the journal began), isDefault, archived",
    kind: "write",
    reversible: true,
    input: SaveAccountInput,
    ...undoable(services, "save_account", AccountSnapshot, {
      run: async (input: z.output<typeof SaveAccountInput>, ctx) => {
        const done = await saveAccount(services, ctx, input);
        await changed(services, ctx, done.id);
        return done;
      },
      back: async (done, ctx) => {
        await undoSaveAccount(services, ctx.userId, done);
        await changed(services, ctx, done.id);
      },
      answer: async ({ id }, ctx) => {
        const found = (await openBook(services, ctx.userId)).accounts.find(
          (item) => item.id === id,
        );
        return found
          ? { id, name: found.name, opening: sumLine(found.opening, found.currency, ctx.locale) }
          : { id };
      },
    }),
  });

  const removeAccount = defineTool({
    name: "finance.remove_account",
    label: LABELS.removeAccount,
    summary: async ({ input, ctx }) =>
      callLine(
        LABELS.removeAccount,
        ctx.locale,
        (await removableAccount(services, ctx.userId, input.id)).name,
      ),
    description:
      "Delete an account that has no operations. One with operations is archived with finance.save_account",
    kind: "destructive",
    input: RemoveInput,
    preview: async ({ input, ctx }) =>
      summaryText((await removableAccount(services, ctx.userId, input.id)).name),
    run: async ({ input, ctx }) => {
      const found = await removableAccount(services, ctx.userId, input.id);
      await services.accounts.remove(ctx.userId, found.id);
      await changed(services, ctx, found.id);
      return { removed: true };
    },
  });

  const categoryAnswer = async (id: string, ctx: ToolRunContext) => {
    const found = (await openBook(services, ctx.userId)).categories.find((item) => item.id === id);
    return found ? { id, name: nameOf(found, ctx.locale), kind: found.kind } : { id };
  };

  const category = defineTool({
    name: "finance.save_category",
    label: LABELS.saveCategory,
    summary: ({ input, ctx }) => callLine(LABELS.saveCategory, ctx.locale, input.name),
    description:
      "Create a category (name and kind) or change one by id: name, icon, archived. See finance.categories first, the usual ones exist",
    kind: "write",
    reversible: true,
    input: SaveCategoryInput,
    ...undoable(services, "save_category", CategorySnapshot, {
      run: async (input: z.output<typeof SaveCategoryInput>, ctx) => {
        const done = await saveCategory(services, ctx, input);
        await changed(services, ctx, done.id);
        return done;
      },
      back: async (done, ctx) => {
        await undoSaveCategory(services, ctx.userId, done);
        await changed(services, ctx, done.id);
      },
      answer: ({ id }, ctx) => categoryAnswer(id, ctx),
    }),
  });

  const removeCategory = defineTool({
    name: "finance.remove_category",
    label: LABELS.removeCategory,
    summary: async ({ input, ctx }) => {
      const { category: found } = await categoryUse(services, ctx, input.id);
      return callLine(LABELS.removeCategory, ctx.locale, nameOf(found, ctx.locale));
    },
    description:
      "Delete a category: its operations stay without one, its rules and budget are deleted",
    kind: "destructive",
    input: RemoveInput,
    preview: async ({ input, ctx }) => {
      const { category: found, operations } = await categoryUse(services, ctx, input.id);
      const name = nameOf(found, ctx.locale);
      return summaryText(`${name}. ${wordsOf(ctx.locale).categoryGone(operations)}`);
    },
    run: async ({ input, ctx }) => {
      const { category: found } = await categoryUse(services, ctx, input.id);
      // a built-in one would be seeded again only for an owner left with none, so it stays gone
      await services.categories.remove(ctx.userId, found.id);
      await changed(services, ctx, found.id);
      return { removed: true };
    },
  });

  const rule = defineTool({
    name: "finance.save_rule",
    label: LABELS.saveRule,
    summary: ({ input, ctx }) =>
      callLine(LABELS.saveRule, ctx.locale, `${input.pattern} → ${input.category}`),
    description:
      "A rule: an operation whose merchant holds the pattern gets the category, such as `acme market` is groceries. applyToUncategorized also files the old operations without a category",
    kind: "write",
    reversible: true,
    input: SaveRuleInput,
    ...undoable(services, "save_rule", RuleSnapshot, {
      run: async (input: z.output<typeof SaveRuleInput>, ctx) => {
        const done = await saveRule(services, ctx, input);
        await changed(services, ctx, done.id);
        return done;
      },
      back: async (done, ctx) => {
        await undoSaveRule(services, ctx.userId, done);
        await changed(services, ctx, done.id);
      },
      answer: async ({ id, applied }) => ({ id, filed: applied.length }),
    }),
  });

  const dropRule = defineTool({
    name: "finance.remove_rule",
    label: LABELS.removeRule,
    description: "Delete a rule by its id; the operations keep their categories",
    kind: "destructive",
    input: RemoveInput,
    preview: async ({ input, ctx }) => {
      const book = await openBook(services, ctx.userId);
      const found = book.rules.find((item) => item.id === input.id);
      const target = book.categories.find((item) => item.id === found?.categoryId);
      return summaryText(
        found && target ? `${found.pattern} → ${nameOf(target, ctx.locale)}` : input.id,
      );
    },
    run: async ({ input, ctx }) => {
      await removeRule(services, ctx.userId, input.id);
      await changed(services, ctx, input.id);
      return { removed: true };
    },
  });

  return [account, removeAccount, category, removeCategory, rule, dropRule];
}
