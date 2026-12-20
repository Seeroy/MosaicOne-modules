import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";
import { errorCodeOf } from "./error-code.ts";

/** A screen that could not be read: a thing that is not there leads back, anything else is retried */
export function LoadFailure({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useT();
  const navigate = useNavigate();
  if (errorCodeOf(error) === "CAR_NOT_FOUND") {
    return (
      <ErrorNotice
        title={t("errors.CAR_NOT_FOUND.title")}
        explanation={t("errors.CAR_NOT_FOUND.explanation")}
        hint={t("errors.CAR_NOT_FOUND.action")}
        action={t("back")}
        onAction={() => navigate("/m/car")}
      />
    );
  }
  return (
    <ErrorNotice
      title={t("loadError.title")}
      explanation={t("loadError.explanation")}
      action={t("loadError.retry")}
      onAction={onRetry}
    />
  );
}
