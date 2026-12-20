import { defineBackend } from "@mosaic/sdk";
import { syncHubReminders } from "./actions/hub-reminders.ts";
import { ownerOf } from "./actions/owner.ts";
import { carDataExport } from "./data-export.ts";
import { draftCards } from "./entities/cards.ts";
import { carEntity, scheduleEntity, tireSwapEntity } from "./entities/garage-entities.ts";
import {
  expenseEntity,
  fuelEntity,
  mileageEntity,
  repairEntity,
  tireWorkEntity,
} from "./entities/record-entities.ts";
import { policyEntity } from "./entities/policy-entity.ts";
import { linkableCars, linkableRecords } from "./linkable.ts";
import { CHANGED, MODULE_ID } from "./module.ts";
import { carRoutes } from "./routes/routes.ts";
import { carSearch } from "./search.ts";
import { createServices } from "./services.ts";
import { statusView } from "./status-view.ts";
import { draftTools } from "./tools/draft-tools.ts";
import { insuranceTools } from "./tools/insurance-tools.ts";
import { readTools } from "./tools/read-tools.ts";
import { removeTools } from "./tools/remove-tools.ts";
import { reportTools } from "./tools/report-tools.ts";
import { writeTools } from "./tools/write-tools.ts";

export default defineBackend({
  activate(ctx) {
    const services = createServices(ctx);

    ctx.entities.register(carEntity(services));
    ctx.entities.register(fuelEntity(services));
    ctx.entities.register(repairEntity(services));
    ctx.entities.register(expenseEntity(services));
    ctx.entities.register(mileageEntity(services));
    ctx.entities.register(tireWorkEntity(services));
    ctx.entities.register(tireSwapEntity(services));
    ctx.entities.register(scheduleEntity(services));
    ctx.entities.register(policyEntity(services));
    ctx.views.register([...draftCards(services), statusView(services)]);
    ctx.tools.register([
      ...readTools(services),
      ...draftTools(services),
      ...writeTools(services),
      ...removeTools(services),
      ...insuranceTools(services),
      ...reportTools(services),
    ]);
    ctx.search.register(carSearch(services));
    ctx.links.register(linkableCars(services));
    ctx.links.register(linkableRecords(services));
    ctx.export.register(carDataExport(services));
    ctx.events.on(`${MODULE_ID}/${CHANGED}`, async ({ userId }) => {
      const owner = await ownerOf(services, userId);
      if (owner) await syncHubReminders(services, owner);
    });
    ctx.http.routes(carRoutes(services));
  },
});
