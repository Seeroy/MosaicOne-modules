import type { OwnerContext } from "@mosaic/sdk";
import { DEFAULT_CATEGORIES, rulesOf } from "../../domain/defaults.ts";
import type { Category, Rule } from "../../domain/model.ts";
import { ScreenTimeError } from "../../domain/errors.ts";
import type { CategoryFields, RuleFields } from "../../shared/input.ts";
import { COLORS, type Color } from "../../shared/kinds.ts";
import { MAX_CATEGORIES, MAX_RULES } from "../../shared/limits.ts";
import { nameKey } from "../../shared/names.ts";
import type { Services } from "../services.ts";

export interface Book {
  categories: Category[];
  rules: Rule[];
}

const SEEDED = "seeded";

/** the first look of an owner gets the starting categories, once: removed ones do not come back */
export async function readBook(services: Services, who: OwnerContext): Promise<Book> {
  const { userId } = who;
  if ((await services.ctx.kv.get(userId, SEEDED)) === null) {
    const language = who.locale === "ru" ? "ru" : "en";
    await services.atomically(async ({ book }) => {
      for (const [position, wanted] of DEFAULT_CATEGORIES.entries()) {
        const category = await book.addCategory(
          userId,
          { name: wanted.name[language], color: wanted.color },
          position,
        );
        if (!category) continue;
        for (const rule of rulesOf(wanted)) {
          await book.putRule(userId, { ...rule, categoryId: category.id });
        }
      }
    });
    await services.ctx.kv.set(userId, SEEDED, true);
  }
  const [categories, rules] = await Promise.all([
    services.book.categories(userId),
    services.book.rules(userId),
  ]);
  return { categories, rules };
}

export const categoryNamed = (book: Book, name: string): Category | undefined =>
  book.categories.find((category) => nameKey(category.name) === nameKey(name));

export function mustCategory(book: Book, id: string): Category {
  const found = book.categories.find((category) => category.id === id);
  if (!found) throw new ScreenTimeError("SCREENTIME_NOT_FOUND", "no category with this id");
  return found;
}

/** the colour fewest categories wear, in the order of the palette */
export function freeColor(book: Book): Color {
  const worn = (color: Color): number =>
    book.categories.filter((category) => category.color === color).length;
  return COLORS.toSorted((left, right) => worn(left) - worn(right))[0] ?? "tasks";
}

export async function saveCategory(
  services: Services,
  who: OwnerContext,
  fields: CategoryFields,
): Promise<Category> {
  const book = await readBook(services, who);
  const namesake = categoryNamed(book, fields.name);
  if (namesake && namesake.id !== fields.id) {
    throw new ScreenTimeError("SCREENTIME_NAME_TAKEN", fields.name);
  }
  if (fields.id !== undefined) {
    mustCategory(book, fields.id);
    await services.book.changeCategory(who.userId, fields.id, fields);
  } else {
    if (book.categories.length >= MAX_CATEGORIES) {
      throw new ScreenTimeError("SCREENTIME_TOO_MANY", "categories");
    }
    const last = book.categories.at(-1)?.position ?? -1;
    await services.book.addCategory(who.userId, fields, last + 1);
  }
  await services.changed(who.userId);
  const saved = categoryNamed(await readBook(services, who), fields.name);
  if (!saved) throw new ScreenTimeError("SCREENTIME_NOT_FOUND", "the category is gone");
  return saved;
}

export async function removeCategory(
  services: Services,
  userId: string,
  id: string,
): Promise<void> {
  if (!(await services.book.removeCategory(userId, id))) {
    throw new ScreenTimeError("SCREENTIME_NOT_FOUND", "no category with this id");
  }
  await services.changed(userId);
}

export async function saveRule(
  services: Services,
  who: OwnerContext,
  fields: RuleFields,
): Promise<Rule> {
  const book = await readBook(services, who);
  mustCategory(book, fields.categoryId);
  const key = nameKey(fields.pattern);
  if (key === "") throw new ScreenTimeError("SCREENTIME_INVALID", "an empty pattern");
  if (book.rules.length >= MAX_RULES && !book.rules.some((rule) => rule.key === key)) {
    throw new ScreenTimeError("SCREENTIME_TOO_MANY", "rules");
  }
  const rule = await services.book.putRule(who.userId, fields);
  await services.changed(who.userId);
  return rule;
}

export interface RuleDone {
  ruleId: string;
  /** the rule of the same pattern before */
  before: RuleFields | null;
  /** the category made for it */
  madeCategory: string | null;
}

/** takes a rule back; what the owner has removed or filled since stays as it is */
export async function takeBackRule(
  services: Services,
  who: OwnerContext,
  { ruleId, before, madeCategory }: RuleDone,
): Promise<void> {
  const { categories } = await readBook(services, who);
  if (before && categories.some((category) => category.id === before.categoryId)) {
    await services.book.putRule(who.userId, before);
  } else {
    await services.book.removeRule(who.userId, ruleId);
  }
  if (madeCategory !== null) {
    const [rules, limits] = await Promise.all([
      services.book.rules(who.userId),
      services.limits.list(who.userId),
    ]);
    const used = [...rules, ...limits].some((item) => item.categoryId === madeCategory);
    if (!used) await services.book.removeCategory(who.userId, madeCategory);
  }
  await services.changed(who.userId);
}

export async function removeRule(services: Services, userId: string, id: string): Promise<void> {
  if (!(await services.book.removeRule(userId, id))) {
    throw new ScreenTimeError("SCREENTIME_NOT_FOUND", "no rule with this id");
  }
  await services.changed(userId);
}
