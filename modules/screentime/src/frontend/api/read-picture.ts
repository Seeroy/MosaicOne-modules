import { IMAGE_TYPES } from "../../shared/kinds.ts";
import { MAX_IMAGE_BYTES } from "../../shared/limits.ts";
import { PictureRefused } from "../common/picture-refused.ts";

/** long screenshots stay readable at this size */
const MAX_SIDE = 3200;
const QUALITY = 0.9;

const asBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result).split(",")[1] ?? ""));
    reader.addEventListener("error", () => reject(new PictureRefused()));
    reader.readAsDataURL(blob);
  });

async function redrawn(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new PictureRefused();
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY),
  );
  if (!blob || blob.size > MAX_IMAGE_BYTES) {
    throw new PictureRefused();
  }
  return blob;
}

/** a picture the route takes as it is, or one drawn again when it is too heavy or of another type */
export async function base64Of(file: File): Promise<string> {
  const fits = file.size <= MAX_IMAGE_BYTES && IMAGE_TYPES.some((type) => type === file.type);
  return asBase64(fits ? file : await redrawn(file));
}
