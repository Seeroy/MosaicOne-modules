import { CreditCard, type Icon, Money, PiggyBank, Wallet } from "@phosphor-icons/react";
import type { AccountKind } from "../../shared/kinds.ts";

export const ACCOUNT_ICON: Readonly<Record<AccountKind, Icon>> = {
  card: CreditCard,
  cash: Money,
  savings: PiggyBank,
  other: Wallet,
};
