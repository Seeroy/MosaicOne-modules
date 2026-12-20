import { useLastOpened } from "@mosaic/sdk/frontend";
import { FailedDialog } from "../common/FailedDialog.tsx";
import { useLost } from "../common/use-lost.ts";
import type { Book } from "../../shared/contract.ts";
import { AccountDialog } from "./AccountDialog.tsx";

/** The window over an account of an address, or over a new one */
export function AccountWindow({
  adding,
  id,
  book,
  onClose,
}: {
  adding: boolean;
  id: string | undefined;
  book: Book;
  onClose: () => void;
}) {
  const found = book.accounts.find((account) => account.id === id);
  const shown = useLastOpened(adding ? "new" : (found?.id ?? null));
  const lost = useLost(id, found !== undefined);
  if (lost && !adding) return <FailedDialog open onClose={onClose} />;
  if (!shown) return null;
  return (
    <AccountDialog
      key={shown.opening}
      open={adding || found !== undefined}
      account={book.accounts.find((account) => account.id === shown.value)}
      book={book}
      onClose={onClose}
    />
  );
}
