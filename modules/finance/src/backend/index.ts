import { defineBackend } from "@mosaic/sdk";
import { afterEvent } from "./actions/changed.ts";
import { financeBrief } from "./brief.ts";
import { financeCommands } from "./commands.ts";
import { financeCounter } from "./counter.ts";
import { financeDataExport } from "./data-export.ts";
import { financeExports } from "./exports.ts";
import { receiptCard, receiptEntity } from "./entity.ts";
import { linkableOperations } from "./linkable.ts";
import { CHANGED, MODULE_ID } from "./module.ts";
import { financeRoutes } from "./routes/routes.ts";
import { financeSearch } from "./search.ts";
import { createServices } from "./services.ts";
import { bookTools } from "./tools/book-tools.ts";
import { budgetTools } from "./tools/budget-tools.ts";
import { importTools } from "./tools/import-tools.ts";
import { operationTools } from "./tools/operation-tools.ts";
import { readTools } from "./tools/read-tools.ts";
import { receiptTool } from "./tools/receipt-tool.ts";
import { financeViews } from "./views.ts";

export default defineBackend({
  activate(ctx) {
    const services = createServices(ctx);

    ctx.entities.register(receiptEntity(services));
    ctx.tools.register([
      ...readTools(services),
      ...operationTools(services),
      receiptTool(services),
      ...bookTools(services),
      ...budgetTools(services),
      ...importTools(services),
    ]);
    ctx.views.register([...financeViews(services), receiptCard()]);
    for (const command of financeCommands(services)) ctx.commands.register(command);
    ctx.search.register(financeSearch(services));
    ctx.links.register(linkableOperations(services));
    ctx.brief.register(financeBrief(services));
    const counter = financeCounter(services);
    ctx.counter.register(counter);
    ctx.counter.register(counter, { section: "budgets" });
    ctx.export.register(financeDataExport(services));
    ctx.exports.register(financeExports(services));
    ctx.events.on(`${MODULE_ID}/${CHANGED}`, ({ userId }) => afterEvent(services, userId));
    ctx.http.routes(financeRoutes(services));
  },
});
