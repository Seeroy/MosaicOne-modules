import { useModuleApi } from "@mosaic/sdk/frontend";
import { useMutation } from "@tanstack/react-query";
import { BarcodeSchema, OnlineSchema, PhraseSchema } from "../../shared/contract.ts";

// asked only on a press: these two send a name or a barcode out of the hub
export function useOnlineSearch() {
  const api = useModuleApi();
  return useMutation({
    mutationFn: (query: string) => api.get("/online", OnlineSchema, { query }),
  });
}

export function useBarcode() {
  const api = useModuleApi();
  return useMutation({
    mutationFn: (code: string) => api.get("/barcode", BarcodeSchema, { code }),
  });
}

export function usePhrase() {
  const api = useModuleApi();
  return useMutation({
    mutationFn: (body: { text: string; date: string }) =>
      api.send("POST", "/phrase", PhraseSchema, { body }),
  });
}
