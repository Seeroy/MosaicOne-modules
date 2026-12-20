import { useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";

/** an address of a night that is not there, or is not the owner's, says so */
export function MissingNight({ onClose }: { onClose: () => void }) {
  const t = useT();
  return (
    <ErrorNotice
      title={t("errors.SLEEP_NOT_FOUND.title")}
      explanation={t("errors.SLEEP_NOT_FOUND.explanation")}
      action={t("back")}
      onAction={onClose}
    />
  );
}
