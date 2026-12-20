import { PictureRefused } from "../common/picture-refused.ts";
import { MAX_IMAGE_BYTES } from "../../shared/limits.ts";

// a plate stays recognisable at this size and a model asks no more
const MAX_SIDE = 1600;
const QUALITY = 0.85;

const asBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result).split(",")[1] ?? ""));
    reader.addEventListener("error", () => reject(new PictureRefused()));
    reader.readAsDataURL(blob);
  });

/** every photo is drawn again as a modest JPEG, which leaves its place and camera behind */
export async function base64Of(file: File): Promise<string> {
  const image = await createImageBitmap(file).catch(() => {
    throw new PictureRefused();
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY),
  );
  if (!blob || blob.size > MAX_IMAGE_BYTES) throw new PictureRefused();
  return asBase64(blob);
}
