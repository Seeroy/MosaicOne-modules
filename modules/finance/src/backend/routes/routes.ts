import type { HttpRoute } from "@mosaic/sdk";
import { z } from "zod";
import { Id, Month, PhotoBody, PhraseBody, PreviewBody, QrBody } from "../../shared/input.ts";
import { OPERATION_KINDS } from "../../shared/kinds.ts";
import { MAX_MERCHANT, MAX_ROWS, PAGE_SIZE } from "../../shared/limits.ts";
import { bookScreen } from "../actions/accounts.ts";
import { budgetScreen, monthSpan } from "../actions/budgets.ts";
import { importList, previewImport } from "../actions/import.ts";
import { operationDetail, operationList, overview } from "../actions/overview.ts";
import { readPhrase } from "../actions/phrase.ts";
import { draftOfPhoto, draftOfQr } from "../actions/receipt.ts";
import type { Services } from "../services.ts";
import { route } from "./answer.ts";

const MonthQuery = z.object({ month: Month.optional() });

const OperationsQuery = z.object({
  month: Month.optional(),
  kind: z.enum(OPERATION_KINDS).optional(),
  account: Id.optional(),
  category: z.union([Id, z.literal("none")]).optional(),
  q: z.string().max(MAX_MERCHANT).optional(),
  shown: z.coerce.number().int().min(1).max(MAX_ROWS).default(PAGE_SIZE),
});

/** The screens only read here, and have words, pictures and files read; they write through the tools */
export function financeRoutes(services: Services): HttpRoute[] {
  return [
    route("GET", "/book", z.object({}), (_, owner) => bookScreen(services, owner)),
    route("GET", "/overview", MonthQuery, ({ month }, owner) => overview(services, owner, month)),
    route("GET", "/operations", OperationsQuery, (query, owner) => {
      const filter = {
        ...(query.month && monthSpan(query.month)),
        kind: query.kind,
        accountId: query.account,
        categoryId: query.category === "none" ? null : query.category,
        query: query.q || undefined,
      };
      return operationList(services, owner, filter, query.shown);
    }),
    route("GET", "/operation", z.object({ id: Id }), ({ id }, owner) =>
      operationDetail(services, owner, id),
    ),
    route("GET", "/budgets", MonthQuery, ({ month }, owner) =>
      budgetScreen(services, owner, month),
    ),
    route("GET", "/imports", z.object({}), async (_, owner) => ({
      imports: await importList(services, owner),
    })),
    route("POST", "/import/preview", PreviewBody, (body, owner) =>
      previewImport(services, owner, body),
    ),
    route("POST", "/phrase", PhraseBody, ({ text }, owner) => readPhrase(services, owner, text)),
    route("POST", "/receipt/read", PhotoBody, (body, owner) => draftOfPhoto(services, owner, body)),
    route("POST", "/receipt/qr", QrBody, ({ qr }, owner) => draftOfQr(services, owner, qr)),
  ];
}
