import { useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";

export function TooLarge() {
  const t = useT();
  return (
    <ErrorNotice
      title={t("errors.FINANCE_FILE_TOO_LARGE.title")}
      explanation={t("errors.FINANCE_FILE_TOO_LARGE.explanation")}
      hint={t("errors.FINANCE_FILE_TOO_LARGE.action")}
    />
  );
}
