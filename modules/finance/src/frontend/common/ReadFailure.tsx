import { useT, useToast } from "@mosaic/sdk/frontend";
import { ErrorNotice } from "@mosaic/ui/components/error-notice";
import { useEffect } from "react";
import { errorCodeOf } from "./error-code.ts";

/** A refusal of a route of the package in its own words; anything else goes to the catalog of the core */
export function ReadFailure({ error }: { error: unknown }) {
  const t = useT();
  const toast = useToast();
  const code = errorCodeOf(error);
  useEffect(() => {
    if (!code) toast.fail(error);
  }, [code, error, toast]);
  if (!code) return null;
  return (
    <ErrorNotice
      title={t(`errors.${code}.title`)}
      explanation={t(`errors.${code}.explanation`)}
      hint={t(`errors.${code}.action`)}
    />
  );
}
