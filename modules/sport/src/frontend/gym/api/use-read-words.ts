import { useModuleApi } from "@mosaic/sdk/frontend";
import { useMutation } from "@tanstack/react-query";
import { ReadWordsSchema } from "../../../shared/gym/contract.ts";

/** words sent to be read into a workout; nothing is written by it, a refusal is worded in place */
export function useReadWords() {
  const api = useModuleApi();
  return useMutation({
    mutationFn: (text: string) =>
      api.send("POST", "/gym/read", ReadWordsSchema, { body: { text } }),
  });
}
