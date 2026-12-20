import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import { AcceptSchema, UploadSchema } from "../../shared/contract.ts";
import { Id } from "../../shared/input.ts";
import { acceptPhoto, discardPhoto, retryPhoto, uploadPhoto } from "../actions/photos.ts";
import type { Services } from "../services.ts";
import { isStale } from "../stores/photo-store.ts";
import { done, route } from "./answer.ts";

const ById = z.object({ id: Id });

export function photoRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/photos", z.object({}), async (_query, owner) => ({
      photos: (await services.photos.list(owner.userId)).map((photo) => ({
        id: photo.id,
        status: photo.status,
        date: photo.date,
        time: photo.time,
        kind: photo.kind,
        error: photo.error,
        stale: isStale(photo, services.now()),
        items: photo.items,
      })),
    })),
    route(
      "POST",
      "/photos",
      UploadSchema,
      ({ images, ...rest }, owner) =>
        uploadPhoto(services, owner, {
          ...rest,
          images: images.map((image) => new Uint8Array(Buffer.from(image, "base64"))),
        }),
      { status: 202 },
    ),
    route("POST", "/photos/retry", ById, async ({ id }, owner) => {
      await retryPhoto(services, owner, id);
      return done;
    }),
    route("POST", "/photos/accept", AcceptSchema, async ({ id, meal }, owner) => {
      await acceptPhoto(services, owner, id, meal);
      return done;
    }),
    route("DELETE", "/photos", ById, async ({ id }, owner) => {
      await discardPhoto(services, owner.userId, id);
      return done;
    }),
  ];
}
