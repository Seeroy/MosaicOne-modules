import { useT } from "@mosaic/sdk/frontend";
import type { ReceiptRead } from "../../shared/contract.ts";
import { PanelDialog } from "../common/PanelDialog.tsx";
import { ReadFailure } from "../common/ReadFailure.tsx";
import { PhotoPicker } from "./PhotoPicker.tsx";
import { QrFound } from "./QrFound.tsx";
import { QrText } from "./QrText.tsx";
import { useReceipt } from "./use-receipt.ts";

/** A receipt by its photo or the text of its code; whatever is read opens as a form to be saved */
export function ReceiptDialog({
  open,
  onClose,
  onRead,
}: {
  open: boolean;
  onClose: () => void;
  onRead: (read: ReceiptRead) => void;
}) {
  const t = useT();
  const receipt = useReceipt(onRead);
  const close = (): void => {
    receipt.clear();
    onClose();
  };
  return (
    <PanelDialog open={open} title={t("receipt.title")} onClose={close}>
      <PhotoPicker busy={receipt.busy} onPhoto={(file) => void receipt.photo(file)} />
      <p className="text-muted-foreground text-[13px]">{t("receipt.privacy")}</p>
      {receipt.notPicture && (
        <p role="alert" className="text-danger text-[13px]">
          {t("receipt.notPicture")}
        </p>
      )}
      {receipt.found && (
        <QrFound
          found={receipt.found}
          busy={receipt.busy}
          onUse={receipt.use}
          onRefine={() => void receipt.refine()}
        />
      )}
      {receipt.error !== null && <ReadFailure error={receipt.error} />}
      <QrText busy={receipt.busy} onText={(text) => void receipt.code(text)} />
    </PanelDialog>
  );
}
