import type { CounterProvider } from "@mosaic/sdk";
import type { Services } from "./services.ts";

/** photos that were read, or could not be, and wait for the owner */
export function foodCounter(services: Services): CounterProvider {
  return async ({ userId }) =>
    (await services.photos.list(userId)).filter(
      (photo) => photo.status === "ready" || photo.status === "failed",
    ).length;
}
