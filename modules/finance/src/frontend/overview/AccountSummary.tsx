import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { Wallet } from "@phosphor-icons/react";
import type { Book } from "../../shared/contract.ts";
import { ACCOUNT_ICON } from "../common/account-icons.ts";
import { money } from "../common/format.ts";
import { SectionCard } from "../common/SectionCard.tsx";

export function AccountSummary({ book, onOpen }: { book: Book; onOpen: () => void }) {
  const t = useT();
  const locale = useLocale();
  const open = book.accounts.filter((account) => !account.archived);
  return (
    <SectionCard
      icon={Wallet}
      title={t("accounts.title")}
      meta={open.length > 1 ? money(book.total, book.base, locale) : undefined}
      actions={
        <Button variant="ghost" size="sm" onClick={onOpen}>
          {t("all")}
        </Button>
      }
    >
      {open.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("accounts.emptyShort")}</p>
      ) : (
        <ul className="divide-border flex flex-col divide-y divide-dashed">
          {open.map((account) => {
            const IconComponent = ACCOUNT_ICON[account.kind];
            return (
              <li key={account.id} className="flex items-center gap-2 py-2 text-sm">
                <IconComponent
                  weight="duotone"
                  className="text-accent-text size-4 shrink-0"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate">{account.name}</span>
                <span
                  className={`font-mono tabular-nums ${account.balance < 0 ? "text-danger" : ""}`}
                >
                  {money(account.balance, account.currency, locale)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
