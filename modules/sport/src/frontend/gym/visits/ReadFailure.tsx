import { useT } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";
import type { ErrorCode } from "../../../shared/errors.ts";

/** why the words did not become a workout; with no code the request itself failed */
export function ReadFailure({ code }: { code: ErrorCode | undefined }) {
  const t = useT();
  const key = code ? `errors.${code}` : "describe.failed";
  return (
    <ErrorNotice
      title={t(`${key}.title`)}
      explanation={t(`${key}.explanation`)}
      hint={t(`${key}.action`)}
    />
  );
}
