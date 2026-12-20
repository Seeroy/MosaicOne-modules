import { z } from "zod";
import { type Rates, readRates } from "../../domain/rates.ts";
import { CURRENCIES, type Currency } from "../../shared/currencies.ts";
import type { Services } from "../services.ts";

// the daily sheet of the Bank of Russia: nothing of the owner goes with the request
export const RATES_URL = "https://www.cbr.ru/scripts/XML_daily.asp";

const FRESH_MS = 12 * 3_600_000;
const RETRY_MS = 30 * 60_000;
// older rates are not used: wrong sums are worse than unknown ones
const STALE_MS = 14 * 24 * 3_600_000;
const KEY = "rates";

const Kept = z.object({
  asked: z.number(),
  got: z.number().nullable(),
  rates: z
    .object({
      day: z.string(),
      per: z.partialRecord(
        z.enum(CURRENCIES),
        z.object({ nominal: z.number(), value: z.number() }),
      ),
    })
    .nullable(),
});
type Kept = z.output<typeof Kept>;

async function download(services: Services): Promise<Rates | null> {
  try {
    const answer = await services.ctx.http.fetch({ url: RATES_URL, timeoutMs: 6000 });
    // the sheet is in windows-1251, but everything read from it is ASCII
    return answer.status === 200 ? readRates(new TextDecoder("latin1").decode(answer.body)) : null;
  } catch (error: unknown) {
    services.ctx.logger.warn("the rates of the Bank of Russia did not answer", {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

/** The rates needed to add `currencies` up in `base`; nothing is asked for while one currency is in use */
export async function ratesFor(
  services: Services,
  userId: string,
  base: Currency,
  currencies: Iterable<Currency>,
): Promise<Rates | null> {
  if ([...currencies].every((currency) => currency === base)) return null;
  const now = services.now().getTime();
  const stored = Kept.safeParse(await services.ctx.kv.get(userId, KEY)).data;
  const usable = (kept: Kept | undefined): Rates | null =>
    kept?.got != null && now - kept.got < STALE_MS ? kept.rates : null;
  const fresh = stored?.got != null && now - stored.got < FRESH_MS;
  if (stored && (fresh || now - stored.asked < RETRY_MS)) return usable(stored);
  const rates = await download(services);
  const next: Kept = rates
    ? { asked: now, got: now, rates }
    : { asked: now, got: stored?.got ?? null, rates: stored?.rates ?? null };
  await services.ctx.kv.set(userId, KEY, z.json().parse(JSON.parse(JSON.stringify(next))));
  return usable(next);
}
