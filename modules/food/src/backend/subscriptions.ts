import type { ModuleCtx } from "@mosaic/sdk";
import { readPhoto } from "./actions/photos.ts";
import { MODULE_ID } from "./module.ts";
import { PHOTO_QUEUED, QueuedSchema, type Services } from "./services.ts";

/** the module's own event: photos wait to be read by the worker */
export function subscribe(events: Pick<ModuleCtx["events"], "on">, services: Services): void {
  events.on(`${MODULE_ID}/${PHOTO_QUEUED}`, async (event) => {
    await readPhoto(services, event.userId, QueuedSchema.parse(event.payload));
  });
}
