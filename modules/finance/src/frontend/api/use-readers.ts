import { useModuleApi } from "@mosaic/sdk/frontend";
import { useMutation } from "@tanstack/react-query";
import { PhraseReadSchema, PreviewSchema, ReceiptReadSchema } from "../../shared/contract.ts";
import type { PhotoBody, PreviewBody } from "../../shared/input.ts";

// reads of what the owner typed, photographed or exported: nothing is written by them

export function useReadPhrase() {
  const api = useModuleApi();
  return useMutation({
    mutationFn: (text: string) => api.send("POST", "/phrase", PhraseReadSchema, { body: { text } }),
  });
}

export function useReadQr() {
  const api = useModuleApi();
  return useMutation({
    mutationFn: (qr: string) =>
      api.send("POST", "/receipt/qr", ReceiptReadSchema, { body: { qr } }),
  });
}

export function useReadPhoto() {
  const api = useModuleApi();
  return useMutation({
    mutationFn: (photo: PhotoBody) =>
      api.send("POST", "/receipt/read", ReceiptReadSchema, { body: photo }),
  });
}

export function usePreview() {
  const api = useModuleApi();
  return useMutation({
    mutationFn: (body: PreviewBody) => api.send("POST", "/import/preview", PreviewSchema, { body }),
  });
}
