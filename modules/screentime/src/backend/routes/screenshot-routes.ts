import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import { AcceptBodySchema, UploadBodySchema } from "../../shared/contract.ts";
import { Id } from "../../shared/input.ts";
import {
  acceptScreenshot,
  discardScreenshot,
  retryScreenshot,
  uploadScreenshot,
} from "../actions/screenshots.ts";
import { rememberOwner } from "../owner.ts";
import type { Services } from "../services.ts";
import { isStale } from "../stores/screenshot-store.ts";
import { route } from "./answer.ts";

const None = z.object({});
const ById = z.object({ id: Id });
const Accept = AcceptBodySchema.extend({ id: Id });
const done = { done: true } as const;

export function screenshotRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/screenshots", None, async (_query, owner) => ({
      screenshots: (await services.screenshots.list(owner.userId)).map((shot) => ({
        id: shot.id,
        status: shot.status,
        date: shot.date,
        device: shot.device,
        error: shot.error,
        stale: isStale(shot, services.now()),
        reports: shot.reports,
        createdAt: shot.createdAt.toISOString(),
      })),
    })),
    route(
      "POST",
      "/screenshots",
      UploadBodySchema,
      async ({ images, date, device }, owner) => {
        await rememberOwner(services, owner);
        const decoded = images.map((image) => new Uint8Array(Buffer.from(image, "base64")));
        return uploadScreenshot(services, owner, { images: decoded, date, device });
      },
      202,
    ),
    route("POST", "/screenshots/retry", ById, async ({ id }, owner) => {
      await retryScreenshot(services, owner, id);
      return done;
    }),
    route("POST", "/screenshots/accept", Accept, async ({ id, reports }, owner) => {
      await rememberOwner(services, owner);
      await acceptScreenshot(services, owner, id, reports);
      return done;
    }),
    route("DELETE", "/screenshots", ById, async ({ id }, owner) => {
      await discardScreenshot(services, owner.userId, id);
      return done;
    }),
  ];
}
