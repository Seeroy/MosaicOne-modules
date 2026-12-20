import type { ChatAttachment, ToolRunContext } from "@mosaic/sdk";
import { CarError } from "../errors.ts";
import { MAX_FILES_PER_ENTRY, MAX_FILES_PER_POLICY } from "../../shared/limits.ts";
import type { Services } from "../services.ts";
import { mustPolicy } from "./policies.ts";

export interface ReceiptIds {
  receiptId?: string | undefined;
  receipt2Id?: string | undefined;
  receipt3Id?: string | undefined;
}

export const receiptIdsOf = ({ receiptId, receipt2Id, receipt3Id }: ReceiptIds): string[] => [
  ...new Set([receiptId, receipt2Id, receipt3Id].filter((id) => id !== undefined)),
];

const isDocument = (file: ChatAttachment): boolean =>
  file.mime.startsWith("image/") || file.mime === "application/pdf";

/** keeps the named files, else those of the message; without the permission a record goes without them */
export async function keepReceipts(
  services: Services,
  run: ToolRunContext,
  named: ReceiptIds,
): Promise<{ ids: ReceiptIds; refused: boolean }> {
  const talk = run.attachments;
  const asked = receiptIdsOf(named);
  if (!talk) return { ids: {}, refused: asked.length > 0 };
  try {
    const wanted =
      asked.length > 0
        ? asked
        : (await talk.list())
            .filter((file) => file.current && isDocument(file))
            .map((file) => file.id)
            .slice(0, 3);
    const kept: string[] = [];
    for (const id of wanted) kept.push((await talk.keep(id)).id);
    const [receiptId, receipt2Id, receipt3Id] = kept;
    return {
      ids: {
        ...(receiptId && { receiptId }),
        ...(receipt2Id && { receipt2Id }),
        ...(receipt3Id && { receipt3Id }),
      },
      refused: false,
    };
  } catch (error: unknown) {
    services.ctx.logger.warn("a receipt was not kept", { error: String(error) });
    return { ids: {}, refused: true };
  }
}

/** the kept files as rows of a record; one the owner has deleted since is skipped */
export async function receiptFiles(services: Services, userId: string, ids: readonly string[]) {
  const found: ChatAttachment[] = [];
  for (const id of ids) {
    const file = await services.ctx.attachments.get(userId, id);
    if (file) found.push(file);
  }
  return found;
}

/** a file the owner sent in this talk, attached to a record that is already there */
export async function attachToEntry(
  services: Services,
  run: ToolRunContext,
  entryId: string,
  attachmentId: string,
): Promise<{ fileId: string | null; artifactId: string }> {
  const entry = await services.entries.byId(run.userId, entryId);
  if (!entry) throw new CarError("CAR_NOT_FOUND", `no record with the id ${entryId}`);
  if ((await services.files.ofEntry(run.userId, entry.id)).length >= MAX_FILES_PER_ENTRY) {
    throw new CarError("CAR_LIMIT_REACHED", `at most ${MAX_FILES_PER_ENTRY} files on a record`);
  }
  if (!run.attachments) {
    throw new CarError("CAR_FILES_NOT_ALLOWED", "files of a chat are not available here");
  }
  const file = await run.attachments.keep(attachmentId);
  const fileId = await services.files.add(run.userId, {
    carId: entry.carId,
    entryId: entry.id,
    role: "receipt",
    artifactId: file.id,
    origin: "chat",
    name: file.name,
    mime: file.mime,
  });
  return { fileId, artifactId: file.id };
}

/** a file the owner sent in this talk, attached to a policy that is already there */
export async function attachToPolicy(
  services: Services,
  run: ToolRunContext,
  policyId: string,
  attachmentId: string,
): Promise<{ fileId: string | null; artifactId: string }> {
  const policy = await mustPolicy(services, run.userId, policyId);
  if ((await services.files.ofPolicy(run.userId, policy.id)).length >= MAX_FILES_PER_POLICY) {
    throw new CarError("CAR_LIMIT_REACHED", `at most ${MAX_FILES_PER_POLICY} files on a policy`);
  }
  if (!run.attachments) {
    throw new CarError("CAR_FILES_NOT_ALLOWED", "files of a chat are not available here");
  }
  const file = await run.attachments.keep(attachmentId);
  const fileId = await services.files.add(run.userId, {
    carId: policy.carId,
    entryId: null,
    policyId: policy.id,
    role: "policy",
    artifactId: file.id,
    origin: "chat",
    name: file.name,
    mime: file.mime,
  });
  return { fileId, artifactId: file.id };
}
