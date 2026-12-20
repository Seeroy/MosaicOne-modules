import { type ArtifactKindName, uuidsOf } from "@mosaic/sdk";
import { CarError } from "../errors.ts";
import { MAX_FILE_BYTES, MAX_FILES_PER_ENTRY, MAX_FILES_PER_POLICY } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import { letGo, mustCar } from "./cars.ts";
import { mustPolicy } from "./policies.ts";
import { mustEntry } from "./records.ts";
import { refusedFiles } from "./refusal.ts";

export interface Upload {
  name: string;
  mime: string;
  bytes: Uint8Array;
}

export function bytesOf(base64: string): Uint8Array {
  const bytes = new Uint8Array(Buffer.from(base64, "base64"));
  if (bytes.length === 0) throw new CarError("CAR_FILE_MISSING", "the file is empty");
  if (bytes.length > MAX_FILE_BYTES) {
    throw new CarError("CAR_FILE_TOO_LARGE", `a file is at most ${MAX_FILE_BYTES} bytes`);
  }
  return bytes;
}

// the type is told by the first bytes, a name or a header can say anything; null is any byte
const ANY = [null, null, null, null] as const;
const SIGNATURES: ReadonlyArray<readonly [mime: string, bytes: ReadonlyArray<number | null>]> = [
  ["image/jpeg", [0xff, 0xd8, 0xff]],
  ["image/png", [0x89, 0x50, 0x4e, 0x47]],
  ["application/pdf", [0x25, 0x50, 0x44, 0x46]],
  // sounds and films begin with RIFF too
  ["image/webp", [0x52, 0x49, 0x46, 0x46, ...ANY, 0x57, 0x45, 0x42, 0x50]],
];

const mimeOf = (bytes: Uint8Array): string | null =>
  SIGNATURES.find(([, head]) =>
    head.every((byte, index) => byte === null || bytes[index] === byte),
  )?.[0] ?? null;

const kindOf = (mime: string): ArtifactKindName =>
  mime === "application/pdf" ? "pdf" : mime.startsWith("image/") ? "image" : "file";

/** keeps a photo or a PDF as an artifact of the module */
async function keepFile(
  services: Services,
  userId: string,
  upload: Upload,
  about: string,
): Promise<{ artifactId: string; mime: string }> {
  const mime = mimeOf(upload.bytes);
  if (!mime) throw new CarError("CAR_FILE_MISSING", "only a photo or a PDF can be attached");
  const artifact = await services.ctx.artifacts
    .create({
      userId,
      kind: kindOf(mime),
      title: upload.name,
      content: upload.bytes,
      mime,
      sourceRef: about,
    })
    .catch(refusedFiles);
  return { artifactId: artifact.id, mime };
}

export async function addReceipt(
  services: Services,
  userId: string,
  entryId: string,
  upload: Upload,
): Promise<{ id: string }> {
  const entry = await mustEntry(services, userId, entryId);
  if ((await services.files.ofEntry(userId, entry.id)).length >= MAX_FILES_PER_ENTRY) {
    throw new CarError("CAR_LIMIT_REACHED", `at most ${MAX_FILES_PER_ENTRY} files on a record`);
  }
  const kept = await keepFile(services, userId, upload, entry.id);
  await services.files.add(userId, {
    carId: entry.carId,
    entryId: entry.id,
    role: "receipt",
    origin: "upload",
    name: upload.name,
    ...kept,
  });
  return { id: entry.id };
}

/** the paper of a policy, a photo or a PDF */
export async function addPolicyFile(
  services: Services,
  userId: string,
  policyId: string,
  upload: Upload,
): Promise<{ id: string }> {
  const policy = await mustPolicy(services, userId, policyId);
  if ((await services.files.ofPolicy(userId, policy.id)).length >= MAX_FILES_PER_POLICY) {
    throw new CarError("CAR_LIMIT_REACHED", `at most ${MAX_FILES_PER_POLICY} files on a policy`);
  }
  const kept = await keepFile(services, userId, upload, policy.id);
  await services.files.add(userId, {
    carId: policy.carId,
    entryId: null,
    policyId: policy.id,
    role: "policy",
    origin: "upload",
    name: upload.name,
    ...kept,
  });
  return { id: policy.id };
}

export async function setPhoto(
  services: Services,
  userId: string,
  carId: string,
  upload: Upload,
): Promise<{ id: string }> {
  const car = await mustCar(services, userId, carId);
  if (!mimeOf(upload.bytes)?.startsWith("image/")) {
    throw new CarError("CAR_FILE_MISSING", "a photo of a car is a picture");
  }
  const kept = await keepFile(services, userId, upload, car.id);
  await services.files.add(userId, {
    carId: car.id,
    entryId: null,
    role: "photo",
    origin: "upload",
    name: upload.name,
    ...kept,
  });
  return { id: car.id };
}

export async function removeFile(
  services: Services,
  userId: string,
  fileId: string,
): Promise<{ id: string }> {
  const [valid] = uuidsOf([fileId]);
  const file = valid ? await services.files.byId(userId, valid) : null;
  if (!file) throw new CarError("CAR_FILE_MISSING", `no file with the id ${fileId}`);
  await services.files.remove(userId, file.id);
  await letGo(services, userId, file.artifactId, file.origin);
  return { id: file.policyId ?? file.entryId ?? file.carId };
}
