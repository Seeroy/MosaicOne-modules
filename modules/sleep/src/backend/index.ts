import { defineBackend } from "@mosaic/sdk";
import { sleepBrief } from "./brief.ts";
import { sleepLayer } from "./calendar-layer.ts";
import { sleepCommands } from "./commands.ts";
import { sleepCounter } from "./counter.ts";
import { eveningAdvice } from "./evening.ts";
import { linkableNights } from "./linkable.ts";
import { nightCard, nightEntity } from "./night-entity.ts";
import { insightRoutes } from "./routes/insight-routes.ts";
import { nightRoutes } from "./routes/night-routes.ts";
import { screenshotRoutes } from "./routes/screenshot-routes.ts";
import { sleepSearch } from "./search.ts";
import { createServices } from "./services.ts";
import { subscribe } from "./subscriptions.ts";
import { nightTools } from "./tools/night-tools.ts";
import { readTools } from "./tools/read-tools.ts";
import { sleepViews } from "./views.ts";

export default defineBackend({
  activate(ctx) {
    const services = createServices(ctx);

    ctx.entities.register(nightEntity(services));
    ctx.tools.register([...readTools(services), ...nightTools(services)]);
    ctx.views.register([...sleepViews(services), nightCard(services)]);
    for (const command of sleepCommands(services)) ctx.commands.register(command);
    ctx.automations.register(eveningAdvice(services));
    ctx.brief.register(sleepBrief(services));
    ctx.counter.register(sleepCounter(services));
    ctx.calendar.registerLayer(sleepLayer(services));
    ctx.search.register(sleepSearch(services));
    ctx.links.register(linkableNights(services));
    ctx.http.routes([
      ...nightRoutes(services),
      ...insightRoutes(services),
      ...screenshotRoutes(services),
    ]);
    subscribe(ctx.events, services);
  },
});
