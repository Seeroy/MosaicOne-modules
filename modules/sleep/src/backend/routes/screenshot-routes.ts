import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import { AcceptSchema, UploadSchema } from "../../shared/contract.ts";
import { Id } from "../../shared/input.ts";
import {
  acceptScreenshot,
  discardScreenshot,
  retryScreenshot,
  uploadScreenshot,
} from "../actions/screenshots.ts";
import type { Services } from "../services.ts";
import { isStale } from "../stores/screenshot-store.ts";
import { route } from "./answer.ts";

const None = z.object({});
const ById = z.object({ id: Id });
const done = { done: true } as const;

export function screenshotRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/screenshots", None, async (_query, owner) => ({
      screenshots: (await services.screenshots.list(owner.userId)).map((shot) => ({
        id: shot.id,
        status: shot.status,
        date: shot.date,
        error: shot.error,
        stale: isStale(shot, services.now()),
        nights: shot.nights,
      })),
    })),
    route(
      "POST",
      "/screenshots",
      UploadSchema,
      ({ images, date }, owner) =>
        uploadScreenshot(services, owner, {
          images: images.map((image) => new Uint8Array(Buffer.from(image, "base64"))),
          date,
        }),
      { status: 202 },
    ),
    route("POST", "/screenshots/retry", ById, async ({ id }, owner) => {
      await retryScreenshot(services, owner, id);
      return done;
    }),
    route("POST", "/screenshots/accept", AcceptSchema, async ({ id, nights }, owner) => {
      await acceptScreenshot(services, owner, id, nights);
      return done;
    }),
    route("DELETE", "/screenshots", ById, async ({ id }, owner) => {
      await discardScreenshot(services, owner.userId, id);
      return done;
    }),
  ];
}
