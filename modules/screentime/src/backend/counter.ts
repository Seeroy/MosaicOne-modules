import type { CounterProvider } from "@mosaic/sdk";
import type { Services } from "./services.ts";

/** screenshots that were read, or could not be, and wait for the owner */
export function screenCounter(services: Services): CounterProvider {
  return async ({ userId }) =>
    (await services.screenshots.list(userId)).filter(
      (shot) => shot.status === "ready" || shot.status === "failed",
    ).length;
}
