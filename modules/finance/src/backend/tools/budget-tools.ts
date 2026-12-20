import { callLine, defineTool, type ToolDefinition } from "@mosaic/sdk";
import type { z } from "zod";
import { RemoveInput, SaveBudgetInput } from "../../shared/input.ts";
import { openBook } from "../actions/book.ts";
import {
  budgetName,
  budgetScreen,
  mustBudget,
  planBudget,
  removeBudget,
  saveBudget,
  undoSaveBudget,
} from "../actions/budgets.ts";
import { changed } from "../actions/changed.ts";
import { budgetBrief } from "../present.ts";
import { summaryText } from "../preview.ts";
import type { Services } from "../services.ts";
import { moneyText } from "../words.ts";
import { LABELS } from "./labels.ts";
import { BudgetSnapshot } from "./snapshots.ts";
import { undoable } from "./undoable.ts";

export function budgetTools(services: Services): ToolDefinition[] {
  const save = defineTool({
    name: "finance.save_budget",
    label: LABELS.saveBudget,
    summary: async ({ input, ctx }) => {
      const { fields, book } = await planBudget(services, ctx, input);
      const sum = moneyText(fields.amount, fields.currency, ctx.locale);
      return callLine(
        LABELS.saveBudget,
        ctx.locale,
        `${budgetName(fields, book, ctx.locale)}, ${sum}`,
      );
    },
    description:
      "Set or change a monthly budget of an expense category, or of all spending when category is left out. The owner is warned at 80% and at 100%",
    kind: "write",
    reversible: true,
    input: SaveBudgetInput,
    ...undoable(services, "save_budget", BudgetSnapshot, {
      run: async (input: z.output<typeof SaveBudgetInput>, ctx) => {
        const done = await saveBudget(services, ctx, input);
        await changed(services, ctx, done.id);
        return done;
      },
      back: async (done, ctx) => {
        await undoSaveBudget(services, ctx.userId, done);
        await changed(services, ctx, done.id);
      },
      answer: async ({ id }, ctx) => {
        const found = (await budgetScreen(services, ctx)).budgets.find((item) => item.id === id);
        return found ? budgetBrief(found, ctx.locale) : { id };
      },
    }),
  });

  const lineOf = async (id: string, userId: string, locale: string): Promise<string> => {
    const budget = await mustBudget(services, userId, id);
    const name = budgetName(budget, await openBook(services, userId), locale);
    return `${name}, ${moneyText(budget.amount, budget.currency, locale)}`;
  };

  const remove = defineTool({
    name: "finance.remove_budget",
    label: LABELS.removeBudget,
    summary: async ({ input, ctx }) =>
      callLine(LABELS.removeBudget, ctx.locale, await lineOf(input.id, ctx.userId, ctx.locale)),
    description: "Remove a budget by its id; the operations are not touched",
    kind: "destructive",
    input: RemoveInput,
    preview: async ({ input, ctx }) => summaryText(await lineOf(input.id, ctx.userId, ctx.locale)),
    run: async ({ input, ctx }) => {
      await removeBudget(services, ctx.userId, input.id);
      await changed(services, ctx, input.id);
      return { removed: true };
    },
  });

  return [save, remove];
}
