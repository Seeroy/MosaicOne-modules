import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Textarea } from "@mosaic/ui/components/ui/textarea";
import { PencilSimple } from "@phosphor-icons/react";
import { totalsOf } from "../../domain/nutrition.ts";
import { kcalText, macroText } from "../../shared/format.ts";
import { MEAL_KINDS } from "../../shared/kinds.ts";
import { MAX_ITEMS, MAX_NOTE } from "../../shared/limits.ts";
import { AddFood } from "../add/AddFood.tsx";
import { Field } from "../common/Field.tsx";
import { MEAL_ICONS } from "../common/meal-icons.ts";
import { readNumber } from "../common/numbers.ts";
import { itemOf } from "./found-item.ts";
import { ItemEditor } from "./ItemEditor.tsx";
import { blankItem, type ItemForm, itemForm, type MealForm } from "./meal-form.ts";

const figure = (text: string): number | null => readNumber(text) ?? null;

/** The fields of one meal, shared by a new entry, a saved one and a read photo */
export function MealFormFields({
  form,
  today,
  onChange,
}: {
  form: MealForm;
  today: string;
  onChange: (form: MealForm) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const totals = totalsOf(
    form.items.map((item) => ({
      kcal: figure(item.kcal) ?? 0,
      protein: figure(item.protein),
      fat: figure(item.fat),
      carbs: figure(item.carbs),
    })),
  );
  const items = (next: ItemForm[]): void => onChange({ ...form, items: next });
  const room = form.items.length < MAX_ITEMS;
  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label={t("field.kind")}
        value={form.kind}
        onChange={(kind) => onChange({ ...form, kind })}
        options={MEAL_KINDS.map((value) => ({
          value,
          label: t(`meal.${value}`),
          icon: MEAL_ICONS[value],
        }))}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("field.date")}>
          {(id) => (
            <Input
              id={id}
              type="date"
              max={today}
              value={form.date}
              onChange={(event) => onChange({ ...form, date: event.target.value })}
            />
          )}
        </Field>
        <Field label={t("field.time")}>
          {(id) => (
            <Input
              id={id}
              type="time"
              value={form.time}
              onChange={(event) => onChange({ ...form, time: event.target.value })}
            />
          )}
        </Field>
      </div>
      {form.items.length > 0 && (
        <>
          <ul className="flex flex-col gap-2">
            {form.items.map((item) => (
              <ItemEditor
                key={item.key}
                item={item}
                onChange={(next) => items(form.items.map((old) => (old === item ? next : old)))}
                onRemove={() => items(form.items.filter((old) => old !== item))}
              />
            ))}
          </ul>
          <p className="font-mono text-xs tabular-nums" aria-live="polite">
            {t("editor.total")}: {kcalText(totals.kcal, t)}, {macroText(totals, t)}
          </p>
        </>
      )}
      {room && (
        <Disclosure
          title={t("editor.add")}
          defaultOpen={form.items.length === 0}
          titleClassName="text-[13px] font-medium"
        >
          <div className="flex flex-col gap-3 pt-1">
            <AddFood
              onPick={(chosen) => items([...form.items, itemForm(itemOf(chosen), locale)])}
            />
            <Button variant="ghost" onClick={() => items([...form.items, blankItem()])}>
              <PencilSimple weight="duotone" aria-hidden="true" />
              {t("editor.byHand")}
            </Button>
          </div>
        </Disclosure>
      )}
      <Field label={t("field.note")}>
        {(id) => (
          <Textarea
            id={id}
            maxLength={MAX_NOTE}
            value={form.note}
            onChange={(event) => onChange({ ...form, note: event.target.value })}
          />
        )}
      </Field>
    </div>
  );
}
