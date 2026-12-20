import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import { cookedOf } from "../../domain/recipe.ts";
import { portionOf } from "../../domain/nutrition.ts";
import { kcalText, macroText } from "../../shared/format.ts";
import { MAX_ITEMS } from "../../shared/limits.ts";
import { AddFood } from "../add/AddFood.tsx";
import { NumberField } from "../common/NumberField.tsx";
import { type Chosen, sourceOf } from "../editor/found-item.ts";
import { IngredientRow } from "./IngredientRow.tsx";
import {
  type IngredientForm,
  ingredientForm,
  type ProductForm,
  readProduct,
} from "./product-form.ts";

/** The foods of a dish and its weight when ready; what 100 g hold is counted here and shown */
export function RecipeFields({
  form,
  onChange,
}: {
  form: ProductForm;
  onChange: (form: ProductForm) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const read = readProduct({ ...form, name: form.name || "?" });
  const cooked = read?.kind === "recipe" ? cookedOf(read.ingredients, read.cookedGrams) : null;
  const items = (ingredients: IngredientForm[]): void => onChange({ ...form, ingredients });
  const add = (chosen: Chosen): void => {
    const food = sourceOf(chosen);
    items([
      ...form.ingredients,
      ingredientForm(
        {
          name: food.name,
          grams: food.portionGrams ?? 100,
          ...portionOf(food, 100),
        },
        locale,
      ),
    ]);
  };
  return (
    <>
      {form.ingredients.length > 0 && (
        <ul className="divide-border divide-y" aria-label={t("product.ingredients")}>
          {form.ingredients.map((item) => (
            <IngredientRow
              key={item.key}
              item={item}
              onChange={(next) => items(form.ingredients.map((old) => (old === item ? next : old)))}
              onRemove={() => items(form.ingredients.filter((old) => old !== item))}
            />
          ))}
        </ul>
      )}
      {form.ingredients.length < MAX_ITEMS && (
        <Disclosure
          title={t("product.addIngredient")}
          defaultOpen={form.ingredients.length === 0}
          titleClassName="text-[13px] font-medium"
        >
          <div className="pt-1">
            <AddFood onPick={add} />
          </div>
        </Disclosure>
      )}
      <NumberField
        label={t("product.cooked")}
        value={form.cookedGrams}
        placeholder={t("product.cookedHint")}
        onChange={(cookedGrams) => onChange({ ...form, cookedGrams })}
      />
      {cooked && (
        <p className="font-mono text-xs tabular-nums" aria-live="polite">
          {t("preview.per100")}: {kcalText(cooked.kcal, t)},{" "}
          {macroText(
            { protein: cooked.protein ?? 0, fat: cooked.fat ?? 0, carbs: cooked.carbs ?? 0 },
            t,
          )}
        </p>
      )}
    </>
  );
}
