import { defineBackend } from "@mosaic/sdk";
import { studyBrief } from "./brief.ts";
import { deadlineLayer } from "./calendar-layer.ts";
import { studyCommands } from "./commands.ts";
import { studyCounter } from "./counter.ts";
import { studyExports } from "./exports.ts";
import { linkableStudy } from "./linkable.ts";
import { eveReminder } from "./reminder.ts";
import { readRoutes } from "./routes/read-routes.ts";
import { uploadRoutes } from "./routes/upload-routes.ts";
import { studySearch } from "./search.ts";
import { createServices } from "./services.ts";
import { followChanges, syncAutomations } from "./subscriptions.ts";
import { fileTools } from "./tools/file-tools.ts";
import { homeworkTools } from "./tools/homework-tools.ts";
import { labTools } from "./tools/lab-tools.ts";
import { lessonTools } from "./tools/lesson-tools.ts";
import { linkTools } from "./tools/link-tools.ts";
import { readTools } from "./tools/read-tools.ts";
import { subjectTools } from "./tools/subject-tools.ts";
import { studyViews } from "./views.ts";

export default defineBackend({
  activate(ctx) {
    const services = createServices(ctx);

    ctx.tools.register([
      ...readTools(services),
      ...homeworkTools(services),
      ...labTools(services),
      ...subjectTools(services),
      ...lessonTools(services),
      ...fileTools(services),
      ...linkTools(services),
    ]);
    ctx.views.register(studyViews(services));
    for (const command of studyCommands(services)) ctx.commands.register(command);
    ctx.search.register(studySearch(services));
    ctx.brief.register(studyBrief(services));
    ctx.counter.register(studyCounter(services));
    ctx.automations.register(eveReminder(services));
    for (const automation of syncAutomations(services)) ctx.automations.register(automation);
    followChanges(ctx.events, services);
    for (const kind of linkableStudy(services)) ctx.links.register(kind);
    ctx.calendar.registerLayer(deadlineLayer(services));
    ctx.exports.register(studyExports(services));
    ctx.http.routes([...readRoutes(services), ...uploadRoutes(services)]);
  },
});
