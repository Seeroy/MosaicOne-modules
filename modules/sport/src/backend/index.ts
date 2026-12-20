import { defineBackend } from "@mosaic/sdk";
import { sportBrief } from "./brief.ts";
import { workoutLayer } from "./calendar-layer.ts";
import { sportCommands } from "./commands.ts";
import { sportCounter } from "./counter.ts";
import { sportDataExport } from "./data-export.ts";
import { sportExports } from "./exports.ts";
import { gymBrief } from "./gym/brief.ts";
import { visitLayer } from "./gym/calendar-layer.ts";
import { gymCommands } from "./gym/commands.ts";
import { linkableGym } from "./gym/linkable.ts";
import { gymRoutes } from "./gym/routes.ts";
import { membershipTools } from "./gym/tools/membership-tools.ts";
import { gymReadTools } from "./gym/tools/read-tools.ts";
import { visitTools } from "./gym/tools/visit-tools.ts";
import { gymViews } from "./gym/views.ts";
import { membershipWatch } from "./gym/watch.ts";
import { linkableSport } from "./linkable.ts";
import { sportRoutes } from "./routes/routes.ts";
import { sportSearch } from "./search.ts";
import { createServices } from "./services.ts";
import { catalogueTools } from "./tools/catalogue-tools.ts";
import { readTools } from "./tools/read-tools.ts";
import { workoutTools } from "./tools/workout-tools.ts";
import { sportViews } from "./views.ts";
import { weekPlanCard, weekPlanEntity } from "./week-plan.ts";

export default defineBackend({
  activate(ctx) {
    const services = createServices(ctx);

    ctx.entities.register(weekPlanEntity(services));
    ctx.tools.register([
      ...readTools(services),
      ...workoutTools(services),
      ...catalogueTools(services),
      ...gymReadTools(services),
      ...visitTools(services),
      ...membershipTools(services),
    ]);
    ctx.views.register([...sportViews(services), ...gymViews(services), weekPlanCard()]);
    for (const command of [...sportCommands(services), ...gymCommands(services)]) {
      ctx.commands.register(command);
    }
    ctx.search.register(sportSearch(services));
    ctx.brief.register(sportBrief(services));
    ctx.brief.register(gymBrief(services));
    ctx.counter.register(sportCounter(services));
    ctx.calendar.registerLayer(workoutLayer(services));
    ctx.calendar.registerLayer(visitLayer(services));
    ctx.automations.register(membershipWatch(services));
    ctx.exports.register(sportExports(services));
    ctx.export.register(sportDataExport(services));
    for (const kind of [...linkableSport(services), ...linkableGym(services)]) {
      ctx.links.register(kind);
    }
    ctx.http.routes([...sportRoutes(services), ...gymRoutes(services)]);
  },
});
