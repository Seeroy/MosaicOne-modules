import { ModuleApiError, useT, useToast } from "@mosaic/sdk/frontend";
import { ErrorBodySchema } from "../../shared/contract.ts";
import type { ErrorCode } from "../../shared/errors.ts";
import { PictureRefused } from "./picture-refused.ts";

export const codeOf = (error: unknown): ErrorCode | undefined => {
  if (error instanceof PictureRefused) return error.code;
  return error instanceof ModuleApiError
    ? ErrorBodySchema.safeParse(error.body).data?.code
    : undefined;
};

/** a refusal in the words of the module, anything else in those of the hub */
export function useFailure() {
  const t = useT();
  const toast = useToast();
  return (error: unknown): void => {
    const code = codeOf(error);
    if (!code) toast.fail(error);
    else toast.show(`${t(`errors.${code}.title`)}. ${t(`errors.${code}.action`)}`);
  };
}
