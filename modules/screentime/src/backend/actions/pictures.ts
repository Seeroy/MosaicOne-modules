import type { ImageType } from "../../shared/kinds.ts";

const starts = (data: Uint8Array, bytes: readonly number[], at = 0): boolean =>
  bytes.every((byte, index) => data[at + index] === byte);

/** the type the bytes themselves say, whatever the upload claimed */
export function pictureType(data: Uint8Array): ImageType | null {
  if (starts(data, [0x89, 0x50, 0x4e, 0x47])) return "image/png";
  if (starts(data, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts(data, [0x52, 0x49, 0x46, 0x46]) && starts(data, [0x57, 0x45, 0x42, 0x50], 8)) {
    return "image/webp";
  }
  return null;
}
