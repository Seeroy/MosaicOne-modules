import { useNavigate, useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";
import { errorCodeOf } from "./error-code.ts";
import { MissingNotice } from "./MissingNotice.tsx";

/** A screen that could not be read: a thing that is not there leads back, anything else is retried */
export function LoadFailure({
  error,
  back,
  onRetry,
}: {
  error: unknown;
  /** where to go from a thing that is not there */
  back: string;
  onRetry: () => void;
}) {
  const t = useT();
  const navigate = useNavigate();
  if (errorCodeOf(error) === "SPORT_NOT_FOUND") {
    return <MissingNotice onBack={() => navigate(back)} />;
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
