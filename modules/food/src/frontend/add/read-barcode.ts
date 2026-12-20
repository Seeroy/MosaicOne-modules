import { decodePixels, validBarcode } from "../../domain/barcode.ts";

interface Detector {
  detect(picture: ImageBitmap): Promise<ReadonlyArray<{ rawValue: string }>>;
}

// the reader some browsers carry; the types of the DOM do not know it yet
declare const BarcodeDetector: (new (options: { formats: string[] }) => Detector) | undefined;

const FORMATS = ["ean_13", "ean_8", "upc_a"];
// bars need a few pixels each, so a large picture is tried first
const SIDES = [1600, 1000, 2400] as const;

async function byBrowser(bitmap: ImageBitmap): Promise<string | null> {
  if (typeof BarcodeDetector === "undefined") return null;
  try {
    const found = await new BarcodeDetector({ formats: FORMATS }).detect(bitmap);
    return found.map((code) => code.rawValue).find(validBarcode) ?? null;
  } catch {
    return null;
  }
}

function byCode(bitmap: ImageBitmap): string | null {
  for (const side of SIDES) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const found = decodePixels(data, canvas.width, canvas.height);
    if (found) return found;
  }
  return null;
}

/** reads a barcode from a photo in the browser, the photo goes nowhere; rejects what is not a picture */
export async function readBarcode(photo: Blob): Promise<string | null> {
  const bitmap = await createImageBitmap(photo);
  try {
    return (await byBrowser(bitmap)) ?? byCode(bitmap);
  } finally {
    bitmap.close();
  }
}
