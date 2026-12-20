import { hitsIn, productIn, productUrl, searchUrl, searchWords } from "../../domain/openfood.ts";
import type { Found } from "../../shared/contract.ts";
import { FoodError } from "../../domain/errors.ts";
import { MAX_FOUND, MAX_QUERY } from "../../shared/limits.ts";
import { AGENT } from "../module.ts";
import type { Services } from "../services.ts";
import { searchAllowed } from "../settings.ts";

const TIMEOUT_MS = 12_000;

/** the request carries the name or the barcode and the name of this package, nothing else */
async function readJson(services: Services, url: string, missing: boolean): Promise<unknown> {
  if (!(await searchAllowed(services.ctx))) throw new FoodError("FOOD_SEARCH_OFF");
  try {
    const answer = await services.ctx.http.fetch({
      url,
      headers: { accept: "application/json", "user-agent": AGENT },
      timeoutMs: TIMEOUT_MS,
    });
    if (missing && answer.status === 404) return null;
    if (answer.status !== 200) throw new Error(`status ${answer.status}`);
    const body: unknown = JSON.parse(new TextDecoder().decode(answer.body));
    return body;
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message.slice(0, 200) : "unknown";
    services.ctx.logger.info("Open Food Facts did not answer", { error: detail });
    throw new FoodError("FOOD_SEARCH_FAILED", detail);
  }
}

const understood = <Result>(read: () => Result): Result => {
  try {
    return read();
  } catch {
    throw new FoodError("FOOD_SEARCH_FAILED", "an answer of an unknown shape");
  }
};

export async function searchOnline(
  services: Services,
  query: string,
  locale: string,
): Promise<Found[]> {
  const words = searchWords(query).slice(0, MAX_QUERY);
  if (words === "") return [];
  const body = await readJson(services, searchUrl(words, MAX_FOUND), false);
  return understood(() => hitsIn(body, locale));
}

export async function barcodeOnline(
  services: Services,
  barcode: string,
  locale: string,
): Promise<Found | null> {
  const body = await readJson(services, productUrl(barcode), true);
  return body === null ? null : understood(() => productIn(body, locale));
}
