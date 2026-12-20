import { type Currency, isCurrency } from "../shared/currencies.ts";
import type { Services } from "./services.ts";

/** the currency sums of different accounts are added up in */
export async function baseCurrency(services: Services): Promise<Currency> {
  const kept = await services.ctx.config.get("baseCurrency");
  return typeof kept === "string" && isCurrency(kept) ? kept : "RUB";
}
