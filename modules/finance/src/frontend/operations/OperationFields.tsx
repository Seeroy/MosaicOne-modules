import { useT } from "@mosaic/sdk/frontend";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Input } from "@mosaic/ui/components/ui/input";
import { Textarea } from "@mosaic/ui/components/ui/textarea";
import { ArrowDownLeft, ArrowsLeftRight, ArrowUpRight } from "@phosphor-icons/react";
import type { Book } from "../../shared/contract.ts";
import { symbolOf } from "../../shared/currencies.ts";
import { MAX_MERCHANT, MAX_NOTE } from "../../shared/limits.ts";
import { Field } from "../common/Field.tsx";
import { AccountSelect } from "./AccountSelect.tsx";
import { CategorySelect } from "./CategorySelect.tsx";
import { AUTO, type Currencies, type Form } from "./operation-draft.ts";
import { RememberRule } from "./RememberRule.tsx";

export function OperationFields({
  form,
  before,
  book,
  currencies,
  saved,
  locked,
  onChange,
}: {
  form: Form;
  before: Form;
  book: Book;
  currencies: Currencies;
  saved: boolean;
  /** the sum and the day come from the code of a receipt and stay as it has them */
  locked: boolean;
  onChange: (patch: Partial<Form>) => void;
}) {
  const t = useT();
  const transfer = form.kind === "transfer";
  const kinds = [
    { value: "expense", label: t("kind.expense"), icon: ArrowUpRight },
    { value: "income", label: t("kind.income"), icon: ArrowDownLeft },
    { value: "transfer", label: t("kind.transfer"), icon: ArrowsLeftRight },
  ] as const;
  // a rule is offered once a category was picked for something that has a name
  const teachable =
    saved && !transfer && form.category !== before.category && form.merchant.trim().length >= 2;
  return (
    <>
      {!locked && (
        <Segmented
          label={t("fields.kind")}
          options={kinds}
          value={form.kind}
          onChange={(kind) => onChange({ kind, category: saved ? "none" : AUTO })}
        />
      )}
      <Field
        label={`${t("fields.amount")}, ${symbolOf(currencies.from)}`}
        hint={locked ? t("receipt.locked") : undefined}
      >
        {(id) => (
          <Input
            id={id}
            value={form.amount}
            inputMode="decimal"
            autoComplete="off"
            readOnly={locked}
            autoFocus={!saved && !locked}
            onChange={(event) => onChange({ amount: event.target.value })}
            className="h-14 font-mono text-2xl tabular-nums"
          />
        )}
      </Field>
      <div className="flex flex-wrap gap-3">
        <Field label={t(transfer ? "fields.from" : "fields.account")}>
          {(id) => (
            <AccountSelect
              id={id}
              accounts={book.accounts}
              value={form.accountId}
              onChange={(accountId) => onChange({ accountId })}
            />
          )}
        </Field>
        {transfer ? (
          <Field label={t("fields.to")}>
            {(id) => (
              <AccountSelect
                id={id}
                accounts={book.accounts.filter((item) => item.id !== form.accountId)}
                value={form.toAccountId}
                onChange={(toAccountId) => onChange({ toAccountId })}
              />
            )}
          </Field>
        ) : (
          <Field label={t("fields.category")}>
            {(id) => (
              <CategorySelect
                id={id}
                categories={book.categories}
                kind={form.kind === "income" ? "income" : "expense"}
                value={form.category}
                auto={!saved}
                onChange={(category) => onChange({ category })}
              />
            )}
          </Field>
        )}
      </div>
      {transfer && currencies.from !== currencies.to && (
        <Field label={`${t("fields.arrived")}, ${symbolOf(currencies.to)}`}>
          {(id) => (
            <Input
              id={id}
              value={form.toAmount}
              inputMode="decimal"
              onChange={(event) => onChange({ toAmount: event.target.value })}
              className="font-mono"
            />
          )}
        </Field>
      )}
      <div className="flex flex-wrap gap-3">
        <Field label={t("fields.date")}>
          {(id) => (
            <Input
              id={id}
              type="date"
              max={book.today}
              value={form.date}
              readOnly={locked}
              onChange={(event) => onChange({ date: event.target.value })}
              className="font-mono"
            />
          )}
        </Field>
        <Field label={t("fields.time")}>
          {(id) => (
            <Input
              id={id}
              type="time"
              value={form.time}
              readOnly={locked}
              onChange={(event) => onChange({ time: event.target.value })}
              className="font-mono"
            />
          )}
        </Field>
      </div>
      {!transfer && (
        <Field label={t("fields.merchant")}>
          {(id) => (
            <Input
              id={id}
              value={form.merchant}
              maxLength={MAX_MERCHANT}
              onChange={(event) => onChange({ merchant: event.target.value })}
            />
          )}
        </Field>
      )}
      {teachable && (
        <RememberRule
          merchant={form.merchant}
          checked={form.remember}
          onChange={(remember) => onChange({ remember })}
        />
      )}
      <Textarea
        value={form.note}
        maxLength={MAX_NOTE}
        placeholder={t("fields.note")}
        aria-label={t("fields.note")}
        onChange={(event) => onChange({ note: event.target.value })}
      />
    </>
  );
}
