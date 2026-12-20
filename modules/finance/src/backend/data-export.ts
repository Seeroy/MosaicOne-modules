import type { DataExportProvider } from "@mosaic/sdk";
import { openBook } from "./actions/book.ts";
import { operationView } from "./actions/views.ts";
import { toCsv } from "./csv.ts";
import type { Services } from "./services.ts";

/** the journal as JSON and as a table a spreadsheet opens */
export function financeDataExport(services: Services): DataExportProvider {
  return async (who) => {
    const [book, operations, budgets] = await Promise.all([
      openBook(services, who.userId),
      services.operations.list(who.userId),
      services.budgets.list(who.userId),
    ]);
    const views = operations.map((item) => operationView(item, book, who));
    return {
      data: JSON.parse(JSON.stringify({ ...book, budgets, operations: views })),
      files: [{ path: "operations.csv", content: toCsv(views) }],
    };
  };
}
