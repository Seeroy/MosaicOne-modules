import { useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { Book } from "../../shared/contract.ts";
import { PanelDialog } from "../common/PanelDialog.tsx";
import { ReadFailure } from "../common/ReadFailure.tsx";
import { ColumnPicker } from "./ColumnPicker.tsx";
import { FilePicker } from "./FilePicker.tsx";
import { ImportHistory } from "./ImportHistory.tsx";
import { PreviewList } from "./PreviewList.tsx";
import { TooLarge } from "./TooLarge.tsx";
import { useStatement } from "./use-statement.ts";

/** A statement of a bank: pick the file, look through what it would add, add it */
export function ImportDialog({
  open,
  book,
  onClose,
}: {
  open: boolean;
  book: Book;
  onClose: () => void;
}) {
  const t = useT();
  const accounts = book.accounts.filter((account) => !account.archived);
  const usual = accounts.find((account) => account.isDefault) ?? accounts[0];
  const [accountId, setAccountId] = useState(usual?.id ?? "");
  const statement = useStatement(accountId || (usual?.id ?? ""));
  const close = (): void => {
    statement.clear();
    onClose();
  };
  const preview = statement.preview;
  return (
    <PanelDialog open={open} wide title={t("import.title")} onClose={close}>
      <FilePicker
        accounts={accounts}
        accountId={accountId || (usual?.id ?? "")}
        fileName={statement.fileName}
        reading={statement.reading}
        onAccount={(id) => {
          setAccountId(id);
          statement.clear();
        }}
        onFile={(file) => void statement.open(file)}
      />
      {statement.tooLarge && <TooLarge />}
      {statement.error !== null && <ReadFailure error={statement.error} />}
      {preview?.status === "columns" && (
        <ColumnPicker
          sample={preview.sample}
          reading={statement.reading}
          onRead={(mapping) => void statement.read({ mapping })}
        />
      )}
      {preview?.status === "rows" && (
        <PreviewList
          key={preview.importId}
          preview={preview}
          book={book}
          onUnsigned={(unsigned) => void statement.read({ unsigned })}
          onAdded={close}
        />
      )}
      {!preview && <ImportHistory open={open} />}
    </PanelDialog>
  );
}
