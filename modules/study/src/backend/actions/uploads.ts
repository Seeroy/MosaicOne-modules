import type { ArtifactKindName } from "@mosaic/sdk";
import { StudyError } from "../errors.ts";
import { CHUNK_BYTES, MAX_FILE_BYTES } from "../../shared/limits.ts";
import type { FileRole } from "../../shared/states.ts";
import type { Services } from "../services.ts";
import type { Upload } from "../stores/upload-store.ts";
import { placeOf } from "./files.ts";

// programs and installers are not taken, the same as with attachments of a chat
const PROGRAMS = new Set(
  "apk app bat cmd com dll dmg exe ipa jar msi pkg ps1 scr sh vbs".split(" "),
);

const extensionOf = (name: string): string =>
  name.includes(".") ? name.slice(name.lastIndexOf(".") + 1).toLowerCase() : "";

const MIME = /^[\w.+-]+\/[\w.+-]+$/;

/** the browser names the type, anything strange is a plain file that is only downloaded */
const mimeOf = (mime: string): string => (MIME.test(mime) ? mime : "application/octet-stream");

const kindOf = (mime: string): ArtifactKindName => {
  if (mime.startsWith("image/") && mime !== "image/svg+xml") return "image";
  if (mime.startsWith("audio/")) return "audio";
  return mime === "application/pdf" ? "pdf" : "file";
};

export interface StartUpload {
  /** a subject, a lab or a homework */
  target: string;
  role: FileRole;
  name: string;
  mime: string;
  bytes: number;
}

export async function startUpload(
  services: Services,
  userId: string,
  input: StartUpload,
): Promise<Upload> {
  if (input.bytes > MAX_FILE_BYTES) throw new StudyError("STUDY_FILE_TOO_LARGE");
  if (PROGRAMS.has(extensionOf(input.name))) throw new StudyError("STUDY_FILE_BLOCKED");
  const place = await placeOf(services, userId, input.target);
  return services.uploads.create(
    userId,
    {
      ...place,
      role: input.role,
      name: input.name,
      mime: mimeOf(input.mime),
      bytes: input.bytes,
      chunks: Math.ceil(input.bytes / CHUNK_BYTES),
    },
    services.now(),
  );
}

export async function putPiece(
  services: Services,
  upload: Upload,
  n: number,
  data: Uint8Array,
): Promise<void> {
  if (n >= upload.chunks || data.byteLength > CHUNK_BYTES) {
    throw new StudyError("STUDY_UPLOAD_INCOMPLETE", "a piece that does not belong to the file");
  }
  await services.uploads.put(upload.id, n, data);
}

/** the whole file goes into the library of the hub and hangs where it was sent to */
export async function finishUpload(
  services: Services,
  userId: string,
  upload: Upload,
): Promise<string> {
  const pieces = await services.uploads.read(upload.id);
  const bytes = pieces.reduce((sum, piece) => sum + piece.byteLength, 0);
  if (pieces.length !== upload.chunks || bytes !== upload.bytes) {
    throw new StudyError("STUDY_UPLOAD_INCOMPLETE");
  }
  const artifact = await services.ctx.artifacts.create({
    userId,
    kind: kindOf(upload.mime),
    title: upload.name,
    content: new Uint8Array(Buffer.concat(pieces)),
    mime: upload.mime,
    sourceRef: upload.labId ?? upload.homeworkId ?? upload.subjectId,
  });
  const id = await services.files.add(userId, {
    subjectId: upload.subjectId,
    labId: upload.labId,
    homeworkId: upload.homeworkId,
    role: upload.role,
    artifactId: artifact.id,
    name: upload.name,
  });
  await services.uploads.remove(userId, upload.id);
  await services.changed(userId);
  return id;
}
