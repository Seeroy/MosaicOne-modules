import { useT } from "@mosaic/sdk/frontend";
import { SelectField } from "@mosaic/ui/components/select-field";
import type { AccountView } from "../../shared/contract.ts";
import { symbolOf } from "../../shared/currencies.ts";
import { ACCOUNT_ICON } from "../common/account-icons.ts";

export function AccountSelect({
  id,
  accounts,
  value,
  onChange,
}: {
  id: string;
  accounts: readonly AccountView[];
  value: string;
  onChange: (id: string) => void;
}) {
  const t = useT();
  // an archived account is offered only to an operation that already stands on it
  const options = accounts
    .filter((account) => !account.archived || account.id === value)
    .map((account) => ({
      value: account.id,
      label: account.name,
      icon: ACCOUNT_ICON[account.kind],
      hint: symbolOf(account.currency),
    }));
  return (
    <SelectField
      id={id}
      options={options}
      value={value || null}
      disabled={options.length === 0}
      placeholder={t(options.length === 0 ? "accounts.willBeMade" : "accounts.choose")}
      onValueChange={onChange}
    />
  );
}
