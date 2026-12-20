import { useT } from "@mosaic/sdk/frontend";
import type { AccountView } from "../../shared/contract.ts";
import type { Currency } from "../../shared/currencies.ts";
import { AccountCard } from "./AccountCard.tsx";

export function AccountGrid({
  accounts,
  base,
  onOpen,
}: {
  accounts: readonly AccountView[];
  base: Currency;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const open = accounts.filter((account) => !account.archived);
  const archived = accounts.filter((account) => account.archived);
  const grid = (items: readonly AccountView[]) => (
    <ul className="grid gap-4 min-[560px]:grid-cols-2 min-[900px]:grid-cols-3">
      {items.map((account) => (
        <li key={account.id}>
          <AccountCard account={account} base={base} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
  return (
    <>
      {grid(open)}
      {archived.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-muted-foreground text-sm font-medium">{t("accounts.archived")}</h2>
          {grid(archived)}
        </section>
      )}
    </>
  );
}
