import { useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";

/** A thing that was deleted or an address that leads nowhere */
export function MissingNotice({ onBack }: { onBack: () => void }) {
  const t = useT();
  return (
    <ErrorNotice
      title={t("errors.SPORT_NOT_FOUND.title")}
      explanation={t("errors.SPORT_NOT_FOUND.explanation")}
      hint={t("errors.SPORT_NOT_FOUND.action")}
      action={t("back")}
      onAction={onBack}
    />
  );
}
