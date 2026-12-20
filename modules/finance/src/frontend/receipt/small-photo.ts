import type { PhotoBody } from "../../shared/input.ts";
import { MAX_PHOTO_BYTES } from "../../shared/limits.ts";
import { base64Of } from "../common/base64.ts";

// print stays legible at this size and a model asks no more
const MAX_SIDE = 1600;
const QUALITY = 0.85;

/** a photo drawn again as a modest JPEG, which also leaves its place and camera behind */
export async function smallPhoto(file: File): Promise<PhotoBody> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY),
  );
  if (!blob || blob.size > MAX_PHOTO_BYTES) throw new Error("the picture cannot be redrawn");
  return { mime: "image/jpeg", data: await base64Of(blob) };
}
