import { defineBackend } from "@mosaic/sdk";
import { foodBrief } from "./brief.ts";
import { foodCommands } from "./commands.ts";
import { foodCounter } from "./counter.ts";
import { linkableFood } from "./linkable.ts";
import { mealCard, mealEntity } from "./meal-entity.ts";
import { diaryRoutes } from "./routes/diary-routes.ts";
import { photoRoutes } from "./routes/photo-routes.ts";
import { productRoutes } from "./routes/product-routes.ts";
import { foodSearch } from "./search.ts";
import { createServices } from "./services.ts";
import { subscribe } from "./subscriptions.ts";
import { foodTools } from "./tools/index.ts";
import { foodViews } from "./views.ts";

export default defineBackend({
  activate(ctx) {
    const services = createServices(ctx);

    ctx.entities.register(mealEntity(services));
    ctx.tools.register(foodTools(services));
    ctx.views.register([...foodViews(services), mealCard()]);
    for (const command of foodCommands(services)) ctx.commands.register(command);
    ctx.brief.register(foodBrief(services));
    ctx.counter.register(foodCounter(services));
    for (const provider of foodSearch(services)) ctx.search.register(provider);
    for (const kind of linkableFood(services)) ctx.links.register(kind);
    ctx.http.routes([
      ...diaryRoutes(services),
      ...productRoutes(services),
      ...photoRoutes(services),
    ]);
    subscribe(ctx.events, services);
  },
});
