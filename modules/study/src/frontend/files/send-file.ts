import type { ModuleApi } from "@mosaic/sdk/frontend";
import { ChunkStoredSchema, UploadDoneSchema, UploadStartedSchema } from "../../shared/contract.ts";
import type { FileRole } from "../../shared/states.ts";

const base64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("error", () => reject(reader.error ?? new Error("unreadable file")));
    reader.addEventListener("load", () => {
      const url = typeof reader.result === "string" ? reader.result : "";
      resolve(url.slice(url.indexOf(",") + 1));
    });
    reader.readAsDataURL(blob);
  });

/** Sends a file in pieces to hang it on a subject, a lab or a homework; `progress` goes from 0 to 1 */
export async function sendFile(
  api: ModuleApi,
  file: File,
  place: { target: string; role: FileRole },
  progress: (done: number) => void,
): Promise<void> {
  const upload = await api.send("POST", "/uploads", UploadStartedSchema, {
    body: { ...place, name: file.name, mime: file.type, bytes: file.size },
  });
  for (let n = 0; n < upload.chunks; n += 1) {
    const piece = file.slice(n * upload.chunkBytes, (n + 1) * upload.chunkBytes);
    await api.send("PUT", "/uploads/chunk", ChunkStoredSchema, {
      query: { id: upload.id, n: String(n) },
      body: { data: await base64(piece) },
    });
    progress((n + 1) / (upload.chunks + 1));
  }
  await api.send("POST", "/uploads/finish", UploadDoneSchema, { query: { id: upload.id } });
}
