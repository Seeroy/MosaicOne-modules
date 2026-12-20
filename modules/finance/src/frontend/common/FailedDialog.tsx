import { useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";
import { errorCodeOf } from "./error-code.ts";
import { PanelDialog } from "./PanelDialog.tsx";

/** What opens instead of a record that is not there or could not be read; no error means not there */
export function FailedDialog({
  open,
  error = null,
  onRetry,
  onClose,
}: {
  open: boolean;
  error?: unknown;
  onRetry?: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const lost = error === null || errorCodeOf(error) === "FINANCE_NOT_FOUND";
  return (
    <PanelDialog open={open} title={t("screen.title")} onClose={onClose}>
      <ErrorNotice
        title={lost ? t("errors.FINANCE_NOT_FOUND.title") : t("loadError.title")}
        explanation={lost ? t("errors.FINANCE_NOT_FOUND.explanation") : t("loadError.explanation")}
        action={lost ? t("back") : t("loadError.retry")}
        onAction={lost || !onRetry ? onClose : onRetry}
      />
    </PanelDialog>
  );
}
