import { ModuleApiError, useNavigate, useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";
import { ErrorBodySchema } from "../../shared/contract.ts";

const codeOf = (error: unknown) =>
  error instanceof ModuleApiError ? ErrorBodySchema.safeParse(error.body).data?.code : undefined;

/** A screen that could not be read: the words of the module's error, else a retry */
export function LoadFailure({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useT();
  const navigate = useNavigate();
  const code = codeOf(error);
  if (code === "STUDY_NOT_FOUND") {
    return (
      <ErrorNotice
        title={t(`errors.${code}.title`)}
        explanation={t(`errors.${code}.explanation`)}
        hint={t(`errors.${code}.action`)}
        action={t("back")}
        onAction={() => navigate("/m/study")}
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
