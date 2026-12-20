import { useModuleApi } from "@mosaic/sdk/frontend";
import { useMutation } from "@tanstack/react-query";
import { DescribedSchema } from "../../shared/contract.ts";

/** words sent to be read into the fields of a workout; nothing is written by it */
export function useDescribe() {
  const api = useModuleApi();
  return useMutation({
    mutationFn: (text: string) =>
      api.send("POST", "/describe", DescribedSchema, { body: { text } }),
  });
}
