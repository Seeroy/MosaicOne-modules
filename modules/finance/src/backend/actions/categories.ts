import type { OwnerContext } from "@mosaic/sdk";
import { nameOf } from "../../domain/categories.ts";
import type { Category, Rule } from "../../domain/model.ts";
import { plain } from "../../domain/text.ts";
import { FinanceError } from "../../domain/errors.ts";
import type { SaveCategoryInput, SaveRuleInput } from "../../shared/input.ts";
import { MAX_CATEGORIES, MAX_PATTERN, MAX_RULES } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import type { CategoryFields } from "../stores/category-store.ts";
import { categoryNamed, openBook } from "./book.ts";

export interface CategorySaved {
  id: string;
  before: Category | null;
}

export async function saveCategory(
  services: Services,
  who: OwnerContext,
  input: SaveCategoryInput,
): Promise<CategorySaved> {
  const book = await openBook(services, who.userId);
  const before = input.id ? categoryNamed(book, input.id) : null;
  if (!before && (!input.name || !input.kind)) {
    throw new FinanceError("FINANCE_UNKNOWN_CATEGORY", "a new category needs a name and a kind");
  }
  const kind = before?.kind ?? input.kind ?? "expense";
  if (input.name) {
    const wanted = plain(input.name);
    const taken = book.categories.some(
      (item) =>
        item.id !== before?.id &&
        item.kind === kind &&
        [nameOf(item, "ru"), nameOf(item, "en")].some((name) => plain(name) === wanted),
    );
    if (taken) {
      throw new FinanceError("FINANCE_NAME_TAKEN", `there is already "${input.name}"`);
    }
  }
  if (!before && book.categories.length >= MAX_CATEGORIES) {
    throw new FinanceError("FINANCE_LIMIT_REACHED", "too many categories");
  }
  const fields: CategoryFields = {
    kind,
    builtin: before?.builtin ?? null,
    name: input.name ?? before?.name ?? null,
    icon: input.icon ?? before?.icon ?? "other",
    archived: input.archived ?? before?.archived ?? false,
  };
  if (before) {
    await services.categories.update(who.userId, before.id, fields);
    return { id: before.id, before };
  }
  return { id: (await services.categories.insert(who.userId, fields)).id, before: null };
}

export async function undoSaveCategory(
  services: Services,
  userId: string,
  { id, before }: CategorySaved,
): Promise<void> {
  if (!before) return services.categories.remove(userId, id);
  const { id: _, ...fields } = before;
  await services.categories.update(userId, id, fields);
}

export async function categoryUse(
  services: Services,
  who: OwnerContext,
  id: string,
): Promise<{ category: Category; operations: number }> {
  const category = categoryNamed(await openBook(services, who.userId), id);
  const operations = await services.operations.count(who.userId, { categoryId: category.id });
  return { category, operations };
}

export interface RuleSaved {
  id: string;
  replaced: Rule | null;
  /** operations without a category that took the one of the rule */
  applied: string[];
}

export async function saveRule(
  services: Services,
  who: OwnerContext,
  input: SaveRuleInput,
): Promise<RuleSaved> {
  const book = await openBook(services, who.userId);
  const category = categoryNamed(book, input.category);
  const pattern = plain(input.pattern).slice(0, MAX_PATTERN);
  const replaced = book.rules.find((rule) => rule.pattern === pattern) ?? null;
  if (!replaced && book.rules.length >= MAX_RULES) {
    throw new FinanceError("FINANCE_LIMIT_REACHED", "too many rules");
  }
  return services.atomic(async (stores) => {
    const { id } = await stores.rules.put(who.userId, pattern, category.id);
    if (!input.applyToUncategorized) return { id, replaced, applied: [] };
    const open = await stores.operations.list(who.userId, {
      categoryId: null,
      kind: category.kind,
    });
    const applied = open
      .filter((operation) => plain(operation.merchant).includes(pattern))
      .map((operation) => operation.id);
    await stores.operations.setCategory(who.userId, applied, category.id);
    return { id, replaced, applied };
  });
}

export async function undoSaveRule(
  services: Services,
  userId: string,
  { id, replaced, applied }: RuleSaved,
): Promise<void> {
  await services.atomic(async (stores) => {
    if (replaced) await stores.rules.put(userId, replaced.pattern, replaced.categoryId);
    else await stores.rules.remove(userId, id);
    await stores.operations.setCategory(userId, applied, null);
  });
}

export async function removeRule(services: Services, userId: string, id: string): Promise<void> {
  const known = (await services.rules.list(userId)).some((item) => item.id === id);
  if (!known) throw new FinanceError("FINANCE_NOT_FOUND", `no rule ${id}`);
  await services.rules.remove(userId, id);
}
