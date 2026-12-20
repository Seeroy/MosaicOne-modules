import { useT } from "@mosaic/sdk/frontend";
import { EditorDialog, editorTitle } from "@mosaic/ui/components/editor-dialog";
import { EditorMark } from "@mosaic/ui/components/editor-mark";
import { Button } from "@mosaic/ui/components/ui/button";
import { Tooltip } from "@mosaic/ui/components/ui/tooltip";
import { Trash, Wallet } from "@phosphor-icons/react";
import { useState } from "react";
import type { AccountView, Book } from "../../shared/contract.ts";
import { MAX_NAME } from "../../shared/limits.ts";
import { useFinanceAction } from "../api/use-finance-action.ts";
import { type AccountForm, accountForm, accountInput, accountProblem } from "./account-form.ts";
import { AccountFields } from "./AccountFields.tsx";
import { OperationsLink } from "./OperationsLink.tsx";

export function AccountDialog({
  open,
  account,
  book,
  onClose,
}: {
  open: boolean;
  account: AccountView | undefined;
  book: Book;
  onClose: () => void;
}) {
  const t = useT();
  const { act, busy } = useFinanceAction();
  const [base] = useState(() => accountForm(account, book));
  const [form, setForm] = useState(base);
  const set = (patch: Partial<AccountForm>): void => setForm({ ...form, ...patch });
  const problem = accountProblem(form, account?.id, book);
  const changed = JSON.stringify(form) !== JSON.stringify(base);
  const used = (account?.operations ?? 0) > 0;

  const save = async (): Promise<void> => {
    if (await act("finance.save_account", accountInput(form, account?.id))) onClose();
  };
  const remove = async (id: string): Promise<void> => {
    if (await act("finance.remove_account", { id })) onClose();
  };

  return (
    <EditorDialog
      open={open}
      onClose={onClose}
      name={account?.name}
      mark={
        <EditorMark>
          <Wallet weight="duotone" />
        </EditorMark>
      }
      label={account ? t("accounts.one") : t("accounts.new")}
      dirty={changed}
      saving={busy}
      canSave={problem === null && (!account || changed)}
      onSave={() => void save()}
      actions={
        account &&
        !used && (
          <Tooltip content={t("accounts.delete")}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("accounts.delete")}
              disabled={busy}
              onClick={() => void remove(account.id)}
            >
              <Trash />
            </Button>
          </Tooltip>
        )
      }
    >
      <input
        value={form.name}
        maxLength={MAX_NAME}
        autoFocus={!account}
        placeholder={t("accounts.name")}
        aria-label={t("accounts.name")}
        onChange={(event) => set({ name: event.target.value })}
        className={editorTitle}
      />
      <AccountFields form={form} used={used} onChange={set} />
      {changed && problem && problem !== "name" && (
        <p role="alert" className="text-danger text-[13px]">
          {t(`problems.${problem}`)}
        </p>
      )}
      {account && used && <OperationsLink account={account} />}
    </EditorDialog>
  );
}
