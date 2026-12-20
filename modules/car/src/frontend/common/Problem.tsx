import { useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";
import { errorCodeOf } from "./error-code.ts";

/** Why a save or a reading did not happen, in the words of the module */
export function Problem({ error }: { error: unknown }) {
  const t = useT();
  const code = errorCodeOf(error);
  return (
    <ErrorNotice
      title={code ? t(`errors.${code}.title`) : t("saveError.title")}
      explanation={code ? t(`errors.${code}.explanation`) : t("saveError.explanation")}
      hint={code ? t(`errors.${code}.action`) : t("saveError.action")}
    />
  );
}
