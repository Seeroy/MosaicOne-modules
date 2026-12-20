import type { OwnerContext } from "@mosaic/sdk";
import type { Usage, UsageDay } from "../domain/model.ts";
import { type DayTally, tally } from "../domain/tally.ts";
import type { Range } from "../shared/days.ts";
import { type Book, readBook } from "./actions/book.ts";
import type { Services } from "./services.ts";

export interface Figures {
  book: Book;
  days: UsageDay[];
  usage: Usage[];
  tallies: DayTally[];
}

/** the figures of a range counted by the rules as they are now, so a new rule recounts the past */
export async function readFigures(
  services: Services,
  who: OwnerContext,
  range: Range,
): Promise<Figures> {
  const book = await readBook(services, who);
  const [days, usage] = await Promise.all([
    services.usage.days(who.userId, range),
    services.usage.items(who.userId, range),
  ]);
  return { book, days, usage, tallies: tally(days, usage, book.rules) };
}
