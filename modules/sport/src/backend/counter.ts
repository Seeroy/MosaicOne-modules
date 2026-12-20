import type { CounterProvider } from "@mosaic/sdk";
import type { Services } from "./services.ts";

/** plans of days gone by that were neither done nor skipped */
export function sportCounter(services: Services): CounterProvider {
  return async ({ userId, date }) =>
    (await services.workouts.list(userId, { status: "planned", to: date })).length;
}
