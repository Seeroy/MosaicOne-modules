import { defineBackend } from "@mosaic/sdk";
import { screenBrief } from "./brief.ts";
import { screenLayer } from "./calendar-layer.ts";
import { screenCommands } from "./commands.ts";
import { screenCounter } from "./counter.ts";
import { linkableDays } from "./linkable.ts";
import { reportCard, reportEntity } from "./report-entity.ts";
import { bookRoutes } from "./routes/book-routes.ts";
import { figureRoutes } from "./routes/figure-routes.ts";
import { screenshotRoutes } from "./routes/screenshot-routes.ts";
import { createServices } from "./services.ts";
import { subscribe } from "./subscriptions.ts";
import { bookTools } from "./tools/book-tools.ts";
import { readTools } from "./tools/read-tools.ts";
import { usageTools } from "./tools/usage-tools.ts";
import { screenViews } from "./views.ts";

export default defineBackend({
  activate(ctx) {
    const services = createServices(ctx);

    ctx.entities.register(reportEntity(services));
    ctx.tools.register([...readTools(services), ...usageTools(services), ...bookTools(services)]);
    ctx.views.register([...screenViews(services), reportCard(services)]);
    for (const command of screenCommands(services)) ctx.commands.register(command);
    ctx.brief.register(screenBrief(services));
    ctx.counter.register(screenCounter(services));
    ctx.calendar.registerLayer(screenLayer(services));
    ctx.http.routes([
      ...figureRoutes(services),
      ...bookRoutes(services),
      ...screenshotRoutes(services),
    ]);
    ctx.links.register(linkableDays(services));
    subscribe(ctx.events, services);
  },
});
