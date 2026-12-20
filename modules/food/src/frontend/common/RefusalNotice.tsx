import { useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";
import { codeOf } from "./use-failure.ts";

/** What a lookup was refused with, kept in the window where it was asked */
export function RefusalNotice({ error }: { error: unknown }) {
  const t = useT();
  const code = codeOf(error);
  return code ? (
    <ErrorNotice
      title={t(`errors.${code}.title`)}
      explanation={t(`errors.${code}.explanation`)}
      hint={t(`errors.${code}.action`)}
    />
  ) : (
    <ErrorNotice title={t("loadError.title")} explanation={t("loadError.explanation")} />
  );
}
