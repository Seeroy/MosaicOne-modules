import { type LinkableKind, type LinkableRecord, uuidsOf } from "@mosaic/sdk";
import type { Spent } from "../domain/model.ts";
import { titleOf } from "./search.ts";
import type { Services } from "./services.ts";
import { longDay } from "./words.ts";

const recordOf = (operation: Spent, locale: string): LinkableRecord => ({
  id: operation.id,
  title: titleOf(operation, locale),
  subtitle: longDay(operation.date, locale),
});

/** operations the owner may link to anything, such as the note about a purchase */
export const linkableOperations = (services: Services): LinkableKind => ({
  entity: "operation",
  title: { ru: "Операция", en: "Operation" },
  icon: "note",
  resolve: async ({ userId, locale, ids }) =>
    (await services.operations.list(userId, { ids: uuidsOf(ids) })).map((item) =>
      recordOf(item, locale),
    ),
  search: async ({ userId, locale, query, limit }) =>
    (await services.operations.list(userId, { query: query || undefined }, limit)).map((item) =>
      recordOf(item, locale),
    ),
});
