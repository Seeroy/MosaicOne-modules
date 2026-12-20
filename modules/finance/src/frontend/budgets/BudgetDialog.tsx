import { useLocale, useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { SelectField } from "@mosaic/ui/components/select-field";
import { Button } from "@mosaic/ui/components/ui/button";
import { Input } from "@mosaic/ui/components/ui/input";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Coins, Target, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { Book, Budgets, BudgetView } from "../../shared/contract.ts";
import { symbolOf } from "../../shared/currencies.ts";
import { amountOfMinor, decimalOfMinor, minorOfTyped } from "../../shared/money.ts";
import { useFinanceAction } from "../api/use-finance-action.ts";
import { CATEGORY_ICON } from "../common/category-icons.ts";
import { Field } from "../common/Field.tsx";
import { money } from "../common/format.ts";

/** the choice that stands for all spending */
const ALL = "all";

export function BudgetDialog({
  open,
  budget,
  budgets,
  book,
  onClose,
}: {
  open: boolean;
  budget: BudgetView | undefined;
  budgets: Budgets;
  book: Book;
  onClose: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { act, busy } = useFinanceAction();
  const taken = new Set(budgets.budgets.map((item) => item.categoryId ?? ALL));
  const free = [
    { value: ALL, label: t("budget.all"), icon: Coins },
    ...book.categories
      .filter((item) => item.kind === "expense" && !item.archived)
      .map((item) => ({ value: item.id, label: item.name, icon: CATEGORY_ICON[item.icon] })),
  ].filter((option) => !taken.has(option.value));
  const currency = budget?.currency ?? book.base;
  const initial = budget ? decimalOfMinor(budget.limit, currency).replace(/\.00$/, "") : "";
  const [category, setCategory] = useState(free[0]?.value ?? ALL);
  const [amount, setAmount] = useState(initial);
  const minor = minorOfTyped(amount, currency);
  const valid = minor !== null && minor > 0 && (budget !== undefined || free.length > 0);
  const chosen = budget ? (budget.categoryId ?? ALL) : category;
  const usual = budgets.usual.find((item) => (item.categoryId ?? ALL) === chosen)?.amount;

  const save = async (): Promise<void> => {
    if (minor === null) return;
    const input = {
      category: chosen === ALL ? null : chosen,
      amount: amountOfMinor(minor, currency),
      currency,
    };
    if (await act("finance.save_budget", input)) onClose();
  };
  const remove = async (id: string): Promise<void> => {
    if (await act("finance.remove_budget", { id })) onClose();
  };

  return (
    <EditorDialog
      open={open}
      onClose={onClose}
      name={budget?.name}
      mark={
        <EditorMark>
          <Target weight="duotone" />
        </EditorMark>
      }
      label={budget ? t("budget.title") : t("budget.new")}
      dirty={amount !== initial}
      saving={busy}
      canSave={valid && (!budget || amount !== initial)}
      onSave={() => void save()}
      actions={
        budget && (
          <Tooltip content={t("budget.delete")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("budget.delete")}
              disabled={busy}
              onClick={() => void remove(budget.id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      {budget ? (
        <h2 className="text-2xl font-semibold tracking-tight">{budget.name}</h2>
      ) : (
        <Field label={t("budget.category")}>
          {(id) => (
            <SelectField
              id={id}
              options={free}
              value={free.length === 0 ? null : category}
              disabled={free.length === 0}
              placeholder={t("budget.noneFree")}
              onValueChange={setCategory}
            />
          )}
        </Field>
      )}
      <Field
        label={`${t("budget.limit")}, ${symbolOf(currency)}`}
        hint={
          usual ? t("budget.usual", { sum: money(usual, book.base, locale) }) : t("budget.warns")
        }
      >
        {(id) => (
          <Input
            id={id}
            value={amount}
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            onChange={(event) => setAmount(event.target.value)}
            className="h-14 font-mono text-2xl tabular-nums"
          />
        )}
      </Field>
      {amount !== "" && (minor === null || minor <= 0) && (
        <p role="alert" className="text-danger text-[13px]">
          {t("problems.amount")}
        </p>
      )}
    </EditorDialog>
  );
}
