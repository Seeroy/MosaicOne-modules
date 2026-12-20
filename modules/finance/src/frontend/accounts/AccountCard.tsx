import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Badge } from "@mosaic/ui/components/ui/badge";
import { Card } from "@mosaic/ui/components/ui/card";
import { cn } from "@mosaic/ui/lib/utils";
import type { AccountView } from "../../shared/contract.ts";
import type { Currency } from "../../shared/currencies.ts";
import { ACCOUNT_ICON } from "../common/account-icons.ts";
import { money } from "../common/format.ts";

export function AccountCard({
  account,
  base,
  onOpen,
}: {
  account: AccountView;
  base: Currency;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const IconComponent = ACCOUNT_ICON[account.kind];
  return (
    <Card className={cn("h-full p-0", account.archived && "opacity-70")}>
      <button
        type="button"
        onClick={() => onOpen(account.id)}
        className="focus-visible:ring-ring rounded-card flex h-full w-full cursor-pointer flex-col gap-3 p-4 text-left outline-none focus-visible:ring-2"
      >
        <span className="flex items-center gap-2">
          <IconComponent
            weight="duotone"
            className="text-accent-text size-5 shrink-0"
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{account.name}</span>
          {account.isDefault && <Badge variant="secondary">{t("accounts.default")}</Badge>}
        </span>
        <span
          className={cn(
            "font-mono text-2xl font-semibold tabular-nums",
            account.balance < 0 && "text-danger",
          )}
        >
          {money(account.balance, account.currency, locale)}
        </span>
        <span className="text-meta text-xs">
          {account.currency !== base && account.inBase !== null
            ? `≈ ${money(account.inBase, base, locale)}`
            : t(`accountKind.${account.kind}`)}
        </span>
      </button>
    </Card>
  );
}
