import { useLastOpened } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { Book, OperationDraft, ReceiptRead } from "../../shared/contract.ts";
import { useOperation } from "../api/use-finance.ts";
import { FailedDialog } from "../common/FailedDialog.tsx";
import { OperationDialog } from "./OperationDialog.tsx";

export type Editing =
  | { kind: "new"; as?: "transfer" }
  | { kind: "draft"; draft: OperationDraft; read?: ReceiptRead }
  | { kind: "saved"; id: string };

/** The window over a saved operation, a new one or one read from words or a receipt */
export function OperationWindow({
  editing,
  book,
  onClose,
}: {
  editing: Editing | null;
  book: Book;
  onClose: () => void;
}) {
  const shown = useLastOpened(editing);
  const id = shown?.value.kind === "saved" ? shown.value.id : undefined;
  const found = useOperation(id);
  const [read, setRead] = useState<number>();
  if (shown && found.isSuccess && read !== shown.opening) setRead(shown.opening);
  if (!shown) return null;
  const common = { open: editing !== null, book, onClose };
  const value = shown.value;
  if (value.kind !== "saved") {
    return <OperationDialog key={shown.opening} {...common} from={value} />;
  }
  if (!found.data) {
    // the read fails right after a delete too, and the window that showed it leaves by itself
    if (!found.isError || read === shown.opening) return null;
    return <FailedDialog {...common} error={found.error} onRetry={() => void found.refetch()} />;
  }
  return (
    <OperationDialog
      key={shown.opening}
      {...common}
      from={{ kind: "saved", operation: found.data.operation }}
    />
  );
}
