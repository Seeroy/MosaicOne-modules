import type { ModuleCtx } from "@mosaic/sdk";
import { readScreenshot } from "./actions/screenshots.ts";
import { MODULE_ID } from "./module.ts";
import { QueuedSchema, SCREENSHOT_QUEUED, type Services } from "./services.ts";

/** the module's own event: pictures wait to be read by the worker */
export function subscribe(events: Pick<ModuleCtx["events"], "on">, services: Services): void {
  events.on(`${MODULE_ID}/${SCREENSHOT_QUEUED}`, async (event) => {
    await readScreenshot(services, event.userId, QueuedSchema.parse(event.payload));
  });
}
