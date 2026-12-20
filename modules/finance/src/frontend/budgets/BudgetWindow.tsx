import { useLastOpened } from "@mosaic/sdk/frontend";
import { FailedDialog } from "../common/FailedDialog.tsx";
import { useLost } from "../common/use-lost.ts";
import type { Book, Budgets } from "../../shared/contract.ts";
import { BudgetDialog } from "./BudgetDialog.tsx";

/** The window over a budget of an address, or over a new one */
export function BudgetWindow({
  adding,
  id,
  budgets,
  book,
  onClose,
}: {
  adding: boolean;
  id: string | undefined;
  budgets: Budgets;
  book: Book;
  onClose: () => void;
}) {
  const found = budgets.budgets.find((budget) => budget.id === id);
  const shown = useLastOpened(adding ? "new" : (found?.id ?? null));
  const lost = useLost(id, found !== undefined);
  if (lost && !adding) return <FailedDialog open onClose={onClose} />;
  if (!shown) return null;
  return (
    <BudgetDialog
      key={shown.opening}
      open={adding || found !== undefined}
      budget={budgets.budgets.find((budget) => budget.id === shown.value)}
      budgets={budgets}
      book={book}
      onClose={onClose}
    />
  );
}
