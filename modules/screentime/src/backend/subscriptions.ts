import type { ModuleCtx } from "@mosaic/sdk";
import { z } from "zod";
import { Day } from "../shared/input.ts";
import { warnOfLimits } from "./actions/limits.ts";
import { readScreenshot } from "./actions/screenshots.ts";
import { MODULE_ID } from "./module.ts";
import { seenOwner } from "./owner.ts";
import { QueuedSchema, REPORT_SAVED, SCREENSHOT_QUEUED, type Services } from "./services.ts";

const Saved = z.object({ id: Day });

/** the module's own events: pictures wait to be read, a saved draft may cross a limit */
export function subscribe(events: Pick<ModuleCtx["events"], "on">, services: Services): void {
  events.on(`${MODULE_ID}/${SCREENSHOT_QUEUED}`, async (event) => {
    await readScreenshot(services, event.userId, QueuedSchema.parse(event.payload));
  });
  events.on(`${MODULE_ID}/${REPORT_SAVED}`, async (event) => {
    const { id } = Saved.parse(event.payload);
    await warnOfLimits(services, await seenOwner(services, event.userId), id);
  });
}
