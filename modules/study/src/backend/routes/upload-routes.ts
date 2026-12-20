import type { HttpRoute, RouteAudit } from "@mosaic/sdk";
import {
  ChunkBodySchema,
  ChunkQuerySchema,
  IdQuerySchema,
  UploadBodySchema,
} from "../../shared/contract.ts";
import { StudyError } from "../errors.ts";
import { finishUpload, putPiece, startUpload } from "../actions/uploads.ts";
import type { Services } from "../services.ts";
import type { Upload } from "../stores/upload-store.ts";
import { ok, ownerOf, parsed, route } from "./answer.ts";

/** the start, every piece and the end of one file make one entry of the audit log */
const auditOf = (upload: Upload): RouteAudit => ({
  action: "upload",
  resourceId: upload.id,
  resourceName: upload.name,
});

export function uploadRoutes(services: Services): HttpRoute[] {
  const mustUpload = async (userId: string, id: string): Promise<Upload> => {
    const upload = await services.uploads.get(userId, id);
    if (!upload) throw new StudyError("STUDY_NOT_FOUND");
    return upload;
  };

  return [
    route("POST", "/uploads", (request) =>
      parsed(UploadBodySchema, request.body, async (body) => {
        const upload = await startUpload(services, ownerOf(request).userId, body);
        const { id, chunks } = upload;
        return {
          status: 201,
          body: { id, chunks, chunkBytes: Math.ceil(upload.bytes / chunks) },
          audit: auditOf(upload),
        };
      }),
    ),
    route("PUT", "/uploads/chunk", (request) =>
      parsed(ChunkQuerySchema, request.query, ({ id, n }) =>
        parsed(ChunkBodySchema, request.body, async ({ data }) => {
          const upload = await mustUpload(request.userId, id);
          await putPiece(services, upload, n, Buffer.from(data, "base64"));
          return { ...ok({ n }), audit: auditOf(upload) };
        }),
      ),
    ),
    route("POST", "/uploads/finish", (request) =>
      parsed(IdQuerySchema, request.query, async ({ id }) => {
        const upload = await mustUpload(request.userId, id);
        const file = await finishUpload(services, request.userId, upload);
        return { ...ok({ id: file }), audit: auditOf(upload) };
      }),
    ),
  ];
}
