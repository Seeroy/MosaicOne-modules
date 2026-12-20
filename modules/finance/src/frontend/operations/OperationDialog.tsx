import { RelatedRecords, useT } from "@mosaic/sdk/frontend";
import { EditorDialog } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Receipt, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { Book, OperationView } from "../../shared/contract.ts";
import { useFinanceAction } from "../api/use-finance-action.ts";
import { DraftNotes } from "./DraftNotes.tsx";
import { formOfOrigin } from "./form-of-origin.ts";
import { addCall, changeCall, type Form, problemOf } from "./operation-draft.ts";
import { OperationFields } from "./OperationFields.tsx";
import type { Editing } from "./OperationWindow.tsx";

export type Origin =
  | Exclude<Editing, { kind: "saved" }>
  | { kind: "saved"; operation: OperationView };

/** One operation: a new one, a read one waiting for a yes, or one of the journal */
export function OperationDialog({
  open,
  from,
  book,
  onClose,
}: {
  open: boolean;
  from: Origin;
  book: Book;
  onClose: () => void;
}) {
  const t = useT();
  const { act, busy } = useFinanceAction();
  const saved = from.kind === "saved" ? from.operation : undefined;
  const [base] = useState(() => formOfOrigin(from, book));
  const [form, setForm] = useState<Form>(base.form);
  const set = (patch: Partial<Form>): void => setForm({ ...form, ...patch });
  const currencyOf = (id: string) => book.accounts.find((item) => item.id === id)?.currency;
  const own = currencyOf(form.accountId) ?? base.currency;
  const currencies = { from: own, to: currencyOf(form.toAccountId) ?? own };
  const problem = problemOf(form, currencies, book.today);
  const changed = JSON.stringify(form) !== JSON.stringify(base.form);
  const qr = from.kind === "draft" ? from.draft.qr : null;
  const read = from.kind === "draft";

  const save = async (): Promise<void> => {
    const call = saved
      ? changeCall(saved.id, base.form, form, currencies)
      : addCall(form, currencies, qr);
    if (await act(call.tool, call.input)) onClose();
  };
  const remove = async (id: string): Promise<void> => {
    if (await act("finance.remove", { id })) onClose();
  };

  return (
    <EditorDialog
      open={open}
      onClose={onClose}
      name={saved?.merchant}
      mark={
        <EditorMark>
          <Receipt weight="duotone" />
        </EditorMark>
      }
      label={saved ? t("operation.title") : read ? t("operation.check") : t("operation.new")}
      dirty={saved ? changed : read || changed}
      saving={busy}
      canSave={problem === null && (!saved || changed)}
      onSave={() => void save()}
      actions={
        saved && (
          <Tooltip content={t("operation.delete")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("operation.delete")}
              disabled={busy}
              // the hub asks before anything is deleted
              onClick={() => void remove(saved.id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      {from.kind === "draft" && from.read && <DraftNotes read={from.read} />}
      <OperationFields
        form={form}
        book={book}
        currencies={currencies}
        saved={saved !== undefined}
        before={base.form}
        locked={qr !== null}
        onChange={set}
      />
      {problem && (changed || read) && (
        <p role="alert" className="text-danger text-[13px]">
          {t(`problems.${problem}`)}
        </p>
      )}
      {saved && <RelatedRecords entity="operation" id={saved.id} />}
    </EditorDialog>
  );
}
