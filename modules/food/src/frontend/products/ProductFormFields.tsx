import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Input } from "@mosaic/ui/components/ui/input";
import { Switch } from "@mosaic/ui/components/ui/switch";
import { CookingPot, Package } from "@phosphor-icons/react";
import { PRODUCT_KINDS } from "../../shared/kinds.ts";
import { MAX_BRAND, MAX_NAME } from "../../shared/limits.ts";
import { Field } from "../common/Field.tsx";
import { NumberField } from "../common/NumberField.tsx";
import { PER_100, type ProductForm } from "./product-form.ts";
import { RecipeFields } from "./RecipeFields.tsx";

const ICONS = { food: Package, recipe: CookingPot } as const;

export function ProductFormFields({
  form,
  isNew,
  onChange,
}: {
  form: ProductForm;
  /** the kind of a saved record stays what it is */
  isNew: boolean;
  onChange: (form: ProductForm) => void;
}) {
  const t = useT();
  return (
    <div className="flex flex-col gap-4">
      {isNew && (
        <Segmented
          label={t("product.kind")}
          value={form.kind}
          onChange={(kind) => onChange({ ...form, kind })}
          options={PRODUCT_KINDS.map((value) => ({
            value,
            label: t(`product.${value}`),
            icon: ICONS[value],
          }))}
        />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("product.name")}>
          {(id) => (
            <Input
              id={id}
              maxLength={MAX_NAME}
              value={form.name}
              onChange={(event) => onChange({ ...form, name: event.target.value })}
            />
          )}
        </Field>
        <Field label={t("product.brand")}>
          {(id) => (
            <Input
              id={id}
              maxLength={MAX_BRAND}
              value={form.brand}
              onChange={(event) => onChange({ ...form, brand: event.target.value })}
            />
          )}
        </Field>
      </div>
      {form.kind === "food" ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="text-meta mb-2 font-mono text-[11px] uppercase">
            {t("preview.per100")}
          </legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PER_100.map((name) => (
              <NumberField
                key={name}
                label={t(name === "kcal" ? "unit.kcal" : `macro.${name}`)}
                value={form[name]}
                onChange={(value) => onChange({ ...form, [name]: value })}
              />
            ))}
          </div>
        </fieldset>
      ) : (
        <RecipeFields form={form} onChange={onChange} />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <NumberField
          label={t("product.portion")}
          value={form.portionGrams}
          onChange={(portionGrams) => onChange({ ...form, portionGrams })}
        />
        <Field label={t("product.barcode")}>
          {(id) => (
            <Input
              id={id}
              inputMode="numeric"
              className="font-mono"
              value={form.barcode}
              onChange={(event) => onChange({ ...form, barcode: event.target.value })}
            />
          )}
        </Field>
      </div>
      <label className="flex items-center justify-between gap-3 text-[13px]">
        {t("products.favorite")}
        <Switch
          checked={form.favorite}
          onCheckedChange={(favorite) => onChange({ ...form, favorite })}
        />
      </label>
      {form.origin === "openfoodfacts" && (
        <p className="text-meta text-xs">{t("product.fromOnline")}</p>
      )}
    </div>
  );
}
