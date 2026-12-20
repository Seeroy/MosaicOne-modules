import { useLocale, useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import { ArrowsLeftRight, Question } from "@phosphor-icons/react";
import type { OperationView } from "../../shared/contract.ts";
import { CATEGORY_ICON } from "../common/category-icons.ts";
import { money, shortDay } from "../common/format.ts";

/** One line of the ledger: what, where from and how much */
export function OperationRow({
  operation,
  today,
  onOpen,
}: {
  operation: OperationView;
  /** given where the list is not already cut into days */
  today?: string | undefined;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const transfer = operation.kind === "transfer";
  const IconComponent = transfer
    ? ArrowsLeftRight
    : operation.categoryIcon
      ? CATEGORY_ICON[operation.categoryIcon]
      : Question;
  const category = transfer ? t("kind.transfer") : (operation.categoryName ?? t("noCategory"));
  const title = operation.merchant || category;
  const account = transfer
    ? `${operation.accountName} → ${operation.toAccountName ?? ""}`
    : operation.accountName;
  const details = [
    today === undefined
      ? null
      : operation.date === today
        ? t("today")
        : shortDay(operation.date, locale),
    operation.merchant ? category : null,
    account,
  ];
  const sum = money(operation.amount, operation.currency, locale, {
    signed: operation.kind === "income",
  });
  return (
    <button
      type="button"
      onClick={() => onOpen(operation.id)}
      className="hover:bg-surface-warm focus-visible:ring-ring rounded-small flex min-h-12 w-full cursor-pointer items-center gap-3 px-1 py-1.5 text-left outline-none focus-visible:ring-2"
    >
      <span
        aria-hidden="true"
        className="bg-accent-soft text-accent-text rounded-small grid size-9 shrink-0 place-items-center"
      >
        <IconComponent weight="duotone" className="size-4.5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{title}</span>
        <span className="text-muted-foreground truncate text-xs">
          {details.filter(Boolean).join(" · ")}
        </span>
      </span>
      <span
        className={cn(
          "shrink-0 font-mono text-sm tabular-nums",
          operation.kind === "income" && "text-success",
          transfer && "text-muted-foreground",
        )}
      >
        {operation.kind === "expense" ? `−${sum}` : sum}
      </span>
    </button>
  );
}
